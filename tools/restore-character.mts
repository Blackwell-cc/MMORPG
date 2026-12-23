// (G1.28 แชมป์ ทีม H 23 ธ.ค. 2026) รายชื่อและกู้ตัวละครที่ผู้เล่นลบ (ป้าย deleted.<เวลา>.<กุญแจเดิม> ดู packages/server/src/persistence/deleted-character.ts)
// ใช้ตอนเซิร์ฟเวอร์ปิดเท่านั้น: เซฟที่มีเซิร์ฟเวอร์ถืออยู่ (<เซฟ>.lock ของ pid ที่ยังมีชีวิต) = ไม่ทำ · ระหว่างทำถือล็อกเอง เซิร์ฟเวอร์จึงเปิดทับไม่ได้
// สำรองเซฟก่อนกู้เสมอ · ไม่สร้างไฟล์ใหม่ · เซฟต้องเป็นรุ่นเดียวกับเซิร์ฟเวอร์ (SCHEMA_VERSION)
//
//   node --import tsx tools/restore-character.mts --save <ไฟล์เซฟ>                        รายชื่อตัวละครที่ลบ (ใหม่สุดก่อน)
//   node --import tsx tools/restore-character.mts --save <ไฟล์เซฟ> --restore <player_id>  กู้เมื่อช่องเดิมและชื่อเดิมว่าง
//
// กู้แล้ว: ช่องเดิม ชื่อเดิม ของ เลเวล ภารกิจเดิมครบ · เพื่อนและคำขอเป็นเพื่อนที่ถูกลบตอนลบตัวละครไม่กลับมา
// ช่องไม่ว่าง (ผู้เล่นสร้างตัวใหม่แล้ว) หรือชื่อมีคนใช้ = ไม่กู้ บอกเหตุผล
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { playerNameKey } from "@upclass/shared/rules/player-name.ts";
import { DELETED_KEY_PREFIX, parseTombstone } from "../packages/server/src/persistence/deleted-character.ts";
import { SCHEMA_VERSION } from "../packages/server/src/persistence/schema.ts";
import { acquireSaveLock, lockHolder, SaveLockedError } from "../packages/server/src/persistence/save-lock.ts";

type Row = Record<string, unknown>;

export interface DeletedCharacter {
  playerId: string;
  name: string;
  level: number;
  deletedAt: number;
  /** กุญแจช่องเดิม */
  playerKey: string;
  /** ชื่อบัญชีและช่อง (ถ้าหาได้) */
  account?: string;
  slot?: string;
  /** ช่องเดิมมีตัวละครอื่นแล้ว */
  slotTaken: boolean;
  /** ชื่อเดิมมีตัวละครอื่นใช้แล้ว */
  nameTaken: boolean;
}

export type RestoreResult = { ok: true; character: DeletedCharacter } | { ok: false; reason: "not-deleted" | "slot-taken" | "name-taken" };

const hasTable = (db: DatabaseSync, name: string) => db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name) !== undefined;

function describe(db: DatabaseSync, row: Row): DeletedCharacter | undefined {
  const stone = parseTombstone(String(row.player_key));
  if (!stone) return undefined;
  const playerId = String(row.player_id), name = String(row.name);
  let account: string | undefined, slot: string | undefined;
  const own = /^account\.(.+)\.(main|extra|third)$/.exec(stone.playerKey);
  let accountId = own?.[1];
  slot = own?.[2];
  if (!own && hasTable(db, "login_characters")) {
    const linked = db.prepare("SELECT account_id, slot FROM login_characters WHERE raw_key = ? AND job = 'warrior'").get(stone.playerKey) as Row | undefined;
    if (linked) {
      accountId = String(linked.account_id);
      slot = String(linked.slot);
    }
  }
  if (accountId && hasTable(db, "login_accounts")) {
    const acc = db.prepare("SELECT username FROM login_accounts WHERE id = ?").get(accountId) as Row | undefined;
    if (acc) account = String(acc.username);
  }
  const slotTaken = db.prepare("SELECT 1 FROM players WHERE player_key = ?").get(stone.playerKey) !== undefined;
  const owner = db.prepare("SELECT player_id FROM players WHERE name_key = ?").get(playerNameKey(name)) as Row | undefined;
  const nameTaken = owner !== undefined && String(owner.player_id) !== playerId;
  return { playerId, name, level: Number(row.level), deletedAt: stone.deletedAt, playerKey: stone.playerKey, account, slot, slotTaken, nameTaken };
}

/** ตัวละครที่ลบทั้งหมด ใหม่สุดก่อน */
export function listDeleted(db: DatabaseSync): DeletedCharacter[] {
  const rows = db.prepare("SELECT player_id, player_key, name, level FROM players WHERE player_key LIKE ?").all(DELETED_KEY_PREFIX + "%") as Row[];
  return rows.flatMap((r) => describe(db, r) ?? []).sort((a, b) => b.deletedAt - a.deletedAt || a.playerId.localeCompare(b.playerId));
}

/** กู้ในรายการเดียว (ตรวจช่องและชื่อซ้ำภายในรายการ) */
export function restoreDeleted(db: DatabaseSync, playerId: string, now = Date.now()): RestoreResult {
  db.exec("BEGIN IMMEDIATE");
  try {
    const row = db.prepare("SELECT player_id, player_key, name, level FROM players WHERE player_id = ?").get(playerId) as Row | undefined;
    const found = row ? describe(db, row) : undefined;
    let result: RestoreResult;
    if (!found) result = { ok: false, reason: "not-deleted" };
    else if (found.slotTaken) result = { ok: false, reason: "slot-taken" };
    else if (found.nameTaken) result = { ok: false, reason: "name-taken" };
    else {
      const moved = db.prepare("UPDATE players SET player_key = ?, name_key = ?, updated_at = ? WHERE player_id = ? AND player_key = ?").run(found.playerKey, playerNameKey(found.name), now, playerId, String(row!.player_key));
      result = Number(moved.changes) === 1 ? { ok: true, character: { ...found, slotTaken: false, nameTaken: false } } : { ok: false, reason: "not-deleted" };
    }
    db.exec(result.ok ? "COMMIT" : "ROLLBACK");
    return result;
  } catch (err) {
    if (db.isTransaction) db.exec("ROLLBACK");
    throw err;
  }
}

/** เปิดเซฟเมื่อไม่มีเซิร์ฟเวอร์ถือ · ถือล็อกระหว่างทำ · ไม่สร้างไฟล์ · รุ่นต้องตรง */
export function withStoppedSave<T>(saveFile: string, fn: (db: DatabaseSync) => T): T {
  const file = resolve(saveFile);
  if (!existsSync(file)) throw new Error(`ไม่พบไฟล์เซฟ ${file}`);
  const holder = lockHolder(file);
  if (holder !== undefined) throw new SaveLockedError(file, holder);
  const lock = acquireSaveLock(file);
  try {
    const db = new DatabaseSync(file);
    try {
      db.exec("PRAGMA busy_timeout = 5000");
      const version = Number((db.prepare("PRAGMA user_version").get() as Row).user_version);
      if (version !== SCHEMA_VERSION) throw new Error(`เซฟรุ่น ${version} แต่เครื่องมือนี้ใช้รุ่น ${SCHEMA_VERSION} · เปิดเซิร์ฟเวอร์รุ่นนี้กับเซฟก่อน`);
      return fn(db);
    } finally {
      db.close();
    }
  } finally {
    lock.release();
  }
}

const line = (c: DeletedCharacter) =>
  `${c.playerId}  ${c.name}  Lv${c.level}  ลบเมื่อ ${new Date(c.deletedAt).toISOString()}  ${c.account ?? "?"}/${c.slot ?? "?"}  ${
    c.slotTaken ? "ช่องไม่ว่าง" : c.nameTaken ? "ชื่อมีคนใช้" : "กู้ได้"
  }`;

/** คืนรหัสออก (0 = สำเร็จ) · out รับข้อความ */
export function run(args: readonly string[], out: (text: string) => void = console.log): number {
  const value = (flag: string) => {
    const at = args.indexOf(flag);
    return at >= 0 ? args[at + 1] : undefined;
  };
  const save = value("--save");
  const restore = value("--restore");
  if (!save || (args.includes("--restore") && !restore)) {
    out("ใช้: node --import tsx tools/restore-character.mts --save <ไฟล์เซฟ> [--restore <player_id>]");
    return 2;
  }
  try {
    return withStoppedSave(save, (db) => {
      if (!restore) {
        const list = listDeleted(db);
        out(list.length ? list.map(line).join("\n") : "ไม่มีตัวละครที่ลบ");
        return 0;
      }
      const result = restoreDeleted(db, restore);
      if (!result.ok) {
        out(`ไม่กู้: ${{ "not-deleted": "ไม่พบตัวละครที่ลบด้วยรหัสนี้", "slot-taken": "ช่องเดิมมีตัวละครอื่นแล้ว", "name-taken": "ชื่อเดิมมีตัวละครอื่นใช้แล้ว" }[result.reason]} (${result.reason})`);
        return 1;
      }
      out(`กู้แล้ว: ${line(result.character)} · เพื่อนเดิมไม่กลับมา`);
      return 0;
    });
  } catch (err) {
    out(`ไม่ทำ: ${(err as Error).message}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = run(process.argv.slice(2));
