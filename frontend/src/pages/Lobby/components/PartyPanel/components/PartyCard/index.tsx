import { MAX_PARTY_SIZE } from '@volleyio/shared';
import { Clock, Crown, Handshake, LogOut, UserX } from 'lucide-react';

import { Button } from '@/components/Button';

import { partyHasGuest } from '../../../../helpers';
import { Avatar } from '../../../Avatar';
import { PartyCode } from './components/PartyCode';
import { partyHint } from './helpers';
import type { PartyCardProps } from './types';

/** Party members (leader first), its code, pending invites and the leave/kick actions. */
export const PartyCard = ({ party, userId, onKick, onLeave }: PartyCardProps) => {
  const isLeader = party.leaderId === userId;
  const withGuest = partyHasGuest(party);

  return (
    <section className="flex flex-col gap-2 rounded-2xl bg-linear-to-br from-team-a-deep to-[#4f46e5] p-3 text-white shadow-lg">
      <header className="flex items-center justify-between gap-2 px-1">
        <span className="font-display text-lg font-semibold">Sua party</span>
        <span className="flex items-center gap-2">
          <PartyCode code={party.code} />
          <span className="text-sm font-semibold text-white/80 tabular-nums">
            {party.members.length}/{MAX_PARTY_SIZE}
          </span>
        </span>
      </header>
      <ul className="flex flex-col gap-1">
        {party.members.map((member) => (
          <li key={member.id} className="flex items-center gap-2.5 rounded-xl bg-white/12 px-2 py-1.5">
            <Avatar name={member.name} className="h-8 w-8 rounded-lg text-sm ring-2 ring-white/40" />
            <span className="min-w-0 flex-1 truncate text-sm font-semibold">
              {member.name}
              {member.id === userId && <span className="font-medium text-white/75"> (você)</span>}
            </span>
            {member.guest && (
              <span className="rounded-full bg-white/20 px-2 py-0.5 text-[0.65rem] font-semibold tracking-wide uppercase">
                Convidado
              </span>
            )}
            {member.id === party.leaderId && <Crown className="h-4 w-4 text-accent" aria-label="Líder" />}
            {isLeader && member.id !== userId && (
              <button
                type="button"
                onClick={() => onKick(member.id)}
                title="Remover da party"
                aria-label={`Remover ${member.name} da party`}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-white/80 transition hover:bg-white/15 hover:text-white"
              >
                <UserX className="h-4 w-4" />
              </button>
            )}
          </li>
        ))}
        {party.invited.map((invited) => (
          <li
            key={invited.id}
            className="flex items-center gap-2.5 rounded-xl border border-dashed border-white/35 px-2 py-1.5"
          >
            <Clock className="ml-2 h-4 w-4 text-white/75" />
            <span className="min-w-0 flex-1 truncate text-sm text-white/85">{invited.name} · aguardando…</span>
          </li>
        ))}
      </ul>
      {withGuest && (
        <p className="flex gap-2 rounded-xl bg-white px-2.5 py-2 text-xs leading-snug font-medium text-ink">
          <Handshake className="h-4 w-4 shrink-0 text-team-a-deep" />
          Party com convidado: a partida rápida é amistosa e ninguém ganha nem perde PDL.
        </p>
      )}
      <p className="px-1 text-xs leading-snug text-white/80">{partyHint(isLeader, withGuest)}</p>
      <Button variant="secondary" size="sm" onClick={onLeave} className="self-end">
        <LogOut /> Sair da party
      </Button>
    </section>
  );
};
