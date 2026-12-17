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

/** Friendly when a guest searches (alone or in the party): only against other groups with a guest, no PDL. */
export function quickMatchSubtitle(party: PartyView | null, teamSize: TeamSize, friendly: boolean): string {
  const size = party?.members.length ?? 1;
  const kind = friendly ? 'Amistosa' : 'Ranqueada';
  if (size > 1) return `${kind} · sua party (${size}) joga junta · ${teamSizeLabel(teamSize)}`;
  if (friendly) return `Amistosa · ${teamSizeLabel(teamSize)} com outros convidados · sem PDL`;
  return `Ranqueada · ${teamSizeLabel(teamSize)} com jogadores online · vale PDL`;
}

/** "Buscando 4x4 ranqueada…" */
export function searchTitle(teamSize: TeamSize, ranked: boolean): string {
  return `Buscando ${teamSizeLabel(teamSize)} ${ranked ? 'ranqueada' : 'amistosa'}…`;
}

/** 75 → "1:15". */
export function formatWait(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
