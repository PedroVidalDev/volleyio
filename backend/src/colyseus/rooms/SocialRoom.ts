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

import { AuthService } from '../../auth/services/auth.service.js';
import type { PlayerIdentity } from '../../auth/types.js';
import { FriendEvents } from '../../friend/events/friendEvents.js';
import { FriendService } from '../../friend/services/friend.service.js';
import { Matchmaker, type FoundMatch, type IdlePlayers } from '../social/Matchmaker.js';
import { PartyError, PartyManager, type Party } from '../social/PartyManager.js';
import { PlayerActivity } from '../social/PlayerActivity.js';
import type { PublicSeat } from './VolleyRoom.js';

const TICK_MS = 1000;
const MAX_CLIENTS = 2000;
const ROOM_CODE_PATTERN = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Presence, parties, party invites and the quick-match queue for every connected player, guests
 * included (they have no friends, so they build parties with codes). A group with a guest searches
 * the friendly queue: it never meets a ranked group and nobody wins or loses PDL.
 * Rules live in PartyManager and Matchmaker; this room maps them to connections and messages.
 * After each action, every player whose view may have changed gets their full social state again.
 */
export class SocialRoom extends Room {
  private readonly friends = container.resolve(FriendService);
  private readonly activity = container.resolve(PlayerActivity);
  private readonly parties = new PartyManager();
  private readonly matchmaker = new Matchmaker();
  private readonly clientByUser = new Map<string, Client>();
  private readonly players = new Map<string, PlayerIdentity>();
  private readonly friendIds = new Map<string, Set<string>>();
  private unsubscribeFriends: () => void = () => {};

  static async onAuth(token: string): Promise<PlayerIdentity> {
    const player = token ? await container.resolve(AuthService).verifyPlayer(token) : undefined;
    if (!player) throw new ServerError(401, 'Sessão inválida ou expirada. Entre novamente.');
    return player;
  }

  onCreate(): void {
    this.maxClients = MAX_CLIENTS;
    this.unsubscribeFriends = container.resolve(FriendEvents).onChanged((ids) => void this.refreshFriends(ids));
    this.clock.setInterval(() => this.tick(), TICK_MS);
    this.registerMessages();
  }

  async onJoin(client: Client, _options: unknown, auth: PlayerIdentity): Promise<void> {
    const userId = auth.id;
    const previous = this.clientByUser.get(userId);
    this.clientByUser.set(userId, client);
    this.players.set(userId, auth);
    // Same account in another tab: the newest connection wins.
    previous?.leave(SOCIAL_REPLACED_CLOSE_CODE);
    this.friendIds.set(userId, new Set(auth.guest ? [] : await this.friends.friendIds(userId)));
    this.updatePresenceAround(userId);
    this.sync([userId]);
  }

  onLeave(client: Client): void {
    const userId = this.userOf(client);
    if (this.clientByUser.get(userId) !== client) return;
    this.clientByUser.delete(userId);
    this.act(userId, [userId], () => {
      this.matchmaker.leave(userId);
      this.parties.leave(userId);
    });
    this.updatePresenceAround(userId);
    this.friendIds.delete(userId);
    this.players.delete(userId);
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
      // Private rooms are for accounts: guests never get sent there (the lobby does not offer it either).
      for (const member of party.members) {
        if (member !== userId && !this.isGuest(member)) {
          this.clientByUser.get(member)?.send(SocialServerMessage.Follow, { code });
        }
      }
    });

    this.onMessage(SocialClientMessage.PartyCreate, (client) => {
      const userId = this.userOf(client);
      this.act(userId, [userId], () => this.parties.create(userId));
    });

    this.onMessage(SocialClientMessage.PartyJoin, (client, payload: unknown) => {
      const userId = this.userOf(client);
      const code = isRecord(payload) && typeof payload.code === 'string' ? payload.code.toUpperCase() : '';
      if (!ROOM_CODE_PATTERN.test(code)) return this.notice(userId, 'Código de party inválido.');
      const joined = this.act(userId, [userId], () => {
        const party = this.parties.joinByCode(userId, code);
        // Both parties changed (and a guest makes the new one friendly): their searches stop.
        this.matchmaker.leave(userId);
        this.matchmaker.leave(party.leaderId);
        return party;
      });
      if (joined) this.announceNewMember(joined, userId);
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
      const ranked = this.isRanked(userIds);
      this.act(userId, userIds, () =>
        this.matchmaker.join({ id: party?.id ?? userId, userIds, teamSize, since: Date.now(), ranked }),
      );
    });

    this.onMessage(SocialClientMessage.QueueLeave, (client) => {
      const userId = this.userOf(client);
      this.act(userId, [userId], () => this.matchmaker.leave(userId));
    });
  }

  /**
   * Runs a party/queue action, turns rule errors into a notice, then re-syncs everyone involved.
   * Returns what the action returned (undefined when a rule stopped it).
   */
  private act<T>(actorId: string, userIds: string[], action: () => T): T | undefined {
    const touched = this.involved(userIds);
    let result: T | undefined;
    try {
      result = action();
    } catch (error) {
      if (!(error instanceof PartyError)) throw error;
      this.notice(actorId, error.message);
    }
    for (const id of this.involved(userIds)) touched.add(id);
    this.sync(touched);
    return result;
  }

  private tick(): void {
    const now = Date.now();
    const expired = this.parties.expire(now);
    if (expired.length > 0) this.sync(this.involved(expired.flatMap((invite) => [invite.fromId, invite.toId])));
    for (const match of this.matchmaker.takeMatches(now, this.idlePlayers())) void this.launch(match);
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
      await matchMaker.remoteRoomCall(room.roomId, 'expectPlayers', [seats, match.ranked]);
      const matched: MatchedPayload = { roomId: room.roomId };
      for (const userId of userIds) this.clientByUser.get(userId)?.send(SocialServerMessage.Matched, matched);
    } catch (error) {
      console.error('[social] could not start a quick match', error);
      for (const userId of userIds) this.notice(userId, 'Não foi possível criar a partida. Tente buscar de novo.');
    }
    this.sync(userIds);
  }

  /** Online players who are neither searching nor in a match, per queue their group would search. */
  private idlePlayers(): IdlePlayers {
    const idle: IdlePlayers = { ranked: 0, friendly: 0 };
    for (const userId of this.clientByUser.keys()) {
      if (this.matchmaker.groupOf(userId) || this.activity.isPlaying(userId)) continue;
      if (this.isRanked(this.parties.partyOf(userId)?.members ?? [userId])) idle.ranked++;
      else idle.friendly++;
    }
    return idle;
  }

  /** Tells the party who came in; with a guest, that its quick matches are now friendly. */
  private announceNewMember(party: Party, newcomerId: string): void {
    const name = this.nameOf(newcomerId);
    const friendlyNow = this.isGuest(newcomerId) && party.members.filter((id) => this.isGuest(id)).length === 1;
    const message = friendlyNow
      ? `${name} (convidado) entrou na party: a partida rápida agora é amistosa, sem PDL.`
      : `${name} entrou na party.`;
    for (const member of party.members) if (member !== newcomerId) this.notice(member, message);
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
      code: party.code,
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
          ranked: group.ranked,
          waitedSeconds: Math.floor((Date.now() - group.since) / 1000),
          searching: this.matchmaker.searching(group.teamSize, group.ranked),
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
    return (client.auth as PlayerIdentity).id;
  }

  private nameOf(userId: string): string {
    return this.players.get(userId)?.name ?? 'Jogador';
  }

  private isGuest(userId: string): boolean {
    return this.players.get(userId)?.guest ?? false;
  }

  /** A group searches the ranked queue only without guests. */
  private isRanked(userIds: string[]): boolean {
    return userIds.every((id) => !this.isGuest(id));
  }

  private player(userId: string): SocialPlayer {
    return { id: userId, name: this.nameOf(userId), guest: this.isGuest(userId) };
  }
}
