import { Room, ServerError, matchMaker, type Client } from '@colyseus/core';
import {
  ROOM_CODE_ALPHABET,
  ROOM_CODE_LENGTH,
  ROOM_NAME,
  RoomMode,
  SOCIAL_REPLACED_CLOSE_CODE,
  SocialClientMessage,
  SocialServerMessage,
  Team,
  isTeamSize,
  type JoinOptions,
  type MatchedPayload,
  type PartyInviteView,
  type PartyView,
  type QueueView,
  type SocialPlayer,
} from '@volleyio/shared';
import { container } from 'tsyringe';

import type { AuthTokenPayload } from '../../auth/dtos/authToken.dto.js';
import { AuthService } from '../../auth/services/auth.service.js';
import { FriendEvents } from '../../friend/events/friendEvents.js';
import { FriendService } from '../../friend/services/friend.service.js';
import { Matchmaker, type FoundMatch } from '../social/Matchmaker.js';
import { PartyError, PartyManager, type Party } from '../social/PartyManager.js';
import type { PublicSeat } from './VolleyRoom.js';

const TICK_MS = 1000;
const MAX_CLIENTS = 2000;
const ROOM_CODE_PATTERN = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Presence, parties, party invites and the quick-match queue for every connected player.
 * Rules live in PartyManager and Matchmaker; this room maps them to connections and messages.
 * After each action, every player whose view may have changed gets their full social state again.
 */
export class SocialRoom extends Room {
  private readonly friends = container.resolve(FriendService);
  private readonly parties = new PartyManager();
  private readonly matchmaker = new Matchmaker();
  private readonly clientByUser = new Map<string, Client>();
  private readonly names = new Map<string, string>();
  private readonly friendIds = new Map<string, Set<string>>();
  private unsubscribeFriends: () => void = () => {};

  static async onAuth(token: string): Promise<AuthTokenPayload> {
    const payload = token ? await container.resolve(AuthService).verifySession(token) : undefined;
    if (!payload) throw new ServerError(401, 'Sessão inválida ou expirada. Entre novamente.');
    return payload;
  }

  onCreate(): void {
    this.maxClients = MAX_CLIENTS;
    this.unsubscribeFriends = container.resolve(FriendEvents).onChanged((ids) => void this.refreshFriends(ids));
    this.clock.setInterval(() => this.tick(), TICK_MS);
    this.registerMessages();
  }

  async onJoin(client: Client, _options: unknown, auth: AuthTokenPayload): Promise<void> {
    const userId = auth.sub;
    const previous = this.clientByUser.get(userId);
    this.clientByUser.set(userId, client);
    this.names.set(userId, auth.name);
    // Same account in another tab: the newest connection wins.
    previous?.leave(SOCIAL_REPLACED_CLOSE_CODE);
    this.friendIds.set(userId, new Set(await this.friends.friendIds(userId)));
    this.updatePresenceAround(userId);
    this.sync([userId]);
  }

  onLeave(client: Client): void {
    const userId = (client.auth as AuthTokenPayload).sub;
    if (this.clientByUser.get(userId) !== client) return;
    this.clientByUser.delete(userId);
    this.act(userId, [userId], () => {
      this.matchmaker.leave(userId);
      this.parties.leave(userId);
    });
    this.updatePresenceAround(userId);
    this.friendIds.delete(userId);
    this.names.delete(userId);
  }

  onDispose(): void {
    this.unsubscribeFriends();
  }

  private registerMessages(): void {
    this.onMessage(SocialClientMessage.PartyInvite, (client, payload: unknown) => {
      const userId = this.userOf(client);
      const friendId = isRecord(payload) && typeof payload.userId === 'string' ? payload.userId : '';
      if (!this.friendIds.get(userId)?.has(friendId)) return this.notice(userId, 'Só é possível convidar amigos.');
      if (!this.clientByUser.has(friendId)) return this.notice(userId, 'Esse amigo está offline.');
      this.act(userId, [userId, friendId], () => this.parties.invite(userId, friendId, Date.now()));
    });

    this.onMessage(SocialClientMessage.PartyRespond, (client, payload: unknown) => {
      if (!isRecord(payload) || typeof payload.inviteId !== 'string') return;
      const userId = this.userOf(client);
      const accept = payload.accept === true;
      const invite = this.parties.invitesTo(userId).find((i) => i.id === payload.inviteId);
      if (!invite) return this.sync([userId]);
      this.act(userId, [userId, invite.fromId], () => {
        if (accept) {
          // The party changes: any search either party had running stops.
          this.matchmaker.leave(userId);
          this.matchmaker.leave(invite.fromId);
        }
        this.parties.respond(invite.id, userId, accept, Date.now());
      });
      if (!accept) this.notice(invite.fromId, `${this.nameOf(userId)} recusou o convite.`);
    });

    this.onMessage(SocialClientMessage.PartyLeave, (client) => {
      const userId = this.userOf(client);
      this.act(userId, [userId], () => {
        this.matchmaker.leave(userId);
        this.parties.leave(userId);
      });
    });

    this.onMessage(SocialClientMessage.PartyKick, (client, payload: unknown) => {
      const userId = this.userOf(client);
      const target = isRecord(payload) && typeof payload.userId === 'string' ? payload.userId : '';
      this.act(userId, [userId, target], () => {
        this.parties.kick(userId, target);
        this.matchmaker.leave(userId);
      });
    });

    this.onMessage(SocialClientMessage.PartyFollow, (client, payload: unknown) => {
      const userId = this.userOf(client);
      const party = this.parties.partyOf(userId);
      const code = isRecord(payload) && typeof payload.code === 'string' ? payload.code : '';
      if (!party || party.leaderId !== userId || !ROOM_CODE_PATTERN.test(code)) return;
      for (const member of party.members) {
        if (member !== userId) this.clientByUser.get(member)?.send(SocialServerMessage.Follow, { code });
      }
    });

    this.onMessage(SocialClientMessage.QueueJoin, (client, payload: unknown) => {
      const userId = this.userOf(client);
      const teamSize = isRecord(payload) ? payload.teamSize : undefined;
      if (!isTeamSize(teamSize)) return;
      const party = this.parties.partyOf(userId);
      if (party && party.leaderId !== userId) return this.notice(userId, 'Só o líder da party pode buscar partida.');
      const userIds = party ? [...party.members] : [userId];
      if (userIds.length > teamSize) {
        return this.notice(userId, `Sua party tem ${userIds.length} jogadores: escolha um formato maior.`);
      }
      this.act(userId, userIds, () =>
        this.matchmaker.join({ id: party?.id ?? userId, userIds, teamSize, since: Date.now() }),
      );
    });

    this.onMessage(SocialClientMessage.QueueLeave, (client) => {
      const userId = this.userOf(client);
      this.act(userId, [userId], () => this.matchmaker.leave(userId));
    });
  }

  /** Runs a party/queue action, turns rule errors into a notice, then re-syncs everyone involved. */
  private act(actorId: string, userIds: string[], action: () => void): void {
    const touched = this.involved(userIds);
    try {
      action();
    } catch (error) {
      if (!(error instanceof PartyError)) throw error;
      this.notice(actorId, error.message);
    }
    for (const id of this.involved(userIds)) touched.add(id);
    this.sync(touched);
  }

  private tick(): void {
    const now = Date.now();
    const expired = this.parties.expire(now);
    if (expired.length > 0) this.sync(this.involved(expired.flatMap((invite) => [invite.fromId, invite.toId])));
    for (const match of this.matchmaker.takeMatches(now)) void this.launch(match);
    // The number of players searching changes all the time: refresh it for everyone in the queue.
    for (const userId of this.matchmaker.queuedUserIds()) {
      this.clientByUser.get(userId)?.send(SocialServerMessage.Queue, this.queueView(userId));
    }
  }

  /** Creates the quick-match room, tells it who may join on which team, and sends everyone there. */
  private async launch(match: FoundMatch): Promise<void> {
    const userIds = [...match.teams[0], ...match.teams[1]];
    try {
      const options: JoinOptions = { mode: RoomMode.Public, teamSize: match.teamSize };
      const room = await matchMaker.createRoom(ROOM_NAME, options);
      const seats: PublicSeat[] = match.teams.flatMap((ids, index) =>
        ids.map((userId) => ({ userId, team: index === 0 ? Team.A : Team.B })),
      );
      await matchMaker.remoteRoomCall(room.roomId, 'expectPlayers', [seats]);
      const matched: MatchedPayload = { roomId: room.roomId };
      for (const userId of userIds) this.clientByUser.get(userId)?.send(SocialServerMessage.Matched, matched);
    } catch (error) {
      console.error('[social] could not start a quick match', error);
      for (const userId of userIds) this.notice(userId, 'Não foi possível criar a partida. Tente buscar de novo.');
    }
    this.sync(userIds);
  }

  /** Friendships changed (REST): reload them and refresh presence for the online players involved. */
  private async refreshFriends(userIds: string[]): Promise<void> {
    for (const userId of userIds) {
      if (!this.clientByUser.has(userId)) continue;
      this.friendIds.set(userId, new Set(await this.friends.friendIds(userId)));
      this.clientByUser.get(userId)?.send(SocialServerMessage.FriendsChanged);
      this.sendPresence(userId);
    }
  }

  /** The players, their party mates, the friends they invited and the players who invited them. */
  private involved(userIds: Iterable<string>): Set<string> {
    const out = new Set<string>();
    for (const userId of userIds) {
      out.add(userId);
      const party = this.parties.partyOf(userId);
      if (party) {
        for (const member of party.members) out.add(member);
        for (const invitee of this.parties.inviteesOf(party.id)) out.add(invitee);
      }
      for (const invite of this.parties.invitesTo(userId)) {
        out.add(invite.fromId);
        for (const member of this.parties.partyOf(invite.fromId)?.members ?? []) out.add(member);
      }
    }
    return out;
  }

  /** Sends party, invites and queue state to each online player in the list. */
  private sync(userIds: Iterable<string>): void {
    for (const userId of userIds) {
      const client = this.clientByUser.get(userId);
      if (!client) continue;
      const party = this.parties.partyOf(userId);
      client.send(SocialServerMessage.Party, party ? this.partyView(party) : null);
      client.send(SocialServerMessage.Invites, this.invitesView(userId));
      client.send(SocialServerMessage.Queue, this.queueView(userId));
    }
  }

  private partyView(party: Party): PartyView {
    return {
      id: party.id,
      leaderId: party.leaderId,
      members: party.members.map((id) => this.player(id)),
      invited: this.parties.inviteesOf(party.id).map((id) => this.player(id)),
    };
  }

  private invitesView(userId: string): PartyInviteView[] {
    return this.parties.invitesTo(userId).map((invite) => ({
      id: invite.id,
      from: this.player(invite.fromId),
      partySize: this.parties.partyOf(invite.fromId)?.members.length ?? 1,
    }));
  }

  private queueView(userId: string): QueueView | null {
    const group = this.matchmaker.groupOf(userId);
    return group
      ? {
          teamSize: group.teamSize,
          waitedSeconds: Math.floor((Date.now() - group.since) / 1000),
          searching: this.matchmaker.searching(group.teamSize),
        }
      : null;
  }

  private sendPresence(userId: string): void {
    const online = [...(this.friendIds.get(userId) ?? [])].filter((id) => this.clientByUser.has(id));
    this.clientByUser.get(userId)?.send(SocialServerMessage.Presence, online);
  }

  /** The player and every online friend of theirs get a fresh online list. */
  private updatePresenceAround(userId: string): void {
    this.sendPresence(userId);
    for (const friendId of this.friendIds.get(userId) ?? []) this.sendPresence(friendId);
  }

  private notice(userId: string, message: string): void {
    this.clientByUser.get(userId)?.send(SocialServerMessage.Notice, message);
  }

  private userOf(client: Client): string {
    return (client.auth as AuthTokenPayload).sub;
  }

  private nameOf(userId: string): string {
    return this.names.get(userId) ?? 'Jogador';
  }

  private player(userId: string): SocialPlayer {
    return { id: userId, name: this.nameOf(userId) };
  }
}
