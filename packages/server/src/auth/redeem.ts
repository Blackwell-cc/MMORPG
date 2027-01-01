// (G11.103 G11.104 แชมป์ 31 ธ.ค. 2026 เจ้าของสั่ง) กรอกโค้ดทีมงาน และโค้ดชวนเพื่อน
// - ช่องกรอกเดียว เซิร์ฟเวอร์ดูเองว่าเป็นโค้ดแบบไหน · ของทุกอย่างส่งเป็นจดหมายระบบ กระเป๋าเต็มจึงไม่หาย
// - โค้ดทีมงาน: บัญชีละครั้ง มีวันเริ่ม วันจบ และจำนวนรวม · นับจำนวน จดคนใช้ และส่งจดหมายในรายการเดียว (BEGIN IMMEDIATE)
// - โค้ดเพื่อน: บัญชีละหนึ่งโค้ดไม่เปลี่ยน · ใส่ได้ตอนสมัครบัญชีเท่านั้น (G11.119) · คนชวนได้ของเมื่อบัญชีเพื่อนเปลี่ยนอาชีพจริง
//   คิดจากอาชีพที่อยู่ในเซฟ ไม่ใช่จากคำบอกของเครื่องผู้เล่น จึงทำซ้ำได้: ตอนเปลี่ยนอาชีพ ตอนเข้าเกม และตอนเปิดเซิร์ฟเวอร์
// - ตัวละครที่ลบแล้วยังนับว่าเคยเปลี่ยนอาชีพ: ลบแล้วสร้างใหม่ไม่ได้รางวัลอีก และบัญชีเก่าแกล้งเป็นคนใหม่ไม่ได้
// ตารางเสริมในไฟล์เซฟเดียวกัน ไม่เปลี่ยนรุ่นข้อมูล รุ่นเก่าไม่อ่าน จึงถอยรุ่นได้ · log ไม่มีโค้ดและไม่มีชื่อใคร
import { randomInt } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { CODE_LETTERS, codeKey, REDEEM, showCode, type CodeState, type RedeemDone, type RedeemRules } from "@upclass/shared/data/redeem.ts";
import type { MailItem } from "@upclass/shared/mailbox.ts";
import { noviceClassOf } from "@upclass/shared/rules/novice.ts";
import { liveSql, parseTombstone } from "../persistence/deleted-character.ts";
import { insertMail, validateMailDelivery } from "../persistence/mailbox-ledger.ts";
import { AccountError, type Accounts } from "./accounts.ts";
import { CHARACTER_SLOTS } from "./character-entry.ts";
import { placeOf } from "./login-guard.ts";

export const REDEEM_TEXT = {
  /** ไม่มีโค้ดนี้ ยังไม่เริ่ม หมดเวลา หมดจำนวน หรือทีมงานปิดแล้ว: คำตอบเดียวกัน */
  unknown: "โค้ดนี้ใช้ไม่ได้ หรือหมดเวลาแล้ว",
  empty: "ใส่โค้ดก่อน",
  tooMany: (minutes: number) => `ใส่โค้ดผิดหลายครั้ง รออีก ${minutes} นาทีแล้วลองใหม่`,
  noCharacter: "เข้าเกมด้วยตัวละครก่อน แล้วค่อยใส่โค้ด",
  used: "บัญชีนี้ใช้โค้ดนี้ไปแล้ว ของอยู่ในจดหมายของตัวละครที่ใส่โค้ด",
  own: "นี่คือโค้ดของคุณเอง ส่งให้เพื่อนใส่ตอนสมัครบัญชี",
  /** (G11.119 เจ้าของสั่ง 1 ม.ค. 2027) ในเกมใส่โค้ดเพื่อนไม่ได้ · กันบัญชีที่เล่นอยู่แล้วค่อยมาใส่เพื่อปั๊มการ์ด */
  signUpOnly: "โค้ดเพื่อนใส่ได้ตอนสมัครบัญชีเท่านั้น",
  unknownFriend: "ไม่พบโค้ดเพื่อนนี้ ตรวจตัวอักษรอีกครั้ง หรือเว้นช่องโค้ดว่างไว้",
  staffBody: "ของรางวัลจากโค้ดที่คุณใส่ กดรับได้ที่จดหมายนี้",
  inviterTitle: "เพื่อนที่คุณชวนเปลี่ยนอาชีพแล้ว",
  inviterBody: "ขอบคุณที่ชวนเพื่อนมาเล่น กดรับการ์ดได้ที่จดหมายนี้ การ์ดติดตัวละคร ขายหรือแลกไม่ได้",
  friendTitle: "ยินดีด้วยที่เปลี่ยนอาชีพ",
  friendBody: "ของขวัญสำหรับผู้เล่นที่เพื่อนชวนมา กดรับได้ที่จดหมายนี้",
} as const;

export function redeemTables(db: DatabaseSync): void {
  db.exec(`CREATE TABLE IF NOT EXISTS redeem_codes(key TEXT PRIMARY KEY, code TEXT NOT NULL, title TEXT NOT NULL, items_json TEXT NOT NULL, coins INTEGER NOT NULL CHECK(coins>=0), starts_at INTEGER NOT NULL, ends_at INTEGER NOT NULL, max_uses INTEGER NOT NULL CHECK(max_uses>0), uses INTEGER NOT NULL DEFAULT 0 CHECK(uses<=max_uses), created_at INTEGER NOT NULL, stopped_at INTEGER) STRICT;
CREATE TABLE IF NOT EXISTS redeem_uses(key TEXT NOT NULL REFERENCES redeem_codes(key), account_id TEXT NOT NULL, player_id TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY(key,account_id)) STRICT;
CREATE TABLE IF NOT EXISTS invite_codes(account_id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS invites(account_id TEXT PRIMARY KEY, inviter_id TEXT NOT NULL, entered_at INTEGER NOT NULL, changed_at INTEGER, inviter_state TEXT NOT NULL DEFAULT 'wait' CHECK(inviter_state IN ('wait','paid','over')), friend_state TEXT NOT NULL DEFAULT 'wait' CHECK(friend_state IN ('wait','paid','none'))) STRICT;
CREATE INDEX IF NOT EXISTS invites_inviter ON invites(inviter_id);`);
}

/** ทำทั้งหมดหรือไม่ทำเลย · IMMEDIATE = เครื่องมือทีมงานกับเกมเขียนพร้อมกันไม่ได้ */
function atomic<T>(db: DatabaseSync, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE");
  try {
    const out = fn();
    db.exec("COMMIT");
    return out;
  } catch (e) {
    if (db.isTransaction) db.exec("ROLLBACK");
    throw e;
  }
}

const randomCode = (length: number): string => Array.from({ length }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("");
const taken = (db: DatabaseSync, key: string): boolean =>
  !!db.prepare("SELECT 1 FROM redeem_codes WHERE key=? UNION ALL SELECT 1 FROM invite_codes WHERE code=?").get(key, key);

// ---- โค้ดทีมงาน (เครื่องมือ tools/server/redeem-code.mts) ----

export interface StaffCodeInput {
  /** ไม่ใส่ = สุ่มให้ */
  code?: string;
  title: string;
  items: readonly MailItem[];
  coins: number;
  startsAt: number;
  endsAt: number;
  uses: number;
}
export interface StaffCode extends Required<StaffCodeInput> {
  used: number;
  stopped: boolean;
}

/** ตรวจโค้ดใหม่ให้ครบก่อนเขียน · ของตรวจด้วยกติกาเดียวกับจดหมายจริง ผู้เล่นจึงไม่เจอโค้ดที่ส่งของไม่ได้ */
export function checkStaffCode(input: StaffCodeInput, now = Date.now(), rules: RedeemRules = REDEEM): StaffCodeInput & { items: readonly MailItem[] } {
  if (input.code !== undefined) {
    const key = codeKey(input.code);
    if (key.length < rules.staffMin || key.length > rules.staffMax) throw new Error(`โค้ดต้องเป็น A–Z หรือตัวเลข ${rules.staffMin}–${rules.staffMax} ตัว`);
  }
  if (!Number.isSafeInteger(input.uses) || input.uses < 1) throw new Error("จำนวนครั้งรวมต้องเป็นจำนวนเต็มตั้งแต่ 1");
  if (!Number.isSafeInteger(input.startsAt) || !Number.isSafeInteger(input.endsAt) || input.endsAt <= input.startsAt || input.endsAt <= now) throw new Error("วันจบต้องอยู่หลังวันเริ่ม และยังไม่ผ่านไป");
  const mail = validateMailDelivery({ playerId: "check", deliveryId: "check", kind: "admin", title: input.title, body: REDEEM_TEXT.staffBody, items: input.items, coins: input.coins });
  if (!mail.items.length && !mail.coins) throw new Error("โค้ดต้องมีของหรือเหรียญอย่างน้อยหนึ่งอย่าง");
  return { ...input, title: mail.title, items: mail.items };
}

export function createStaffCode(db: DatabaseSync, input: StaffCodeInput, now = Date.now(), rules: RedeemRules = REDEEM): string {
  const ok = checkStaffCode(input, now, rules);
  redeemTables(db);
  return atomic(db, () => {
    let code = ok.code?.trim().toUpperCase() ?? randomCode(rules.staffLength);
    while (ok.code === undefined && taken(db, code)) code = randomCode(rules.staffLength);
    const key = codeKey(code);
    if (taken(db, key)) throw new Error("มีโค้ดนี้อยู่แล้ว (โค้ดที่เคยใช้แล้วสร้างซ้ำไม่ได้)");
    db.prepare("INSERT INTO redeem_codes(key,code,title,items_json,coins,starts_at,ends_at,max_uses,created_at) VALUES(?,?,?,?,?,?,?,?,?)")
      .run(key, code, ok.title, JSON.stringify(ok.items), ok.coins, ok.startsAt, ok.endsAt, ok.uses, now);
    return code;
  });
}

const hasTable = (db: DatabaseSync, name: string): boolean => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name);

export function staffCodes(db: DatabaseSync): StaffCode[] {
  if (!hasTable(db, "redeem_codes")) return [];
  return (db.prepare("SELECT * FROM redeem_codes ORDER BY created_at,key").all() as unknown as CodeRow[]).map((r) => ({
    code: r.code, title: r.title, items: JSON.parse(r.items_json) as MailItem[], coins: r.coins, startsAt: r.starts_at, endsAt: r.ends_at, uses: r.max_uses, used: r.uses, stopped: r.stopped_at !== null,
  }));
}

/** ปิดโค้ด: ใช้ต่อไม่ได้ทันที คนที่ใช้ไปแล้วไม่เสียของ · false = ไม่มีโค้ดนี้หรือปิดไปแล้ว */
export function stopStaffCode(db: DatabaseSync, code: string, now = Date.now()): boolean {
  if (!hasTable(db, "redeem_codes")) return false;
  return db.prepare("UPDATE redeem_codes SET stopped_at=? WHERE key=? AND stopped_at IS NULL").run(now, codeKey(code)).changes > 0;
}

interface CodeRow {
  key: string;
  code: string;
  title: string;
  items_json: string;
  coins: number;
  starts_at: number;
  ends_at: number;
  max_uses: number;
  uses: number;
  stopped_at: number | null;
}

// ---- กันเดาโค้ด ----

/** นับครั้งที่ผิดในช่วงเวลาหนึ่ง อยู่ในหน่วยความจำ · เต็มแล้วลืมอันเก่าสุด */
class WrongCodes {
  readonly #seen = new Map<string, { count: number; until: number }>();

  constructor(private readonly now: () => number, private readonly windowMs: number) {}

  /** ต้องรออีกกี่ ms (0 = ลองได้) */
  wait(key: string, max: number): number {
    const r = this.#seen.get(key);
    return r && r.until > this.now() && r.count >= max ? r.until - this.now() : 0;
  }

  add(key: string): void {
    const r = this.#seen.get(key);
    if (r && r.until > this.now()) {
      r.count++;
      return;
    }
    this.#seen.delete(key);
    if (this.#seen.size >= 5000) this.#seen.delete(this.#seen.keys().next().value!);
    this.#seen.set(key, { count: 1, until: this.now() + this.windowMs });
  }
}

class UnknownCode extends AccountError {
  constructor() {
    super(400, REDEEM_TEXT.unknown);
  }
}

interface Character {
  player_id: string;
  player_key: string;
  job_id: string;
  name_chosen: number;
  updated_at: number;
}

export interface RedeemOptions {
  now?: () => number;
  rules?: RedeemRules;
  /** ตัวละครนี้อยู่ในเกมตอนนี้ไหม (ของคนชวนส่งให้ตัวที่กำลังเล่นก่อน) */
  online?: (playerId: string) => boolean;
}

export class RedeemCodes {
  readonly #db: DatabaseSync;
  readonly #now: () => number;
  readonly #rules: RedeemRules;
  readonly #online: (playerId: string) => boolean;
  readonly #wrong: WrongCodes;

  constructor(private readonly accounts: Accounts, options: RedeemOptions = {}) {
    this.#db = accounts.db;
    this.#now = options.now ?? Date.now;
    this.#rules = options.rules ?? REDEEM;
    this.#online = options.online ?? (() => false);
    this.#wrong = new WrongCodes(this.#now, this.#rules.wrong.windowMs);
    redeemTables(this.#db);
  }

  /** โค้ดเพื่อนของบัญชีนี้ (สร้างครั้งแรกที่เปิดดู แล้วไม่เปลี่ยน) และจำนวนเพื่อน */
  view(accountId: string): CodeState {
    const mine = () => (this.#db.prepare("SELECT code FROM invite_codes WHERE account_id=?").get(accountId) as { code: string } | undefined)?.code;
    const code = mine() ?? atomic(this.#db, () => {
      let next = mine();
      if (next) return next;
      do next = randomCode(this.#rules.friendLength); while (taken(this.#db, next));
      this.#db.prepare("INSERT INTO invite_codes VALUES(?,?,?)").run(accountId, next, this.#now());
      return next;
    });
    const n = this.#db.prepare("SELECT count(*) invited, count(changed_at) reached, COALESCE(SUM(inviter_state='paid'),0) paid FROM invites WHERE inviter_id=?").get(accountId) as { invited: number; reached: number; paid: number };
    return { code: showCode(code), invited: n.invited, reached: n.reached, paid: n.paid, limit: this.#rules.paidFriends };
  }

  /** (G11.119) โค้ดเพื่อนที่ใส่ตอนสมัคร → ตัวจดลงบัญชีใหม่ เรียกในรายการเดียวกับการสร้างบัญชี · ช่องว่าง = ไม่มีโค้ด · โค้ดผิด = ไม่สร้างบัญชี */
  signUp(typed: unknown, place = "?"): ((accountId: string) => void) | undefined {
    if (typed === undefined || typed === null || (typeof typed === "string" && !typed.trim())) return undefined;
    const where = `place ${placeOf(place)}`;
    const wait = this.#wrong.wait(where, this.#rules.wrong.perPlace);
    if (wait) throw new AccountError(429, REDEEM_TEXT.tooMany(Math.ceil(wait / 60_000)));
    const inviter = this.#ownerOf(codeKey(typed));
    if (!inviter) {
      this.#wrong.add(where);
      throw new AccountError(400, REDEEM_TEXT.unknownFriend);
    }
    console.info("[redeem] friend code at sign-up");
    return (accountId) => void this.#db.prepare("INSERT INTO invites(account_id,inviter_id,entered_at) VALUES(?,?,?)").run(accountId, inviter, this.#now());
  }

  /** ใส่โค้ด · slot = ช่องของตัวละครที่กำลังเล่น (ได้จดหมาย) ต้องเป็นของบัญชีนี้ · ใช้ไม่ได้ = AccountError พร้อมเหตุผล */
  redeem(accountId: string, slot: unknown, typed: unknown, place = "?"): RedeemDone {
    if (typeof typed !== "string" || !typed.trim()) throw new AccountError(400, REDEEM_TEXT.empty);
    const { perAccount, perPlace } = this.#rules.wrong;
    const where = `place ${placeOf(place)}`, who = `account ${accountId}`;
    const wait = Math.max(this.#wrong.wait(who, perAccount), this.#wrong.wait(where, perPlace));
    if (wait) throw new AccountError(429, REDEEM_TEXT.tooMany(Math.ceil(wait / 60_000)));
    const player = typeof slot === "string" && (CHARACTER_SLOTS as readonly string[]).includes(slot) ? this.#named(this.accounts.slotKey(accountId, slot)) : undefined;
    if (!player) throw new AccountError(409, REDEEM_TEXT.noCharacter);
    const key = codeKey(typed);
    try {
      const done = atomic(this.#db, () => this.#staff(accountId, player, key) ?? this.#notFriend(accountId, key));
      console.info("[redeem] gift code accepted");
      return { ...done, state: this.view(accountId) };
    } catch (e) {
      if (e instanceof UnknownCode) {
        this.#wrong.add(who);
        this.#wrong.add(where);
      }
      if (e instanceof AccountError) console.info(`[redeem] code refused (${e instanceof UnknownCode ? "unknown" : e.status})`);
      throw e;
    }
  }

  #staff(accountId: string, playerId: string, key: string): Omit<RedeemDone, "state"> | undefined {
    const row = this.#db.prepare("SELECT * FROM redeem_codes WHERE key=?").get(key) as CodeRow | undefined;
    if (!row) return undefined;
    if (this.#db.prepare("SELECT 1 FROM redeem_uses WHERE key=? AND account_id=?").get(key, accountId)) throw new AccountError(409, REDEEM_TEXT.used);
    const now = this.#now();
    // เงื่อนไขอยู่ในคำสั่งเขียน: สองคนกดสิทธิ์สุดท้ายพร้อมกัน ได้คนเดียว
    const got = this.#db.prepare("UPDATE redeem_codes SET uses=uses+1 WHERE key=? AND uses<max_uses AND stopped_at IS NULL AND starts_at<=? AND ends_at>?").run(key, now, now);
    if (!got.changes) throw new UnknownCode();
    this.#db.prepare("INSERT INTO redeem_uses VALUES(?,?,?,?)").run(key, accountId, playerId, now);
    const items = JSON.parse(row.items_json) as MailItem[];
    this.#mail(playerId, `code:${key}`, row.title, REDEEM_TEXT.staffBody, items, row.coins);
    return { title: row.title, items, coins: row.coins };
  }

  #ownerOf(code: string): string | undefined {
    return (this.#db.prepare("SELECT account_id FROM invite_codes WHERE code=?").get(code) as { account_id: string } | undefined)?.account_id;
  }

  /** ในเกมรับเฉพาะโค้ดทีมงาน: บอกให้ตรงว่าเป็นโค้ดเพื่อน หรือไม่มีโค้ดนี้ */
  #notFriend(accountId: string, code: string): never {
    const inviter = this.#ownerOf(code);
    if (!inviter) throw new UnknownCode();
    throw new AccountError(409, inviter === accountId ? REDEEM_TEXT.own : REDEEM_TEXT.signUpOnly);
  }

  /** ตัวละครเพิ่งเปลี่ยนอาชีพ (growth/class-change-hook.ts) */
  classChanged(playerId: string): void {
    const key = (this.#db.prepare("SELECT player_key FROM players WHERE player_id=?").get(playerId) as { player_key: string } | undefined)?.player_key;
    const account = key && (/^account\.([^.]+)\./.exec(key)?.[1] ?? (this.#db.prepare("SELECT account_id FROM login_characters WHERE stored_key=?").get(key) as { account_id: string } | undefined)?.account_id);
    if (account) this.catchUp(account);
  }

  /** ส่งรางวัลที่ค้างของบัญชีนี้ ทั้งในฐานะเพื่อนที่ถูกชวนและคนชวน · เรียกซ้ำได้ ไม่โยนข้อผิดพลาด (ห้ามกันคนเข้าเกม) */
  catchUp(accountId: string): void {
    try {
      const open = this.#db.prepare("SELECT 1 FROM invites WHERE (account_id=? AND (changed_at IS NULL OR friend_state='wait')) OR (inviter_id=? AND changed_at IS NOT NULL AND inviter_state='wait')").get(accountId, accountId);
      if (open) atomic(this.#db, () => this.#settle(accountId));
    } catch (e) {
      console.error("[redeem] invite reward not delivered yet, will retry", e);
    }
  }

  /** ตอนเปิดเซิร์ฟเวอร์: เพื่อนที่เปลี่ยนอาชีพแล้วแต่เกมปิดไปก่อนส่งรางวัล */
  catchUpAll(): void {
    const rows = this.#db.prepare("SELECT account_id FROM invites WHERE changed_at IS NULL OR inviter_state='wait' OR friend_state='wait'").all() as { account_id: string }[];
    for (const r of rows) this.catchUp(r.account_id);
  }

  #settle(accountId: string): void {
    const db = this.#db;
    const mine = db.prepare("SELECT inviter_id,changed_at FROM invites WHERE account_id=?").get(accountId) as { inviter_id: string; changed_at: number | null } | undefined;
    if (mine && mine.changed_at === null && this.#changedClass(accountId)) {
      db.prepare("UPDATE invites SET changed_at=?,friend_state=? WHERE account_id=?").run(this.#now(), this.#rules.friendReward.length ? "wait" : "none", accountId);
      mine.changed_at = this.#now();
    }
    if (mine && mine.changed_at !== null) {
      this.#payFriend(accountId);
      this.#payInviter(mine.inviter_id);
    }
    this.#payInviter(accountId);
  }

  #payFriend(accountId: string): void {
    if (!this.#db.prepare("SELECT 1 FROM invites WHERE account_id=? AND friend_state='wait'").get(accountId)) return;
    const to = this.#recipient(accountId);
    if (!to) return;
    this.#mail(to, `invited:${accountId}`, REDEEM_TEXT.friendTitle, REDEEM_TEXT.friendBody, this.#rules.friendReward, 0);
    this.#db.prepare("UPDATE invites SET friend_state='paid' WHERE account_id=?").run(accountId);
  }

  /** เพื่อนที่เปลี่ยนอาชีพก่อนได้ก่อน · ครบจำนวนแล้ว = over · คนชวนไม่มีตัวละครรับ = รอไว้ */
  #payInviter(inviterId: string): void {
    const due = this.#db.prepare("SELECT account_id FROM invites WHERE inviter_id=? AND changed_at IS NOT NULL AND inviter_state='wait' ORDER BY changed_at,rowid").all(inviterId) as { account_id: string }[];
    if (!due.length) return;
    let paid = (this.#db.prepare("SELECT count(*) n FROM invites WHERE inviter_id=? AND inviter_state='paid'").get(inviterId) as { n: number }).n;
    const to = this.#recipient(inviterId);
    const mark = this.#db.prepare("UPDATE invites SET inviter_state=? WHERE account_id=?");
    for (const { account_id } of due) {
      if (paid >= this.#rules.paidFriends) {
        mark.run("over", account_id);
        continue;
      }
      if (!to) return;
      this.#mail(to, `invite:${account_id}`, REDEEM_TEXT.inviterTitle, REDEEM_TEXT.inviterBody, this.#rules.inviterReward, 0);
      mark.run("paid", account_id);
      paid++;
    }
  }

  #mail(playerId: string, deliveryId: string, title: string, body: string, items: readonly MailItem[], coins: number): void {
    insertMail(this.#db, { playerId, deliveryId, kind: "admin", title, body, items, coins }, this.#now());
  }

  #named(playerKey: string): string | undefined {
    return (this.#db.prepare(`SELECT player_id FROM players WHERE player_key=? AND name_chosen=1 AND ${liveSql()}`).get(playerKey) as { player_id: string } | undefined)?.player_id;
  }

  /** ตัวละครทุกตัวของบัญชี รวมที่ลบแล้ว (กุญแจเดิมอยู่ท้ายป้าย) */
  #characters(accountId: string): (Character & { deleted: boolean })[] {
    const linked = this.#db.prepare("SELECT stored_key FROM login_characters WHERE account_id=?").all(accountId) as { stored_key: string }[];
    const keys = new Set([...CHARACTER_SLOTS.map((slot) => this.accounts.slotKey(accountId, slot)), ...linked.map((l) => l.stored_key)]);
    const cols = "SELECT player_id,player_key,job_id,name_chosen,updated_at FROM players WHERE ";
    const live = this.#db.prepare(cols + "player_key=?");
    const out = [...keys].flatMap((key) => {
      const row = live.get(key) as unknown as Character | undefined;
      return row ? [{ ...row, deleted: false }] : [];
    });
    // ช่วงของป้าย deleted. ใช้ดัชนีของ player_key ("/" คืออักษรถัดจาก ".")
    for (const row of this.#db.prepare(cols + "player_key>='deleted.' AND player_key<'deleted/'").all() as unknown as Character[]) {
      const old = parseTombstone(row.player_key)?.playerKey;
      if (old && keys.has(old)) out.push({ ...row, deleted: true });
    }
    return out;
  }

  #changedClass(accountId: string): boolean {
    return this.#characters(accountId).some((c) => noviceClassOf(c.job_id) !== "novice");
  }

  /** ตัวละครที่ยังอยู่: ตัวที่กำลังเล่นก่อน แล้วตัวที่เล่นล่าสุด */
  #recipient(accountId: string): string | undefined {
    return this.#characters(accountId)
      .filter((c) => !c.deleted && c.name_chosen === 1)
      .sort((a, b) => Number(this.#online(b.player_id)) - Number(this.#online(a.player_id)) || b.updated_at - a.updated_at)[0]?.player_id;
  }
}
