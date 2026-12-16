import type { TeamSize } from '@volleyio/shared';

export interface Seat {
  id: string;
  name: string;
  isLocal: boolean;
  isHost: boolean;
}

export interface RoomView {
  /** Humans per team (index = Team); empty slots will be filled by bots. */
  teams: Seat[][];
  localTeam: number;
  isHost: boolean;
  teamSize: TeamSize;
  /** Smallest format every team still fits in (the host cannot shrink below it). */
  minTeamSize: number;
}

export interface RoomPanelProps {
  /** Room id from the URL (/room/:code), also the access code friends type in. */
  code: string;
  onBack: () => void;
}
