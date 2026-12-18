import type { MatchRuntime } from '@/game/runtime/MatchRuntime';

import type { MatchMode, MatchStakes } from '../../types';

export interface HudProps {
  runtime: MatchRuntime;
  /** The tutorial shows its guide instead of the score and the match banners. */
  mode: MatchMode;
  stakes: MatchStakes | undefined;
}
