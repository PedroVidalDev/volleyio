import { randomUUID } from 'node:crypto';

import { MAX_PARTY_SIZE } from '@volleyio/shared';

import { generateRoomCode } from '../utils/roomCode.js';

/** Unanswered invites expire after this long. */
export const INVITE_TTL_MS = 60_000;

export interface Party {
  readonly id: string;
  /** Anyone with it may join: how guests (who have no friends to invite) build a party. */
  readonly code: string;
  leaderId: string;
  readonly members: string[];
  /** Opened with "Criar party": stays open while its leader waits alone for players to join by code. */
  readonly keepWhenAlone: boolean;
  /** Removed by the leader: they cannot come back with the code. */
  readonly kicked: Set<string>;
}

export interface PartyInvite {
  readonly id: string;
  readonly partyId: string;
  readonly fromId: string;
  readonly toId: string;
  readonly expiresAt: number;
}

/** A party rule was broken; the message is shown to the player. */
export class PartyError extends Error {}

/**
 * In-memory parties and invites, keyed by user id. Pure rules: the social room handles
 * connections, friendship checks and messages.
 * A party exists while it has two members, or one leader who opened it or still has invites pending.
 */
export class PartyManager {
  private readonly parties = new Map<string, Party>();
  private readonly partyByUser = new Map<string, Party>();
  private readonly invites = new Map<string, PartyInvite>();

  partyOf(userId: string): Party | undefined {
    return this.partyByUser.get(userId);
  }

  invitesTo(userId: string): PartyInvite[] {
    return [...this.invites.values()].filter((invite) => invite.toId === userId);
  }

  inviteesOf(partyId: string): string[] {
    return [...this.invites.values()].filter((invite) => invite.partyId === partyId).map((invite) => invite.toId);
  }

  /** A party of one, open for others to join with its code. */
  create(leaderId: string): Party {
    if (this.partyByUser.has(leaderId)) throw new PartyError('Você já está em uma party.');
    return this.createParty(leaderId, true);
  }

  /** The inviter becomes leader of a new party on their first invite. */
  invite(fromId: string, toId: string, now: number): PartyInvite {
    if (fromId === toId) throw new PartyError('Você não pode convidar a si mesmo.');
    const current = this.partyByUser.get(fromId);
    if (current && current.leaderId !== fromId) throw new PartyError('Só o líder da party pode convidar.');
    if (current?.members.includes(toId)) throw new PartyError('Esse amigo já está na sua party.');
    const pending = current ? this.inviteesOf(current.id) : [];
    if (pending.includes(toId)) throw new PartyError('Convite já enviado. Aguarde a resposta.');
    if ((current?.members.length ?? 1) + pending.length >= MAX_PARTY_SIZE) throw new PartyError('A party está cheia.');

    const party = current ?? this.createParty(fromId, false);
    const invite: PartyInvite = { id: randomUUID(), partyId: party.id, fromId, toId, expiresAt: now + INVITE_TTL_MS };
    this.invites.set(invite.id, invite);
    return invite;
  }

  /** Accepting moves the player out of any other party first. Returns the answered invite. */
  respond(inviteId: string, userId: string, accept: boolean, now: number): PartyInvite {
    const invite = this.invites.get(inviteId);
    if (!invite || invite.toId !== userId) throw new PartyError('Convite não encontrado.');
    this.invites.delete(inviteId);
    const party = this.parties.get(invite.partyId);
    try {
      if (!accept) return invite;
      if (invite.expiresAt <= now) throw new PartyError('Esse convite expirou.');
      if (!party) throw new PartyError('Essa party não existe mais.');
      if (party.members.length >= MAX_PARTY_SIZE) throw new PartyError('A party já está cheia.');
      if (this.partyByUser.get(userId) !== party) this.addMember(party, userId);
      return invite;
    } finally {
      if (party) this.dissolveIfEmpty(party);
    }
  }

  /** Joins the party with this code, leaving the player's current one. Returns the party joined. */
  joinByCode(userId: string, code: string): Party {
    const party = [...this.parties.values()].find((candidate) => candidate.code === code);
    if (!party) throw new PartyError('Party não encontrada. Confira o código.');
    if (party.members.includes(userId)) throw new PartyError('Você já está nessa party.');
    if (party.kicked.has(userId)) throw new PartyError('Você foi removido dessa party.');
    if (party.members.length >= MAX_PARTY_SIZE) throw new PartyError('A party está cheia.');
    this.addMember(party, userId);
    return party;
  }

  /** The next member leads when the leader leaves. */
  leave(userId: string): void {
    const party = this.partyByUser.get(userId);
    if (!party) return;
    party.members.splice(party.members.indexOf(userId), 1);
    this.partyByUser.delete(userId);
    if (party.leaderId === userId && party.members.length > 0) {
      party.leaderId = party.members[0];
      // Invites carry the old leader's name: cancel them.
      for (const invite of this.invites.values()) if (invite.partyId === party.id) this.invites.delete(invite.id);
    }
    this.dissolveIfEmpty(party);
  }

  kick(leaderId: string, userId: string): void {
    const party = this.partyByUser.get(leaderId);
    if (!party || party.leaderId !== leaderId) throw new PartyError('Só o líder da party pode remover jogadores.');
    if (userId === leaderId || !party.members.includes(userId)) throw new PartyError('Jogador não está na party.');
    party.kicked.add(userId);
    this.leave(userId);
  }

  /** Drops expired invites; returns them so their players can be updated. */
  expire(now: number): PartyInvite[] {
    const expired = [...this.invites.values()].filter((invite) => invite.expiresAt <= now);
    for (const invite of expired) {
      this.invites.delete(invite.id);
      const party = this.parties.get(invite.partyId);
      if (party) this.dissolveIfEmpty(party);
    }
    return expired;
  }

  private createParty(leaderId: string, keepWhenAlone: boolean): Party {
    const codes = new Set([...this.parties.values()].map((party) => party.code));
    const party: Party = {
      id: randomUUID(),
      code: generateRoomCode(codes),
      leaderId,
      members: [leaderId],
      keepWhenAlone,
      kicked: new Set(),
    };
    this.parties.set(party.id, party);
    this.partyByUser.set(leaderId, party);
    return party;
  }

  private addMember(party: Party, userId: string): void {
    this.leave(userId);
    party.members.push(userId);
    this.partyByUser.set(userId, party);
    // Joining by code answers any invite to the same party.
    for (const invite of this.invites.values()) {
      if (invite.partyId === party.id && invite.toId === userId) this.invites.delete(invite.id);
    }
  }

  /** An empty party, or a lone member who neither opened it nor has invites pending, is no longer a party. */
  private dissolveIfEmpty(party: Party): void {
    const alone = party.members.length === 1;
    if (party.members.length > 1 || (alone && (party.keepWhenAlone || this.inviteesOf(party.id).length > 0))) return;
    this.parties.delete(party.id);
    for (const member of party.members) this.partyByUser.delete(member);
    for (const invite of this.invites.values()) if (invite.partyId === party.id) this.invites.delete(invite.id);
  }
}
