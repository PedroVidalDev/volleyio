import { PDL_PER_DIVISION } from '@volleyio/shared';

import { FILL_CLASS, FILL_EASING } from './consts';
import type { RankBarProps } from './types';

/** The division's 100 PDL bar, filled with the tier's colour. */
export const RankBar = ({ pdl, tier, durationMs = 0, className = 'h-2' }: RankBarProps) => (
  <span
    role="progressbar"
    aria-label="PDL na divisão"
    aria-valuemin={0}
    aria-valuemax={PDL_PER_DIVISION}
    aria-valuenow={Math.round(pdl)}
    className={`block overflow-hidden rounded-full bg-ink/12 ${className}`}
  >
    <span
      className={`block h-full rounded-full bg-linear-to-r ${FILL_CLASS[tier]}`}
      style={{
        width: `${(pdl / PDL_PER_DIVISION) * 100}%`,
        transition: `width ${durationMs}ms ${FILL_EASING}`,
      }}
    />
  </span>
);
