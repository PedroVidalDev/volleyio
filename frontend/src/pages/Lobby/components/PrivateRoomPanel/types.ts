import type { TeamSize } from '@volleyio/shared';

export interface PrivateRoomPanelProps {
  /** Format the new room starts with (the host can still change it in the room). */
  teamSize: TeamSize;
}
