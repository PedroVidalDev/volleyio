import { RankTier, rankFromPoints } from '@volleyio/shared';
import { useId } from 'react';

import {
  CROWN_PATH,
  DIVISION_NUMERAL,
  MIRROR_X,
  NUMERAL_FONT,
  RIVETS,
  SHIELD_GLOSS_PATH,
  SHIELD_INNER_PATH,
  SHIELD_PATH,
  TIER_PALETTE,
  WING_PATH,
} from './consts';
import type { RankBadgeProps } from './types';

/** Ranked shield: Iron is a riveted plate, Silver grows wings and Gold a crown; the numeral is the division. */
export const RankBadge = ({ points, className = 'h-10 w-10' }: RankBadgeProps) => {
  // Gradient ids are document-wide: one per badge, without the characters useId adds.
  const fillId = `rank-${useId().replace(/[^\w-]/g, '')}`;
  const rank = rankFromPoints(points);
  const palette = TIER_PALETTE[rank.tier];
  const fill = `url(#${fillId})`;

  return (
    <svg viewBox="0 0 80 80" aria-hidden="true" className={`shrink-0 overflow-visible ${className}`}>
      <defs>
        <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={palette.light} />
          <stop offset="0.55" stopColor={palette.mid} />
          <stop offset="1" stopColor={palette.dark} />
        </linearGradient>
      </defs>
      <g fill={fill} stroke={palette.rim} strokeWidth={2.5} strokeLinejoin="round">
        {rank.tier !== RankTier.Iron && (
          <>
            <path d={WING_PATH} />
            <path d={WING_PATH} transform={MIRROR_X} />
          </>
        )}
        {rank.tier === RankTier.Gold && <path d={CROWN_PATH} />}
        <path d={SHIELD_PATH} strokeWidth={3} />
      </g>
      <path d={SHIELD_GLOSS_PATH} fill="white" opacity={0.25} />
      <path d={SHIELD_INNER_PATH} fill="none" stroke="white" strokeOpacity={0.5} strokeWidth={1.5} />
      {rank.tier === RankTier.Iron &&
        RIVETS.map(([cx, cy]) => <circle key={`${cx}:${cy}`} cx={cx} cy={cy} r={1.8} fill={palette.rim} />)}
      {/* Serif numerals read as Roman numerals; the rounded display font turned them into pills. */}
      <text
        x="40"
        y="52"
        textAnchor="middle"
        fontFamily={NUMERAL_FONT}
        fontSize="24"
        fontWeight="700"
        letterSpacing="0.5"
        fill="white"
        stroke={palette.rim}
        strokeWidth="2.5"
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        {DIVISION_NUMERAL[rank.division - 1]}
      </text>
    </svg>
  );
};
