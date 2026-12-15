import { ArrowRight, Users } from 'lucide-react';

import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';
import { teamSizeLabel } from '@/utils/teamSize';

import { ModeButton } from '../ModeButton';
import { usePrivateRoomPanel } from './hooks/usePrivateRoomPanel';
import type { PrivateRoomPanelProps } from './types';

/** Create a private room in the chosen format, or join a friend's room with its code. */
export const PrivateRoomPanel = ({ teamSize }: PrivateRoomPanelProps) => {
  const { code, changeCode, canJoin, codeLength, creating, error, create, join } = usePrivateRoomPanel(teamSize);

  return (
    <>
      <ErrorBanner message={error} />
      <ModeButton
        tone="secondary"
        icon={Users}
        title={creating ? 'Criando sala…' : 'Criar sala privada'}
        subtitle={`${teamSizeLabel(teamSize)} com amigos · vagas livres viram bots`}
        onClick={create}
        disabled={creating}
      />
      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-ink/10" />
        <span className="eyebrow">ou entre com um código</span>
        <span className="h-px flex-1 bg-ink/10" />
      </div>
      <form className="flex gap-2" onSubmit={join}>
        <input
          aria-label="Código da sala"
          placeholder="CÓDIGO"
          value={code}
          maxLength={codeLength}
          onChange={(event) => changeCode(event.target.value)}
          className="min-w-0 flex-1 rounded-xl bg-white px-4 py-2.5 text-center font-display text-xl font-semibold tracking-[0.3em] text-ink uppercase shadow-[inset_0_1px_2px_rgb(42_35_64/0.06)] ring-1 ring-ink/12 transition outline-none placeholder:text-base placeholder:tracking-[0.2em] placeholder:text-ink-muted hover:ring-ink/25 focus:ring-2 focus:ring-team-a"
        />
        <Button type="submit" disabled={!canJoin}>
          Entrar <ArrowRight />
        </Button>
      </form>
    </>
  );
};
