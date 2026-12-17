import { useStore, type StoreApi } from 'zustand';

import type { Celebration, RenderPlayer, RosterEntry } from '../runtime/types';
import { PlayerRig } from './PlayerRig';

interface PlayersProps {
  players: ReadonlyMap<string, RenderPlayer>;
  roster: StoreApi<RosterEntry[]>;
  celebration: Celebration;
}

/** Renders one rig per roster entry. Re-renders only when the roster itself changes. */
export const Players = ({ players, roster, celebration }: PlayersProps) => {
  const entries = useStore(roster);
  return (
    <>
      {entries.map((entry) => {
        const player = players.get(entry.id);
        return player ? (
          <PlayerRig
            key={entry.id}
            player={player}
            team={entry.team}
            isLocal={entry.isLocal}
            celebration={celebration}
          />
        ) : null;
      })}
    </>
  );
};
