import { rankFromPoints } from '@volleyio/shared';
import { createPortal } from 'react-dom';

import { rankLabel } from '@/utils/rank';

import { DemotionScene } from './components/DemotionScene';
import { PromotionScene } from './components/PromotionScene';
import type { RankChangeStageProps } from './types';

/** Full-screen moment of a division change: triumphant when promoted, grim when demoted. Any click closes it. */
export const RankChangeStage = ({ from, to, onClose }: RankChangeStageProps) => {
  const promoted = rankFromPoints(to).index > rankFromPoints(from).index;

  // On <body>: inside the match-over card, its pop animation (a transform) would trap a fixed overlay.
  return createPortal(
    <button
      type="button"
      autoFocus
      onClick={onClose}
      aria-label={`${promoted ? 'Promovido' : 'Rebaixado'} para ${rankLabel(to)}. Continuar`}
      className="fixed inset-0 z-50 block cursor-pointer overflow-hidden text-center select-none"
    >
      {promoted ? <PromotionScene from={from} to={to} /> : <DemotionScene from={from} to={to} />}
      <span className="absolute inset-x-0 bottom-10 text-sm font-medium text-white/70 motion-safe:animate-[fade_0.6s_ease-out_2.4s_both]">
        Clique para continuar
      </span>
    </button>,
    document.body,
  );
};
