import type { DatabaseSync } from "node:sqlite";
import {
  DAILY_REWARDS,
  dailyRewardState,
  thaiRewardDay,
  type DailyRewardItem,
  type DailyRewardRecord,
  type DailyRewardState,
} from "@upclass/shared/daily-reward.ts";

export class DailyRewardFull extends Error {}

export interface DailyRewardClaim {
  status: "claimed" | "already-claimed" | "bag-full";
  state: DailyRewardState;
}

/**
 * One daily reward per account, even if the account changes characters.
 * The grant callback and receipt write must share the same SQLite transaction.
 */
export class DailyRewardLedger {
  constructor(
    private readonly db: DatabaseSync,
    private readonly atomic: <T>(fn: () => T) => T,
    private readonly accountOf: (playerId: string) => string,
    private readonly grant: (playerId: string, items: readonly DailyRewardItem[]) => void,
    private readonly now = Date.now,
  ) {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS daily_reward_progress (
        account_key TEXT PRIMARY KEY,
        claimed_count INTEGER NOT NULL CHECK (claimed_count BETWEEN 1 AND 7),
        last_claim_day INTEGER NOT NULL
      ) STRICT;
    `);
  }

  private record(account: string): DailyRewardRecord | undefined {
    const row = this.db.prepare(
      "SELECT claimed_count, last_claim_day FROM daily_reward_progress WHERE account_key=?",
    ).get(account);
    if (!row) return undefined;
    return { claimedCount: Number(row.claimed_count), lastClaimDay: Number(row.last_claim_day) };
  }

  state(playerId: string): DailyRewardState {
    return dailyRewardState(this.record(this.accountOf(playerId)), this.now());
  }

  claim(playerId: string): DailyRewardClaim {
    try {
      return this.atomic(() => {
        const account = this.accountOf(playerId);
        const now = this.now();
        const state = dailyRewardState(this.record(account), now);
        const day = state.claimDay;
        if (day === null) return { status: "already-claimed", state };

        this.grant(playerId, DAILY_REWARDS[day - 1]!);
        this.db.prepare(`
          INSERT INTO daily_reward_progress(account_key, claimed_count, last_claim_day)
          VALUES (?, ?, ?)
          ON CONFLICT(account_key) DO UPDATE SET
            claimed_count=excluded.claimed_count, last_claim_day=excluded.last_claim_day
        `).run(account, day, thaiRewardDay(now));
        return { status: "claimed", state: dailyRewardState({ claimedCount: day, lastClaimDay: thaiRewardDay(now) }, now) };
      });
    } catch (err) {
      if (!(err instanceof DailyRewardFull)) throw err;
      return { status: "bag-full", state: this.state(playerId) };
    }
  }
}
