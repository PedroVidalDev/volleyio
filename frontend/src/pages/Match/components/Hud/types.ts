import type { MatchRuntime } from '@/game/runtime/MatchRuntime';

import type { MatchStakes } from '../../types';

export interface HudProps {
  runtime: MatchRuntime;
  stakes: MatchStakes | undefined;
}
