// (G11.79 G11.88) Guild quest cards: what is offered, what counts, resets in Thai time, levels, and weekly cards kept ready.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { GUILD_CARDS, GUILD_QUEST, guildCapacity, guildPeriodEnd, guildMemberGoal, guildPeriodStart, guildQuestExp, guildQuestGoal, guildRequiredExp, type GuildPeriod } from "@upclass/shared/guild.ts";
import { guildOffers, guildTargetOpen, huntingGround, type HuntingGround } from "../../src/guild/guild-offers.ts";
import { GuildStore } from "../../src/guild/guild-store.ts";
import { migrate } from "../../src/persistence/schema.ts";
import { cardOf, finish, kill, setBoard, take } from "./kills.ts";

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
  assert.deepEqual(levels.map((l) => guildQuestGoal("map", l)), [1100, 1500, 2200, 3000, 4100, 6000, 8000, 11500, 16000, 23000]);
  assert.deepEqual(levels.map((l) => guildQuestGoal("species", l)), [800, 1100, 1600, 2100, 3000, 4200, 6000, 8000, 11500, 16500]);
  assert.deepEqual(levels.map((l) => guildQuestGoal("high", l)), [24000, 29000, 35000, 41000, 50000, 60000, 72000, 86000, 103000, 124000]);
  assert.deepEqual(levels.map((l) => guildQuestGoal("dayHigh", l)), levels.map((l) => guildQuestGoal("map", l)));
  for (const kind of ["element", "dayPack", "dayTogether"] as const)
    assert.deepEqual(levels.map((l) => guildQuestGoal(kind, l)), [950, 1400, 1900, 2600, 3700, 5000, 7000, 10000, 14000, 20000]);
  assert.deepEqual(levels.map((l) => guildQuestGoal("dayBoss", l)), [1, 1, 1, 1, 1, 1, 2, 2, 3, 4]);
  assert.deepEqual(levels.map((l) => guildQuestGoal("weekBoss", l)), [5, 6, 7, 9, 10, 12, 15, 18, 21, 26]);
  assert.deepEqual(levels.map((l) => guildQuestGoal("weekMaps", l)), levels.map((l) => guildQuestGoal("high", l)));
  assert.deepEqual(levels.map((l) => guildQuestGoal("weekSpecies", l)), [18000, 22000, 26000, 31000, 37000, 45000, 54000, 64000, 77000, 93000]);
  assert.deepEqual([3, 4, 5, 10, 28].map((n) => [guildQuestGoal("members", 1, n), guildMemberGoal(1, n)]), [[2, 8000], [2, 6000], [3, 4800], [7, 2400], [19, 850]]);
  for (const kind of ["pack", "together", "weekElement"] as const)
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
  setBoard(g, id, NOW, ["hunt", "map", "species"]);
  assert.deepEqual(g.quests(id, NOW)!.cards.map((c) => [c.kind, c.state, c.goal]), [["hunt", "offered", 1200], ["map", "offered", 1100], ["species", "offered", 800]]);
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
  setBoard(g, id, NOW, ["hunt", "map", "species"]);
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
  assert.ok(!later.quests(id, next)!.cards.some((c) => c.state === "offered" && c.kind === "map" && c.mapId === kept.mapId), "what is still being hunted is not drawn again");
  setBoard(later, id, next, ["hunt", "species"]);
  const cards = later.quests(id, next)!.cards;
  assert.deepEqual(cards.map((c) => [c.kind, c.state, c.count, c.goal]), [["map", "active", 1, 1100], ["hunt", "offered", 0, 4600], ["species", "offered", 0, 3000]]);
  assert.equal(cards[0]!.id, kept.id);
  assert.notEqual(cards[1]!.id, before[0]!.id);
  assert.equal(later.takeCard("a", before[2]!.id, next).reason, "card-gone", "yesterday's free card");
  finish(later, "a", "species", next);
  for (let i = 1; i < 1100; i++) later.recordKill("b", kill(`m${i}`, { mapId: kept.mapId! }), next);
  assert.equal(cardOf(later, id, "map", next).state, "done", "finished a day late");
  assert.ok(later.quests(id, next + DAY)!.cards.every((c) => c.state === "offered"));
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
  setBoard(g, id, NOW, ["pack", "high", "together"]);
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
  assert.deepEqual(week(monday, again).filter((c) => c.state === "active").map((c) => c.count), [1, 2, 1], "kept like daily ones");
  for (let i = 0; i < 21_999; i++) again.recordKill("a", kill(`w${i}`, { pack: true, hunterLevel: 8 }), monday - 1);
  assert.deepEqual([cardOf(again, id, "pack", monday - 1).state, again.guild(id)!.totalExp], ["done", 300]);
  assert.ok(!week(monday, again).some((c) => c.state === "done"), "its place is free on Monday");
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
    for (let day = 0; day < 60; day++)
      for (const o of guildOffers("daily", `day-${day}`, "guild", { level, hunters: 3 }, from)) {
        if (o.kind === "map") maps.add(o.mapId!);
        if (o.kind === "species") kinds.add(o.typeId!);
      }
    return [[...maps].sort(), [...kinds].sort()];
  };
  assert.deepEqual(drawn(5), [["low"], ["crab", "slime"]]);
  assert.deepEqual(drawn(11), [["low", "mid"], ["crab", "slime"]]);
  assert.deepEqual(drawn(50), [["high"], ["ram.40"]]);
  const empty = guildOffers("daily", "d", "g", { level: 5, hunters: 3 }, { maps: [], species: [], bosses: [] }).map((o) => o.kind);
  assert.deepEqual(empty, ["hunt", "dayPack", "dayHigh", "dayTogether"], "only what can be hunted");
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
  assert.ok(!later.quests(id, NOW)!.cards.some((c) => c.state === "active" || c.mapId === "closed-01"));
  take(later, "a", "map", NOW);
  assert.equal(cardOf(open(), id, "map", NOW).state, "active");
});
