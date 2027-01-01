// (G1.28 แชมป์ ทีม H 23 ธ.ค. 2026) ลบตัวละคร: เทียบชื่อ ช่องของบัญชีเท่านั้น ยังอยู่ในเกมลบไม่ได้ ข้อมูลไม่หาย เพื่อนหายทั้งสองฝั่ง
// ช่องกับชื่อว่างให้สร้างใหม่ (ตัวละครใหม่เริ่มใหม่หมด) · ส่งซ้ำ · ปิดเปิดเซิร์ฟเวอร์ · ตัวละครเดิมที่ผูกบัญชี (login_characters)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createServer } from "node:http";
import { once } from "node:events";
import type { DatabaseSync } from "node:sqlite";
import { ITEM } from "@upclass/shared/data/items.ts";
import { Accounts, AccountError } from "../../src/auth/accounts.ts";
import { CharacterEntry } from "../../src/auth/character-entry.ts";
import { accountSetup } from "../../src/auth/setup.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { parseTombstone } from "../../src/persistence/deleted-character.ts";
import { setNoviceMode } from "../../src/growth/novice-mode.ts";
import { PresenceBoard } from "../../src/world/presence.ts";

const fastDerive = async (password: string, salt: string) => createHash("sha512").update(salt + "\0" + password).digest();
type Row = Record<string, unknown>;

function open(file: string, presence: PresenceBoard, now: () => number) {
  const services = createDurableServices(file, { sqlite: { checkpointWorker: false } });
  const accounts = new Accounts(file, Date.now, { derive: fastDerive });
  const entry = new CharacterEntry(accounts, services.save, { presence: () => presence, now });
  return { services, accounts, entry, close: async () => { accounts.close(); await services.save.close(); } };
}

async function account(accounts: Accounts, name: string): Promise<string> {
  const { token } = await accounts.register(name, "Test12345");
  return accounts.session(token)!.id;
}

const idOf = (db: DatabaseSync, key: string) => (db.prepare("SELECT player_id FROM players WHERE player_key = ?").get(key) as Row | undefined)?.player_id as string | undefined;

const count = (db: DatabaseSync, sql: string, ...args: string[]) => Number((db.prepare(sql).get(...args) as Row).n);

/** ทุกแถวที่อ้างถึงผู้เล่นนี้ นอกจาก players เอง (เรียงคงที่) */
function rowsOf(db: DatabaseSync, id: string, skip: readonly string[] = []): Record<string, Row[]> {
  const out: Record<string, Row[]> = {};
  const tables = (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all() as Row[]).map((r) => String(r.name));
  for (const table of tables) {
    if (table === "players" || skip.includes(table)) continue;
    const cols = (db.prepare(`PRAGMA table_info(${table})`).all() as Row[]).map((r) => String(r.name)).filter((c) => /^(player_id|friend_id|from_id|to_id|blocker_id|blocked_id)$/.test(c));
    if (cols.length === 0) continue;
    const rows = db.prepare(`SELECT * FROM ${table} WHERE ${cols.map((c) => `${c} = ?`).join(" OR ")} ORDER BY rowid`).all(...cols.map(() => id)) as Row[];
    if (rows.length) out[table] = rows;
  }
  return out;
}

/** จำนวนแถวต่อตาราง (เทียบตัวละครใหม่กับตัวละครใหม่อีกตัว) */
const shape = (rows: Record<string, Row[]>) => Object.fromEntries(Object.entries(rows).map(([t, r]) => [t, r.length]));

test("G1.28 delete: name check, own slots only, online refused, data kept, friends both ways gone, slot and name free", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "g128-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  setNoviceMode(true);
  t.after(() => setNoviceMode(false));
  const presence = new PresenceBoard();
  let clock = 1_800_000_000_000;
  const file = join(dir, "game.sqlite");
  let s = open(file, presence, () => clock);
  try {
    const a = await account(s.accounts, "ownerone");
    const b = await account(s.accounts, "ownertwo");
    const c = await account(s.accounts, "ownerthree");
    for (const [acc, slot, name] of [[a, "main", "Aster"], [a, "extra", "Mira"], [a, "third", "Rowan"], [b, "main", "Bryn"], [b, "extra", "Cato"], [b, "third", "Dawn"]] as const) {
      assert.equal((await s.entry.create(acc, { slot, name, appearance: "F05:9:2" })).ok, true, name);
    }
    const db = s.accounts.db;
    const id = (acc: string, slot: string) => idOf(db, s.accounts.slotKey(acc, slot))!;
    const aster = id(a, "main"), mira = id(a, "extra"), rowan = id(a, "third");
    const bryn = id(b, "main"), cato = id(b, "extra"), dawn = id(b, "third");
    // ของ เลเวล และเงินของ Aster (ต้องอยู่กับ player_id เดิมหลังลบ)
    db.prepare("UPDATE players SET level = 7, exp = 55 WHERE player_id = ?").run(aster);
    db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, ?)").run(randomUUID(), aster, ITEM.slimeJelly, 9, clock);
    db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, ?)").run(randomUUID(), aster, ITEM.coin, 1234, clock);
    db.prepare("INSERT INTO storage_stacks (player_id, slot, item_type_id, qty, created_at, updated_at) VALUES (?, 0, ?, 3, ?, ?)").run(aster, ITEM.slimeJelly, clock, clock);
    // เพื่อน: Aster↔Bryn · Cato→Aster รอตอบ · Aster→Dawn รอตอบ · Mira↔Bryn (ต้องอยู่จนลบ Mira) · Bryn บล็อก Aster
    const friend = (playerId: string, targetId: string, action: "request" | "accept") => s.services.save.commitFriend({ playerId, targetId, action, blocked: false, now: ++clock });
    assert.equal((await friend(aster, bryn, "request")).ok, true);
    assert.equal((await friend(bryn, aster, "accept")).ok, true);
    assert.equal((await friend(mira, bryn, "request")).ok, true);
    assert.equal((await friend(bryn, mira, "accept")).ok, true);
    assert.equal((await friend(cato, aster, "request")).ok, true);
    assert.equal((await friend(aster, dawn, "request")).ok, true);
    assert.equal(await s.services.save.setBlock(bryn, aster, true, ++clock), true);
    assert.equal(await s.services.save.setBlock(aster, cato, true, ++clock), true);

    // ข้อมูลผิด = AccountError 400 · ช่องไม่มีจริง = 400
    await assert.rejects(s.entry.delete(a, { slot: "main" }), (e) => e instanceof AccountError && e.status === 400);
    await assert.rejects(s.entry.delete(a, null), (e) => e instanceof AccountError && e.status === 400);
    await assert.rejects(s.entry.delete(a, { slot: "fourth", name: "Aster" }), (e) => e instanceof AccountError && e.status === 400);
    // ช่องของบัญชีตัวเองเท่านั้น: บัญชีอื่นพิมพ์ชื่อ Aster ถึง Bryn (ช่อง main ของตัวเอง) · บัญชีที่ไม่มีตัวละคร = empty
    assert.deepEqual(await s.entry.delete(b, { slot: "main", name: "Aster" }), { ok: false, reason: "name-mismatch" });
    assert.deepEqual(await s.entry.delete(c, { slot: "main", name: "Aster" }), { ok: false, reason: "empty" });
    assert.deepEqual(await s.entry.delete(a, { slot: "main", name: "Astor" }), { ok: false, reason: "name-mismatch" });
    assert.deepEqual(await s.entry.delete(a, { slot: "main", name: "" }), { ok: false, reason: "name-mismatch" });

    // อยู่ในห้อง / ที่นั่งรอต่อใหม่ (ที่นั่งยังลงทะเบียน) / กำลังเข้าห้อง / ห้องที่เพิ่งออกยังบันทึกไม่เสร็จ = online
    presence.sit({ playerId: aster, mapId: "meadow-01", roomId: "room-1", roomName: "field", release: async () => {} });
    assert.deepEqual(await s.entry.delete(a, { slot: "main", name: "Aster" }), { ok: false, reason: "online" });
    let finish!: () => void;
    presence.stand(aster, "room-1", new Promise<void>((r) => (finish = r)));
    assert.equal(presence.where(aster), undefined);
    assert.deepEqual(await s.entry.delete(a, { slot: "main", name: "Aster" }), { ok: false, reason: "online" });
    finish();
    await presence.settled(aster);
    await new Promise((r) => setImmediate(r));
    assert.equal(presence.isSettling(aster), false);
    const hold = s.entry.enter(aster)!;
    assert.deepEqual(await s.entry.delete(a, { slot: "main", name: "Aster" }), { ok: false, reason: "online" });
    hold();
    hold(); // ปล่อยซ้ำไม่ลดจองของคนอื่น
    assert.equal(idOf(db, s.accounts.slotKey(a, "main")), aster, "ยังไม่ถูกลบ");

    const before = rowsOf(db, aster, ["friend_links", "friend_requests"]);
    const otherBefore = [mira, rowan, bryn, cato, dawn].map((p) => rowsOf(db, p, ["friend_links", "friend_requests", "chat_blocks"]));
    clock = 1_800_000_100_000;
    const done = await s.entry.delete(a, { slot: "main", name: "  aster " });
    assert.equal(done.ok, true);
    assert.deepEqual(done.ok && done.slots.map((x) => x.character?.name ?? null), [null, "Mira", "Rowan"]);
    assert.deepEqual(done.ok && done.slots.map((x) => x.slot), ["main", "extra", "third"]);
    assert.deepEqual(done.ok && done.slots, await s.entry.roster(a), "รูปเดียวกับ /characters");

    // แถวเดิมอยู่ครบ: กุญแจเป็นป้าย ชื่อไม่จองแล้ว เลเวลกับของอยู่กับ player_id เดิม
    const row = db.prepare("SELECT player_key, name, name_key, name_chosen, level, exp FROM players WHERE player_id = ?").get(aster) as Row;
    assert.deepEqual(parseTombstone(String(row.player_key)), { deletedAt: 1_800_000_100_000, playerKey: s.accounts.slotKey(a, "main") });
    assert.deepEqual({ name: row.name, nameKey: row.name_key, chosen: row.name_chosen, level: row.level, exp: row.exp }, { name: "Aster", nameKey: null, chosen: 1, level: 7, exp: 55 });
    assert.deepEqual(rowsOf(db, aster, ["friend_links", "friend_requests"]), before, "ของ ประวัติ บล็อก อยู่ครบ");
    assert.deepEqual([mira, rowan, bryn, cato, dawn].map((p) => rowsOf(db, p, ["friend_links", "friend_requests", "chat_blocks"])), otherBefore, "ตัวละครอื่นไม่เปลี่ยน");
    // เพื่อนและคำขอหายทั้งสองฝั่ง · เพื่อนคู่อื่นอยู่
    assert.equal(count(db, "SELECT COUNT(*) AS n FROM friend_links WHERE player_id = ? OR friend_id = ?", aster, aster), 0);
    assert.equal(count(db, "SELECT COUNT(*) AS n FROM friend_requests WHERE from_id = ? OR to_id = ?", aster, aster), 0);
    assert.deepEqual((await s.services.save.friendGraph(bryn)).friends.map((f) => f.friendId), [mira]);
    assert.deepEqual((await s.services.save.friendGraph(cato)).outgoing, []);
    assert.deepEqual((await s.services.save.friendGraph(dawn)).incoming, []);
    // ค้นชื่อไม่เจอ ไม่มีบัตร ไม่อยู่ในรายการบล็อกของคนอื่น · ส่งคำขอถึงรหัสเดิมไม่ได้
    assert.equal(await s.services.save.findPlayerByName("Aster"), undefined);
    assert.equal(await s.services.save.findPlayerByName("aster"), undefined);
    assert.deepEqual(await s.services.save.playerCards([aster, bryn]).then((cards) => cards.map((x) => x.playerId)), [bryn]);
    assert.deepEqual((await s.services.save.blockList(bryn)).map((x) => x.playerId), []);
    assert.deepEqual(await friend(bryn, aster, "request"), { ok: false, reason: "not-found" });

    // ส่งซ้ำ = empty ไม่เขียนอะไร
    const again = rowsOf(db, aster);
    assert.deepEqual(await s.entry.delete(a, { slot: "main", name: "Aster" }), { ok: false, reason: "empty" });
    assert.deepEqual(rowsOf(db, aster), again);

    // สร้างใหม่ชื่อเดิมในช่องเดิม: ตัวละครใหม่เริ่มใหม่หมด (เหมือนตัวละครใหม่ของบัญชีอื่น) ชุดเริ่มต้นปกติ
    const fresh = await s.entry.create(a, { slot: "main", name: "Aster", appearance: "M08:1:4" });
    assert.equal(fresh.ok, true);
    const aster2 = id(a, "main");
    assert.notEqual(aster2, aster);
    assert.equal((await s.entry.create(c, { slot: "main", name: "Control", appearance: "M08:1:4" })).ok, true);
    const control = id(c, "main");
    assert.deepEqual(shape(rowsOf(db, aster2)), shape(rowsOf(db, control)), "แถวเหมือนตัวละครใหม่ทุกตาราง");
    const roster = (await s.entry.roster(a))[0]!.character!;
    assert.deepEqual({ name: roster.name, level: roster.level, appearance: roster.appearance }, { name: "Aster", level: 1, appearance: "M08:1:4" });
    assert.deepEqual(roster.equipment.map((e) => e.itemTypeId).sort(), [ITEM.starterShield, ITEM.starterSword].sort());
    assert.equal(count(db, "SELECT COUNT(*) AS n FROM item_stacks WHERE player_id = ? AND item_type_id IN (?, ?)", aster2, ITEM.coin, ITEM.slimeJelly), 0);
    assert.equal(count(db, "SELECT COUNT(*) AS n FROM storage_stacks WHERE player_id = ?", aster2), 0);
    assert.equal(count(db, "SELECT COUNT(*) AS n FROM item_stacks WHERE player_id = ?", aster), 5, "ของเดิม (เหรียญ เมือกสไลม์ ยาเริ่มเกม 2 กอง G7.116 และใบวาป G7.175) ยังอยู่กับตัวที่ลบ");
    assert.deepEqual(await s.services.save.findPlayerByName("Aster"), { playerId: aster2 });

    // ลบได้ทุกช่อง (Mira ↔ Bryn หายด้วย)
    assert.equal((await s.entry.delete(a, { slot: "extra", name: "Mira" })).ok, true);
    assert.equal((await s.entry.delete(a, { slot: "third", name: "ROWAN" })).ok, true);
    assert.equal((await s.entry.delete(a, { slot: "main", name: "Aster" })).ok, true);
    assert.deepEqual((await s.entry.roster(a)).map((x) => x.character), [null, null, null]);
    assert.deepEqual((await s.services.save.friendGraph(bryn)).friends, []);
    assert.deepEqual((await s.entry.roster(b)).map((x) => x.character?.name), ["Bryn", "Cato", "Dawn"]);

    // ปิดเปิดเซิร์ฟเวอร์: ช่องยังว่าง ป้ายยังอยู่ สร้างใหม่ได้
    await s.close();
    s = open(file, presence, () => clock);
    assert.deepEqual((await s.entry.roster(a)).map((x) => x.character), [null, null, null]);
    const tombs = s.accounts.db.prepare("SELECT player_id, level FROM players WHERE player_key LIKE 'deleted.%' ORDER BY level DESC, player_id").all() as Row[];
    assert.equal(tombs.length, 4);
    assert.deepEqual({ ...tombs[0] }, { player_id: aster, level: 7 });
    assert.equal((await s.entry.create(a, { slot: "third", name: "Rowan", appearance: "F01:0:1" })).ok, true);
    assert.deepEqual((await s.entry.roster(a)).map((x) => x.character?.name ?? null), [null, null, "Rowan"]);
  } finally {
    await s.close();
  }
});

test("G1.28 a linked old character (login_characters) can be deleted and its slot gets a fresh character", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "g128-linked-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  setNoviceMode(true);
  t.after(() => setNoviceMode(false));
  const file = join(dir, "game.sqlite");
  const s = open(file, new PresenceBoard(), () => 1_800_000_000_000);
  try {
    const legacyKey = randomUUID();
    const old = await s.services.save.loadOrCreatePlayer(legacyKey, "Hunter");
    assert.equal((await s.services.save.chooseName({ requestId: "n1", playerId: old.playerId, name: "Elder" })).ok, true);
    const { token } = await s.accounts.register("ownerold", "Test12345", [{ job: "warrior", slot: "main", key: legacyKey }]);
    const a = s.accounts.session(token)!.id;
    assert.equal(s.accounts.slotKey(a, "main"), legacyKey);
    assert.equal((await s.entry.roster(a))[0]!.character?.name, "Elder");
    const done = await s.entry.delete(a, { slot: "main", name: "elder" });
    assert.equal(done.ok, true);
    assert.equal(done.ok && done.slots[0]!.character, null);
    const key = (s.accounts.db.prepare("SELECT player_key FROM players WHERE player_id = ?").get(old.playerId) as Row).player_key;
    assert.deepEqual(parseTombstone(String(key))?.playerKey, legacyKey);
    // ช่องยังผูกกุญแจเดิม: ตัวละครใหม่ได้ player_id ใหม่บนกุญแจนั้น
    assert.equal((await s.entry.create(a, { slot: "main", name: "Elder", appearance: "M01:3:0" })).ok, true);
    const fresh = idOf(s.accounts.db, legacyKey)!;
    assert.notEqual(fresh, old.playerId);
    assert.deepEqual(((await s.entry.roster(a))[0]!.character)?.level, 1);
  } finally {
    await s.close();
  }
});

test("G1.28 POST /account-api/delete-character: same cookie, origin and body checks as create-character", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "g128-http-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const s = open(join(dir, "game.sqlite"), new PresenceBoard(), Date.now);
  const origin = "https://game.example.test";
  let middleware: any;
  accountSetup({}, s.accounts, origin, true, s.entry).server!.express!({ use(fn: any) { middleware = fn; } } as any);
  const server = createServer((req, res) => middleware(req, res, () => { res.statusCode = 404; res.end(); }));
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const url = "http://127.0.0.1:" + (server.address() as { port: number }).port + "/account-api/";
  const post = (path: string, body: unknown, cookie = "", site = origin, type = "application/json") =>
    fetch(url + path, { method: "POST", headers: { Origin: site, "Content-Type": type, Cookie: cookie }, body: typeof body === "string" ? body : JSON.stringify(body) });
  try {
    let res = await post("register", { username: "Hunter", password: "A long adventurer passphrase" });
    const cookie = res.headers.get("set-cookie")!.split(";")[0]!;
    assert.equal((await (await post("create-character", { slot: "main", name: "Aster", appearance: "F05:9:2" }, cookie)).json() as { ok: boolean }).ok, true);
    res = await post("delete-character", { slot: "main", name: "Aster" });
    assert.equal(res.status, 401, "ไม่มีคุกกี้");
    res = await post("delete-character", { slot: "main", name: "Aster" }, cookie, "https://other.test");
    assert.equal(res.status, 403, "ต้นทางอื่น");
    res = await post("delete-character", { slot: "main", name: "Aster" }, cookie, origin, "text/plain");
    assert.equal(res.status, 403, "ไม่ใช่ JSON");
    res = await post("delete-character", "{bad", cookie);
    assert.equal(res.status, 400);
    res = await post("delete-character", { slot: "main" }, cookie);
    assert.equal(res.status, 400);
    res = await post("delete-character", { slot: "main", name: "x".repeat(5000) }, cookie);
    assert.equal(res.status, 413);
    res = await post("delete-character", { slot: "main", name: "Astor" }, cookie);
    assert.deepEqual([res.status, await res.json()], [200, { ok: false, reason: "name-mismatch" }]);
    res = await post("delete-character", { slot: "main", name: "Aster" }, cookie);
    assert.equal(res.status, 200);
    const body = (await res.json()) as { ok: boolean; slots: unknown };
    const list = (await (await post("characters", {}, cookie)).json()) as { slots: unknown };
    assert.deepEqual(body, { ok: true, slots: list.slots });
    res = await post("delete-character", { slot: "main", name: "Aster" }, cookie);
    assert.deepEqual([res.status, await res.json()], [200, { ok: false, reason: "empty" }]);
  } finally {
    await new Promise<void>((r) => server.close(() => r()));
    await s.close();
  }
});
