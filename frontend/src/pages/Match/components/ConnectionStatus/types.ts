import type { SessionStatus } from '../../types';

export interface ConnectionStatusProps {
  connectingLabel: string;
  status: SessionStatus;
  error: string;
  onExit: () => void;
}
