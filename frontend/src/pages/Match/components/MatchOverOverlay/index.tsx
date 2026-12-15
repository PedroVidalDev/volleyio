import { Button } from '@/components/Button';
import { useHudStore } from '@/game/runtime/hudStore';

import { TEAM_TEXT_CLASS } from '../../consts';
import { teamName } from '../../helpers';
import type { MatchOverOverlayProps } from './types';

export const MatchOverOverlay = ({ onPlayAgain, onExit }: MatchOverOverlayProps) => {
  const match = useHudStore((state) => state.match);
  const won = match.winnerTeam === match.localTeam;

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm">
      <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl bg-slate-900/90 p-8 text-center ring-1 ring-white/10">
        <p className="text-5xl">{won ? '🏆' : '😤'}</p>
        <h2 className="text-4xl font-black">{won ? 'Vitória!' : 'Derrota'}</h2>
        <p className={`text-lg font-semibold ${TEAM_TEXT_CLASS[match.winnerTeam] ?? ''}`}>
          Vencedor: {teamName(match.winnerTeam, match.localTeam)}
        </p>
        <p className="text-3xl font-black tabular-nums">
          <span className="text-team-a">{match.scoreA}</span> <span className="text-white/40">x</span>{' '}
          <span className="text-team-b">{match.scoreB}</span>
        </p>
        <Button className="w-full py-4" onClick={onPlayAgain}>
          Jogar novamente
        </Button>
        <Button variant="ghost" className="w-full" onClick={onExit}>
          Voltar ao lobby
        </Button>
      </div>
    </div>
  );
};
