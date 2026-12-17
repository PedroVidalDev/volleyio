import { RankBadge } from '@/components/RankBadge';
import { rankLabel } from '@/utils/rank';

import type { RankSceneProps } from '../../types';
import { SPARKLES } from './consts';

/** Golden rays turn behind the old badge; it bursts and the new one lands, glowing, under "Promovido!". */
export const PromotionScene = ({ from, to }: RankSceneProps) => (
  <span className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_42%,#4b3a9a_0%,#1b1440_55%,#0d0a22_100%)] motion-safe:animate-fade">
    {/* Light rays fading out from the middle: gold over the indigo turned muddy, so the warmth is a glow instead. */}
    <span
      aria-hidden="true"
      className="absolute top-[42%] left-1/2 size-[180vmax] -translate-1/2 bg-[repeating-conic-gradient(rgb(255_255_255/0.12)_0deg_7deg,transparent_7deg_20deg)] [mask-image:radial-gradient(circle,black_0%,rgb(0_0_0/0.5)_12%,transparent_32%)] motion-safe:animate-rank-rays"
    />
    <span
      aria-hidden="true"
      className="absolute top-[42%] left-1/2 size-[75vmin] -translate-1/2 rounded-full bg-[radial-gradient(circle,rgb(255_200_60/0.55)_0%,rgb(255_170_40/0.18)_40%,transparent_70%)]"
    />
    {SPARKLES.map((sparkle) => (
      <span
        key={`${sparkle.left}:${sparkle.top}`}
        aria-hidden="true"
        className="absolute size-2 rounded-full bg-accent-light shadow-[0_0_12px_var(--color-accent)] motion-safe:animate-sparkle motion-reduce:hidden"
        style={{ left: `${sparkle.left}%`, top: `${sparkle.top}%`, animationDelay: `${sparkle.delay}s` }}
      />
    ))}
    <span className="relative size-52">
      <span className="absolute inset-0 motion-safe:animate-rank-burst motion-reduce:hidden">
        <RankBadge points={from} className="size-full" />
      </span>
      <span className="absolute inset-0 drop-shadow-[0_0_28px_rgb(255_210_31/0.85)] motion-safe:animate-rank-rise">
        <RankBadge points={to} className="size-full" />
      </span>
    </span>
    <span className="relative mt-6 font-display text-6xl font-bold text-accent drop-shadow-[0_4px_0_rgb(0_0_0/0.35)] motion-safe:animate-cheer motion-safe:[animation-delay:1s]">
      Promovido!
    </span>
    <span className="relative mt-2 font-display text-2xl font-semibold text-white motion-safe:animate-rise motion-safe:[animation-delay:1.3s]">
      {rankLabel(to)}
    </span>
  </span>
);
