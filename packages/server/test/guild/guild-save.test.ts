// (G11.7 review, 30 Dec 2026) Guilds in the save file: added beside the old tables without a new save version,
// so the server version before guilds still opens the file and nothing it knows about changes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { GuildStore } from "../../src/guild/guild-store.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import { tempSaves } from "../persistence/temp-save.ts";
import { cardOf, kill, take } from "./kills.ts";

const NOW = Date.UTC(2026, 11, 30, 10);
const draft = { name: "ใบไม้พเนจร", description: "", emblem: "leaf", color: "#23574a" };
type Row = Record<string, unknown>;
const tablesOf = (db: DatabaseSync) =>
  (db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'guild%' ORDER BY rowid").all() as { name: string }[]).map((r) => r.name);
const dump = (db: DatabaseSync) =>
  Object.fromEntries(tablesOf(db).map((t) => [t, db.prepare(`SELECT rowid AS _r, * FROM ${t} ORDER BY rowid`).all().map((r) => JSON.stringify(r))]));
const structure = (db: DatabaseSync) =>
  db.prepare("SELECT name, sql FROM sqlite_master WHERE tbl_name NOT LIKE 'guild%' ORDER BY name").all().map((r) => JSON.stringify(r));
const look = <T>(file: string, read: (db: DatabaseSync) => T): T => {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    return read(db);
  } finally {
    db.close();
  }
};

/** At least one row in every table that existed before guilds. */
function fillEveryTable(db: DatabaseSync, ids: string[]): void {
  const kind: Row = { sell_requests: "cart", growth_requests: "stats", equip_requests: "equip", storage_requests: "deposit", mail_messages: "admin", name_words: "word" };
  const known: Row = { look: "M01:0:0", map_id: "meadow-01", item_type_id: "slime-jelly", slot: "weapon", value: "{}", layout: "{}" };
  const other = /^(to|friend|target|blocked)_id$/;
  for (const t of tablesOf(db)) {
    if (t === "players") continue;
    const cols = db.prepare(`PRAGMA table_info(${t})`).all() as { name: string; type: string }[];
    const links = db.prepare(`PRAGMA foreign_key_list(${t})`).all() as { from: string; to: string | null; table: string }[];
    for (let i = 0; i < ids.length; i++) {
      const row = cols.map((c) => {
        const link = links.find((l) => l.from === c.name);
        if (link?.table === "players" || c.name === "player_id") return ids[other.test(c.name) ? (i + 1) % ids.length : i]!;
        if (link) return ((db.prepare(`SELECT ${link.to ?? "rowid"} AS v FROM ${link.table} ORDER BY rowid LIMIT 1 OFFSET ${i}`).get() as Row | undefined)?.v ?? null) as string | null;
        if (c.name === "kind" && kind[t]) return kind[t] as string;
        if (t === "market_listings" && c.name === "status") return "active"; // (G14.8) the table only takes its own three words
        if (t === "name_tries" && c.name === "result") return "ok"; // (G1.46)
        if (c.type !== "TEXT") return c.name === "id" ? 1 : i + 1;
        return c.name in known ? (known[c.name] as string) : /json|items/.test(c.name) ? "{}" : `${t}-${i}`;
      });
      db.prepare(`INSERT OR IGNORE INTO ${t} VALUES (${row.map(() => "?").join(",")})`).run(...row);
    }
    assert.ok((db.prepare(`SELECT count(*) AS n FROM ${t}`).get() as { n: number }).n > 0, `${t} has a row`);
  }
  db.exec("UPDATE players SET level = 12, exp = 345, coins = 6789");
}

test("G11.7 a full save from before guilds keeps every row, gets the guild tables, opens again and stays readable by the older server", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const ids = [];
  for (const [key, name] of [["key-a", "Aster"], ["key-b", "Mira"], ["key-c", "Theo"]] as const) ids.push((await s.save.loadOrCreatePlayer(key, name)).playerId);
  await s.save.close();
  const old = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  old.exec("DROP TABLE guild_points; DROP TABLE guild_help; DROP TABLE guild_level_gifts; DROP TABLE guild_cards; DROP TABLE guild_invites; DROP TABLE guild_members; DROP TABLE guilds");
  fillEveryTable(old, ids);
  const rows = dump(old), shape = structure(old);
  old.close();

  s = saves.open();
  const g = s.save.guilds;
  assert.equal(g.membership(ids[0]!), undefined);
  assert.equal(g.create(ids[0]!, draft, NOW).ok, true);
  const id = g.membership(ids[0]!)!.id;
  assert.equal(g.invite(ids[0]!, ids[1]!, NOW).ok, true);
  assert.equal(g.answer(ids[1]!, id, true, NOW).ok, true);
  take(g, ids[0]!, "hunt", NOW);
  assert.equal(g.recordKill(ids[1]!, kill("k1"), NOW), true);
  await s.save.close();
  look(saves.file, (db) => {
    assert.deepEqual(dump(db), rows, "every row of every older table");
    assert.deepEqual(structure(db), shape, "older tables keep their shape");
    // The server before guilds refuses any save with a higher number than its own (schema.ts migrate).
    assert.equal((db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, 14);
    assert.equal(SCHEMA_VERSION, 14);
    assert.equal((db.prepare("PRAGMA integrity_check").get() as { integrity_check: string }).integrity_check, "ok");
    assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
  });

  s = saves.open();
  assert.deepEqual(s.save.guilds.members(id).map((m) => [m.name, m.role]), [["Aster", "leader"], ["Mira", "member"]]);
  assert.deepEqual(s.save.guilds.help(id, NOW), { [ids[1]!]: [1, 1] });
  assert.equal(cardOf(s.save.guilds, id, "hunt", NOW).count, 1, "a count that was only in memory is written when the server closes");
  await s.save.close();

  // Back on the older server the leader is deleted; it knows no guilds.
  const back = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  back.prepare("UPDATE players SET player_key = 'deleted.1.key-a', name_key = NULL WHERE player_id = ?").run(ids[0]!);
  back.close();
  s = saves.open();
  assert.deepEqual(s.save.guilds.members(id).map((m) => [m.name, m.role]), [["Mira", "leader"]]);
});

test("G11.7 G11.79 kills write nothing; the count is written once per round without waiting for the disk, the reward at once", async (t) => {
  const saves = tempSaves(t);
  const writes: string[] = [];
  const s = saves.open({ sqlite: { onDiskFlush: (op) => writes.push(op) } });
  const a = (await s.save.loadOrCreatePlayer("a", "A")).playerId;
  const g = s.save.guilds;
  g.create(a, draft, NOW);
  const id = g.membership(a)!.id;
  const goal = take(g, a, "hunt", NOW).goal;
  const onDisk = () => look(saves.file, (db) => ({ ...(db.prepare("SELECT c.count, g.level, g.total_exp AS total FROM guilds g JOIN guild_cards c ON c.guild_id=g.id").get() as Row) }));
  writes.length = 0;
  for (let i = 0; i < goal - 10; i++) assert.equal(g.recordKill(a, kill(`k${i}`), NOW), true);
  assert.deepEqual(onDisk(), { count: 0, level: 1, total: 0 }, "1,190 kills: the file is untouched");
  assert.equal(cardOf(g, id, "hunt", NOW).count, goal - 10, "but the card already shows them");
  g.flush(NOW);
  assert.deepEqual(onDisk(), { count: goal - 10, level: 1, total: 0 });
  assert.deepEqual(writes, [], "and counting never waits for the disk");
  for (let i = goal - 10; i < goal; i++) g.recordKill(a, kill(`k${i}`), NOW);
  assert.deepEqual(onDisk(), { count: goal, level: 1, total: 100 }, "finished: written at once");
  assert.deepEqual(writes, ["guild"], "the reward waits for the disk");
});

test("G11.7 G11.79 a finished card pays exactly once when writing it fails, and not again after a restart", () => {
  const db = new DatabaseSync(":memory:", { enableForeignKeyConstraints: true });
  try {
    migrate(db);
    db.exec("INSERT INTO players (player_id, player_key, name, level, created_at, updated_at) VALUES ('a', 'key-a', 'A', 1, 1, 1)");
    let broken = false;
    const tx = <T>(fn: () => T): T => {
      if (broken) throw new Error("disk full");
      db.exec("BEGIN");
      const value = fn();
      db.exec("COMMIT");
      return value;
    };
    const total = () => (db.prepare("SELECT total_exp AS n FROM guilds").get() as { n: number }).n;
    let g = new GuildStore(db, tx);
    g.create("a", draft, NOW);
    const goal = take(g, "a", "hunt", NOW).goal,
      id = g.membership("a")!.id;
    for (let i = 1; i < goal; i++) g.recordKill("a", kill(`k${i}`), NOW);
    broken = true;
    assert.throws(() => g.recordKill("a", kill("last"), NOW), /disk full/);
    assert.throws(() => g.flush(NOW), /disk full/);
    assert.equal(g.recordKill("a", kill("one more"), NOW), false, "the card is full");
    broken = false;
    assert.equal(total(), 0);
    g.flush(NOW);
    g.flush(NOW);
    assert.equal(total(), 100);
    g = new GuildStore(db, tx);
    assert.equal(cardOf(g, id, "hunt", NOW).state, "done");
    assert.equal(g.recordKill("a", kill("after a restart"), NOW), false);
    g.flush(NOW);
    assert.equal(total(), 100);
  } finally {
    db.close();
  }
});

test("G11.89 a guild from the single daily hunt keeps its level and EXP, only the unfinished hunt is gone; the older server still opens the file", async (t) => {
  const saves = tempSaves(t);
  let s = saves.open();
  const a = (await s.save.loadOrCreatePlayer("a", "A")).playerId;
  s.save.guilds.create(a, draft, NOW);
  const id = s.save.guilds.membership(a)!.id;
  await s.save.close();
  // As the server before this one left it: level 3 with 250 of 300 EXP, 17 of today's 50 monsters.
  const old = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  old.exec("DROP TABLE guild_points; DROP TABLE guild_help; DROP TABLE guild_cards; UPDATE guilds SET level=3, exp=250, total_exp=550, quest_day='2026-12-30', quest_count=17, quest_goal=50");
  old.close();

  s = saves.open();
  const g = s.save.guilds,
    now = () => { const x = g.guild(id)!; return [x.level, x.exp, x.totalExp]; };
  assert.deepEqual(now(), [3, 250, 550]);
  assert.deepEqual(g.quests(id, NOW)!.cards.filter(c => c.period === "daily").map((c) => [c.state, c.count]), Array(5).fill(["offered", 0]));
  const goal = take(g, a, "hunt", NOW).goal;
  assert.equal(goal, 2400);
  for (let i = 0; i < goal; i++) g.recordKill(a, kill(`k${i}`), NOW);
  assert.deepEqual(now(), [3, 350, 650], "level 3 now needs 900, so nothing jumps");
  await s.save.close();
  look(saves.file, (db) => {
    assert.deepEqual({ ...(db.prepare("SELECT quest_day, quest_count, quest_goal FROM guilds").get() as Row) }, { quest_day: "2026-12-30", quest_count: 17, quest_goal: 50 }, "what the older server reads is left alone");
    assert.equal((db.prepare("PRAGMA user_version").get() as { user_version: number }).user_version, 14);
  });
  // The older server knows no cards: when it deletes the last member's guild, they go with it.
  const back = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  back.exec("DELETE FROM guild_members; DELETE FROM guilds");
  assert.equal((back.prepare("SELECT count(*) AS n FROM guild_cards").get() as { n: number }).n, 0);
  back.close();
});
