import { BOOST_KINDS, boostId } from "./boosts.ts";
import { ITEM } from "./data/items.ts";

export interface DailyRewardItem {
  readonly itemTypeId: string;
  readonly qty: number;
}

export const DAILY_REWARDS: readonly (readonly DailyRewardItem[])[] = [
  [{ itemTypeId: ITEM.hpPotionS, qty: 10 }],
  [{ itemTypeId: ITEM.mpPotionS, qty: 10 }],
  [{ itemTypeId: boostId("base", true), qty: 1 }],
  [{ itemTypeId: boostId("job", true), qty: 1 }],
  [{ itemTypeId: boostId("drop", true), qty: 1 }],
  [{ itemTypeId: boostId("pack", true), qty: 1 }],
  BOOST_KINDS.map(kind => ({ itemTypeId: boostId(kind, true), qty: 1 })),
];

export const DAILY_REWARD_LENGTH = DAILY_REWARDS.length;
const DAY_MS = 86_400_000;
const THAI_OFFSET_MS = 7 * 60 * 60 * 1000;

/** Calendar day in Bangkok, independent of the host or player's time zone. */
export function thaiRewardDay(now: number): number {
  return Math.floor((now + THAI_OFFSET_MS) / DAY_MS);
}

export interface DailyRewardRecord {
  claimedCount: number;
  lastClaimDay: number;
}

export interface DailyRewardState {
  /** Number of rewards received in the currently displayed cycle. */
  claimed: number;
  /** 1-based reward that can be claimed today, or null if already received. */
  claimDay: number | null;
  nextResetAt: number;
}

export function dailyRewardState(record: DailyRewardRecord | undefined, now: number): DailyRewardState {
  const today = thaiRewardDay(now);
  // If the clock moves backward, a recorded future day also blocks a second claim.
  const alreadyClaimed = record !== undefined && record.lastClaimDay >= today;
  let claimed = record?.claimedCount ?? 0;
  if (!alreadyClaimed && claimed === DAILY_REWARD_LENGTH) claimed = 0;

  return {
    claimed,
    claimDay: alreadyClaimed ? null : claimed + 1,
    nextResetAt: (Math.max(today, record?.lastClaimDay ?? today) + 1) * DAY_MS - THAI_OFFSET_MS,
  };
}
