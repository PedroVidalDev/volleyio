import { Check, X } from 'lucide-react';

import { Button } from '@/components/Button';

import { Avatar } from '../../../Avatar';
import type { RequestRowProps } from './types';

export const RequestRow = ({ request, busy, onAccept, onRemove, removeLabel }: RequestRowProps) => (
  <li className="flex items-center gap-2.5 rounded-xl bg-white px-2.5 py-2 ring-1 ring-ink/8">
    <Avatar name={request.user.name} className="h-8 w-8 rounded-lg text-sm" />
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-semibold text-ink">{request.user.name}</span>
      <span className="block text-xs text-ink-muted tabular-nums">#{request.user.friendCode}</span>
    </span>
    {onAccept && (
      <Button
        size="icon-sm"
        onClick={onAccept}
        disabled={busy}
        title="Aceitar"
        aria-label={`Aceitar ${request.user.name}`}
      >
        <Check />
      </Button>
    )}
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={onRemove}
      disabled={busy}
      title={removeLabel}
      aria-label={`${removeLabel}: ${request.user.name}`}
    >
      <X />
    </Button>
  </li>
);
