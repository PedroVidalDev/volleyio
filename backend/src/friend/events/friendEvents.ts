import { EventEmitter } from 'node:events';

import { injectable } from 'tsyringe';

const CHANGED = 'changed';

/**
 * In-process notifications for friendship changes, so the real-time social room can refresh
 * presence and tell the affected players to reload their list. The REST layer never talks to
 * Colyseus directly.
 */
@injectable()
export class FriendEvents {
  private readonly emitter = new EventEmitter();

  emitChanged(userIds: string[]): void {
    this.emitter.emit(CHANGED, userIds);
  }

  /** Returns the unsubscribe function. */
  onChanged(listener: (userIds: string[]) => void): () => void {
    this.emitter.on(CHANGED, listener);
    return () => this.emitter.off(CHANGED, listener);
  }
}
