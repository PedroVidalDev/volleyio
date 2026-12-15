import { DEFAULT_TEAM_SIZE, Team, isTeamSize, type MatchStateView } from '@volleyio/shared';

import { TEAM_SIZE_OPTIONS } from '@/utils/teamSize';

import type { WaitingRoomView } from './types';

export function buildWaitingRoomView(state: MatchStateView, localId: string): WaitingRoomView {
  const teams: WaitingRoomView['teams'] = [[], []];
  state.players.forEach((player, id) => {
    teams[player.team]?.push({ id, name: player.name, isLocal: id === localId, isHost: id === state.hostId });
  });
  return {
    teams,
    localTeam: state.players.get(localId)?.team ?? Team.A,
    isHost: state.hostId === localId,
    teamSize: isTeamSize(state.teamSize) ? state.teamSize : DEFAULT_TEAM_SIZE,
    minTeamSize: Math.max(...teams.map((team) => team.length)),
  };
}

/** Formats too small for the players already in a team are shown but disabled. */
export function formatOptions(minTeamSize: number) {
  return TEAM_SIZE_OPTIONS.map((option) => ({ ...option, disabled: option.value < minTeamSize }));
}
