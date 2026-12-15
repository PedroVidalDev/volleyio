import type { FriendRowProps } from './components/FriendRow/types';

export interface FriendListItem {
  friend: FriendRowProps['friend'];
  online: boolean;
  partyState: FriendRowProps['partyState'];
}
