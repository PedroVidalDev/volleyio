import type { FriendRequest } from '@/services/types';

export interface RequestRowProps {
  request: FriendRequest;
  busy: boolean;
  /** Only for received requests. */
  onAccept?: () => void;
  /** Declines a received request or cancels a sent one. */
  onRemove: () => void;
  removeLabel: string;
}
