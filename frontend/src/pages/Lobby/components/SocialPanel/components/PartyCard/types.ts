import type { PartyView } from '@volleyio/shared';

export interface PartyCardProps {
  party: PartyView;
  userId: string;
  onKick: (userId: string) => void;
  onLeave: () => void;
}
