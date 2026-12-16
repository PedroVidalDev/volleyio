import { ServerMessage } from '@volleyio/shared';

import { joinRoomById, type MatchRoom } from './client';

const ignore = () => {};

/**
 * Private rooms and quick matches outlive route changes (room card in the lobby → match), so they are held
 * here instead of inside a page. They are left explicitly: from the lobby, or when the player picks "Sair".
 */
let held: MatchRoom | undefined;
let pending: { code: string; promise: Promise<MatchRoom> } | undefined;

export function holdRoom(room: MatchRoom): void {
  if (held !== room) leaveHeldRoom();
  held = room;
  // Match messages start before the match view subscribes (while its code chunk loads).
  room.onMessage(ServerMessage.SelfState, ignore);
  room.onMessage(ServerMessage.Touch, ignore);
  room.onLeave.once(() => {
    if (held === room) held = undefined;
  });
}

/** The held room when it matches the id, otherwise joins it (one join per room at a time). */
export function connectToRoom(code: string): Promise<MatchRoom> {
  if (held?.roomId === code) return Promise.resolve(held);
  if (pending?.code === code) return pending.promise;
  leaveHeldRoom();
  const promise = joinRoomById(code).then(
    (room) => {
      pending = undefined;
      holdRoom(room);
      return room;
    },
    (reason: unknown) => {
      pending = undefined;
      throw reason;
    },
  );
  pending = { code, promise };
  return promise;
}

export function leaveHeldRoom(): void {
  const room = held;
  held = undefined;
  void room?.leave();
}
