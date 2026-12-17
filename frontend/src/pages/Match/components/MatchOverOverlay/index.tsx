import { ArrowLeft, Flag, Handshake, LoaderCircle, RefreshCcw, Trophy } from 'lucide-react';

import { Button } from '@/components/Button';
import { useHudStore } from '@/game/runtime/hudStore';

import { TEAM_TEXT_CLASS } from '../../consts';
import { teamName } from '../../helpers';
import { RankResultPanel } from './components/RankResultPanel';
import type { MatchOverOverlayProps } from './types';

export const MatchOverOverlay = ({ rematch, stakes, onPlayAgain, onExit }: MatchOverOverlayProps) => {
  const match = useHudStore((state) => state.match);
  const rankResult = useHudStore((state) => state.rankResult);
  const won = match.winnerTeam === match.localTeam;
  const ranked = stakes === 'ranked';

  return (
    <div className="absolute inset-0 flex animate-fade items-center justify-center bg-ink/35 p-6 backdrop-blur-[3px]">
      <div
        className={`card-panel flex w-full animate-pop flex-col items-center gap-5 p-8 text-center ${ranked ? 'max-w-md' : 'max-w-sm'}`}
      >
        <span
          className={`flex h-20 w-20 items-center justify-center rounded-3xl ${
            won
              ? 'animate-float bg-linear-to-b from-accent-light to-accent text-ink shadow-[0_6px_0_var(--color-accent-deep)]'
              : 'bg-ink/8 text-ink-muted'
          }`}
        >
          {won ? <Trophy className="h-10 w-10" /> : <Flag className="h-10 w-10" />}
        </span>
        <div>
          <h2 className="font-display text-5xl font-bold text-ink">{won ? 'Vitória!' : 'Derrota'}</h2>
          <p className={`mt-1 text-sm font-semibold ${TEAM_TEXT_CLASS[match.winnerTeam] ?? 'text-ink-muted'}`}>
            Vencedor: {teamName(match.winnerTeam, match.localTeam)}
          </p>
        </div>
        <p className="flex items-center gap-4 rounded-2xl bg-ink/5 px-7 py-3 font-display text-5xl font-bold tabular-nums">
          <span className="text-team-a">{match.scoreA}</span>
          <span className="text-2xl text-ink-muted">×</span>
          <span className="text-team-b">{match.scoreB}</span>
        </p>
        {ranked &&
          (rankResult ? (
            <RankResultPanel result={rankResult} />
          ) : (
            <p className="flex items-center gap-2 text-sm font-medium text-ink-muted">
              <LoaderCircle className="h-4 w-4 animate-spin" /> Calculando seu PDL…
            </p>
          ))}
        {stakes === 'friendly' && (
          <p className="flex gap-2 rounded-2xl bg-ink/5 px-4 py-2.5 text-left text-sm leading-snug font-medium text-ink">
            <Handshake className="mt-0.5 h-4 w-4 shrink-0 text-team-a-deep" />
            Partida amistosa: com convidados em quadra, ninguém ganhou nem perdeu PDL.
          </p>
        )}
        {rematch === 'available' && (
          <Button size="lg" className="w-full" onClick={onPlayAgain}>
            <RefreshCcw /> Jogar novamente
          </Button>
        )}
        {rematch === 'waitHost' && (
          <p className="flex items-center gap-2 text-sm font-medium text-ink-muted">
            <LoaderCircle className="h-4 w-4 animate-spin" /> Aguardando o host iniciar outra partida…
          </p>
        )}
        <Button
          variant={rematch === 'none' ? 'primary' : 'ghost'}
          size={rematch === 'none' ? 'lg' : 'md'}
          className="w-full"
          onClick={onExit}
        >
          <ArrowLeft /> Voltar ao lobby
        </Button>
      </div>
    </div>
  );
};
