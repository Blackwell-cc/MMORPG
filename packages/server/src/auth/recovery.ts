// (G1.42–45 แชมป์ 31 ธ.ค. 2026 เจ้าของสั่ง) ผูกอีเมลด้วย OTP · ลืมรหัสผ่าน · รหัสกู้จากทีมงาน
// - ผูกอีเมล: อยู่ในเกม (เข้าสู่ระบบแล้ว) → รหัส 6 หลักไปที่เมล → ใส่รหัสถูก = เมลเป็นของบัญชีนี้
//   ครั้งแรกไม่ถามรหัสผ่าน (คนที่ลืมรหัสแต่ยังเข้าเกมค้างอยู่กู้บัญชีตัวเองได้) · เปลี่ยนเมลที่ผูกแล้วต้องใส่รหัสผ่าน
// - ลืมรหัสผ่าน: คำตอบเหมือนกันทุกกรณี ไม่บอกว่ามีบัญชีหรือผูกเมลไว้ไหม · ตั้งรหัสใหม่ = ทุกเครื่องอื่นหลุด
// - รหัส 6 หลักเก็บเป็น HMAC ด้วยกุญแจในหน่วยความจำ: ไฟล์เซฟหรือชุดสำรองหลุดก็ย้อนหารหัสไม่ได้ (เปิดเซิร์ฟเวอร์ใหม่ = ขอรหัสใหม่)
// ตารางเสริมของบัญชี ไม่เปลี่ยนรุ่นข้อมูลของเซฟ รุ่นเก่าไม่อ่าน จึงถอยรุ่นได้
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { AccountError, checkNewPassword, type Accounts, type PasswordTurn } from "./accounts.ts";
import { placeOf } from "./login-guard.ts";
import { cleanEmail, type Mailer } from "./mailer.ts";

const DAY = 86_400_000;
export const RECOVERY = {
  /** รหัสจากเมลใช้ได้นานเท่านี้ และขอใหม่ได้ทุกกี่ ms */
  codeMs: 10 * 60_000,
  waitMs: 60_000,
  /** ใส่รหัสผิดได้กี่ครั้งต่อรหัสหนึ่งชุด */
  bindTries: 5,
  resetTries: 15,
  /** ลืมรหัสผ่าน: ที่อยู่หนึ่งใส่ผิดได้เท่านี้ แล้วรอ · น้อยกว่า resetTries คนอื่นจึงทำให้รหัสของเจ้าของเสียไม่ได้ */
  placeTries: 5,
  placeWaitMs: 10 * 60_000,
  /** จำนวนเมลใน 24 ชั่วโมง · ผูกเมล: ต่อบัญชี และต่อกล่องเมล */
  bindPerAccount: 6,
  bindPerInbox: 6,
  /** ลืมรหัสผ่าน: ต่อที่อยู่ที่ขอ และรวมทุกที่ · คนอื่นขอแทนจนหมดแล้ว เจ้าของยังขอเองได้ */
  resetPerPlace: 5,
  resetPerAccount: 20,
  /** แจ้งเตือนต่อกล่องเมล · รวมทั้งเกมไม่เกินครึ่งของ dailyCap รหัสจึงมีที่เหลือเสมอ */
  noticePerInbox: 3,
  /** ต่อที่อยู่ รวมทุกอย่าง (มือถือหลายคนใช้ที่อยู่เดียวกันได้ จึงกว้างกว่า) */
  perPlace: 40,
  /** รหัสกู้จากทีมงาน: 31^12 แบบ เดาไม่ได้ จึงไม่จำกัดจำนวนครั้ง (จำกัดแล้วคนอื่นทำให้เสียได้) */
  staffMs: DAY,
};
export const WRONG_CODE = "รหัสยืนยันไม่ถูกต้องหรือหมดอายุ";
export const TOO_MANY_WRONG = "ใส่รหัสผิดหลายครั้ง รอ 10 นาทีแล้วลองใหม่";
const NO_MORE_TODAY = "วันนี้ขอรหัสครบจำนวนแล้ว ลองใหม่พรุ่งนี้";
export const MAIL_OFF = "ระบบส่งอีเมลยังไม่เปิด ติดต่อทีมงานเพื่อขอรหัสกู้บัญชี";
/** ตัวอักษรของรหัสกู้: ไม่มี 0 O 1 I L ที่อ่านสับสน */
const STAFF_LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const STAFF_CODE = /^[2-9A-HJKMNP-Z]{12}$/;

type Purpose = "bind" | "reset" | "staff";
type MailKind = "bind" | "reset" | "notice";
interface Account {
  id: string;
  username: string;
}

/** c***t@gmail.com: พอให้เจ้าของจำได้ */
export function maskEmail(email: string): string {
  const at = email.lastIndexOf("@");
  const name = email.slice(0, at);
  return `${name[0]}***${name.length > 2 ? name.at(-1) : ""}${email.slice(at)}`;
}

/** กล่องเมลจริงของที่อยู่ ใช้นับจำนวนเท่านั้น: name+อะไรก็ได้ และจุดใน Gmail คือกล่องเดียวกัน */
export function inboxOf(email: string): string {
  const at = email.lastIndexOf("@");
  const name = email.slice(0, at).split("+")[0]!;
  const domain = email.slice(at + 1);
  return /^(gmail|googlemail)\.com$/.test(domain) ? `${name.replaceAll(".", "")}@gmail.com` : `${name}@${domain}`;
}

export function recoveryTables(db: DatabaseSync): void {
  db.exec(`CREATE TABLE IF NOT EXISTS login_emails(account_id TEXT PRIMARY KEY REFERENCES login_accounts(id), email TEXT NOT NULL UNIQUE, verified_at INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS login_codes(account_id TEXT NOT NULL REFERENCES login_accounts(id), purpose TEXT NOT NULL, email TEXT NOT NULL, code TEXT NOT NULL, expires INTEGER NOT NULL, tries INTEGER NOT NULL, sent_at INTEGER NOT NULL, PRIMARY KEY(account_id,purpose)) STRICT;
CREATE TABLE IF NOT EXISTS login_mail_log(at INTEGER NOT NULL, kind TEXT NOT NULL, account_id TEXT NOT NULL, inbox TEXT NOT NULL, place TEXT NOT NULL) STRICT;`);
}

const sha = (text: string) => createHash("sha256").update(text).digest("hex");
const staffHash = (accountId: string, code: string) => sha(`staff:${accountId}:${code}`);

/** ออกรหัสกู้ใช้ครั้งเดียวให้บัญชี (เครื่องมือของทีมงาน tools/server/account-reset.mts) · ของเก่าที่ยังไม่ใช้ถูกแทน */
export function issueStaffCode(db: DatabaseSync, accountId: string, now = Date.now()): string {
  const code = Array.from({ length: 12 }, () => STAFF_LETTERS[randomInt(STAFF_LETTERS.length)]).join("");
  recoveryTables(db);
  db.prepare("INSERT INTO login_codes VALUES(?,'staff','',?,?,0,?) ON CONFLICT(account_id,purpose) DO UPDATE SET code=excluded.code,expires=excluded.expires,tries=0,sent_at=excluded.sent_at").run(
    accountId, staffHash(accountId, code), now + RECOVERY.staffMs, now);
  return code;
}

const tooSoon = (wait: number) => new AccountError(429, wait > RECOVERY.waitMs ? NO_MORE_TODAY : `ขอรหัสใหม่ได้ในอีก ${Math.ceil(wait / 1000)} วินาที`);

export class AccountRecovery {
  readonly #key = randomBytes(32);
  readonly #wrong = new Map<string, { count: number; until: number }>();

  constructor(private readonly accounts: Accounts, private readonly mailer: Mailer, private readonly now: () => number = Date.now, private readonly newCode: () => string = () => String(randomInt(1_000_000)).padStart(6, "0")) {
    recoveryTables(accounts.db);
  }

  /** สำหรับหน้าเกม: เมลส่งได้ไหม และเมลที่ผูกแล้ว (ปิดบางส่วน) */
  view(accountId?: string): { mail: boolean; email?: string } {
    const email = accountId && this.#email(accountId);
    return { mail: this.mailer.ready, ...(email ? { email: maskEmail(email) } : {}) };
  }

  /** ขอรหัสผูกอีเมล · รอจนส่งถึงเซิร์ฟเวอร์เมล เพื่อบอกผู้เล่นตามจริงถ้าส่งไม่ได้ */
  async sendBind(account: Account, email: unknown, password: unknown, turn?: PasswordTurn): Promise<{ wait: number }> {
    if (!this.mailer.ready) throw new AccountError(503, MAIL_OFF);
    const to = cleanEmail(email);
    if (!to) throw new AccountError(400, "อีเมลไม่ถูกต้อง ตรวจตัวสะกดอีกครั้ง");
    const have = this.#email(account.id);
    if (have === to) throw new AccountError(409, "บัญชีนี้ผูกอีเมลนี้อยู่แล้ว");
    if (have) await this.accounts.checkPassword(account, password, turn);
    const wait = this.#blocked(account.id, "bind", to, turn?.who);
    if (wait) throw tooSoon(wait);
    await this.#deliver(account, "bind", to, turn?.who, (code) => ({ subject: `${code} คือรหัสยืนยันอีเมลของคุณ`, text: bindText(account.username, code) }));
    return { wait: RECOVERY.waitMs / 1000 };
  }

  verifyBind(account: Account, code: unknown): { email: string } {
    const email = this.#spend(account.id, "bind", code);
    if (email === undefined) throw new AccountError(400, WRONG_CODE);
    this.#drop(account.id, "bind");
    const db = this.accounts.db;
    // ผู้ขอพิสูจน์แล้วว่าเปิดเมลนี้ได้ จึงบอกได้ว่าเมลนี้มีบัญชีอื่นใช้อยู่
    if (db.prepare("SELECT 1 FROM login_emails WHERE email=? AND account_id<>?").get(email, account.id)) throw new AccountError(409, "อีเมลนี้ผูกกับบัญชีอื่นแล้ว");
    const old = this.#email(account.id);
    db.prepare("INSERT INTO login_emails VALUES(?,?,?) ON CONFLICT(account_id) DO UPDATE SET email=excluded.email,verified_at=excluded.verified_at").run(account.id, email, this.now());
    // รหัสลืมรหัสผ่านที่ส่งไปเมลเดิมใช้ต่อไม่ได้
    this.#drop(account.id, "reset");
    if (old && old !== email) this.#notice(old, "อีเมลของบัญชีถูกเปลี่ยน", `บัญชี ${account.username} เปลี่ยนไปใช้อีเมลอื่นแล้ว`);
    return { email: maskEmail(email) };
  }

  /** ลืมรหัสผ่าน · ไม่คืนอะไรและไม่รอการส่ง: คนขอแยกไม่ออกว่ามีบัญชีนี้หรือไม่ */
  forgot(who: unknown, place?: string): void {
    if (!this.mailer.ready) throw new AccountError(503, MAIL_OFF);
    const account = this.#find(who);
    const email = account && this.#email(account.id);
    if (!account || !email || this.#blocked(account.id, "reset", email, place)) return;
    void this.#deliverReset(account, email, place).catch(() => undefined);
  }

  /** แบบเดียวกันของคนที่เข้าสู่ระบบบัญชีนี้อยู่ (ในเกม): บอกตามจริงว่าส่งได้ไหม */
  async sendReset(account: Account, place?: string): Promise<{ ok: true; wait: number }> {
    if (!this.mailer.ready) throw new AccountError(503, MAIL_OFF);
    const email = this.#email(account.id);
    if (!email) throw new AccountError(400, "ผูกอีเมลก่อน แล้วใช้รหัสจากเมลตั้งรหัสผ่านใหม่ได้");
    const wait = this.#blocked(account.id, "reset", email, place);
    if (wait) throw tooSoon(wait);
    await this.#deliverReset(account, email, place);
    return { ok: true, wait: RECOVERY.waitMs / 1000 };
  }

  #deliverReset(account: Account, email: string, place?: string): Promise<void> {
    return this.#deliver(account, "reset", email, place, (code) => ({ subject: `${code} คือรหัสตั้งรหัสผ่านใหม่`, text: resetText(account.username, code) }));
  }

  /** ออกรหัสแล้วส่ง · ส่งไม่ถึงเซิร์ฟเวอร์เมล = ถอนรหัสและไม่นับจำนวน ขอใหม่ได้ทันที */
  async #deliver(account: Account, kind: "bind" | "reset", to: string, place: string | undefined, letter: (code: string) => { subject: string; text: string }): Promise<void> {
    let row: number | bigint | undefined;
    try {
      const code = this.newCode();
      const now = this.now();
      this.accounts.db.prepare("INSERT INTO login_codes VALUES(?,?,?,?,?,0,?) ON CONFLICT(account_id,purpose) DO UPDATE SET email=excluded.email,code=excluded.code,expires=excluded.expires,tries=0,sent_at=excluded.sent_at").run(
        account.id, kind, to, this.#hash(kind, account.id, code), now + RECOVERY.codeMs, now);
      row = this.#log(kind, account.id, to, place);
      await this.mailer.send({ to, ...letter(code) });
    } catch (e) {
      console.error(`[mail] ส่งรหัสไม่สำเร็จ (${kind}): ${(e as Error).message}`);
      // เกมอาจกำลังปิด (ฐานข้อมูลปิดแล้ว): ห้ามให้ข้อผิดพลาดหลุดไปล้มทั้งเกม
      try {
        this.#drop(account.id, kind);
        if (row !== undefined) this.accounts.db.prepare("DELETE FROM login_mail_log WHERE rowid=?").run(row);
      } catch {
        // ถอนไม่ได้ = รหัสหมดอายุเอง
      }
      throw new AccountError(502, "ส่งอีเมลไม่สำเร็จ ลองใหม่อีกครั้ง");
    }
  }

  /** ตั้งรหัสผ่านใหม่ด้วยรหัสจากเมล (6 หลัก) หรือรหัสกู้จากทีมงาน (12 ตัว) · keep = เซสชันของเครื่องนี้ ถ้าเป็นบัญชีเดียวกัน */
  async reset(who: unknown, code: unknown, password: unknown, turn?: PasswordTurn, keep?: string): Promise<{ token: string; username: string }> {
    checkNewPassword(password);
    // ใส่ผิดหลายครั้งจากที่อยู่เดียว = รอ · ชื่อที่ไม่มีจริงก็ตอบเหมือนกัน
    const now = this.now();
    const key = `${typeof who === "string" ? who.trim().toLowerCase().slice(0, 64) : ""} ${placeOf(turn?.who ?? "?")}`;
    let wrong = this.#wrong.get(key);
    if (!wrong || wrong.until <= now) {
      this.#wrong.delete(key);
      if (this.#wrong.size >= 5000) this.#wrong.delete(this.#wrong.keys().next().value!);
      this.#wrong.set(key, (wrong = { count: 0, until: 0 }));
    }
    if (wrong.count >= RECOVERY.placeTries) throw new AccountError(429, TOO_MANY_WRONG);
    wrong.count++;
    wrong.until = now + RECOVERY.placeWaitMs;
    const account = this.#find(who);
    const typed = typeof code === "string" ? code.replace(/[\s-]/g, "").toUpperCase() : "";
    const purpose: Purpose = STAFF_CODE.test(typed) ? "staff" : "reset";
    if (!account || this.#spend(account.id, purpose, typed) === undefined) throw new AccountError(400, WRONG_CODE);
    this.#wrong.delete(key);
    const encoded = await this.accounts.encode(password, turn);
    // ระหว่างรอเข้ารหัส อีกคำขอที่ใช้รหัสเดียวกันอาจตั้งไปแล้ว: รหัสหนึ่งชุดใช้ได้ครั้งเดียว
    if (!this.#drop(account.id, purpose)) throw new AccountError(400, WRONG_CODE);
    const result = this.accounts.replacePassword(account, encoded, keep);
    // รหัสกู้จากทีมงาน = เจ้าของเข้าไม่ได้หรือถูกยึดบัญชี: ถอดอีเมลเดิมด้วย ไม่อย่างนั้นคนที่ผูกเมลตัวเองไว้กดลืมรหัสผ่านยึดคืนได้
    if (purpose === "staff") {
      const email = this.#email(account.id);
      this.accounts.db.prepare("DELETE FROM login_emails WHERE account_id=?").run(account.id);
      if (email) this.#notice(email, "อีเมลถูกถอดออกจากบัญชี", `รหัสผ่านของบัญชี ${account.username} ถูกตั้งใหม่ด้วยรหัสกู้จากทีมงาน และอีเมลนี้ถูกถอดออกแล้ว`);
    }
    this.passwordChanged(account);
    return result;
  }

  /** หลังเปลี่ยนรหัสผ่าน: รหัสที่ค้างอยู่ใช้ต่อไม่ได้ และบอกเจ้าของเมล (ถ้าไม่ใช่เจ้าของทำเอง จะได้รู้ทัน) */
  passwordChanged(account: Account): void {
    for (const purpose of ["bind", "reset", "staff"] as const) this.#drop(account.id, purpose);
    const email = this.#email(account.id);
    if (email) this.#notice(email, "รหัสผ่านถูกเปลี่ยนแล้ว", `รหัสผ่านของบัญชี ${account.username} ถูกเปลี่ยนแล้ว`);
  }

  #notice(to: string, subject: string, line: string): void {
    try {
      if (!this.mailer.ready || this.#sent("1") >= this.mailer.dailyCap / 2 || this.#sent("kind='notice' AND inbox=?", sha(inboxOf(to))) >= RECOVERY.noticePerInbox) return;
      this.#log("notice", "", to);
    } catch (e) {
      console.error(`[mail] บันทึกแจ้งเตือนไม่สำเร็จ: ${(e as Error).message}`);
      return;
    }
    void this.mailer.send({ to, subject, text: `${line}\n\nถ้าคุณไม่ได้ทำเอง ให้กดลืมรหัสผ่านที่หน้าเข้าสู่ระบบ หรือแจ้งทีมงานทันที\n\nUPCLASS Online\n` })
      .catch((e: Error) => console.error(`[mail] ส่งแจ้งเตือนบัญชีไม่สำเร็จ: ${e.message}`));
  }

  #find(who: unknown): Account | undefined {
    if (typeof who !== "string" || who.length > 254) return undefined;
    const text = who.trim().toLowerCase();
    const db = this.accounts.db;
    return (text.includes("@")
      ? db.prepare("SELECT a.id,a.username FROM login_accounts a JOIN login_emails e ON e.account_id=a.id WHERE e.email=?").get(text)
      : db.prepare("SELECT id,username FROM login_accounts WHERE username=?").get(text)) as unknown as Account | undefined;
  }

  #email(accountId: string): string | undefined {
    return (this.accounts.db.prepare("SELECT email FROM login_emails WHERE account_id=?").get(accountId) as { email: string } | undefined)?.email;
  }

  #hash(purpose: Purpose, accountId: string, code: string): string {
    return purpose === "staff" ? staffHash(accountId, code) : createHmac("sha256", this.#key).update(`${purpose}:${accountId}:${code}`).digest("hex");
  }

  /** จำนวนเมลใน 24 ชั่วโมงที่ตรงเงื่อนไข */
  #sent(where: string, ...values: string[]): number {
    return (this.accounts.db.prepare(`SELECT count(*) n FROM login_mail_log WHERE at>? AND ${where}`).get(this.now() - DAY, ...values) as { n: number }).n;
  }

  /** ที่อยู่ของคนขอ: กุญแจอยู่ในหน่วยความจำ ไฟล์เซฟจึงไม่มีที่อยู่จริง */
  #place(place = "?"): string {
    return createHmac("sha256", this.#key).update(placeOf(place)).digest("hex");
  }

  #log(kind: MailKind, accountId: string, email: string, place?: string): number | bigint {
    const db = this.accounts.db;
    db.prepare("DELETE FROM login_mail_log WHERE at<=?").run(this.now() - DAY);
    return db.prepare("INSERT INTO login_mail_log VALUES(?,?,?,?,?)").run(this.now(), kind, accountId, sha(inboxOf(email)), this.#place(place)).lastInsertRowid;
  }

  /** ต้องรออีกกี่ ms ก่อนส่งได้ (0 = ส่งได้) */
  #blocked(accountId: string, kind: "bind" | "reset", email: string, place?: string): number {
    const now = this.now();
    const last = this.accounts.db.prepare("SELECT sent_at FROM login_codes WHERE account_id=? AND purpose=?").get(accountId, kind) as { sent_at: number } | undefined;
    if (last && last.sent_at + RECOVERY.waitMs > now) return last.sent_at + RECOVERY.waitMs - now;
    const here = this.#place(place);
    const mine = this.#sent("kind=? AND account_id=?", kind, accountId);
    const full = kind === "bind"
      ? mine >= RECOVERY.bindPerAccount || this.#sent("kind='bind' AND inbox=?", sha(inboxOf(email))) >= RECOVERY.bindPerInbox
      : mine >= RECOVERY.resetPerAccount || this.#sent("kind='reset' AND account_id=? AND place=?", accountId, here) >= RECOVERY.resetPerPlace;
    return full || this.#sent("kind<>'notice' AND place=?", here) >= RECOVERY.perPlace || this.#sent("1") >= this.mailer.dailyCap ? DAY : 0;
  }

  /** ลองรหัสหนึ่งครั้ง (นับก่อนเทียบ ยิงพร้อมกันจึงไม่ได้ครั้งเพิ่ม) · ถูก = อีเมลของรหัสนั้น · ยังไม่ลบ */
  #spend(accountId: string, purpose: Purpose, code: unknown): string | undefined {
    if (typeof code !== "string" || code.length > 20) return undefined;
    const row = this.accounts.db.prepare("UPDATE login_codes SET tries=tries+1 WHERE account_id=? AND purpose=? AND expires>? AND tries<? RETURNING email,code").get(
      accountId, purpose, this.now(), purpose === "staff" ? Number.MAX_SAFE_INTEGER : purpose === "reset" ? RECOVERY.resetTries : RECOVERY.bindTries) as { email: string; code: string } | undefined;
    if (!row) return undefined;
    return timingSafeEqual(Buffer.from(row.code), Buffer.from(this.#hash(purpose, accountId, code.replace(/\s/g, "")))) ? row.email : undefined;
  }

  #drop(accountId: string, purpose: Purpose): boolean {
    return this.accounts.db.prepare("DELETE FROM login_codes WHERE account_id=? AND purpose=?").run(accountId, purpose).changes > 0;
  }
}

const FOOT = "\n\nรหัสใช้ได้ 10 นาที ห้ามบอกรหัสนี้กับใคร ทีมงานไม่มีการขอรหัสนี้\nถ้าคุณไม่ได้ขอ ไม่ต้องทำอะไร\n\nUPCLASS Online\n";
const bindText = (username: string, code: string) => `รหัสยืนยันอีเมลของบัญชี ${username}\n\n${code}\n\nใส่รหัสนี้ในเกม ที่ ตั้งค่า > อีเมลและรหัสผ่าน${FOOT}`;
const resetText = (username: string, code: string) => `รหัสสำหรับตั้งรหัสผ่านใหม่\n\n${code}\n\nชื่อบัญชีของคุณคือ ${username}\nใส่รหัสนี้ที่หน้าลืมรหัสผ่าน${FOOT}`;
