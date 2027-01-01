// (G11.106) Points of the members who help the guild's cards, and (G11.107 G11.122) how many cards a guild may take.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { GUILD_QUEST, guildPicked, type GuildQuestKind } from "@upclass/shared/guild.ts";
import { partySharers } from "../../src/guild/guild-service.ts";
import { GuildStore, type GuildKill } from "../../src/guild/guild-store.ts";
import { migrate } from "../../src/persistence/schema.ts";
import { tempSaves } from "../persistence/temp-save.ts";
import { cardOf, kill, offerOf, setBoard, take } from "./kills.ts";

/** Thursday 31 December 2026, 17:00 in Thailand. */
const NOW = Date.UTC(2026, 11, 31, 10), MONDAY = Date.UTC(2027, 0, 3, 17);
const LOOK = { description: "", emblem: "leaf", color: "#23574a" };
function fixture(t: { after(fn: () => void): void }) {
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
  const open = () => new GuildStore(db, tx);
  const g = open();
  for (const [id, name] of [["a", "Leafbound"], ["z", "Rivals"]] as const) assert.equal(g.create(id, { name, ...LOOK }, NOW).ok, true);
  const id = g.membership("a")!.id;
  const join = (who: string, now = NOW, from = g) => {
    assert.equal(from.invite("a", who, now).ok, true);
    assert.equal(from.answer(who, id, true, now).ok, true);
  };
  join("b");
  join("c");
  return { db, g, id, open, join, state };
}
const party = (...ids: string[]): Partial<GuildKill> => ({ sharers: () => ids.map((id) => ({ id, level: 5 })) });

test("G11.106 points are what was really added to the cards: every card a monster fits, never past the goal, once per monster", (t) => {
  const { g, id } = fixture(t);
  assert.deepEqual(g.help(id, NOW), {});
  g.recordKill("b", kill("nothing taken"), NOW);
  assert.deepEqual(g.help(id, NOW), {}, "no card, no points");
  const hunt = take(g, "a", "hunt", NOW), map = take(g, "a", "map", NOW);
  g.recordKill("b", kill("1", { mapId: map.mapId! }), NOW);
  g.recordKill("a", kill("1", { mapId: map.mapId! }), NOW);
  g.recordKill("b", kill("1", { mapId: map.mapId! }), NOW);
  g.recordKill("a", kill("2", { mapId: "elsewhere" }), NOW);
  assert.deepEqual(g.help(id, NOW), { b: [2, 2], a: [1, 1] }, "the same monster again gives nothing");
  g.recordKill("a", kill("too low", { hunterLevel: 20 }), NOW);
  assert.deepEqual(g.help(id, NOW).a, [1, 1]);
  // 2 counted so far. 11 bosses are worth 1,100, so 98 are left and the twelfth boss only adds those.
  for (let i = 0; i < 12; i++) g.recordKill("a", kill(`boss${i}`, { mapId: "elsewhere", boss: true }), NOW);
  assert.equal(cardOf(g, id, "hunt", NOW).count, hunt.goal);
  assert.deepEqual(g.help(id, NOW).a, [1 + 1198, 1 + 1198]);
  g.recordKill("z", kill("rival"), NOW);
  assert.equal(g.help(id, NOW).z, undefined);
});

test("G11.106 guild mates of the party who share the EXP get the same points; outsiders and members too far in level get none", (t) => {
  const { g, id } = fixture(t);
  take(g, "a", "hunt", NOW);
  g.recordKill("a", kill("1", party("a", "b", "z")), NOW);
  assert.deepEqual(g.help(id, NOW), { a: [1, 1], b: [1, 1] });
  assert.equal(cardOf(g, id, "hunt", NOW).count, 1, "one monster is still one on the card");
  g.recordKill("a", kill("2", { sharers: () => [{ id: "a", level: 5 }, { id: "c", level: 40 }] }), NOW);
  assert.equal(g.help(id, NOW).c, undefined, "no EXP from it, no points");
  g.recordKill("a", kill("3"), NOW);
  assert.deepEqual(g.help(id, NOW), { a: [3, 3], b: [1, 1] });

  const here = [{ id: "a" }, { id: "b" }, { id: "c" }], partyOf = (p: string) => ({ a: "p", b: "p", c: "q", far: "p" })[p];
  assert.deepEqual([...partySharers("a", here, partyOf)].map((p) => p.id), ["a", "b"], "same party, on this map");
  assert.deepEqual([...partySharers("x", here, partyOf)], [], "no party");
});

test("G11.106 the week starts again on Monday 00:00 in Thailand, the total stays, also after a restart", (t) => {
  const { g, id, open } = fixture(t);
  take(g, "a", "hunt", NOW);
  for (let i = 0; i < 5; i++) g.recordKill("b", kill(`w${i}`), MONDAY - 1);
  assert.deepEqual(g.help(id, MONDAY - 1), { b: [5, 5] });
  assert.deepEqual(g.help(id, MONDAY), { b: [5, 0] }, "nobody has to kill anything for it");
  g.flush(MONDAY - 1);
  const later = open();
  assert.deepEqual([later.help(id, MONDAY - 1), later.help(id, MONDAY)], [{ b: [5, 5] }, { b: [5, 0] }]);
  later.recordKill("b", kill("new week"), MONDAY);
  assert.deepEqual(later.help(id, MONDAY), { b: [6, 1] });
});

test("G11.106 leaving, being kicked, changing guild or being deleted takes the points; coming back starts at 0", (t) => {
  const { db, g, id, open, join } = fixture(t);
  take(g, "a", "hunt", NOW);
  const rows = () => db.prepare("SELECT player_id FROM guild_help ORDER BY player_id").all().map((r) => r.player_id);
  for (const who of ["a", "b", "c"]) g.recordKill(who, kill(who), NOW);
  g.flush(NOW);
  assert.deepEqual(rows(), ["a", "b", "c"]);
  g.recordKill("b", kill("not written yet"), NOW);
  assert.equal(g.manage("a", "b", "kick").ok, true);
  g.flush(NOW);
  assert.deepEqual([rows(), Object.keys(g.help(id, NOW))], [["a", "c"], ["a", "c"]], "a late write brings nothing back");
  join("b", NOW + 1000);
  assert.equal(g.help(id, NOW).b, undefined);
  g.recordKill("b", kill("again"), NOW);
  assert.deepEqual(g.help(id, NOW).b, [1, 1]);

  // An older server does not know the table: someone leaves and joins there, and the old row stays behind.
  g.flush(NOW);
  db.exec("UPDATE guild_members SET joined_at=joined_at+5000 WHERE player_id='c'");
  const later = open();
  assert.deepEqual(Object.keys(later.help(id, NOW)).sort(), ["a", "b"]);
  later.recordKill("c", kill("c again"), NOW);
  later.flush(NOW);
  assert.deepEqual(open().help(id, NOW).c, [1, 1]);

  assert.equal(later.leave("a").ok, true);
  assert.deepEqual(rows(), ["b", "c"]);
  db.exec("UPDATE players SET player_key='deleted.1.key-c' WHERE player_id='c'");
  open();
  assert.deepEqual(rows(), ["b"]);
  later.leave("b");
  assert.deepEqual([rows(), db.prepare("PRAGMA foreign_key_check").all()], [[], []]);
});

test("G11.106 points are written with the counts, once per round; a failed write is tried again and adds nothing twice", (t) => {
  const { db, g, id, open, state } = fixture(t);
  const goal = take(g, "a", "hunt", NOW).goal;
  const saved = () => (db.prepare("SELECT total FROM guild_help WHERE player_id='b'").get() as { total: number } | undefined)?.total;
  for (let i = 0; i < goal - 1; i++) g.recordKill("b", kill(`k${i}`), NOW);
  assert.equal(saved(), undefined, "kills write nothing");
  g.flush(NOW);
  assert.equal(saved(), goal - 1);
  state.broken = true;
  assert.throws(() => g.recordKill("b", kill("last"), NOW), /disk full/);
  assert.equal(saved(), goal - 1);
  state.broken = false;
  g.flush(NOW);
  g.flush(NOW);
  assert.deepEqual([saved(), g.guild(id)!.totalExp, open().help(id, NOW)], [goal, 100, { b: [goal, goal] }], "with the reward, once");
  // A card given up keeps the points of those who hunted for it.
  take(g, "a", "map", NOW);
  const map = cardOf(g, id, "map", NOW);
  g.recordKill("b", kill("m", { mapId: map.mapId! }), NOW);
  assert.equal(g.dropCard("a", map.id).ok, true);
  g.flush(NOW);
  assert.equal(saved(), goal + 1);
});

test("G11.122 three daily and three weekly cards, counted apart; a finished one keeps its place until the period ends, a dropped one frees it", (t) => {
  const { g, id } = fixture(t);
  assert.deepEqual([GUILD_QUEST.offers, GUILD_QUEST.picks], [5, 3]);
  setBoard(g, id, NOW, ["hunt", "map", "species", "dayPack", "dayHigh", "pack", "high", "together", "weekSpecies", "weekElement"]);
  const picked = () => (["daily", "weekly"] as const).map((p) => guildPicked(g.quests(id, NOW)!.cards, p));
  const ask = (who: string, kind: GuildQuestKind) => g.takeCard(who, cardOf(g, id, kind, NOW).id, NOW).reason ?? "ok";
  for (const kind of ["hunt", "map", "pack"] as const) assert.equal(ask("a", kind), "ok");
  assert.deepEqual(picked(), [2, 1]);
  assert.equal(ask("a", "hunt"), "card-taken", "pressed again: the clearer answer first");
  // Two officers press different cards for the last place of the day.
  assert.equal(g.manage("a", "b", "role", "officer").ok, true);
  assert.deepEqual([ask("b", "species"), ask("a", "dayPack"), ...picked()], ["ok", "quest-limit", 3, 1]);
  assert.deepEqual([ask("a", "high"), ask("b", "together"), ask("a", "weekSpecies"), ...picked()], ["ok", "ok", "quest-limit", 3, 3]);
  for (let i = 0; i < 1200; i++) g.recordKill("b", kill(`h${i}`, { mapId: "elsewhere", typeId: "other" }), NOW);
  assert.equal(cardOf(g, id, "hunt", NOW).state, "done");
  assert.deepEqual([ask("a", "dayPack"), ...picked()], ["quest-limit", 3, 3], "finished, and still one of the three");
  assert.equal(g.dropCard("b", cardOf(g, id, "hunt", NOW).id).reason, "card-gone", "a finished one is not dropped for another");
  assert.equal(g.dropCard("b", cardOf(g, id, "map", NOW).id).ok, true);
  assert.deepEqual([ask("a", "dayPack"), ask("a", "map"), ...picked()], ["ok", "quest-limit", 3, 3]);
});

test("G11.107 only the leader and officers take and drop; a role taken away counts at once", (t) => {
  const { g, id } = fixture(t);
  const card = cardOf(g, id, "hunt", NOW).id;
  assert.equal(g.takeCard("b", card, NOW).reason, "no-permission");
  assert.equal(cardOf(g, id, "hunt", NOW).state, "offered");
  g.manage("a", "b", "role", "officer");
  assert.equal(g.takeCard("b", card, NOW).ok, true);
  g.manage("a", "b", "role", "member");
  assert.equal(g.dropCard("b", card).reason, "no-permission");
  assert.equal(take(g, "z", "hunt", NOW).id, card, "the same card of their own guild");
  assert.equal(cardOf(g, id, "hunt", NOW).takenBy, "B", "ours is untouched");
});

test("G11.122 a guild from the server before keeps its cards and counts; they take places of the new day, and more than three are kept", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const a = (await s.save.loadOrCreatePlayer("a", "A")).playerId;
  s.save.guilds.create(a, { name: "Leafbound", ...LOOK }, NOW);
  const id = s.save.guilds.membership(a)!.id;
  await s.save.close();
  // As that server left it: one card of each of its six kinds, nothing about what was drawn.
  const old = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  old.exec("DROP TABLE guild_help; DROP TABLE guild_offers; DROP TABLE guild_card_members");
  const cards = (["hunt", "map", "species", "pack", "high", "together"] as const).map((kind) => ({ ...offerOf(kind, id), id: `old:${kind}`, goal: kind === "map" ? 700 : 300 }));
  for (const c of cards)
    old.prepare("INSERT INTO guild_cards(guild_id,kind,card_id,map_id,type_id,goal,count,exp,taken_by,taken_at) VALUES(?,?,?,?,?,?,?,?,?,?)")
      .run(id, c.kind, c.id, c.mapId ?? null, c.typeId ?? null, c.goal, c.goal - 2, 100, "A", NOW);
  old.close();

  s = saves.open();
  const g = s.save.guilds, next = NOW + 86_400_000;
  const held = (now: number) => g.quests(id, now)!.cards.filter((c) => c.state !== "offered");
  for (const now of [NOW, next])
    assert.deepEqual(held(now).map((c) => [c.id, c.count, c.goal]), cards.map((c) => [c.id, c.goal - 2, c.goal]), "every card with its goal and count");
  assert.deepEqual(g.help(id, NOW), {});
  const offered = (now: number) => g.quests(id, now)!.cards.find((c) => c.period === "daily" && c.state === "offered")!.id;
  assert.equal(g.takeCard(a, offered(next), next).reason, "quest-limit");
  const elsewhere = { mapId: "elsewhere", typeId: "other", hunterLevel: 10 };
  for (const n of [1, 2]) g.recordKill(a, kill(`${n}`, elsewhere), NOW);
  assert.equal(cardOf(g, id, "hunt", NOW).state, "done");
  assert.equal(g.takeCard(a, offered(NOW), NOW).reason, "quest-limit", "it was finished today");
  assert.equal(g.takeCard(a, offered(next), next).ok, true, "tomorrow its place is free");
  assert.deepEqual(held(next).map((c) => c.id).sort(), [...cards.slice(1).map((c) => c.id), held(next).find((c) => !c.id.startsWith("old"))!.id].sort());
});
