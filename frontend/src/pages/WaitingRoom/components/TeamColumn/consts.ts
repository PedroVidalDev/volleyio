import { Team } from '@volleyio/shared';

export const TEAM_STYLE: Record<number, { label: string; header: string; avatar: string }> = {
  [Team.A]: { label: 'Time Azul', header: 'bg-team-a', avatar: 'bg-team-a' },
  [Team.B]: { label: 'Time Laranja', header: 'bg-team-b', avatar: 'bg-team-b' },
};
