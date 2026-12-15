import { Team } from '@volleyio/shared';

export const TEAM_STYLE: Record<number, { label: string; header: string; avatar: string }> = {
  [Team.A]: { label: 'Time Azul', header: 'bg-linear-to-r from-team-a to-[#5b6cff]', avatar: 'bg-team-a' },
  [Team.B]: { label: 'Time Laranja', header: 'bg-linear-to-r from-team-b to-[#ff5f6d]', avatar: 'bg-team-b' },
};
