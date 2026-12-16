import { UserPlus } from 'lucide-react';

import { Button } from '@/components/Button';

import { useAddFriendForm } from './hooks/useAddFriendForm';
import type { AddFriendFormProps } from './types';

/** Sends a friend request to the player with this 6-digit code. */
export const AddFriendForm = ({ onAdded }: AddFriendFormProps) => {
  const { code, changeCode, canSubmit, codeLength, message, error, submit } = useAddFriendForm(onAdded);

  return (
    <form className="flex flex-col gap-1.5" onSubmit={submit}>
      <div className="flex gap-2">
        <input
          aria-label="Código de amigo"
          placeholder="Código do amigo"
          inputMode="numeric"
          value={code}
          maxLength={codeLength}
          onChange={(event) => changeCode(event.target.value)}
          className="min-w-0 flex-1 rounded-xl bg-mist px-3.5 py-2 font-display text-lg font-semibold tracking-[0.2em] text-ink tabular-nums ring-1 ring-ink/20 transition outline-none placeholder:font-sans placeholder:text-sm placeholder:font-medium placeholder:tracking-normal placeholder:text-ink-muted hover:ring-ink/35 focus:bg-white focus:ring-2 focus:ring-team-a"
        />
        <Button type="submit" size="sm" disabled={!canSubmit}>
          <UserPlus /> Adicionar
        </Button>
      </div>
      {message && <p className="px-1 text-sm font-semibold text-emerald-700">{message}</p>}
      {error && (
        <p role="alert" className="px-1 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
    </form>
  );
};
