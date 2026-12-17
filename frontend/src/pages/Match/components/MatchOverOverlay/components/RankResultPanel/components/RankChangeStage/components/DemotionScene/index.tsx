import { RankBadge } from '@/components/RankBadge';
import { rankLabel } from '@/utils/rank';

import type { RankSceneProps } from '../../types';
import { ASH, CRACKS } from './consts';

/**
 * The screen goes dark and ash drifts down; the old badge shakes, loses its colour, cracks and falls
 * away, and the new one surfaces, dim, under a slow "Rebaixado".
 */
export const DemotionScene = ({ from, to }: RankSceneProps) => (
  <span className="absolute inset-0 flex flex-col items-center justify-center bg-black motion-safe:animate-[fade_1.4s_ease-out_both]">
    <span
      aria-hidden="true"
      className="absolute inset-0 bg-[radial-gradient(circle_at_50%_42%,rgb(110_20_20/0.35)_0%,transparent_45%,rgb(0_0_0/0.9)_100%)]"
    />
    {ASH.map((flake) => (
      <span
        key={flake.left}
        aria-hidden="true"
        className="absolute -top-4 rounded-full bg-stone-400/50 motion-safe:animate-ash motion-reduce:hidden"
        style={{
          left: `${flake.left}%`,
          width: flake.size,
          height: flake.size,
          animationDelay: `${flake.delay}s`,
          animationDuration: `${flake.duration}s`,
        }}
      />
    ))}
    <span className="relative size-52">
      <span className="absolute inset-0 motion-safe:animate-rank-fall motion-reduce:hidden">
        <span className="block size-full motion-safe:animate-rank-shake">
          <span className="block size-full motion-safe:animate-rank-drain">
            <RankBadge points={from} className="size-full" />
          </span>
          <svg viewBox="0 0 80 80" aria-hidden="true" className="absolute inset-0 size-full">
            {CRACKS.map((crack) => (
              <path
                key={crack.d}
                d={crack.d}
                pathLength={1}
                strokeDasharray="1"
                fill="none"
                stroke="#1c1917"
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="motion-safe:animate-rank-crack"
                style={{ animationDelay: `${crack.delay}s` }}
              />
            ))}
          </svg>
        </span>
      </span>
      <span className="absolute inset-0 [filter:grayscale(0.7)_brightness(0.6)] motion-safe:animate-rank-emerge">
        <RankBadge points={to} className="size-full" />
      </span>
    </span>
    <span className="relative mt-8 font-display text-5xl font-bold tracking-[0.3em] text-red-600 [text-shadow:0_0_24px_rgb(127_29_29/0.9)] motion-safe:animate-rank-sink">
      REBAIXADO
    </span>
    <span className="relative mt-3 font-display text-xl font-medium text-stone-400 motion-safe:animate-rank-sink motion-safe:[animation-delay:2.9s]">
      {rankLabel(to)}
    </span>
  </span>
);
