export interface RankBadgeProps {
  /** Total rank points: the badge shows their tier and division. */
  points: number;
  /** Size (and any extra) classes. */
  className?: string;
}

export interface TierPalette {
  light: string;
  mid: string;
  dark: string;
  /** Outline and the numeral's stroke. */
  rim: string;
}
