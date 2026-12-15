import { Button } from '@/components/Button';
import { useHudStore } from '@/game/runtime/hudStore';

import { TEAM_TEXT_CLASS } from '../../consts';
import { teamName } from '../../helpers';
import type { MatchOverOverlayProps } from './types';

export const MatchOverOverlay = ({ canPlayAgain, onPlayAgain, onExit }: MatchOverOverlayProps) => {
  const match = useHudStore((state) => state.match);
  const won = match.winnerTeam === match.localTeam;

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-sky/45">
      <div className="cartoon-panel flex w-full max-w-sm flex-col items-center gap-4 p-8 text-center">
        <p className="text-5xl">{won ? '🏆' : '😤'}</p>
        <h2 className="cartoon-title text-5xl">{won ? 'Vitória!' : 'Derrota'}</h2>
        <p className={`cartoon-title text-xl ${TEAM_TEXT_CLASS[match.winnerTeam] ?? ''}`}>
          Vencedor: {teamName(match.winnerTeam, match.localTeam)}
        </p>
        <p className="cartoon-title text-4xl tabular-nums">
          <span className="text-team-a">{match.scoreA}</span> <span className="text-white">x</span>{' '}
          <span className="text-team-b">{match.scoreB}</span>
        </p>
        {canPlayAgain ? (
          <Button className="w-full py-4" onClick={onPlayAgain}>
            Jogar novamente
          </Button>
        ) : (
          <p className="animate-pulse font-bold text-ink/70">Aguardando o host iniciar outra partida…</p>
        )}
        <Button variant="ghost" className="w-full" onClick={onExit}>
          Voltar ao lobby
        </Button>
      </div>
    </div>
  );
};
