// (G11.91) Attempts to break the guild level gift and the quest cards before they open: one gift per account whatever
// is pressed, dropped or swapped, one payment per card, and no command that works without its right.
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, existsSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { BAG_MAX_STACKS } from "@upclass/shared/data/bag-cap.ts";
import { S2C, type InventorySnapshot } from "@upclass/shared";
import { NPC_BY_ID } from "@upclass/shared/data/npcs.ts";
import { GUILD_LEVEL_GIFT, GUILD_RESULT, GUILD_STATE, type GuildQuestKind, type GuildResult, type GuildSnapshot } from "@upclass/shared/guild.ts";
import { GuildStore } from "../../src/guild/guild-store.ts";
import { addGuildRoom, guildIdOf, guildKill, handleGuildAction, pumpGuilds, removeGuildRoom } from "../../src/guild/guild-service.ts";
import type { PartyRoomLink, SeatView } from "../../src/party/party-service.ts";
import type { DurableOptions } from "../../src/persistence/index.ts";
import { setServices } from "../../src/services.ts";
import { tempSaves } from "../persistence/temp-save.ts";
import { cardOf, finish, kill, take } from "./kills.ts";

const SCROLL = GUILD_LEVEL_GIFT.itemTypeId;
const LOOK = { description: "", emblem: "leaf", color: "#23574a" };
const DAY = 86_400_000;
/** Thursday 31 December 2026, 17:00 in Thailand. */
const NOW = Date.UTC(2026, 11, 31, 10);

/** Players named "account slot", e.g. "ann main", in one room over a save on disk that can be closed and opened again. */
async function world(t: TestContext, names: string[], options?: DurableOptions) {
  t.mock.timers.enable({ apis: ["Date"], now: NOW });
  const saves = tempSaves(t);
  let services = saves.open(options);
  setServices(services);
  const seats: SeatView[] = [], ids: Record<string, string> = {};
  let sent: { to: string; type: string; payload: any }[] = [], mapId = "meadow-01";
  const room: PartyRoomLink = {
    roomId: `room-${Math.random()}`,
    mapId: () => mapId,
    seats: () => seats,
    mp: () => undefined,
    send: (to, type, payload) => void sent.push({ to, type, payload: structuredClone(payload) }),
  };
  const enter = async (name: string) => {
    const label = name.replace(/[^a-z]/gi, "");
    ids[name] = (await services.save.loadOrCreatePlayer(`account.${name.replace(" ", ".")}`, label)).playerId;
    seats.push({ sessionId: name, playerId: ids[name]!, name: label, level: 5, jobLevel: 1, hp: 1, maxHp: 1, disconnected: false, downAt: 0, x: 0, y: 0 });
  };
  for (const name of names) await enter(name);
  addGuildRoom(room);
  t.after(() => removeGuildRoom(room));
  const w = {
    ids, seats, enter, saves,
    get g() { return services.save.guilds; },
    get save() { return services.save; },
    get sent() { return sent; },
    id: (who: string) => ids[who]!,
    act(who: string, message: unknown): GuildResult | undefined {
      sent = [];
      handleGuildAction(room, who, message);
      return sent.find((e) => e.to === who && e.type === GUILD_RESULT)?.payload;
    },
    /** Lets the limit of 12 messages in 10 seconds run out. */
    rest: () => t.mock.timers.tick(11_000),
    clock: (now: number) => t.mock.timers.setTime(now),
    town() {
      const board = NPC_BY_ID.get("quest-board")!;
      mapId = board.mapId;
      for (const s of seats) Object.assign(s, { x: board.x, y: board.y });
    },
    sql<T>(run: (db: DatabaseSync) => T): T {
      const db = new DatabaseSync(saves.file);
      try {
        return run(db);
      } finally {
        db.close();
      }
    },
    /** Server stopped and started again on the same save. */
    async restart(next = options) {
      await services.save.close();
      services = saves.open(next);
      setServices(services);
    },
    scrolls: async (who: string) =>
      (await services.save.getInventory(ids[who]!)).filter((s) => s.itemTypeId === SCROLL).reduce((n, s) => n + s.qty, 0),
    receipts: () => w.sql((db) => Number(db.prepare("SELECT count(*) AS n FROM guild_level_gifts").get()!.n)),
    guild(leader: string, name: string, level: number = GUILD_LEVEL_GIFT.level) {
      assert.deepEqual(w.act(leader, { action: "create", name, ...LOOK }), { ok: true });
      w.sql((db) => db.prepare("UPDATE guilds SET level=? WHERE name=?").run(level, name));
      return guildIdOf(ids[leader]!)!;
    },
    join(host: string, guest: string) {
      w.rest();
      assert.equal(w.g.invite(ids[host]!, ids[guest]!, Date.now()).ok, true);
      assert.deepEqual(w.act(guest, { action: "answer", guildId: guildIdOf(ids[host]!), accept: true }), { ok: true });
    },
  };
  return w;
}
const CLAIM = { action: "claimLevelGift" };

test("G11.80 the gift pressed eight times at once, dropped and pressed again after a restart: one scroll, one receipt", async (t) => {
  const w = await world(t, ["ann main"]);
  w.guild("ann main", "Leafbound");
  const answers = Array.from({ length: 8 }, () => w.act("ann main", CLAIM)!);
  assert.deepEqual(answers.map((r) => r.reason ?? "ok"), ["ok", ...Array(7).fill("already-claimed")]);
  assert.deepEqual([await w.scrolls("ann main"), w.receipts()], [1, 1]);

  const seat = w.seats[0]!;
  seat.disconnected = true;
  w.rest();
  assert.equal(w.act("ann main", CLAIM)?.reason, "unavailable", "a dropped connection presses nothing");
  seat.disconnected = false;
  assert.equal(w.act("ann main", CLAIM)?.reason, "already-claimed");
  await w.restart();
  w.rest();
  assert.equal(w.act("ann main", CLAIM)?.reason, "already-claimed");
  w.act("ann main", { action: "sync", watch: true });
  assert.equal((w.sent.find((e) => e.type === GUILD_STATE)!.payload as GuildSnapshot).levelGiftClaimed, true, "the window still says so");
  assert.deepEqual([await w.scrolls("ann main"), w.receipts()], [1, 1]);
});

test("G11.80 the same player in two rooms at once (changing maps) gets the gift from one of them", async (t) => {
  const w = await world(t, ["ann main"]);
  w.guild("ann main", "Leafbound");
  const other: GuildResult[] = [];
  const second: PartyRoomLink = {
    roomId: "second", mapId: () => "town-01", mp: () => undefined, seats: () => [{ ...w.seats[0]!, sessionId: "second-seat" }],
    send: (_to, type, payload) => void (type === GUILD_RESULT && other.push(payload as GuildResult)),
  };
  addGuildRoom(second);
  t.after(() => removeGuildRoom(second));
  handleGuildAction(second, "second-seat", CLAIM);
  assert.equal(w.act("ann main", CLAIM)?.reason, "already-claimed");
  assert.deepEqual([other, await w.scrolls("ann main")], [[{ ok: true }], 1]);
});

test("G11.80 other characters, other guilds, a new guild and a remade character of the account get nothing more", async (t) => {
  const w = await world(t, ["ann main", "ann extra", "ann third", "bob main", "cat main"]);
  w.guild("bob main", "Leafbound");
  w.guild("cat main", "Moonbound");
  w.join("bob main", "ann main");
  w.rest();
  assert.deepEqual(w.act("ann main", CLAIM), { ok: true });
  const none = (who: string, why: string) => {
    w.rest();
    assert.equal(w.act(who, CLAIM)?.reason, "already-claimed", why);
  };
  w.join("bob main", "ann extra");
  none("ann extra", "second character, same guild");
  w.join("cat main", "ann third");
  none("ann third", "third character, other guild");
  assert.deepEqual(w.act("ann main", { action: "leave" }), { ok: true });
  assert.equal(w.act("ann main", CLAIM)?.reason, "no-guild");
  w.join("cat main", "ann main");
  none("ann main", "moved to another guild");
  w.act("ann main", { action: "leave" });
  w.guild("ann main", "Sunbound");
  none("ann main", "a guild of one's own");
  assert.deepEqual(w.act("ann main", { action: "leave" }), { ok: true });
  assert.equal(w.sql((db) => db.prepare("SELECT 1 FROM guilds WHERE name='Sunbound'").get()), undefined, "the last one out ends the guild");
  w.rest();
  w.guild("ann main", "Sunbound");
  none("ann main", "the same guild founded again");

  assert.equal(await w.save.deleteCharacter({ playerId: w.id("ann main"), playerKey: "account.ann.main", now: Date.now() }), true);
  const old = w.id("ann main");
  w.seats.splice(w.seats.findIndex((s) => s.sessionId === "ann main"), 1);
  await w.enter("ann main");
  assert.notEqual(w.id("ann main"), old);
  w.guild("ann main", "Starbound");
  none("ann main", "deleted and made again in the same slot");

  w.rest();
  assert.deepEqual(w.act("bob main", CLAIM), { ok: true }, "another account still gets its own");
  const all = w.sql((db) => Number(db.prepare("SELECT sum(qty) AS n FROM item_stacks WHERE item_type_id=?").get(SCROLL)!.n));
  assert.deepEqual([all, w.receipts()], [2, 2]);
});

test("G11.80 full bag or too heavy: nothing given, nothing marked, and the gift waits; a scroll already there takes one more", async (t) => {
  const w = await world(t, ["ann main", "bob main"]);
  w.guild("ann main", "Leafbound");
  w.join("ann main", "bob main");
  const fill = (who: string, scroll: number) =>
    w.sql((db) => {
      const add = db.prepare("INSERT INTO item_stacks(stack_id,player_id,item_type_id,qty,created_at) VALUES(?,?,?,?,1)");
      const has = Number(db.prepare("SELECT count(*) AS n FROM item_stacks WHERE player_id=?").get(w.id(who))!.n);
      db.exec("BEGIN");
      if (scroll) add.run(`${who}-scroll`, w.id(who), SCROLL, scroll);
      for (let i = has + Number(scroll > 0); i < BAG_MAX_STACKS; i++) add.run(`${who}-${i}`, w.id(who), "no-weight", 1);
      db.exec("COMMIT");
    });
  fill("ann main", 0);
  w.rest();
  for (let i = 0; i < 3; i++) assert.equal(w.act("ann main", CLAIM)?.reason, "bag-full");
  assert.deepEqual([await w.scrolls("ann main"), w.receipts(), w.g.hasLevelGift(w.id("ann main"))], [0, 0, false]);
  w.sql((db) => db.prepare(`DELETE FROM item_stacks WHERE stack_id='ann main-${BAG_MAX_STACKS - 1}'`).run());
  assert.deepEqual(w.act("ann main", CLAIM), { ok: true });
  assert.equal(await w.scrolls("ann main"), 1);

  fill("bob main", 4);
  w.rest();
  assert.deepEqual(w.act("bob main", CLAIM), { ok: true });
  assert.equal(await w.scrolls("bob main"), 5);

  // A bag that carries no weight at all, straight through the store.
  const saves = tempSaves(t), s = saves.open({ loot: { maxBagWeight: -1 } });
  const id = (await s.save.loadOrCreatePlayer("account.dan.main", "Dan")).playerId;
  assert.equal(s.save.guilds.create(id, { name: "Heavy", ...LOOK }, NOW).ok, true);
  const db = new DatabaseSync(saves.file);
  db.exec("UPDATE guilds SET level=5");
  db.close();
  assert.equal(s.save.guilds.claimLevelGift(id, NOW).reason, "bag-full");
  assert.equal(s.save.guilds.hasLevelGift(id), false);
});

test("G11.80 a write that fails between the scroll and the receipt leaves neither, and the next press works", async (t) => {
  const w = await world(t, ["ann main"]);
  w.guild("ann main", "Leafbound");
  w.sql((db) => db.exec("CREATE TRIGGER broken BEFORE INSERT ON guild_level_gifts BEGIN SELECT RAISE(ABORT,'disk'); END"));
  t.mock.method(console, "error", () => {});
  assert.equal(w.act("ann main", CLAIM)?.reason, "server-error");
  assert.deepEqual([await w.scrolls("ann main"), w.receipts()], [0, 0]);
  w.sql((db) => db.exec("DROP TRIGGER broken"));
  assert.deepEqual(w.act("ann main", CLAIM), { ok: true });
  await new Promise((r) => setImmediate(r));
  const bag = w.sent.filter((e) => e.type === S2C.inventory).at(-1)?.payload as InventorySnapshot;
  assert.equal(bag.stacks.filter((s) => s.itemTypeId === SCROLL).length, 1, "the bag on the screen gets it at once");
});

test("G11.79 all six cards: a kill counts once, a card pays once, across Thai midnight, Monday, restarts and a power cut", async (t) => {
  const w = await world(t, ["ann main", "bob main"]);
  const id = w.guild("ann main", "Leafbound", 1);
  w.join("ann main", "bob main");
  const a = w.id("ann main"), b = w.id("bob main");
  const total = (g = w.g) => g.guild(id)!.totalExp;
  const midnight = Date.UTC(2026, 11, 31, 17), monday = Date.UTC(2027, 0, 3, 17);
  const goal = take(w.g, a, "hunt", midnight - 1).goal;
  const map = take(w.g, a, "map", midnight - 1), pack = take(w.g, a, "pack", midnight - 1);
  // Both guild mates report the same monster: one count on each card.
  for (let i = 0; i < goal - 1; i++) {
    assert.equal(w.g.recordKill(a, kill(`d${i}`, { mapId: map.mapId! }), midnight - 1), true);
    assert.equal(w.g.recordKill(b, kill(`d${i}`, { mapId: map.mapId! }), midnight - 1), false);
  }
  assert.deepEqual([cardOf(w.g, id, "hunt", midnight - 1).count, cardOf(w.g, id, "map", midnight - 1).state, total()], [goal - 1, "done", 100]);

  // Power cut with the last seconds only in memory: the file as it is now, opened somewhere else.
  const cut = w.saves.file + ".cut";
  for (const end of ["", "-wal"]) if (existsSync(w.saves.file + end)) copyFileSync(w.saves.file + end, cut + end);
  const cold = new DatabaseSync(cut);
  const tx = <T>(fn: () => T): T => { cold.exec("BEGIN"); const v = fn(); cold.exec("COMMIT"); return v; };
  const after = new GuildStore(cold, tx);
  assert.equal(total(after), 100, "a paid card stays paid");
  assert.deepEqual([cardOf(after, id, "map", midnight - 1).state, cardOf(after, id, "hunt", midnight - 1).count], ["done", map.goal], "only the count since then is gone");
  for (let i = 0; i < 50; i++) after.recordKill(a, kill(`again${i}`, { mapId: map.mapId! }), midnight - 1);
  assert.equal(total(after), 100, "and is not paid a second time");
  cold.close();

  // The last monster falls on the other side of midnight: paid once, and the new day's place is used.
  assert.equal(w.g.recordKill(a, kill("last"), midnight), true);
  assert.equal(total(), 200);
  assert.equal(cardOf(w.g, id, "hunt", midnight).state, "done");
  assert.equal(cardOf(w.g, id, "map", midnight).state, "offered");
  await w.restart();
  for (const now of [midnight - 1, midnight, midnight + DAY]) {
    for (let i = 0; i < 50; i++) w.g.recordKill(b, kill(`more${now}-${i}`), now);
    w.g.flush(now);
  }
  assert.equal(total(), 200);
  assert.equal(cardOf(w.g, id, "hunt", midnight + DAY - 1).state, "done");
  assert.equal(cardOf(w.g, id, "hunt", midnight + DAY).state, "offered");

  for (let i = 0; i < pack.goal; i++) w.g.recordKill(b, kill(`p${i}`, { pack: true }), monday - 1);
  assert.equal(total(), 500, "a weekly card is worth three daily ones at level 1");
  await w.restart();
  assert.deepEqual([cardOf(w.g, id, "pack", monday - 1).state, cardOf(w.g, id, "pack", monday).state], ["done", "offered"]);
  assert.equal(w.g.takeCard(a, pack.id, monday - 1).reason, "card-taken");
  assert.equal(w.g.takeCard(a, pack.id, monday).reason, "card-gone", "last week's card");
});

test("G11.79 joining or leaving in the middle of the week: only monsters killed as a member count, and nothing moves along", async (t) => {
  const w = await world(t, ["ann main", "bob main", "cat main"]);
  const leaf = w.guild("ann main", "Leafbound", 1), moon = w.guild("cat main", "Moonbound", 1);
  for (const who of ["ann main", "cat main"]) take(w.g, w.id(who), "pack", Date.now());
  const counts = () => [leaf, moon].map((id) => cardOf(w.g, id, "pack", Date.now()).count);
  let n = 0;
  const hunt = (times: number) => { for (let i = 0; i < times; i++) guildKill(w.id("bob main"), kill(`b${n++}`, { pack: true })); };
  hunt(7);
  assert.deepEqual(counts(), [0, 0], "before joining");
  w.clock(NOW + 2 * DAY);
  w.join("ann main", "bob main");
  hunt(5);
  assert.deepEqual(counts(), [5, 0]);
  assert.deepEqual(w.act("bob main", { action: "leave" }), { ok: true });
  hunt(3);
  assert.deepEqual(counts(), [5, 0], "after leaving");
  w.join("cat main", "bob main");
  hunt(2);
  pumpGuilds();
  assert.deepEqual(counts(), [5, 2]);
  await w.restart();
  assert.deepEqual(counts(), [5, 2]);
});

test("G11.80 the gift opens when the cards bring the guild to level 5, not before", async (t) => {
  const w = await world(t, ["ann main"]);
  const id = w.guild("ann main", "Leafbound", 4);
  w.sql((db) => db.exec("UPDATE guilds SET exp=1400"));
  assert.equal(w.act("ann main", CLAIM)?.reason, "level-locked");
  finish(w.g, w.id("ann main"), "species", Date.now());
  assert.deepEqual([w.g.guild(id)!.level, w.g.guild(id)!.exp], [4, 1500]);
  assert.equal(w.act("ann main", CLAIM)?.reason, "level-locked");
  finish(w.g, w.id("ann main"), "map", Date.now());
  assert.deepEqual([w.g.guild(id)!.level, w.g.guild(id)!.exp], [5, 0]);
  assert.deepEqual(w.act("ann main", CLAIM), { ok: true });
});

test("G11.80 G11.87 every guild command from someone without the right changes nothing in the save, and neither does junk", async (t) => {
  const w = await world(t, ["ann main", "off main", "mem main", "out main", "riv main"]);
  w.guild("ann main", "Leafbound", 10);
  w.guild("riv main", "Rivals", 10);
  w.join("ann main", "off main");
  w.join("ann main", "mem main");
  w.rest();
  assert.deepEqual(w.act("ann main", { action: "role", playerId: w.id("off main"), role: "officer" }), { ok: true });
  w.town();
  const id = guildIdOf(w.id("ann main"))!, card = (kind: GuildQuestKind) => cardOf(w.g, id, kind, Date.now()).id;
  take(w.g, w.id("ann main"), "hunt", Date.now());
  w.g.flush();
  const dump = () =>
    w.sql((db) =>
      ["guilds", "guild_members", "guild_invites", "guild_cards", "guild_profile", "guild_recruitment", "guild_level_gifts", "item_stacks"].map((table) =>
        db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all().map((r) => JSON.stringify(r)),
      ),
    );
  const before = dump();
  const refused = (who: string, message: Record<string, unknown>, reasons: string[]) => {
    w.rest();
    const forged = { ...message, selfId: w.id("ann main"), actorId: w.id("ann main"), role_: "leader", guildId: message.guildId ?? id };
    for (const m of [message, forged]) {
      const answer = w.act(who, m);
      assert.equal(answer?.ok, false, `${who} ${JSON.stringify(m)}`);
      assert.ok(reasons.includes(answer!.reason!), `${who} ${JSON.stringify(m)}: ${answer!.reason}`);
    }
    assert.deepEqual(dump(), before, `${who} ${JSON.stringify(message)}`);
  };
  const leaderOnly = [
    { action: "emblem", emblem: "phoenix" },
    { action: "emblem", emblem: "leaf" },
    { action: "roles", officerName: "Captain", memberName: "Hunter" },
    { action: "profile", description: "ours now", joinNote: "", minLevel: 1, open: false },
    { action: "role", playerId: w.id("mem main"), role: "officer" },
    { action: "transfer", playerId: w.id("mem main") },
    { action: "kick", playerId: w.id("ann main") },
  ];
  for (const who of ["off main", "mem main", "out main"]) for (const m of leaderOnly) refused(who, m, ["no-permission"]);
  for (const m of leaderOnly.slice(4)) refused("riv main", m, ["no-permission"]);
  refused("mem main", { action: "dropQuest", id: card("hunt") }, ["no-permission"]);
  refused("riv main", { action: "dropQuest", id: card("hunt") }, ["card-gone"]);
  refused("riv main", { action: "takeQuest", id: "2026-12-31:hunt:any:1" }, ["card-gone"]);
  for (const m of [CLAIM, { action: "leave" }, { action: "takeQuest", id: card("map") }, { action: "dropQuest", id: card("hunt") }]) refused("out main", m, ["no-guild"]);
  refused("out main", { action: "answer", guildId: id, accept: true }, ["expired"]);
  refused("mem main", { action: "invite", name: "outmain" }, ["no-permission"]);

  const junk: unknown[] = [undefined, null, 0, -1, 1.5, NaN, true, "", " ", "x".repeat(5000), "__proto__", "constructor", "'; DROP TABLE guilds;--", [], ["leaf"], {}, { toString: "x" }];
  t.mock.method(console, "error", (...e: unknown[]) => assert.fail(e.map(String).join(" ")));
  const actions = ["emblem", "roles", "profile", "role", "transfer", "kick", "takeQuest", "dropQuest", "answer", "invite", "create", "nothing", "toString"];
  for (const action of actions)
    for (const j of junk) {
      w.rest();
      const answer = w.act("ann main", { action, emblem: j, officerName: j, memberName: j, playerId: j, role: j, id: j, guildId: j, accept: j, name: j, description: j, color: j, joinNote: j, minLevel: j, open: j });
      assert.equal(answer?.ok, false, `${action} ${JSON.stringify(j)?.slice(0, 40)}`);
    }
  for (const j of junk) {
    w.rest();
    assert.equal(w.act("ann main", j)?.ok, false);
    assert.equal(w.act("ann main", { action: j })?.ok, false);
  }
  assert.deepEqual(dump(), before);

  w.rest();
  assert.deepEqual(w.act("ann main", { action: "emblem", emblem: "phoenix" }), { ok: true }, "the leader may");
  assert.deepEqual(w.act("off main", { action: "dropQuest", id: card("hunt") }), { ok: true }, "and an officer may drop a card");
});
