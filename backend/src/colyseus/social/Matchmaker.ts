import { TEAM_SIZES, type TeamSize } from '@volleyio/shared';

/** With humans found for both teams, start with bots in the empty slots after this wait. */
export const FILL_WITH_BOTS_AFTER_MS = 20_000;
/** Nobody else came: start anyway (with bots) so nobody waits forever. */
export const ALONE_TIMEOUT_MS = 60_000;
/**
 * Nobody online could still join the search (everyone else is playing, or searching another format
 * or queue): start with bots after this short wait instead of searching for no one.
 */
export const NOBODY_LEFT_AFTER_MS = 5_000;

/** A solo player or a whole party: they always land on the same team. */
export interface QueueGroup {
  readonly id: string;
  readonly userIds: string[];
  readonly teamSize: TeamSize;
  readonly since: number;
  /**
   * Ranked queue: no guest in the group, worth PDL. Friendly queue (a guest in the group): matched
   * only with groups that have a guest too, and worth no PDL.
   */
  readonly ranked: boolean;
}

export interface FoundMatch {
  teamSize: TeamSize;
  ranked: boolean;
  /** User ids per team (index = Team). */
  teams: [string[], string[]];
}

/** Online players who are neither searching nor in a match, per queue: the ones who could still join a search. */
export interface IdlePlayers {
  ranked: number;
  friendly: number;
}

/**
 * Quick-match queue (pure logic). Each format has a ranked and a friendly queue that never mix.
 * Groups are matched oldest first; a match starts as soon as both teams are full, or with bots in
 * the empty slots once the oldest group waited long enough, or at once when nobody could still come.
 */
export class Matchmaker {
  private readonly groups = new Map<string, QueueGroup>();
  private readonly groupByUser = new Map<string, QueueGroup>();

  groupOf(userId: string): QueueGroup | undefined {
    return this.groupByUser.get(userId);
  }

  /** Players searching a format in the ranked or the friendly queue right now. */
  searching(teamSize: TeamSize, ranked: boolean): number {
    let count = 0;
    for (const group of this.groups.values()) {
      if (group.teamSize === teamSize && group.ranked === ranked) count += group.userIds.length;
    }
    return count;
  }

  queuedUserIds(): string[] {
    return [...this.groupByUser.keys()];
  }

  join(group: QueueGroup): void {
    if (group.userIds.length > group.teamSize) throw new Error('Group larger than a team.');
    for (const userId of group.userIds) this.leave(userId);
    this.groups.set(group.id, group);
    for (const userId of group.userIds) this.groupByUser.set(userId, group);
  }

  /** Removes the player's whole group (a party searches together or not at all). */
  leave(userId: string): QueueGroup | undefined {
    const group = this.groupByUser.get(userId);
    if (!group) return undefined;
    this.groups.delete(group.id);
    for (const member of group.userIds) this.groupByUser.delete(member);
    return group;
  }

  takeMatches(now: number, idle: IdlePlayers): FoundMatch[] {
    const matches: FoundMatch[] = [];
    for (const teamSize of TEAM_SIZES) {
      for (const ranked of [true, false]) {
        const idleCount = ranked ? idle.ranked : idle.friendly;
        let match = this.tryMatch(teamSize, ranked, now, idleCount);
        while (match) {
          matches.push(match);
          match = this.tryMatch(teamSize, ranked, now, idleCount);
        }
      }
    }
    return matches;
  }

  private tryMatch(teamSize: TeamSize, ranked: boolean, now: number, idleCount: number): FoundMatch | undefined {
    const queue = [...this.groups.values()]
      .filter((g) => g.teamSize === teamSize && g.ranked === ranked)
      .sort((a, b) => a.since - b.since);
    if (queue.length === 0) return undefined;

    const picked: [QueueGroup[], QueueGroup[]] = [[], []];
    const free: number[] = [teamSize, teamSize];
    for (const group of queue) {
      // Fill the emptier team first, so solo players end up on opposite sides.
      const first = free[0] >= free[1] ? 0 : 1;
      const team =
        group.userIds.length <= free[first] ? first : group.userIds.length <= free[1 - first] ? 1 - first : -1;
      if (team < 0) continue;
      picked[team].push(group);
      free[team] -= group.userIds.length;
    }

    const waited = now - queue[0].since;
    const full = free[0] === 0 && free[1] === 0;
    // Groups left out did not fit: the empty slots can only go to someone who is not searching yet.
    const nobodyLeft = idleCount === 0 && waited >= NOBODY_LEFT_AFTER_MS;
    const humansOnBothSides = free[0] < teamSize && free[1] < teamSize;
    const waitedEnough = waited >= (humansOnBothSides ? FILL_WITH_BOTS_AFTER_MS : ALONE_TIMEOUT_MS);
    if (!full && !nobodyLeft && !waitedEnough) return undefined;

    for (const group of [...picked[0], ...picked[1]]) this.leave(group.userIds[0]);
    return { teamSize, ranked, teams: [picked[0].flatMap((g) => g.userIds), picked[1].flatMap((g) => g.userIds)] };
  }
}
