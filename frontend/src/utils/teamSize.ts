import { TEAM_SIZES } from '@volleyio/shared';

/** "3x3" style label for a team size. */
export function teamSizeLabel(size: number): string {
  return `${size}x${size}`;
}

export const TEAM_SIZE_OPTIONS = TEAM_SIZES.map((size) => ({ value: size, label: teamSizeLabel(size) }));
