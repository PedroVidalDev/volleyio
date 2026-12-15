import { Team, type MatchStateView } from '@volleyio/shared';

import type { WaitingRoomView } from './types';

export function buildWaitingRoomView(state: MatchStateView, localId: string): WaitingRoomView {
  const teams: WaitingRoomView['teams'] = [[], []];
  state.players.forEach((player, id) => {
    teams[player.team]?.push({ id, name: player.name, isLocal: id === localId, isHost: id === state.hostId });
  });
  return { teams, localTeam: state.players.get(localId)?.team ?? Team.A, isHost: state.hostId === localId };
}
