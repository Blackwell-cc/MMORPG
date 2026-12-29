import type { DailyRewardState } from "./daily-reward.ts";

export const BOOSTS = {
  base: { name: "คัมภีร์ดาวรุ่ง", effect: "Base EXP จากมอนสเตอร์ ×1.5" },
  job: { name: "ตำราฝึกวิชา", effect: "Job EXP จากมอนสเตอร์ ×1.5" },
  drop: { name: "โคลเวอร์นำโชค", effect: "โอกาสดรอป ×1.5 สูงสุด 100%" },
  pack: { name: "เป้ขนนก", effect: "น้ำหนักที่แบกได้ +20%" },
} as const;
export type BoostKind = keyof typeof BOOSTS;
export const BOOST_KINDS = Object.keys(BOOSTS) as BoostKind[];
export const BOOST_HOURS = 1;
export const BOOST_MS = BOOST_HOURS * 60 * 60 * 1000;
export const BOOST_DURATION = BOOST_HOURS + " ชั่วโมง";
export const withPack = (limit: number) => Math.floor(limit * 1.2);
export const boostId = (kind: BoostKind, bound: boolean) => "use.boost-" + kind + (bound ? "-bound" : "");
const items = BOOST_KINDS.flatMap((kind) =>
  [true, false].map((bound) => ({
    kind,
    bound,
    ...BOOSTS[kind],
    itemTypeId: boostId(kind, bound),
    maxStack: 99,
  })),
);
export const BOOST_ITEMS = Object.fromEntries(items.map((item) => [item.itemTypeId, item]));
export const boostOf = (id?: string) => (id && Object.hasOwn(BOOST_ITEMS, id) ? BOOST_ITEMS[id] : undefined);
export type BoostTimes = Partial<Record<BoostKind, number>>;
export type DailyRewardAction = "dailyStatus" | "dailyClaim";
export type BoostAction = { action: "claim" } | { action: "use"; stackId: string; requestId: string } | { action: DailyRewardAction };
export interface BoostState {
  remaining: BoostTimes;
  claimed: boolean;
  notice?: string;
  daily?: DailyRewardState;
}
