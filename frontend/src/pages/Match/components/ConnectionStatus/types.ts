import type { SessionStatus } from '../../types';

export interface ConnectionStatusProps {
  status: SessionStatus;
  error: string;
  onExit: () => void;
}
