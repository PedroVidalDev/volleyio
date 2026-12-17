import { Send, UserMinus } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/Button';
import { RankBadge } from '@/components/RankBadge';
import { rankLabel } from '@/utils/rank';

import { Avatar } from '../../../Avatar';
import { PARTY_STATE_LABEL } from './consts';
import type { FriendRowProps } from './types';

/** A friend with their online dot and rank, a party invite button and a two-step remove. */
export const FriendRow = ({ friend, online, partyState, busy, onInvite, onRemove }: FriendRowProps) => {
  const [confirming, setConfirming] = useState(false);
  const label = PARTY_STATE_LABEL[partyState];

  return (
    <li className="group flex items-center gap-2.5 rounded-xl px-2.5 py-2 transition hover:bg-white">
      <span className="relative">
        <Avatar name={friend.name} className={`h-9 w-9 rounded-xl text-base ${online ? '' : 'opacity-60 grayscale'}`} />
        <span
          title={online ? 'Online' : 'Offline'}
          className={`absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full ring-2 ring-white ${online ? 'bg-emerald-500' : 'bg-ink/30'}`}
        />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink">{friend.name}</span>
        {/* The row is narrow: the rank takes the second line, the avatar's dot tells online from offline. */}
        <span className="flex items-center gap-1 text-xs font-semibold text-ink-muted">
          <RankBadge points={friend.rankPoints} className="h-4.5 w-4.5" />
          <span className="truncate">{rankLabel(friend.rankPoints)}</span>
          <span className="sr-only">· {online ? 'Online' : 'Offline'}</span>
        </span>
      </span>
      {confirming ? (
        <>
          <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
            Não
          </Button>
          <Button variant="danger" size="sm" onClick={onRemove} disabled={busy}>
            Remover
          </Button>
        </>
      ) : (
        <>
          {label && (
            <span className="rounded-full bg-ink/6 px-2 py-0.5 text-xs font-semibold text-ink-muted">{label}</span>
          )}
          {partyState === 'invitable' && (
            <Button size="sm" onClick={onInvite} title="Convidar para a party">
              <Send /> Convidar
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setConfirming(true)}
            title="Remover amigo"
            aria-label={`Remover ${friend.name}`}
            className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          >
            <UserMinus />
          </Button>
        </>
      )}
    </li>
  );
};
