// (G11.79 G11.88) Guild quest cards: what is offered, what counts, resets in Thai time, levels, and weekly cards kept ready.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { GUILD_CARDS, GUILD_QUEST, guildCapacity, guildPeriodEnd, guildPeriodStart, guildQuestExp, guildQuestGoal, guildRequiredExp, type GuildPeriod } from "@upclass/shared/guild.ts";
import { guildTarget, guildTargetOpen, huntingGround, type HuntingGround } from "../../src/guild/guild-offers.ts";
import { GuildStore } from "../../src/guild/guild-store.ts";
import { migrate } from "../../src/persistence/schema.ts";
import { cardOf, finish, kill, take } from "./kills.ts";

const DAY = 86_400_000;
/** Thursday 31 December 2026, 17:00 in Thailand. */
const NOW = Date.UTC(2026, 11, 31, 10);
function fixture(t: { after(fn: () => void): void }, periods: GuildPeriod[] = ["daily"]) {
  const db = new DatabaseSync(":memory:", { enableForeignKeyConstraints: true });
  t.after(() => db.close());
  migrate(db);
  for (const id of ["a", "b", "c"])
    db.prepare("INSERT INTO players(player_id,player_key,name,level,created_at,updated_at) VALUES(?,?,?,?,?,?)").run(id, `key-${id}`, id.toUpperCase(), 5, NOW, NOW);
  const tx = <T>(fn: () => T): T => {
    db.exec("BEGIN");
    const value = fn();
    db.exec("COMMIT");
    return value;
  };
  const open = (from?: HuntingGround) => new GuildStore(db, tx, tx, periods, from);
  const g = open();
  for (const [id, name] of [["a", "Leafbound"], ["c", "Rivals"]] as const)
    assert.equal(g.create(id, { name, description: "", emblem: "leaf", color: "#23574a" }, NOW).ok, true);
  const id = g.membership("a")!.id;
  g.invite("a", "b", NOW);
  g.answer("b", id, true, NOW);
  return { db, g, id, open };
}

test("G11.88 goals and EXP per guild level are the ones in coord/guild-quest-balance.md", () => {
  const levels = Array.from({ length: 10 }, (_, i) => i + 1);
  assert.deepEqual(levels.map((l) => guildQuestGoal("hunt", l)), [1200, 1700, 2400, 3300, 4600, 6500, 9000, 12500, 17500, 25000]);
  assert.deepEqual(levels.map((l) => guildQuestGoal("map", l)), [700, 1000, 1400, 2000, 2800, 3900, 5500, 7500, 10500, 15000]);
  assert.deepEqual(levels.map((l) => guildQuestGoal("species", l)), [300, 450, 600, 850, 1200, 1600, 2300, 3100, 4400, 6500]);
  assert.deepEqual(levels.map((l) => guildQuestGoal("high", l)), [24000, 29000, 35000, 41000, 50000, 60000, 72000, 86000, 103000, 124000]);
  for (const kind of ["pack", "together"] as const)
    assert.deepEqual(levels.map((l) => guildQuestGoal(kind, l)), [22000, 26000, 32000, 38000, 46000, 55000, 66000, 79000, 95000, 114000]);
  for (const kind of GUILD_CARDS.weekly) assert.deepEqual(levels.map((l) => guildQuestExp(kind, l)), [300, 400, 500, 600, 700, 800, 900, 1000, 1100, 1200]);
  for (const kind of GUILD_CARDS.daily) assert.ok(levels.every((l) => guildQuestExp(kind, l) === 100));
  assert.ok(levels.every((l) => guildQuestExp("high", l) < guildRequiredExp(l)), "one card is never a whole level");
  assert.deepEqual(levels.map((l) => guildRequiredExp(l) / GUILD_QUEST.exp.daily), [4, 8, 12, 16, 20, 24, 28, 32, 36, 40]);
  assert.equal(GUILD_QUEST.weeklyOpen, true, "weekly cards open after the owner approved the design");
});

test("G11.79 days turn at midnight in Thailand and weeks on Monday", () => {
  const end = Date.UTC(2026, 11, 31, 17);
  assert.deepEqual([guildPeriodStart("daily", end - 1), guildPeriodStart("daily", end)], ["2026-12-31", "2027-01-01"]);
  assert.equal(guildPeriodEnd("daily", end - 1), end);
  const monday = Date.UTC(2027, 0, 3, 17);
  assert.deepEqual([guildPeriodStart("weekly", monday - 1), guildPeriodStart("weekly", monday)], ["2026-12-28", "2027-01-04"]);
  assert.deepEqual([guildPeriodEnd("weekly", NOW), guildPeriodEnd("weekly", monday)], [monday, monday + 7 * DAY]);
});

test("G11.79 three daily cards count side by side; one monster once per card; bosses are worth 100 on the total hunt", (t) => {
  const { g, id } = fixture(t);
  assert.deepEqual(g.quests(id, NOW)!.cards.map((c) => [c.kind, c.state, c.goal]), [["hunt", "offered", 1200], ["map", "offered", 700], ["species", "offered", 300]]);
  assert.equal(g.recordKill("a", kill("early"), NOW), false, "nothing taken");
  take(g, "a", "hunt", NOW);
  const map = take(g, "a", "map", NOW), species = take(g, "a", "species", NOW);
  const counts = () => g.quests(id, NOW)!.cards.map((c) => c.count);
  const fits = { mapId: map.mapId!, typeId: species.typeId! };
  assert.equal(g.recordKill("a", kill("1", fits), NOW), true);
  assert.equal(g.recordKill("b", kill("1", fits), NOW), false, "the same monster");
  assert.deepEqual(counts(), [1, 1, 1]);
  g.recordKill("b", kill("2", { mapId: "elsewhere", typeId: "other" }), NOW);
  assert.deepEqual(counts(), [2, 1, 1]);
  g.recordKill("b", kill("boss", { ...fits, boss: true }), NOW);
  assert.deepEqual(counts(), [102, 2, 2]);
  assert.equal(g.recordKill("a", kill("low", { ...fits, hunterLevel: 20 }), NOW), false, "15 levels below the hunter gives no EXP and no count");
  assert.equal(g.recordKill("a", kill("low 2", { ...fits, hunterLevel: 19 }), NOW), true);
  assert.equal(g.recordKill("c", kill("rival", fits), NOW), false, "another guild without cards");
  assert.deepEqual(counts(), [103, 3, 3]);
});

test("G11.79 an unfinished card stays with its goal, a finished one makes room at the next midnight, and free ones change every day", (t) => {
  const { db, g, id, open } = fixture(t);
  const before = g.quests(id, NOW)!.cards;
  assert.deepEqual(open().quests(id, NOW)!.cards, before, "the same cards after a restart");
  finish(g, "a", "hunt", NOW);
  const kept = take(g, "a", "map", NOW);
  g.recordKill("a", kill("one", { mapId: kept.mapId! }), NOW);
  assert.equal(g.takeCard("a", before[0]!.id, NOW).reason, "card-taken", "a finished card is not taken again the same day");
  assert.deepEqual([g.guild(id)!.exp, g.guild(id)!.totalExp], [100, 100]);
  g.flush(NOW);
  db.exec("UPDATE guilds SET level=5");

  const later = open(), next = NOW + DAY;
  const cards = later.quests(id, next)!.cards;
  assert.deepEqual(cards.map((c) => [c.kind, c.state, c.count, c.goal]), [["hunt", "offered", 0, 4600], ["map", "active", 1, 700], ["species", "offered", 0, 1200]]);
  assert.equal(cards[1]!.id, kept.id);
  assert.notEqual(cards[0]!.id, before[0]!.id);
  assert.equal(later.takeCard("a", before[2]!.id, next).reason, "card-gone", "yesterday's free card");
  finish(later, "a", "species", next);
  for (let i = 1; i < 700; i++) later.recordKill("b", kill(`m${i}`, { mapId: kept.mapId! }), next);
  assert.equal(cardOf(later, id, "map", next).state, "done", "finished a day late");
  assert.equal(cardOf(later, id, "map", next + DAY).state, "offered");
  assert.equal(later.guild(id)!.totalExp, 300);
});

test("G11.88 level 1 to 2 takes four daily-card equivalents, level 2 to 3 eight more; level 10 is the end", (t) => {
  const { db, g, id } = fixture(t);
  const at = () => [g.guild(id)!.level, g.guild(id)!.exp];
  const seen: unknown[] = [];
  for (let day = 0; day < 4; day++)
    for (const kind of ["hunt", "map", "species"] as const) {
      finish(g, "a", kind, NOW + day * DAY);
      seen.push(at().join("/"));
    }
  assert.deepEqual(seen, ["1/100", "1/200", "1/300", "2/0", "2/100", "2/200", "2/300", "2/400", "2/500", "2/600", "2/700", "3/0"]);
  assert.equal(guildCapacity(g.guild(id)!.level), 14);
  db.exec("UPDATE guilds SET level=9, exp=3500");
  finish(g, "a", "species", NOW + 4 * DAY);
  assert.deepEqual(at(), [10, 0]);
});

test("G11.79 weekly cards are ready behind the switch: packs, high level, together, until Monday", (t) => {
  const off = fixture(t);
  assert.equal(off.g.quests(off.id, NOW)!.weeklyEndsAt, undefined);
  const { g, id, open } = fixture(t, ["daily", "weekly"]);
  const week = (now: number, from = g) => from.quests(id, now)!.cards.filter((c) => c.period === "weekly");
  assert.deepEqual(week(NOW).map((c) => [c.kind, c.goal, c.exp]), [["pack", 22000, 300], ["high", 24000, 300], ["together", 22000, 300]]);
  assert.equal(g.quests(id, NOW)!.weeklyEndsAt, Date.UTC(2027, 0, 3, 17));
  for (const kind of ["pack", "high", "together"] as const) take(g, "a", kind, NOW);
  const counts = () => week(NOW).map((c) => c.count);
  g.recordKill("a", kill("1", { pack: true, hunterLevel: 8 }), NOW);
  assert.deepEqual(counts(), [1, 0, 0]);
  g.recordKill("a", kill("2", { hunterLevel: 7, together: () => true }), NOW);
  assert.deepEqual(counts(), [1, 1, 1]);
  g.recordKill("a", kill("3", { level: 40, hunterLevel: 50 }), NOW);
  assert.deepEqual(counts(), [1, 2, 1], "Lv 40 is high for everyone");
  g.flush(NOW);

  const again = open(), monday = Date.UTC(2027, 0, 3, 17);
  assert.deepEqual(week(monday, again).map((c) => [c.state, c.count]), [["active", 1], ["active", 2], ["active", 1]], "kept like daily ones");
  for (let i = 0; i < 21_999; i++) again.recordKill("a", kill(`w${i}`, { pack: true, hunterLevel: 8 }), monday - 1);
  assert.deepEqual([week(monday - 1, again)[0]!.state, again.guild(id)!.totalExp], ["done", 300]);
  assert.equal(week(monday, again)[0]!.state, "offered", "a new one on Monday");
});

test("G11.87 the board only asks for open maps and common monsters near the guild's level", () => {
  const real = huntingGround();
  assert.ok(real.maps.some((m) => m.id === "meadow-01" && m.min <= 5 && m.max >= 5));
  assert.ok(real.species.length > 0 && real.species.every((s) => s.spawns >= GUILD_QUEST.speciesSpawns));
  assert.ok(!real.maps.some((m) => m.id === "town-01"));

  const from: HuntingGround = {
    maps: [{ id: "low", min: 1, max: 10 }, { id: "mid", min: 12, max: 20 }, { id: "high", min: 36, max: 42 }],
    species: [{ typeId: "slime", min: 3, max: 3, spawns: 40, mapId: "low" }, { typeId: "crab", min: 6, max: 7, spawns: 40, mapId: "low" }, { typeId: "ram.40", min: 38, max: 40, spawns: 60, mapId: "high" }],
  };
  const drawn = (level: number) => {
    const maps = new Set<string>(), kinds = new Set<string>();
    for (let day = 0; day < 60; day++) {
      maps.add(guildTarget("map", `day-${day}`, "guild", level, from)!.mapId!);
      kinds.add(guildTarget("species", `day-${day}`, "guild", level, from)!.typeId!);
    }
    return [[...maps].sort(), [...kinds].sort()];
  };
  assert.deepEqual(drawn(5), [["low"], ["crab", "slime"]]);
  assert.deepEqual(drawn(11), [["low", "mid"], ["crab", "slime"]]);
  assert.deepEqual(drawn(50), [["high"], ["ram.40"]]);
  const days = Array.from({ length: 60 }, (_, d) => guildTarget("species", `day-${d}`, "guild", 5, from)!.typeId);
  assert.ok(days.filter((x) => x === "slime").length > 15 && days.filter((x) => x === "crab").length > 15, "both come up");
  assert.equal(guildTarget("species", "d", "g", 5, { maps: [], species: [] }), undefined);
  assert.equal(guildTargetOpen("map", { mapId: "low" }, from), true);
  assert.equal(guildTargetOpen("map", { mapId: "closed" }, from), false);
  assert.equal(guildTargetOpen("species", { typeId: "gone" }, from), false);
  assert.equal(guildTargetOpen("species", { typeId: "ram.39" }, from), true);
});

test("G11.79 the same monster at another level counts for its card", (t) => {
  const { db, g, id, open } = fixture(t);
  take(g, "a", "species", NOW);
  db.exec("UPDATE guild_cards SET type_id='hollow.mill-dew-lynx.35' WHERE kind='species'");
  const lynx = open({ maps: [], species: [{ typeId: "hollow.mill-dew-lynx.36", min: 35, max: 36, spawns: 40, mapId: "windmill-bluff-01" }] });
  for (const [n, typeId] of ["hollow.mill-dew-lynx.35", "hollow.mill-dew-lynx.36", "hollow.mill-wind-kite.35"].entries())
    lynx.recordKill("a", kill(`k${n}`, { typeId, level: 35, hunterLevel: 35 }), NOW);
  assert.equal(cardOf(lynx, id, "species", NOW).count, 2);
});

test("G11.79 a card whose map was closed gives its place to a new one after the restart", (t) => {
  const { db, g, id, open } = fixture(t);
  take(g, "a", "map", NOW);
  db.exec("UPDATE guild_cards SET map_id='closed-01', count=5 WHERE kind='map'");
  const later = open();
  assert.deepEqual([cardOf(later, id, "map", NOW).state, cardOf(later, id, "map", NOW).count], ["offered", 0]);
  take(later, "a", "map", NOW);
  assert.equal(cardOf(open(), id, "map", NOW).state, "active");
});
