import { randomUUID } from 'node:crypto';

import { MAX_PARTY_SIZE } from '@volleyio/shared';

/** Unanswered invites expire after this long. */
export const INVITE_TTL_MS = 60_000;

export interface Party {
  readonly id: string;
  leaderId: string;
  readonly members: string[];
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
 * A party exists while it has two members, or one leader with invites still pending.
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

  /** The inviter becomes leader of a new party on their first invite. */
  invite(fromId: string, toId: string, now: number): PartyInvite {
    if (fromId === toId) throw new PartyError('Você não pode convidar a si mesmo.');
    const current = this.partyByUser.get(fromId);
    if (current && current.leaderId !== fromId) throw new PartyError('Só o líder da party pode convidar.');
    if (current?.members.includes(toId)) throw new PartyError('Esse amigo já está na sua party.');
    const pending = current ? this.inviteesOf(current.id) : [];
    if (pending.includes(toId)) throw new PartyError('Convite já enviado. Aguarde a resposta.');
    if ((current?.members.length ?? 1) + pending.length >= MAX_PARTY_SIZE) throw new PartyError('A party está cheia.');

    const party = current ?? this.createParty(fromId);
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
      if (this.partyByUser.get(userId) !== party) {
        this.leave(userId);
        party.members.push(userId);
        this.partyByUser.set(userId, party);
      }
      return invite;
    } finally {
      if (party) this.dissolveIfEmpty(party);
    }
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

  private createParty(leaderId: string): Party {
    const party: Party = { id: randomUUID(), leaderId, members: [leaderId] };
    this.parties.set(party.id, party);
    this.partyByUser.set(leaderId, party);
    return party;
  }

  /** A lone member without pending invites is no longer a party. */
  private dissolveIfEmpty(party: Party): void {
    if (party.members.length > 1 || this.inviteesOf(party.id).length > 0) return;
    this.parties.delete(party.id);
    for (const member of party.members) this.partyByUser.delete(member);
    for (const invite of this.invites.values()) if (invite.partyId === party.id) this.invites.delete(invite.id);
  }
}
