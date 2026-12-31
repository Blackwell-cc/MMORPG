// (G11.107) Days a guild needs to reach level 10, for the table in coord/guild-quest-balance.md. Plain arithmetic, no
// game room: node --import tsx tools/guild-quest-days.mts
// Assumptions of that page: everyone hunts an hour a day at 20 monsters a minute, half of that while looking for one
// species; 45% of the monsters are in packs, 50% high level, 30% killed together with a guild mate.
import { GUILD_CAP, GUILD_CARDS, GUILD_QUEST, guildPeriodOf, guildQuestGoal, type GuildQuestKind } from "../packages/shared/src/guild.ts";

const PACE = 20, MINUTES = 60, STEP = 0.25, SHARE = { pack: 0.45, high: 0.5, together: 0.3 };
const DAILY = GUILD_CARDS.daily, WEEKLY = GUILD_CARDS.weekly;
interface Plan {
  slots: number;
  /** Weekly cards held at the same time at most. */
  weekly: number;
  /** The board is visited once a day instead of as soon as a place is free. */
  once?: boolean;
  /** Daily cards worth of EXP per guild level, to try another number. */
  perLevel?: number;
}
function days(members: number, plan: Plan): number[] {
  const cards = new Map<GuildQuestKind, { count: number; goal: number }>(), doneIn = new Map<GuildQuestKind, number>(), reached: number[] = [];
  const need = () => level * (plan.perLevel ?? GUILD_QUEST.cardsPerLevel) * GUILD_QUEST.exp.daily;
  let level = 1, exp = 0;
  for (let day = 0; day < 2000; day++) {
    const period = (k: GuildQuestKind) => (guildPeriodOf(k) === "daily" ? day : Math.floor(day / 7));
    const visit = () => {
      for (const k of [...DAILY, ...WEEKLY]) {
        if (cards.has(k) || doneIn.get(k) === period(k) || cards.size >= plan.slots) continue;
        if (WEEKLY.includes(k) && WEEKLY.filter((x) => cards.has(x)).length >= plan.weekly) continue;
        cards.set(k, { count: 0, goal: guildQuestGoal(k, level) });
      }
    };
    visit();
    for (let m = 0; m < MINUTES; m += STEP) {
      const looking = cards.has("species"), kills = members * PACE * STEP * (looking ? 0.5 : 1);
      for (const [k, c] of [...cards]) {
        c.count += kills * (SHARE[k as keyof typeof SHARE] ?? 1);
        if (c.count < c.goal) continue;
        cards.delete(k);
        doneIn.set(k, period(k));
        exp += GUILD_QUEST.exp[guildPeriodOf(k)];
        while (level < GUILD_CAP && exp >= need()) {
          exp -= need();
          level++;
          reached.push(day + (m + STEP) / MINUTES);
          if (level === GUILD_CAP) return reached;
        }
      }
      if (!plan.once) visit();
    }
  }
  return reached;
}
const last = (n: number, plan: Plan) => days(n, plan).at(-1)!;
console.log("members | no limit (6) | 3 places, at most 0/1/2/3 weekly at a time | the same, board once a day");
for (const n of [3, 5, 10]) {
  const row = (once: boolean) => [0, 1, 2, 3].map((weekly) => last(n, { slots: GUILD_QUEST.activeMax, weekly, once }).toFixed(0)).join(" / ");
  console.log(`${n} | ${last(n, { slots: 6, weekly: 3 }).toFixed(0)} | ${row(false)} | ${row(true)}`);
}
for (const perLevel of [3, 3.5])
  console.log(`${perLevel} cards per level, 3 places, at most 1/3 weekly:`, [3, 5, 10].map((n) => [1, 3].map((weekly) => last(n, { slots: GUILD_QUEST.activeMax, weekly, perLevel }).toFixed(0)).join("/")).join("  "));
for (const n of [3, 5, 10])
  for (const plan of [{ slots: 6, weekly: 3 }, ...[1, 2, 3].map((weekly) => ({ slots: GUILD_QUEST.activeMax, weekly }))])
    console.log(n, JSON.stringify(plan), days(n, plan).map((d, i, all) => (d - (all[i - 1] ?? 0)).toFixed(1)).join(" "));
