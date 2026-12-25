import { useStore, type StoreApi } from 'zustand';

import type { RenderPlayer, RosterEntry } from '../runtime/types';
import { NameTag } from './NameTag';

interface NameTagsProps {
  players: ReadonlyMap<string, RenderPlayer>;
  roster: StoreApi<RosterEntry[]>;
}

/** Names of everyone on court except the local player. Re-renders only when the roster changes. */
export const NameTags = ({ players, roster }: NameTagsProps) => {
  const entries = useStore(roster);
  return (
    <>
      {entries.map((entry) => {
        const player = players.get(entry.id);
        return player && !entry.isLocal ? <NameTag key={entry.id} player={player} name={entry.name} /> : null;
      })}
    </>
  );
};
