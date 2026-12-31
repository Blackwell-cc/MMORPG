// (G11.107 G11.112) Days a guild needs to reach level 10, and hunting time per weekly card, for tables 3 and 4 of
// coord/guild-quest-balance.md. Plain arithmetic, no game room: node --import tsx tools/guild-quest-days.mts
// Assumptions of that page: everyone hunts an hour a day at 20 monsters a minute, half of that while looking for one
// species. SHARE: how much of the hunting fits a weekly card.
//   aimed: a guild that picks its maps and party for the cards (what the game showed on 31 December 2026 was higher still)
//   mixed: the first guess, everyone hunting as they like
import { GUILD_CAP, GUILD_CARDS, GUILD_QUEST, guildCapacity, guildPeriodOf, guildQuestExp, guildQuestGoal, type GuildQuestKind } from "../packages/shared/src/guild.ts";

const PACE = 20, MINUTES = 60, STEP = 0.25;
const SHARE = {
  aimed: { pack: 0.7, high: 0.8, together: 0.6 },
  mixed: { pack: 0.45, high: 0.5, together: 0.3 },
};
type Hunting = keyof typeof SHARE;
const DAILY = GUILD_CARDS.daily, WEEKLY = GUILD_CARDS.weekly, SIZES = [3, 5, 10];
interface Plan {
  slots: number;
  /** Weekly cards held at the same time at most. */
  weekly: number;
  hunting: Hunting;
}
function days(members: number, plan: Plan): number[] {
  const share: Partial<Record<GuildQuestKind, number>> = SHARE[plan.hunting];
  const cards = new Map<GuildQuestKind, { count: number; goal: number; exp: number }>(), doneIn = new Map<GuildQuestKind, number>(), reached: number[] = [];
  const need = () => level * GUILD_QUEST.cardsPerLevel * GUILD_QUEST.exp.daily;
  let level = 1, exp = 0;
  for (let day = 0; day < 2000; day++) {
    const period = (k: GuildQuestKind) => (guildPeriodOf(k) === "daily" ? day : Math.floor(day / 7));
    const visit = () => {
      for (const k of [...DAILY, ...WEEKLY]) {
        if (cards.has(k) || doneIn.get(k) === period(k) || cards.size >= plan.slots) continue;
        if (WEEKLY.includes(k) && WEEKLY.filter((x) => cards.has(x)).length >= plan.weekly) continue;
        cards.set(k, { count: 0, goal: guildQuestGoal(k, level), exp: guildQuestExp(k, level) });
      }
    };
    visit();
    for (let m = 0; m < MINUTES; m += STEP) {
      const kills = members * PACE * STEP * (cards.has("species") ? 0.5 : 1);
      for (const [k, c] of [...cards]) {
        c.count += kills * (share[k] ?? 1);
        if (c.count < c.goal) continue;
        cards.delete(k);
        doneIn.set(k, period(k));
        exp += c.exp;
        while (level < GUILD_CAP && exp >= need()) {
          exp -= need();
          level++;
          reached.push(day + (m + STEP) / MINUTES);
          if (level === GUILD_CAP) return reached;
        }
      }
      visit();
    }
  }
  return reached;
}
const steps = (all: number[]) => all.map((d, i) => (d - (all[i - 1] ?? 0)).toFixed(1)).join(" ");

console.log(`Days to level ${GUILD_CAP}, ${GUILD_QUEST.activeMax} places, at most 0 / 1 / 2 / 3 weekly cards at a time (accepted: 144 / 90 / 55)`);
for (const hunting of ["aimed", "mixed"] as const)
  for (const n of SIZES)
    console.log(hunting, `${n} people |`, [0, 1, 2, 3].map((weekly) => days(n, { slots: GUILD_QUEST.activeMax, weekly, hunting }).at(-1)!.toFixed(0)).join(" / "));
console.log("\nDays per guild level, one weekly card at a time, aimed");
for (const n of SIZES) console.log(`${n} people |`, steps(days(n, { slots: GUILD_QUEST.activeMax, weekly: 1, hunting: "aimed" })));

console.log("\nWeekly cards: goal, days at an hour a day for 3 / 5 / 10 people and a full guild (aimed), hours for 6 people without a pause when every monster counts");
for (let level = 1; level <= GUILD_CAP; level++) {
  const cells = WEEKLY.map((k) => {
    const goal = guildQuestGoal(k, level), share = SHARE.aimed[k as keyof typeof SHARE.aimed];
    const time = [...SIZES, guildCapacity(level)].map((n) => (goal / (n * PACE * MINUTES * share)).toFixed(1));
    return `${k} ${goal}: ${time.join(" / ")} · ${(goal / (6 * PACE * 60)).toFixed(1)} h`;
  });
  console.log(`Lv ${level} | ${guildQuestExp("pack", level)} EXP of ${level * GUILD_QUEST.cardsPerLevel * GUILD_QUEST.exp.daily} | full ${guildCapacity(level)} | ${cells.join(" | ")}`);
}
