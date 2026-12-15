import { useHudStore } from '../runtime/hudStore';
import type { RenderPlayer } from '../runtime/types';
import { PlayerRig } from './PlayerRig';

interface PlayersProps {
  players: ReadonlyMap<string, RenderPlayer>;
}

/** Renders one rig per roster entry. Re-renders only when the roster itself changes. */
export const Players = ({ players }: PlayersProps) => {
  const roster = useHudStore((state) => state.roster);
  return (
    <>
      {roster.map((entry) => {
        const player = players.get(entry.id);
        return player ? <PlayerRig key={entry.id} player={player} team={entry.team} isLocal={entry.isLocal} /> : null;
      })}
    </>
  );
};
