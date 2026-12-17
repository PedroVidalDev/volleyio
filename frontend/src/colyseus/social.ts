import type { Room } from '@colyseus/sdk';
import {
  SOCIAL_REPLACED_CLOSE_CODE,
  SocialClientMessage,
  SocialServerMessage,
  type MatchedPayload,
  type PartyFollowPayload,
  type PartyInviteView,
  type PartyJoinPayload,
  type PartyView,
  type QueueView,
  type TeamSize,
} from '@volleyio/shared';

import { joinSocialRoom } from './client';
import { INITIAL_SOCIAL_STATE, useSocialStore } from './socialStore';

const RECONNECT_DELAY_MS = 5000;
const NOTICE_DURATION_MS = 4500;

/**
 * The social room connection lives for the whole session (lobby, private room, match), so party
 * and queue survive navigation. Connected from the lobby, closed on logout.
 */
let room: Room | undefined;
let wanted = false;
let joining = false;
let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
let nextNoticeId = 1;

const setState = useSocialStore.setState;

export function connectSocial(): void {
  wanted = true;
  if (room || joining) return;
  joining = true;
  setState({ status: 'connecting' });
  joinSocialRoom().then(
    (joined) => {
      joining = false;
      if (!wanted) {
        void joined.leave();
        return;
      }
      room = joined;
      listen(joined);
      setState({ status: 'online' });
    },
    () => {
      joining = false;
      setState({ status: 'offline' });
      scheduleReconnect();
    },
  );
}

export function disconnectSocial(): void {
  wanted = false;
  clearTimeout(reconnectTimer);
  const current = room;
  room = undefined;
  void current?.leave();
  setState(INITIAL_SOCIAL_STATE);
}

export const inviteToParty = (userId: string) => send(SocialClientMessage.PartyInvite, { userId });
export const respondToInvite = (inviteId: string, accept: boolean) =>
  send(SocialClientMessage.PartyRespond, { inviteId, accept });
export const leaveParty = () => send(SocialClientMessage.PartyLeave);
export const kickFromParty = (userId: string) => send(SocialClientMessage.PartyKick, { userId });
/** Party leader: the other members are sent to this private room. */
export const bringPartyTo = (code: string) =>
  send(SocialClientMessage.PartyFollow, { code } satisfies PartyFollowPayload);
/** Opens a party of my own, others join it with its code. */
export const createParty = () => send(SocialClientMessage.PartyCreate);
export const joinParty = (code: string) => send(SocialClientMessage.PartyJoin, { code } satisfies PartyJoinPayload);
export const searchQuickMatch = (teamSize: TeamSize) => send(SocialClientMessage.QueueJoin, { teamSize });
export const cancelQuickMatch = () => send(SocialClientMessage.QueueLeave);

export function clearDestination(): void {
  setState({ destination: null });
}

function send(type: string, payload?: unknown): void {
  room?.send(type, payload);
}

function listen(joined: Room): void {
  joined.onMessage(SocialServerMessage.Presence, (ids: string[]) => setState({ onlineFriendIds: ids }));
  joined.onMessage(SocialServerMessage.FriendsChanged, () =>
    setState((state) => ({ friendsVersion: state.friendsVersion + 1 })),
  );
  joined.onMessage(SocialServerMessage.Party, (party: PartyView | null) => setState({ party }));
  joined.onMessage(SocialServerMessage.Invites, (invites: PartyInviteView[]) => setState({ invites }));
  joined.onMessage(SocialServerMessage.Queue, (queue: QueueView | null) => setState({ queue }));
  joined.onMessage(SocialServerMessage.Matched, ({ roomId }: MatchedPayload) =>
    setState({ destination: { kind: 'quick', id: roomId, at: Date.now() } }),
  );
  joined.onMessage(SocialServerMessage.Follow, ({ code }: PartyFollowPayload) =>
    setState({ destination: { kind: 'room', id: code, at: Date.now() } }),
  );
  joined.onMessage(SocialServerMessage.Notice, (text: string) => showNotice(text));
  joined.onLeave((code: number) => {
    if (room !== joined) return;
    room = undefined;
    const replaced = code === SOCIAL_REPLACED_CLOSE_CODE;
    setState({ ...INITIAL_SOCIAL_STATE, status: replaced ? 'replaced' : 'offline' });
    if (!replaced) scheduleReconnect();
  });
}

function scheduleReconnect(): void {
  clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(() => {
    if (wanted && !room) connectSocial();
  }, RECONNECT_DELAY_MS);
}

function showNotice(text: string): void {
  const id = nextNoticeId++;
  setState((state) => ({ notices: [...state.notices, { id, text }] }));
  setTimeout(
    () => setState((state) => ({ notices: state.notices.filter((notice) => notice.id !== id) })),
    NOTICE_DURATION_MS,
  );
}
