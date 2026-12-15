import type { PartyView, TeamSize } from '@volleyio/shared';

import type { SocialStatus } from '@/colyseus/socialStore';
import { teamSizeLabel } from '@/utils/teamSize';

/** Why the quick match cannot be searched right now, or '' when it can. */
export function quickMatchBlocker(
  status: SocialStatus,
  party: PartyView | null,
  userId: string,
  teamSize: TeamSize,
): string {
  if (status === 'replaced') return 'O VolleyIO está aberto em outra aba';
  if (status !== 'online') return 'Conectando ao servidor…';
  if (party && party.leaderId !== userId) return 'O líder da party escolhe a partida';
  const size = party?.members.length ?? 1;
  if (size > teamSize) return `Sua party tem ${size} jogadores: escolha ${teamSizeLabel(size)} ou maior`;
  return '';
}

export function quickMatchSubtitle(party: PartyView | null, teamSize: TeamSize): string {
  const size = party?.members.length ?? 1;
  if (size > 1) return `Sua party (${size}) joga junta · ${teamSizeLabel(teamSize)} contra jogadores online`;
  return `${teamSizeLabel(teamSize)} com jogadores online · vagas livres viram bots`;
}

/** 75 → "1:15". */
export function formatWait(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
