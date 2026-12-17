import { HitKind, PointReason, createMatchStats, otherTeam, type PlayerMatchStats, type Team } from '@volleyio/shared';

import type { EnginePlayer } from './types.js';

interface RallyTouch {
  playerId: string;
  team: Team;
  kind: HitKind;
  serve: boolean;
}

/**
 * Per-player stats for ranked results, counted from the engine's touch and point events. The
 * rally's touches are kept until the point is decided, then each one is credited or blamed:
 * - the winner's last contact scores (ace, kill or block point; the set before a kill is an assist),
 *   as long as the losers touched the ball at most once after it, blocks aside (a failed dig is a
 *   forced error, also behind a block touch);
 * - otherwise the losers' last contact gave the point away (error), blocks excepted;
 * - a team's first contact after the other team's is a reception (after the serve) or a dig when
 *   the rally went on after it; a block that did not end the rally is a block touch.
 */
export class MatchStats {
  private readonly stats = new Map<string, PlayerMatchStats>();
  private readonly rally: RallyTouch[] = [];

  reset(): void {
    this.stats.clear();
    this.rally.length = 0;
  }

  /** The player's stats so far (all zeros when they did nothing). */
  of(playerId: string): PlayerMatchStats {
    return { ...this.entry(playerId) };
  }

  onTouch(player: EnginePlayer, kind: HitKind, isServe: boolean): void {
    this.rally.push({ playerId: player.id, team: player.team, kind, serve: isServe });
  }

  onPoint(winner: Team, reason: PointReason, onCourt: readonly EnginePlayer[], culprit?: EnginePlayer): void {
    for (const player of onCourt) this.entry(player.id).pointsPlayed++;
    this.creditRallyTouches();
    const scored = this.creditWinner(winner, reason);
    this.blameLoser(otherTeam(winner), reason, scored, culprit);
    this.rally.length = 0;
  }

  /** Receptions, digs and block touches that kept the rally alive. */
  private creditRallyTouches(): void {
    const last = this.rally.length - 1;
    for (let i = 1; i < last; i++) {
      const touch = this.rally[i];
      // A block is no team touch: after the own block, the contact that counts came before it
      // (a block is never the serve, so it never sits at index 0).
      const ownBlock = this.rally[i - 1].kind === HitKind.Block && this.rally[i - 1].team === touch.team;
      const previous = this.rally[ownBlock ? i - 2 : i - 1];
      if (touch.serve) continue;
      if (touch.kind === HitKind.Block) {
        this.entry(touch.playerId).blockTouches++;
      } else if (previous.team !== touch.team) {
        if (previous.serve) this.entry(touch.playerId).receptions++;
        else this.entry(touch.playerId).digs++;
      }
    }
  }

  /** Returns true when the winner's last contact earned the point (no fault by the losers). */
  private creditWinner(winner: Team, reason: PointReason): boolean {
    if (reason === PointReason.DoubleTouch || reason === PointReason.FourTouches || reason === PointReason.ServeFault) {
      return false;
    }
    const index = findLastIndex(this.rally, (touch) => touch.team === winner);
    if (index < 0) return false;
    let losersTouchesAfter = 0;
    for (let i = index + 1; i < this.rally.length; i++) if (this.rally[i].kind !== HitKind.Block) losersTouchesAfter++;
    if (losersTouchesAfter > 1) return false;

    const touch = this.rally[index];
    const stats = this.entry(touch.playerId);
    if (touch.serve) stats.aces++;
    else if (touch.kind === HitKind.Block) stats.blocks++;
    else {
      stats.kills++;
      const set = this.rally[index - 1];
      if (set && set.team === winner && !set.serve && set.kind !== HitKind.Block && set.playerId !== touch.playerId) {
        this.entry(set.playerId).assists++;
      }
    }
    return true;
  }

  private blameLoser(loser: Team, reason: PointReason, winnerScored: boolean, culprit?: EnginePlayer): void {
    if (culprit) {
      this.entry(culprit.id).errors++;
      return;
    }
    if (winnerScored || reason === PointReason.ServeFault) return;
    const last = this.rally[this.rally.length - 1];
    if (last && last.team === loser && last.kind !== HitKind.Block) this.entry(last.playerId).errors++;
  }

  private entry(playerId: string): PlayerMatchStats {
    let stats = this.stats.get(playerId);
    if (!stats) {
      stats = createMatchStats();
      this.stats.set(playerId, stats);
    }
    return stats;
  }
}

function findLastIndex<T>(items: readonly T[], predicate: (item: T) => boolean): number {
  for (let i = items.length - 1; i >= 0; i--) if (predicate(items[i])) return i;
  return -1;
}
