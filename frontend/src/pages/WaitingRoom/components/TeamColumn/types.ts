import type { Seat } from '../../types';

export interface TeamColumnProps {
  team: number;
  seats: Seat[];
  /** Slots per team in the current format. */
  teamSize: number;
  /** Shows the "move here" button (the local player is on the other team). */
  canJoin: boolean;
  onJoin: () => void;
}
