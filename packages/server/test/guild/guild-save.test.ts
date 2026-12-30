// (G11.7 review, 30 Dec 2026) Guilds in the save file: added beside the old tables without a new save version,
// so the server version before guilds still opens the file and nothing it knows about changes.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { GuildStore } from "../../src/guild/guild-store.ts";
import { migrate, SCHEMA_VERSION } from "../../src/persistence/schema.ts";
import { tempSaves } from "../persistence/temp-save.ts";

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
  const kind: Row = { sell_requests: "cart", growth_requests: "stats", equip_requests: "equip", storage_requests: "deposit" };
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
  old.exec("DROP TABLE guild_invites; DROP TABLE guild_members; DROP TABLE guilds");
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
  assert.equal(g.recordKill(ids[1]!, "k1", NOW), true);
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
  assert.equal(s.save.guilds.quest(id, NOW)?.count, 1, "a count that was only in memory is written when the server closes");
  await s.save.close();

  // Back on the older server the leader is deleted; it knows no guilds.
  const back = new DatabaseSync(saves.file, { enableForeignKeyConstraints: true });
  back.prepare("UPDATE players SET player_key = 'deleted.1.key-a', name_key = NULL WHERE player_id = ?").run(ids[0]!);
  back.close();
  s = saves.open();
  assert.deepEqual(s.save.guilds.members(id).map((m) => [m.name, m.role]), [["Mira", "leader"]]);
});

test("G11.7 a kill writes nothing; the count is written once per round without waiting for the disk, the reward at once", async (t) => {
  const saves = tempSaves(t);
  const writes: string[] = [];
  const s = saves.open({ sqlite: { onDiskFlush: (op) => writes.push(op) } });
  const a = (await s.save.loadOrCreatePlayer("a", "A")).playerId;
  const g = s.save.guilds;
  g.create(a, draft, NOW);
  const id = g.membership(a)!.id;
  const onDisk = () => look(saves.file, (db) => ({ ...(db.prepare("SELECT quest_count AS count, level, total_exp AS total FROM guilds").get() as Row) }));
  writes.length = 0;
  for (let i = 0; i < 20; i++) assert.equal(g.recordKill(a, `k${i}`, NOW), true);
  assert.deepEqual(onDisk(), { count: 0, level: 1, total: 0 }, "20 kills: the file is untouched");
  assert.equal(g.quest(id, NOW)?.count, 20, "but the hunt already shows them");
  g.flush();
  assert.deepEqual(onDisk(), { count: 20, level: 1, total: 0 });
  assert.deepEqual(writes, [], "and counting never waits for the disk");
  for (let i = 20; i < 30; i++) g.recordKill(a, `k${i}`, NOW);
  assert.deepEqual(onDisk(), { count: 30, level: 2, total: 100 }, "finished: written at once");
  assert.deepEqual(writes, ["guild"], "the reward waits for the disk");
});

test("G11.7 the finished hunt pays exactly once when writing it fails, and again after a restart", () => {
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
    for (let i = 0; i < 29; i++) g.recordKill("a", `k${i}`, NOW);
    broken = true;
    assert.throws(() => g.recordKill("a", "k29", NOW), /disk full/);
    assert.throws(() => g.flush(), /disk full/);
    assert.equal(g.recordKill("a", "k30", NOW), false, "the hunt is over");
    broken = false;
    assert.equal(total(), 0);
    g.flush();
    g.flush();
    assert.equal(total(), 100);
    g = new GuildStore(db, tx);
    assert.equal(g.recordKill("a", "after a restart", NOW), false);
    g.flush();
    assert.equal(total(), 100);
    // The next day starts again from zero with the goal of the new level.
    assert.equal(g.recordKill("a", "next day", NOW + 86_400_000), true);
    assert.deepEqual(g.quest(g.membership("a")!.id, NOW + 86_400_000), { day: "2026-12-31", count: 1, goal: 40, exp: 100 });
  } finally {
    db.close();
  }
});
