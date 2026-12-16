import { Team } from '@volleyio/shared';
import { Check, Copy, Crown, LoaderCircle, Play, Users } from 'lucide-react';

import { Button } from '@/components/Button';
import { ErrorBanner } from '@/components/ErrorBanner';
import { SegmentedControl } from '@/components/SegmentedControl';

import { StepHeader } from '../StepHeader';
import { TeamColumn } from './components/TeamColumn';
import { ROOM_ICON_CLASS } from './consts';
import { formatOptions } from './helpers';
import { useRoomPanel } from './hooks/useRoomPanel';
import type { RoomPanelProps } from './types';

/** Private room step of the lobby card: code to share, format, team slots and the host's start button. */
export const RoomPanel = ({ code, onBack }: RoomPanelProps) => {
  const { view, error, copied, copyCode, switchTeam, start, setTeamSize } = useRoomPanel(code);

  return (
    <>
      <StepHeader
        icon={Users}
        iconClassName={ROOM_ICON_CLASS}
        title="Sala privada"
        subtitle="Mande o código para seus amigos entrarem pelo lobby."
        onBack={onBack}
      />
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-mist py-2.5 pr-3 pl-4">
        <div>
          <p className="eyebrow">Código da sala</p>
          <p className="font-display text-3xl font-bold tracking-[0.18em] text-ink tabular-nums">{code}</p>
        </div>
        <Button variant="secondary" size="sm" onClick={copyCode}>
          {copied ? <Check className="text-emerald-600" /> : <Copy />}
          {copied ? 'Copiado!' : 'Copiar'}
        </Button>
      </div>

      {error ? (
        <ErrorBanner message={error} />
      ) : !view ? (
        <p className="flex items-center justify-center gap-3 py-6 font-display text-lg font-semibold text-ink-muted">
          <LoaderCircle className="h-5 w-5 animate-spin" /> Entrando na sala…
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <span className="eyebrow">{view.isHost ? 'Formato' : 'Formato · só o host muda'}</span>
            <SegmentedControl
              label="Formato da partida"
              options={formatOptions(view.minTeamSize)}
              value={view.teamSize}
              onChange={setTeamSize}
              disabled={!view.isHost}
              className="w-56"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[Team.A, Team.B].map((team) => (
              <TeamColumn
                key={team}
                team={team}
                seats={view.teams[team]}
                teamSize={view.teamSize}
                canJoin={view.localTeam !== team}
                onJoin={switchTeam}
              />
            ))}
          </div>
          {view.isHost ? (
            <>
              <Button size="lg" onClick={start}>
                <Play className="fill-current" /> Iniciar partida
              </Button>
              <p className="-mt-1 flex items-center justify-center gap-1.5 text-sm text-ink-muted">
                <Crown className="h-4 w-4 text-accent-deep" /> Você é o host · vagas livres viram bots
              </p>
            </>
          ) : (
            <p className="flex items-center justify-center gap-2 rounded-2xl bg-mist py-3.5 text-sm font-semibold text-ink">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Aguardando o host iniciar a partida…
            </p>
          )}
        </>
      )}
    </>
  );
};
