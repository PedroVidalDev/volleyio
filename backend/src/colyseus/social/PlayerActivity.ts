import { injectable } from 'tsyringe';

/**
 * Who is inside a match room right now (training, private room or quick match): match rooms report
 * it, and the social room uses it to know who could still answer a quick-match search. Kept in
 * memory, like parties and the queue (one server process).
 */
@injectable()
export class PlayerActivity {
  /** Rooms each player is in: a room can still be closing while the next one opens. */
  private readonly rooms = new Map<string, number>();

  enter(playerId: string): void {
    this.rooms.set(playerId, (this.rooms.get(playerId) ?? 0) + 1);
  }

  leave(playerId: string): void {
    const left = (this.rooms.get(playerId) ?? 0) - 1;
    if (left > 0) this.rooms.set(playerId, left);
    else this.rooms.delete(playerId);
  }

  isPlaying(playerId: string): boolean {
    return this.rooms.has(playerId);
  }
}
