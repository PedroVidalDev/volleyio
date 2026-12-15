import { MAX_TOUCHES, Team } from '@volleyio/shared';

export const SCORE_TEAMS: ReadonlyArray<Team> = [Team.A, Team.B];

export const TOUCH_SLOTS: ReadonlyArray<number> = Array.from({ length: MAX_TOUCHES }, (_, i) => i + 1);

export const TEAM_BG_CLASS: Record<number, string> = {
  [Team.A]: 'bg-team-a',
  [Team.B]: 'bg-team-b',
};
