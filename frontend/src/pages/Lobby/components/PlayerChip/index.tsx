import { Pencil, UserRound } from 'lucide-react';

import { Avatar } from '../Avatar';
import type { PlayerChipProps } from './types';

/** Who is playing, in the lobby header: opens the profile of an account, marks a guest as such. */
export const PlayerChip = ({ name, guest, onEditProfile }: PlayerChipProps) => {
  if (guest) {
    return (
      <div className="card-panel flex items-center gap-3 rounded-2xl py-1.5 pr-4 pl-1.5">
        <Avatar name={name} />
        <span className="leading-tight">
          <span className="block font-display font-semibold text-ink">{name}</span>
          <span className="flex items-center gap-1 text-xs text-ink-muted">
            <UserRound className="h-3 w-3" /> Convidado · sem conta
          </span>
        </span>
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onEditProfile}
      className="card-panel group flex cursor-pointer items-center gap-3 rounded-2xl py-1.5 pr-4 pl-1.5 transition hover:-translate-y-0.5"
      title="Editar perfil"
    >
      <Avatar name={name} />
      <span className="text-left leading-tight">
        <span className="block font-display font-semibold text-ink">{name}</span>
        <span className="flex items-center gap-1 text-xs text-ink-muted group-hover:text-ink">
          <Pencil className="h-3 w-3" /> Editar perfil
        </span>
      </span>
    </button>
  );
};
