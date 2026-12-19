import { MatchPhase, ServeState, isTeamSize, type TeamSize } from '@volleyio/shared';

import type { MatchHudState } from '@/game/runtime/hudStore';

import { POINT_REASON_LABEL, TEAM_LABEL } from './consts';
import type { BannerMessage, MatchMode, MatchStakes, RematchMode } from './types';

export function teamName(team: number, localTeam: number): string {
  const label = TEAM_LABEL[team] ?? '?';
  return team === localTeam ? `${label} (seu time)` : label;
}

/** Central banner text for the current moment of the match, or null when nothing should show. */
export function getBannerMessage(match: MatchHudState): BannerMessage | null {
  switch (match.phase) {
    case MatchPhase.Waiting:
      // Only quick matches show this for long: they wait for every player found to join.
      return { title: 'Prepare-se!', subtitle: 'Esperando todos os jogadores entrarem…' };
    case MatchPhase.PreServe:
      if (match.localIsServer) {
        return { title: 'Seu saque!', subtitle: 'Mire no campo adversário e clique para lançar a bola' };
      }
      return { title: `Saque do ${teamName(match.servingTeam, match.localTeam)}`, team: match.servingTeam };
    case MatchPhase.Rally:
      if (match.localIsServer && match.localServeState === ServeState.Tossed) {
        return {
          title: 'Clique para sacar!',
          subtitle:
            'Bata com a bola na cintura (por baixo) ou pule e bata no alto (viagem). Cedo ela sai longa; tarde, cai curta',
        };
      }
      return null;
    case MatchPhase.PointScored:
      return {
        title: `Ponto do ${teamName(match.lastPointTeam, match.localTeam)}`,
        subtitle: POINT_REASON_LABEL[match.pointReason],
        team: match.lastPointTeam,
        tone: match.lastPointTeam === match.localTeam ? 'won' : 'lost',
      };
    default:
      return null;
  }
}

/** Team size from the training URL (?size=3), or undefined when missing or invalid. */
export function parseTeamSize(raw: string | null): TeamSize | undefined {
  const size = Number(raw);
  return isTeamSize(size) ? size : undefined;
}

/** Training and tutorial rooms are created by the match page, just for the player, and left with it. */
export function isOwnRoom(mode: MatchMode): boolean {
  return mode === 'training' || mode === 'tutorial';
}

export function rematchMode(mode: MatchMode, isHost: boolean): RematchMode {
  if (mode === 'training' || (mode === 'private' && isHost)) return 'available';
  return mode === 'private' ? 'waitHost' : 'none';
}

/** Quick matches are ranked unless a guest plays them; undefined until the room says which. */
export function matchStakes(mode: MatchMode, ranked: boolean | null): MatchStakes | undefined {
  if (mode !== 'public') return 'none';
  if (ranked === null) return undefined;
  return ranked ? 'ranked' : 'friendly';
}
