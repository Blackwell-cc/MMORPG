// (G11.111) The guild's own points, and (G11.112) weekly cards of days while cards already taken keep their numbers.
import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { GuildStore, type GuildKill } from "../../src/guild/guild-store.ts";
import { migrate } from "../../src/persistence/schema.ts";
import { tempSaves } from "../persistence/temp-save.ts";
import { cardOf, kill, take } from "./kills.ts";

/** Thursday 31 December 2026, 17:00 in Thailand. */
const NOW = Date.UTC(2026, 11, 31, 10), MONDAY = Date.UTC(2027, 0, 3, 17);
const LOOK = { description: "", emblem: "leaf", color: "#23574a" };
function fixture(t: TestContext) {
  const db = new DatabaseSync(":memory:", { enableForeignKeyConstraints: true });
  t.after(() => db.close());
  migrate(db);
  for (const id of ["a", "b", "c", "z"])
    db.prepare("INSERT INTO players(player_id,player_key,name,level,created_at,updated_at) VALUES(?,?,?,?,?,?)").run(id, `key-${id}`, id.toUpperCase(), 5, NOW, NOW);
  const state = { broken: false };
  const tx = <T>(fn: () => T): T => {
    db.exec("BEGIN");
    try {
      const value = fn();
      if (state.broken) throw new Error("disk full");
      db.exec("COMMIT");
      return value;
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  };
  const open = () => new GuildStore(db, tx), g = open();
  for (const [who, name] of [["a", "Leafbound"], ["z", "Rivals"]] as const) assert.equal(g.create(who, { name, ...LOOK }, NOW).ok, true);
  const id = g.membership("a")!.id;
  for (const who of ["b", "c"]) {
    assert.equal(g.invite("a", who, NOW).ok, true);
    assert.equal(g.answer(who, id, true, NOW).ok, true);
  }
  const points = (from: GuildStore = g) => { from.flush(NOW); return from.ranking().find((x) => x.id === id)?.points; };
  return { db, g, id, open, state, points };
}
const party = (...ids: string[]): Partial<GuildKill> => ({ sharers: () => ids.map((id) => ({ id, level: 5 })) });

test("G11.111 guild points are what the cards really got, once per monster, and nobody leaving takes any away", (t) => {
  const { db, g, id, open, points } = fixture(t);
  assert.equal(points(), 0);
  g.recordKill("b", kill("nothing taken"), NOW);
  assert.equal(points(), 0);
  const map = (take(g, "a", "hunt", NOW), take(g, "a", "map", NOW));
  g.recordKill("b", kill("1", { mapId: map.mapId!, ...party("a", "b", "c") }), NOW);
  g.recordKill("a", kill("1", { mapId: map.mapId! }), NOW);
  assert.equal(points(), 2, "two cards, however many shared it");
  g.recordKill("c", kill("2", { mapId: "elsewhere" }), NOW);
  assert.equal(points(), 3);
  const again = open();
  assert.equal(points(again), 3, "after a restart");
  assert.deepEqual(again.summary(id), again.ranking().find((x) => x.id === id), "one guild alone reads the same as in the ranking");
  assert.deepEqual([again.summary(id)!.members, again.summary(id)!.capacity, again.summary("nobody")], [3, 10, undefined]);
  assert.equal(again.manage("a", "b", "kick").ok, true);
  assert.equal(again.leave("c").ok, true);
  assert.equal(points(again), 3);
  assert.equal(again.ranking().find((x) => x.points === 3)!.members, 1);
  assert.equal(again.dropCard("a", map.id).ok, true);
  assert.equal(points(again), 3, "a card given up neither");
  again.recordKill("a", kill("3", { mapId: "elsewhere" }), NOW);
  assert.equal(points(again), 4);
  assert.equal(again.leave("a").ok, true);
  assert.deepEqual([points(again), db.prepare("SELECT count(*) AS n FROM guild_points").get()!.n], [undefined, 1], "gone only with the guild");
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
});

test("G11.111 a deleted character leaves its points with the guild", (t) => {
  const { db, g, open, points } = fixture(t);
  take(g, "a", "hunt", NOW);
  for (let i = 0; i < 5; i++) g.recordKill("c", kill(`c${i}`), NOW);
  assert.equal(points(), 5);
  db.exec("UPDATE players SET player_key='deleted.1.key-c' WHERE player_id='c'");
  const again = open();
  assert.deepEqual([again.membership("c"), points(again)], [undefined, 5]);
});

test("G11.111 points are written with the counts; a failed write is tried again and adds nothing twice", (t) => {
  const { db, g, id, open, state, points } = fixture(t);
  const goal = take(g, "a", "hunt", NOW).goal, saved = () => db.prepare("SELECT points FROM guild_points WHERE guild_id=?").get(id)!.points;
  for (let i = 0; i < goal - 1; i++) g.recordKill("b", kill(`k${i}`), NOW);
  assert.equal(saved(), 0, "kills write nothing");
  state.broken = true;
  assert.throws(() => g.recordKill("b", kill("last"), NOW), /disk full/);
  assert.equal(saved(), 0);
  state.broken = false;
  g.flush(NOW);
  g.flush(NOW);
  assert.deepEqual([saved(), points(open()), g.guild(id)!.totalExp], [goal, goal, 100]);
});

test("G11.111 guilds from before the points start once from their cards, and the older server still opens the file", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const a = (await s.save.loadOrCreatePlayer("a", "A")).playerId, b = (await s.save.loadOrCreatePlayer("b", "B")).playerId, c = (await s.save.loadOrCreatePlayer("c", "C")).playerId;
  for (const [who, name] of [[a, "Cards"], [b, "Helpers"], [c, "Nothing"]] as const) assert.equal(s.save.guilds.create(who, { name, ...LOOK }, NOW).ok, true);
  const ids = [a, b, c].map((who) => s.save.guilds.membership(who)!.id);
  await s.save.close();
  const old = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  old.exec("DROP TABLE guild_points");
  const card = old.prepare("INSERT INTO guild_cards(guild_id,kind,card_id,goal,count,exp,taken_by,taken_at,done_in) VALUES(?,?,?,?,?,?,?,?,?)");
  card.run(ids[0]!, "hunt", "h", 1200, 1200, 100, "A", NOW, "2026-12-31");
  card.run(ids[0]!, "pack", "p", 2200, 900, 200, "A", NOW, null);
  card.run(ids[1]!, "hunt", "h", 1200, 10, 100, "B", NOW, null);
  old.prepare("INSERT INTO guild_help VALUES(?,?,?,?,?,?)").run(b, ids[1]!, NOW, 3000, "2026-12-28", 3000);
  old.close();

  const list = () => s.save.guilds.ranking().map((x) => [x.name, x.points]);
  s = saves.open();
  assert.deepEqual(list(), [["Helpers", 3000], ["Cards", 2100], ["Nothing", 0]]);
  assert.equal(s.save.guilds.recordKill(a, kill("one", { pack: true }), NOW), true);
  await s.save.close();
  for (let i = 0; i < 2; i++) {
    s = saves.open();
    assert.deepEqual(list(), [["Helpers", 3000], ["Cards", 2101], ["Nothing", 0]], "never from the cards again");
    await s.save.close();
  }
  // Release 3171730a0 does not know the table: its own deletions still work, and what is left stays.
  const back = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  assert.equal(back.prepare("PRAGMA user_version").get()!.user_version, 14);
  back.exec(`DELETE FROM guild_members WHERE guild_id='${ids[2]}'; DELETE FROM guilds WHERE id='${ids[2]}'`);
  back.close();
  s = saves.open();
  assert.deepEqual(list(), [["Helpers", 3000], ["Cards", 2101]]);
  await s.save.close();
});

test("G11.112 cards taken before the change keep their goal and EXP, and a finished one does not come back this week", (t) => {
  const { db, id, open } = fixture(t);
  const old = db.prepare("INSERT INTO guild_cards(guild_id,kind,card_id,goal,count,exp,taken_by,taken_at,done_in) VALUES(?,?,?,?,?,?,?,?,?)");
  old.run(id, "pack", "2026-12-28:pack:any:2200", 2200, 2198, 200, "A", NOW, null);
  old.run(id, "high", "2026-12-28:high:any:2400", 2400, 2400, 200, "A", NOW, "2026-12-28");
  const g = open(), see = (kind: "pack" | "high" | "together", now = NOW) => { const c = cardOf(g, id, kind, now); return [c.state, c.count, c.goal, c.exp]; };
  assert.deepEqual([see("pack"), see("high"), see("together")], [["active", 2198, 2200, 200], ["done", 2400, 2400, 200], ["offered", 0, 22000, 300]]);
  assert.equal(g.takeCard("a", "2026-12-28:high:any:24000", NOW).reason, "card-gone");
  db.prepare("UPDATE guilds SET level=5 WHERE id=?").run(id);
  assert.deepEqual(see("pack"), ["active", 2198, 2200, 200], "nor when the guild's level goes up");
  for (const n of [1, 2, 3]) g.recordKill("a", kill(`p${n}`, { pack: true, hunterLevel: 10 }), NOW);
  assert.deepEqual([see("pack"), g.guild(id)!.totalExp], [["done", 2200, 2200, 200], 200]);
  assert.deepEqual([see("pack", MONDAY - 1)[0], see("high", MONDAY - 1)[0]], ["done", "done"]);
  assert.deepEqual([see("pack", MONDAY), see("high", MONDAY)], [["offered", 0, 46000, 700], ["offered", 0, 50000, 700]], "the new numbers from Monday");
});
