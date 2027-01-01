// (G11.121 G11.122 G11.123) Cards to choose from: five drawn for a day and for a week, three picked of each, who sees
// what is on offer, and what fills each kind of card.
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { GUILD_CARDS, GUILD_PROGRESS, GUILD_STATE, guildPicked, guildQuestRule, type GuildProgress, type GuildQuestKind, type GuildQuests, type GuildSnapshot } from "@upclass/shared/guild.ts";
import { elementOf, guildOffers, guildTargetOpen, sameTarget, speciesOf, type HuntingGround } from "../../src/guild/guild-offers.ts";
import { addGuildRoom, guildIdOf, guildKill, handleGuildAction, pumpGuilds, removeGuildRoom } from "../../src/guild/guild-service.ts";
import { GuildStore } from "../../src/guild/guild-store.ts";
import type { PartyRoomLink, SeatView } from "../../src/party/party-service.ts";
import { migrate } from "../../src/persistence/schema.ts";
import { setServices } from "../../src/services.ts";
import { memorySaves } from "../persistence/temp-save.ts";
import { cardOf, kill, setBoard, take } from "./kills.ts";

const DAY = 86_400_000;
/** Thursday 31 December 2026, 17:00 in Thailand, the midnight after it, and the next Monday. */
const NOW = Date.UTC(2026, 11, 31, 10), MIDNIGHT = Date.UTC(2026, 11, 31, 17), MONDAY = Date.UTC(2027, 0, 3, 17);
const LOOK = { description: "", emblem: "leaf", color: "#23574a" };
const from = (species: HuntingGround["species"], maps = ["low", "mid", "far"]): HuntingGround => ({ maps: maps.map((id) => ({ id, min: 1, max: 10 })), species, bosses: [10] });

function fixture(t: TestContext) {
  const db = new DatabaseSync(":memory:", { enableForeignKeyConstraints: true });
  t.after(() => db.close());
  migrate(db);
  for (const id of ["a", "b", "c", "d", "z"])
    db.prepare("INSERT INTO players(player_id,player_key,name,level,created_at,updated_at) VALUES(?,?,?,?,?,?)").run(id, `key-${id}`, id.toUpperCase(), 5, NOW, NOW);
  const tx = <T>(fn: () => T): T => {
    db.exec("BEGIN");
    const value = fn();
    db.exec("COMMIT");
    return value;
  };
  const open = (ground?: HuntingGround) => new GuildStore(db, tx, tx, undefined, ground);
  const g = open();
  for (const [id, name] of [["a", "Leafbound"], ["z", "Rivals"]] as const) assert.equal(g.create(id, { name, ...LOOK }, NOW).ok, true);
  const id = g.membership("a")!.id;
  for (const who of ["b", "c", "d"]) {
    g.invite("a", who, NOW);
    assert.equal(g.answer(who, id, true, NOW).ok, true);
  }
  return { db, g, id, open };
}

test("G11.122 five cards a day and a week, at most two of a kind, no target twice, the same again for the same guild and day", () => {
  for (const period of ["daily", "weekly"] as const) {
    const seen = new Set<string>(), boards = new Set<string>();
    for (let day = 0; day < 200; day++) {
      const draw = () => guildOffers(period, `day-${day}`, "guild", { level: 5, hunters: 6 });
      const five = draw();
      assert.deepEqual(draw(), five);
      assert.equal(five.length, 5);
      for (const o of five) {
        assert.ok(five.filter((x) => x.kind === o.kind).length <= 2);
        assert.equal(five.filter((x) => sameTarget(x, o)).length, 1);
        assert.ok(guildTargetOpen(o.kind, o));
        seen.add(o.kind);
      }
      boards.add(JSON.stringify(five));
    }
    assert.deepEqual([...seen].sort(), GUILD_CARDS[period].filter((k) => k !== "weekMaps" || seen.has(k)).sort(), "every kind comes up");
    assert.ok(boards.size > 60, `${boards.size} different ${period} boards in 200`);
  }
  const boards = Array.from({ length: 20 }, (_, i) => JSON.stringify(guildOffers("daily", "day", `guild-${i}`, { level: 5, hunters: 6 })));
  assert.ok(new Set(boards).size > 10, "guilds get different ones");
  const held = [{ kind: "hunt" as const }, { kind: "species" as const, typeId: "ram.40" }];
  for (let day = 0; day < 50; day++) {
    const five = guildOffers("daily", `day-${day}`, "g", { level: 5, hunters: 0, held }, from([{ typeId: "ram.41", min: 5, max: 5, spawns: 90, mapId: "low" }, { typeId: "crab", min: 5, max: 5, spawns: 90, mapId: "low" }]));
    assert.ok(!five.some((o) => o.kind === "hunt" || speciesOf(o.typeId ?? "") === "ram"), "nothing the guild still works on");
  }
});

test("G11.123 a boss card only for guilds near a boss that keeps to a clock, a members card only with three hunters", () => {
  const kinds = (level: number, hunters: number, bosses: number[]) =>
    new Set(Array.from({ length: 60 }, (_, d) => (["daily", "weekly"] as const).flatMap((p) => guildOffers(p, `d${d}`, "g", { level, hunters }, { ...from([]), bosses }).map((o) => o.kind))).flat());
  for (const [level, bosses, there] of [[5, [10], true], [2, [10], false], [20, [10], true], [45, [10], false], [5, [], false]] as const)
    assert.deepEqual(["dayBoss", "weekBoss"].map((k) => kinds(level, 3, [...bosses]).has(k as GuildQuestKind)), [there, there], `Lv ${level}, boss ${bosses}`);
  assert.deepEqual([kinds(5, 2, []).has("members"), kinds(5, 3, []).has("members")], [false, true]);
});

test("G11.122 the drawn cards outlive a restart, new members and a new monster, and change at midnight and on Monday", (t) => {
  const { db, g, id, open } = fixture(t);
  const ids = (s: GuildStore, now: number, period: string) => s.quests(id, now)!.cards.filter((c) => c.period === period).map((c) => c.id);
  const day = ids(g, NOW, "daily"), week = ids(g, NOW, "weekly");
  assert.deepEqual([day.length, week.length], [5, 5]);
  db.exec("UPDATE players SET level=40");
  const later = open();
  assert.deepEqual([ids(later, MIDNIGHT - 1, "daily"), ids(later, MIDNIGHT, "weekly")], [day, week]);
  db.exec("UPDATE players SET level=5");
  const next = ids(open(), MIDNIGHT, "daily");
  assert.equal(next.length, 5);
  assert.ok(next.every((x) => !day.includes(x)));
  assert.ok(ids(open(), MONDAY, "weekly").every((x) => !week.includes(x)));
  // A card whose monster was closed meanwhile is not shown any more.
  const closed = open(from([], []));
  assert.ok(closed.quests(id, NOW)!.cards.every((c) => !c.mapId && !c.typeId));
});

test("G11.122 two cards of one kind are kept and counted apart, also after a restart; dropping one leaves the other", (t) => {
  const { db, g, id, open } = fixture(t);
  g.setOffers(id, "daily", "2026-12-31", [{ kind: "element", element: "plant" }, { kind: "element", element: "water" }, { kind: "hunt" }]);
  const plant = Object.values(MONSTER_TYPES).find((m) => m.element === "plant")!.typeId, water = Object.values(MONSTER_TYPES).find((m) => m.element === "water")!.typeId;
  const ids = g.quests(id, NOW)!.cards.filter((c) => c.kind === "element").map((c) => c.id);
  for (const x of ids) assert.equal(g.takeCard("a", x, NOW).ok, true);
  const counts = (s: GuildStore) => s.quests(id, NOW)!.cards.filter((c) => c.kind === "element" && c.state === "active").map((c) => [c.element, c.count]);
  g.recordKill("a", kill("1", { typeId: plant }), NOW);
  g.recordKill("b", kill("2", { typeId: water }), NOW);
  g.recordKill("b", kill("3", { typeId: water }), NOW);
  g.flush(NOW);
  for (const s of [g, open()]) assert.deepEqual(counts(s), [["plant", 1], ["water", 2]]);
  assert.deepEqual(db.prepare("SELECT kind,type_id FROM guild_cards ORDER BY kind").all().map((r) => [r.kind, r.type_id]), [["element", "plant"], ["element#2", "water"]]);
  const later = open();
  assert.equal(later.dropCard("a", ids[0]).ok, true);
  assert.deepEqual(counts(later), [["water", 2]]);
  assert.equal(later.takeCard("a", ids[0], NOW).ok, true, "the free place is used again");
  assert.deepEqual(counts(open()), [["plant", 0], ["water", 2]]);
});

test("G11.122 a card is paid once a period: dropped and taken again it starts at 0, and a finished one is not on offer again", (t) => {
  const { g, id } = fixture(t);
  setBoard(g, id, NOW, ["hunt", "dayPack", "dayHigh", "dayTogether"]);
  const exp = () => g.guild(id)!.totalExp, hunt = take(g, "a", "hunt", NOW);
  for (let i = 0; i < 1199; i++) g.recordKill("a", kill(`x${i}`), NOW);
  assert.equal(g.dropCard("a", hunt.id).ok, true);
  assert.equal(take(g, "a", "hunt", NOW).count, 0);
  g.recordKill("a", kill("one"), NOW);
  assert.equal(exp(), 0, "the count is gone");
  for (let i = 0; i < 1199; i++) g.recordKill("a", kill(`y${i}`), NOW);
  assert.equal(exp(), 100);
  assert.deepEqual([g.dropCard("a", hunt.id).reason, g.takeCard("a", hunt.id, NOW).reason], ["card-gone", "card-taken"]);
  // The guild level (and with it the goal) changed meanwhile: still the same card.
  (g as unknown as { db: DatabaseSync }).db.exec("UPDATE guilds SET level=4");
  assert.equal(g.quests(id, NOW)!.cards.filter((c) => c.kind === "hunt").length, 1);
  assert.equal(cardOf(g, id, "hunt", NOW).state, "done");
  for (let i = 0; i < 1300; i++) g.recordKill("a", kill(`z${i}`), NOW);
  assert.equal(exp(), 100);
});

test("G11.123 what counts on each new kind of card", (t) => {
  const { open, id } = fixture(t), g = open(from([{ typeId: "ram.40", min: 5, max: 5, spawns: 90, mapId: "one" }], ["one", "two"]));
  const plant = Object.values(MONSTER_TYPES).find((m) => m.element === "plant")!.typeId, fire = Object.values(MONSTER_TYPES).find((m) => m.element === "fire")!.typeId;
  g.setOffers(id, "daily", "2026-12-31", [{ kind: "element", element: "fire" }, { kind: "dayPack" }, { kind: "dayHigh" }]);
  g.setOffers(id, "weekly", "2026-12-28", [{ kind: "weekMaps", mapId: "one", mapId2: "two" }, { kind: "weekElement", element: "plant" }, { kind: "weekSpecies", typeId: "ram.40" }]);
  assert.equal(g.quests(id, NOW)!.cards.length, 6);
  for (const c of g.quests(id, NOW)!.cards) assert.equal(g.takeCard("a", c.id, NOW).ok, true, c.kind);
  const before = new Map<string, number>();
  const moved = (over: Parameters<typeof kill>[1]) => {
    g.recordKill("a", kill(`m${before.size}-${Math.random()}`, over), NOW);
    return g.quests(id, NOW)!.cards.filter((c) => c.count !== (before.get(c.kind) ?? 0) && (before.set(c.kind, c.count), true)).map((c) => c.kind);
  };
  const low = { typeId: "other", mapId: "x", hunterLevel: 8 };
  assert.deepEqual(moved(low), []);
  assert.deepEqual(moved({ ...low, typeId: fire }), ["element"]);
  assert.deepEqual(moved({ ...low, typeId: plant }), ["weekElement"]);
  assert.deepEqual(moved({ ...low, pack: true }), ["dayPack"]);
  assert.deepEqual(moved({ ...low, hunterLevel: 7 }), ["dayHigh"]);
  assert.deepEqual(moved({ ...low, mapId: "one" }), ["weekMaps"]);
  assert.deepEqual(moved({ ...low, mapId: "two" }), ["weekMaps"]);
  assert.deepEqual(moved({ ...low, typeId: "ram.12" }), ["weekSpecies"]);
  assert.equal(elementOf(plant), "plant");
});

test("G11.123 a boss counts once for each guild that fought it, is worth 100 points, and fills nothing else for helpers", (t) => {
  const { g, id } = fixture(t);
  const rivals = g.membership("z")!.id;
  setBoard(g, id, NOW, ["hunt", "dayBoss", "weekBoss"]);
  for (const kind of ["dayBoss", "weekBoss", "hunt"] as const) take(g, "a", kind, NOW);
  for (const kind of ["hunt", "weekBoss"] as const) take(g, "z", kind, NOW);
  const boss = { boss: true, level: 10 };
  // "z" finished it; "a" and "b" of the other guild fought it as well.
  assert.equal(g.recordKill("z", kill("knight", boss), NOW), true);
  assert.equal(g.recordKill("a", kill("knight", { ...boss, assist: true }), NOW), true);
  assert.equal(g.recordKill("b", kill("knight", { ...boss, assist: true }), NOW), false);
  assert.deepEqual((["dayBoss", "weekBoss", "hunt"] as const).map((k) => cardOf(g, id, k, NOW).count), [1, 1, 0]);
  assert.deepEqual((["weekBoss", "hunt"] as const).map((k) => cardOf(g, rivals, k, NOW).count), [1, 100]);
  assert.equal(cardOf(g, id, "dayBoss", NOW).state, "done");
  assert.deepEqual(g.help(id, NOW), { a: [200, 200] });
  g.recordKill("b", kill("leaf", { assist: true }), NOW);
  assert.equal(cardOf(g, id, "weekBoss", NOW).count, 1, "not a boss");
});

test("G11.123 members help: each needs their own count, a party shares one monster, parts stay after a restart and go with the card", (t) => {
  const { db, g, id, open } = fixture(t);
  g.setOffers(id, "weekly", "2026-12-28", [{ kind: "members", hunters: 4 }]);
  const card = take(g, "a", "members", NOW);
  assert.deepEqual([card.goal, card.each], [2, 6000]);
  db.exec("UPDATE guild_cards SET type_id='10' WHERE kind='members'");
  const s = open(), see = (who: string, from = s) => {
    const c = from.questsFor(who, from.quests(id, NOW))!.cards.find((x) => x.kind === "members" && x.state !== "offered")!;
    return [c.count, c.each, c.mine];
  };
  for (let i = 0; i < 9; i++) s.recordKill("b", kill(`b${i}`), NOW);
  assert.deepEqual([see("b"), see("a")], [[0, 10, 9], [0, 10, 0]]);
  // A party of two: half a monster each. An outsider in it takes no part, and neither does the other guild.
  const pair = { sharers: () => ["b", "c", "z"].map((id) => ({ id, level: 5 })) };
  s.recordKill("c", kill("shared", pair), NOW);
  assert.deepEqual([see("b"), see("c")], [[0, 10, 9], [0, 10, 0]]);
  s.recordKill("c", kill("shared 2", pair), NOW);
  assert.deepEqual([see("b"), see("c")], [[1, 10, 10], [1, 10, 1]], "the first of two people is done");
  for (let i = 0; i < 50; i++) s.recordKill("b", kill(`more${i}`), NOW);
  assert.equal(see("b")[0], 1, "one person cannot do it for the others");
  s.flush(NOW);
  const again = open();
  assert.deepEqual([see("c", again), g.guild(id)!.totalExp], [[1, 10, 1], 0]);
  for (let i = 0; i < 9; i++) again.recordKill("c", kill(`c${i}`), NOW);
  assert.deepEqual([cardOf(again, id, "members", NOW).state, again.guild(id)!.totalExp, open().guild(id)!.totalExp], ["done", 300, 300]);

  db.exec("UPDATE guild_cards SET count=1, done_in=NULL");
  const last = open();
  assert.equal(last.dropCard("a", card.id).ok, true);
  assert.equal(db.prepare("SELECT count(*) AS n FROM guild_card_members").get()!.n, 0);
});

async function room(t: TestContext, names: string[]) {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const services = memorySaves(t), seats: SeatView[] = [], ids: Record<string, string> = {};
  setServices(services);
  let sent: { to: string; type: string; payload: any }[] = [];
  const link: PartyRoomLink = { roomId: `room-${Math.random()}`, mapId: () => "meadow-01", seats: () => seats, mp: () => undefined, send: (to, type, payload) => void sent.push({ to, type, payload: structuredClone(payload) }) };
  for (const name of names) {
    ids[name] = (await services.save.loadOrCreatePlayer(`key-${name}`, name)).playerId;
    seats.push({ sessionId: name, playerId: ids[name]!, name, level: 5, jobLevel: 1, hp: 1, maxHp: 1, disconnected: false, downAt: 0, x: 0, y: 0 });
  }
  addGuildRoom(link);
  t.after(() => removeGuildRoom(link));
  const act = (who: string, message: unknown) => handleGuildAction(link, who, message);
  act("Lead", { action: "create", name: "Leafbound", ...LOOK });
  for (const name of names.slice(1)) {
    act("Lead", { action: "invite", name });
    act(name, { action: "answer", guildId: guildIdOf(ids.Lead!)!, accept: true });
  }
  t.mock.timers.tick(11_000);
  return {
    g: services.save.guilds, ids, act, id: guildIdOf(ids.Lead!)!,
    at: (now: number) => t.mock.timers.setTime(now),
    /** What everyone got since the last call. */
    got: () => { const all = sent; sent = []; return all; },
  };
}
const states = (v?: { quests?: GuildQuests }) => [...new Set(v!.quests!.cards.map((c) => c.state))].sort();

test("G11.121 only the leader and officers are told what is on offer, in the block and in the small message; a new role counts at once", async (t) => {
  const w = await room(t, ["Lead", "Memb"]);
  setBoard(w.g, w.id, Date.now(), ["hunt", "map", "species", "dayHigh", "dayPack"]);
  /** The newest quests sent to this one, in a block or a small message. */
  const block = (who: string) => w.got().filter((e) => e.to === who && (e.type === GUILD_STATE || e.type === GUILD_PROGRESS)).at(-1)?.payload as GuildProgress | undefined;
  for (const who of ["Lead", "Memb"]) w.act(who, { action: "sync", watch: true });
  const first = w.got(), of = (who: string) => first.filter((e) => e.to === who && e.type === GUILD_STATE).at(-1)!.payload as GuildSnapshot;
  assert.equal(of("Lead").quests!.cards.length, 10);
  assert.deepEqual(of("Memb").quests!.cards, [], "nothing was picked yet");
  assert.ok(of("Memb").quests!.dailyEndsAt > Date.now());

  take(w.g, w.ids.Lead!, "hunt", Date.now());
  pumpGuilds();
  assert.deepEqual(block("Memb")!.quests!.cards.map((c) => [c.kind, c.state]), [["hunt", "active"]]);
  guildKill(w.ids.Memb!, kill("1"));
  pumpGuilds();
  const small = w.got().filter((e) => e.type === GUILD_PROGRESS);
  assert.deepEqual(small.map((e) => [e.to, states(e.payload as GuildProgress)]).sort(), [["Lead", ["active", "offered"]], ["Memb", ["active"]]]);

  w.act("Lead", { action: "role", playerId: w.ids.Memb, role: "officer" });
  pumpGuilds();
  assert.deepEqual(states(block("Memb")), ["active", "offered"]);
  w.act("Lead", { action: "role", playerId: w.ids.Memb, role: "member" });
  pumpGuilds();
  assert.deepEqual(states(block("Memb")), ["active"]);
  w.act("Lead", { action: "transfer", playerId: w.ids.Memb });
  pumpGuilds();
  const after = w.got(), newest = (who: string) => after.filter((e) => e.to === who && e.type === GUILD_STATE).at(-1)!.payload as GuildSnapshot;
  assert.deepEqual(states(newest("Memb")), ["active", "offered"]);
});

test("G11.121 with closed windows the leader hears of a new day once, members and a guild that picked nothing new hear nothing else", async (t) => {
  const w = await room(t, ["Lead", "Memb"]);
  pumpGuilds();
  w.got();
  pumpGuilds();
  assert.equal(w.got().length, 0);
  take(w.g, w.ids.Lead!, "hunt", Date.now());
  pumpGuilds();
  const picked = w.got();
  assert.deepEqual(picked.filter((e) => e.type === GUILD_STATE).map((e) => e.to), ["Lead"], "the number on the button goes");
  assert.equal(guildPicked((picked[0]!.payload as GuildSnapshot).quests!.cards, "daily"), 1);
  w.at(MIDNIGHT - 1);
  pumpGuilds();
  assert.equal(w.got().length, 0);
  w.at(MIDNIGHT + 1);
  pumpGuilds();
  const day = w.got();
  assert.deepEqual(day.map((e) => [e.to, e.type]), [["Lead", GUILD_STATE]]);
  assert.equal((day[0]!.payload as GuildSnapshot).quests!.dailyEndsAt, MIDNIGHT + DAY);
  pumpGuilds();
  assert.equal(w.got().length, 0);
});

test("G11.123 every kind has a rule and belongs to one period", () => {
  const all = [...GUILD_CARDS.daily, ...GUILD_CARDS.weekly];
  assert.equal(new Set(all).size, 16);
  assert.ok(all.every((k) => guildQuestRule(k)));
});
