// (G15.70 แชมป์ ทีม C 31 ธ.ค. 2026 เจ้าของสั่ง) เซิร์ฟเวอร์จำการตั้งค่าของผู้เล่น ต่อบัญชีและต่อตัวละคร
// หน้าเกมถามครั้งเดียวก่อนเริ่มเกม และส่งเฉพาะค่าที่เปลี่ยน ผ่าน /account-api (setup.ts) ไม่ผ่านห้องเกม
// ตารางเพิ่มเติมนอกเลขรุ่นเซฟ (14) เซิร์ฟเวอร์รุ่นก่อนเปิดไฟล์ได้และไม่อ่าน · รับเฉพาะค่าที่รู้จัก (shared/player-settings.ts)
import { createHash } from "node:crypto";
import type { StatementSync } from "node:sqlite";
import { cleanSettings, PLAYER_SETTINGS, SETTING_NAMES, type SettingName, type SettingsReply, type SettingsShelf, type SettingValues } from "@upclass/shared/player-settings.ts";
import { AccountError, SESSION_IDLE_MS, type Accounts } from "./accounts.ts";

/** ต่อบัญชี: หน้าเกมรวบส่งไม่เกินวินาทีละครั้ง เผื่อเปิดหลายแท็บ */
export const SETTINGS_RATE = { count: 120, windowMs: 60_000 } as const;
const SLOTS: readonly string[] = ["main", "extra", "third"];
const JOBS: readonly string[] = ["warrior", "mage", "archer"];
/** แถวที่บอกว่าเคยรับค่าของเจ้าของนี้แล้ว (แม้ไม่มีค่าไหนถูกตั้ง) */
const SEEN = "seen";

const tag = (kind: string, id: string) => createHash("sha256").update(`settings:${kind}:${id}`).digest("hex").slice(0, 16);

type Shelf = { read: StatementSync; write: StatementSync };

export class PlayerSettings {
  readonly #account: Shelf;
  readonly #character: Shelf;
  readonly #player: StatementSync;
  readonly #seen = new Map<string, { count: number; until: number }>();

  /** เรียกหลังเปิดเซฟ (ตาราง players ต้องมีแล้ว) */
  constructor(private readonly accounts: Accounts, private readonly now = Date.now, private readonly rate: { count: number; windowMs: number } = SETTINGS_RATE) {
    const { db } = accounts;
    db.exec(`CREATE TABLE IF NOT EXISTS account_settings (
      account_id TEXT NOT NULL REFERENCES login_accounts(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      value TEXT NOT NULL,
      saved_at INTEGER NOT NULL,
      PRIMARY KEY (account_id, name)
    ) STRICT;
    CREATE TABLE IF NOT EXISTS character_settings (
      player_id TEXT NOT NULL REFERENCES players(player_id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      value TEXT NOT NULL,
      saved_at INTEGER NOT NULL,
      PRIMARY KEY (player_id, name)
    ) STRICT;`);
    // ค่าเดิมซ้ำ = ไม่เขียน (changes 0)
    const shelf = (table: string, owner: string): Shelf => ({
      read: db.prepare(`SELECT name, value FROM ${table} WHERE ${owner}=?`),
      write: db.prepare(`INSERT INTO ${table} VALUES(?,?,?,?) ON CONFLICT(${owner},name) DO UPDATE SET value=excluded.value, saved_at=excluded.saved_at WHERE value<>excluded.value`),
    });
    this.#account = shelf("account_settings", "account_id");
    this.#character = shelf("character_settings", "player_id");
    this.#player = db.prepare("SELECT player_id FROM players WHERE player_key=?");
  }

  /** (G17.75) บัญชีที่เข้าเกมตั้งแต่ since เห็นประกาศใหญ่นี้แล้ว (รุ่นแรกของป้ายไม่ได้จดกับบัญชี) · จดแล้วไม่จดซ้ำ */
  signSeenSince(sign: string, since: number): number {
    return Number(this.accounts.db
      .prepare("INSERT OR IGNORE INTO account_settings SELECT DISTINCT account_id, 'signSeen', ?, ? FROM login_sessions WHERE expires >= ?")
      .run(JSON.stringify(sign), this.now(), since + SESSION_IDLE_MS).changes);
  }

  #limit(accountId: string): void {
    const now = this.now();
    let seat = this.#seen.get(accountId);
    if (!seat || seat.until <= now) {
      this.#seen.delete(accountId);
      this.#seen.set(accountId, (seat = { count: 0, until: now + this.rate.windowMs }));
      if (this.#seen.size > 2000) this.#seen.delete(this.#seen.keys().next().value!);
    }
    if (++seat.count > this.rate.count) throw new AccountError(429, "คำขอมากเกินไป กรุณารอสักครู่");
  }

  /** ตัวละครในช่องนี้ของบัญชีนี้ · คีย์เดียวกับด่านบัญชีของห้อง · ไม่มี = undefined */
  #hero(accountId: string, slot: unknown, job: unknown): string | undefined {
    if (typeof slot !== "string" || !SLOTS.includes(slot)) return undefined;
    const kind = typeof job === "string" ? job : "warrior";
    if (!JOBS.includes(kind)) return undefined;
    const key = this.accounts.slotKey(accountId, slot, kind);
    const stored = kind === "warrior" ? key : `${kind}:${createHash("sha256").update(key).digest("hex")}`;
    const row = this.#player.get(stored);
    return row ? String(row.player_id) : undefined;
  }

  #read(shelf: Shelf, kind: string, id: string): SettingsShelf {
    const raw: Record<string, unknown> = {};
    let known = false;
    for (const row of shelf.read.all(id)) {
      if (row.name === SEEN) known = true;
      else try { raw[String(row.name)] = JSON.parse(String(row.value)); } catch { /* แถวเสีย = เหมือนไม่เคยตั้ง */ }
    }
    return { owner: tag(kind, id), known, values: cleanSettings(raw) };
  }

  load(accountId: string, slot: unknown, job?: unknown): SettingsReply {
    this.#limit(accountId);
    const hero = this.#hero(accountId, slot, job);
    return { account: this.#read(this.#account, "account", accountId), ...(hero ? { character: this.#read(this.#character, "character", hero) } : {}) };
  }

  /** บันทึกเฉพาะค่าที่ส่งมา · ป้ายเจ้าของไม่ตรง (แท็บเก่าของบัญชีหรือตัวละครอื่น) = 409 ไม่เขียนอะไรเลย */
  save(accountId: string, input: unknown): { ok: true } {
    this.#limit(accountId);
    const { slot, job, account, character, values } = (input ?? {}) as Record<string, unknown>;
    const hero = character === undefined ? undefined : this.#hero(accountId, slot, job);
    if (account !== tag("account", accountId) || (character !== undefined && (!hero || character !== tag("character", hero)))) throw new AccountError(409, "การตั้งค่านี้เป็นของบัญชีหรือตัวละครอื่น");
    const clean = cleanSettings(values);
    const pick = (scope: "account" | "character"): SettingValues =>
      Object.fromEntries(SETTING_NAMES.filter((n) => PLAYER_SETTINGS[n].scope === scope && clean[n] !== undefined).map((n) => [n, clean[n]]));
    const { db } = this.accounts, now = this.now();
    const put = (shelf: Shelf, id: string, set: SettingValues) => {
      for (const [name, value] of Object.entries(set)) shelf.write.run(id, name as SettingName, JSON.stringify(value), now);
      shelf.write.run(id, SEEN, "1", now);
    };
    // ไม่รอดิสก์ (แบบเดียวกับแถบลัดและจุดยืน): ไฟดับเสียแค่การตั้งค่าครั้งท้าย เกมไม่สะดุด
    db.exec("PRAGMA synchronous = NORMAL");
    try {
      db.exec("BEGIN IMMEDIATE");
      put(this.#account, accountId, pick("account"));
      if (hero) put(this.#character, hero, pick("character"));
      db.exec("COMMIT");
    } catch (e) {
      if (db.isTransaction) db.exec("ROLLBACK");
      throw e;
    } finally {
      db.exec("PRAGMA synchronous = FULL");
    }
    return { ok: true };
  }
}
