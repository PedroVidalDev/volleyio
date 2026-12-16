import { Team } from '@volleyio/shared';

export const TEAM_STYLE: Record<number, { label: string; header: string; avatar: string }> = {
  [Team.A]: { label: 'Time Azul', header: 'bg-linear-to-r from-team-a-deep to-[#4f46e5]', avatar: 'bg-team-a-deep' },
  [Team.B]: { label: 'Time Laranja', header: 'bg-linear-to-r from-team-b-deep to-[#e11d48]', avatar: 'bg-team-b-deep' },
};
