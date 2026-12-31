// (G1.42–45 แชมป์ 31 ธ.ค. 2026 เจ้าของสั่ง) ผูกอีเมลด้วย OTP · ลืมรหัสผ่าน · รหัสกู้จากทีมงาน
// - ผูกอีเมล: อยู่ในเกม (เข้าสู่ระบบแล้ว) → รหัส 6 หลักไปที่เมล → ใส่รหัสถูก = เมลเป็นของบัญชีนี้
//   ครั้งแรกไม่ถามรหัสผ่าน (คนที่ลืมรหัสแต่ยังเข้าเกมค้างอยู่กู้บัญชีตัวเองได้) · เปลี่ยนเมลที่ผูกแล้วต้องใส่รหัสผ่าน
// - ลืมรหัสผ่าน: คำตอบเหมือนกันทุกกรณี ไม่บอกว่ามีบัญชีหรือผูกเมลไว้ไหม · ตั้งรหัสใหม่ = ทุกเครื่องอื่นหลุด
// - รหัส 6 หลักเก็บเป็น HMAC ด้วยกุญแจในหน่วยความจำ: ไฟล์เซฟหรือชุดสำรองหลุดก็ย้อนหารหัสไม่ได้ (เปิดเซิร์ฟเวอร์ใหม่ = ขอรหัสใหม่)
// ตารางเสริมของบัญชี ไม่เปลี่ยนรุ่นข้อมูลของเซฟ รุ่นเก่าไม่อ่าน จึงถอยรุ่นได้
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { AccountError, checkNewPassword, type Accounts, type PasswordTurn } from "./accounts.ts";
import { cleanEmail, type Mailer } from "./mailer.ts";

const DAY = 86_400_000;
export const RECOVERY = {
  /** รหัสจากเมลใช้ได้นานเท่านี้ ผิดได้กี่ครั้ง และขอใหม่ได้ทุกกี่ ms */
  codeMs: 10 * 60_000,
  tries: 5,
  waitMs: 60_000,
  /** ใน 24 ชั่วโมง: ต่อบัญชี ต่ออีเมล และต่อที่อยู่ (มือถือหลายคนใช้ที่อยู่เดียวกัน จึงให้มากกว่า) */
  perAccount: 6,
  perEmail: 6,
  perPlace: 40,
  /** รหัสกู้จากทีมงาน */
  staffMs: DAY,
  staffTries: 10,
};
export const WRONG_CODE = "รหัสยืนยันไม่ถูกต้องหรือหมดอายุ";
export const MAIL_OFF = "ระบบส่งอีเมลยังไม่เปิด ติดต่อทีมงานเพื่อขอรหัสกู้บัญชี";
/** ตัวอักษรของรหัสกู้: ไม่มี 0 O 1 I L ที่อ่านสับสน */
const STAFF_LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const STAFF_CODE = /^[2-9A-HJKMNP-Z]{12}$/;

type Purpose = "bind" | "reset" | "staff";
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

export function recoveryTables(db: DatabaseSync): void {
  db.exec(`CREATE TABLE IF NOT EXISTS login_emails(account_id TEXT PRIMARY KEY REFERENCES login_accounts(id), email TEXT NOT NULL UNIQUE, verified_at INTEGER NOT NULL) STRICT;
CREATE TABLE IF NOT EXISTS login_codes(account_id TEXT NOT NULL REFERENCES login_accounts(id), purpose TEXT NOT NULL, email TEXT NOT NULL, code TEXT NOT NULL, expires INTEGER NOT NULL, tries INTEGER NOT NULL, sent_at INTEGER NOT NULL, PRIMARY KEY(account_id,purpose)) STRICT;
CREATE TABLE IF NOT EXISTS login_mail_log(at INTEGER NOT NULL, account_id TEXT NOT NULL, email_hash TEXT NOT NULL) STRICT;`);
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

export class AccountRecovery {
  readonly #key = randomBytes(32);
  readonly #places = new Map<string, { count: number; until: number }>();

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
    if (wait) throw new AccountError(429, wait > RECOVERY.waitMs ? "วันนี้ขอรหัสครบจำนวนแล้ว ลองใหม่พรุ่งนี้" : `ขอรหัสใหม่ได้ในอีก ${Math.ceil(wait / 1000)} วินาที`);
    const code = this.#issue(account.id, "bind", to, turn?.who);
    try {
      await this.mailer.send({ to, subject: `${code} คือรหัสยืนยันอีเมลของคุณ`, text: bindText(account.username, code) });
    } catch (e) {
      this.#drop(account.id, "bind");
      console.error(`[mail] ส่งรหัสผูกอีเมลไม่สำเร็จ: ${(e as Error).message}`);
      throw new AccountError(502, "ส่งอีเมลไม่สำเร็จ ลองใหม่อีกครั้ง");
    }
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
    const code = this.#issue(account.id, "reset", email, place);
    void this.mailer.send({ to: email, subject: `${code} คือรหัสตั้งรหัสผ่านใหม่`, text: resetText(account.username, code) }).catch((e: Error) => {
      this.#drop(account.id, "reset");
      console.error(`[mail] ส่งรหัสลืมรหัสผ่านไม่สำเร็จ: ${e.message}`);
    });
  }

  /** ตั้งรหัสผ่านใหม่ด้วยรหัสจากเมล (6 หลัก) หรือรหัสกู้จากทีมงาน (12 ตัว) · keep = เซสชันของเครื่องนี้ ถ้าเป็นบัญชีเดียวกัน */
  async reset(who: unknown, code: unknown, password: unknown, turn?: PasswordTurn, keep?: string): Promise<{ token: string; username: string }> {
    checkNewPassword(password);
    const account = this.#find(who);
    const typed = typeof code === "string" ? code.replace(/[\s-]/g, "").toUpperCase() : "";
    const purpose: Purpose = STAFF_CODE.test(typed) ? "staff" : "reset";
    if (!account || this.#spend(account.id, purpose, typed) === undefined) throw new AccountError(400, WRONG_CODE);
    const encoded = await this.accounts.encode(password, turn);
    // ระหว่างรอเข้ารหัส อีกคำขอที่ใช้รหัสเดียวกันอาจตั้งไปแล้ว: รหัสหนึ่งชุดใช้ได้ครั้งเดียว
    if (!this.#drop(account.id, purpose)) throw new AccountError(400, WRONG_CODE);
    this.#drop(account.id, purpose === "staff" ? "reset" : "staff");
    const result = this.accounts.replacePassword(account, encoded, keep);
    this.passwordChanged(account);
    return result;
  }

  /** บอกเจ้าของเมลว่ารหัสผ่านถูกเปลี่ยน (ถ้าไม่ใช่เจ้าของทำเอง จะได้รู้ทัน) */
  passwordChanged(account: Account): void {
    this.#drop(account.id, "reset");
    const email = this.#email(account.id);
    if (email) this.#notice(email, "รหัสผ่านถูกเปลี่ยนแล้ว", `รหัสผ่านของบัญชี ${account.username} ถูกเปลี่ยนแล้ว`);
  }

  #notice(to: string, subject: string, line: string): void {
    if (!this.mailer.ready || this.#sentToday() >= this.mailer.dailyCap) return;
    this.#log("", to);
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

  #sentToday(): number {
    return (this.accounts.db.prepare("SELECT count(*) n FROM login_mail_log WHERE at>?").get(this.now() - DAY) as { n: number }).n;
  }

  #log(accountId: string, email: string): void {
    const db = this.accounts.db;
    db.prepare("DELETE FROM login_mail_log WHERE at<=?").run(this.now() - DAY);
    db.prepare("INSERT INTO login_mail_log VALUES(?,?,?)").run(this.now(), accountId, sha(email));
  }

  /** ต้องรออีกกี่ ms ก่อนส่งได้ (0 = ส่งได้) */
  #blocked(accountId: string, purpose: Purpose, email: string, place = "?"): number {
    const db = this.accounts.db;
    const now = this.now();
    const last = db.prepare("SELECT sent_at FROM login_codes WHERE account_id=? AND purpose=?").get(accountId, purpose) as { sent_at: number } | undefined;
    if (last && last.sent_at + RECOVERY.waitMs > now) return last.sent_at + RECOVERY.waitMs - now;
    const since = now - DAY;
    const mine = db.prepare("SELECT count(*) n FROM login_mail_log WHERE at>? AND account_id=?").get(since, accountId) as { n: number };
    const theirs = db.prepare("SELECT count(*) n FROM login_mail_log WHERE at>? AND email_hash=?").get(since, sha(email)) as { n: number };
    const here = this.#places.get(place);
    if (mine.n >= RECOVERY.perAccount || theirs.n >= RECOVERY.perEmail || this.#sentToday() >= this.mailer.dailyCap || (here && here.until > now && here.count >= RECOVERY.perPlace)) return DAY;
    return 0;
  }

  #issue(accountId: string, purpose: Purpose, email: string, place = "?"): string {
    const now = this.now();
    const code = this.newCode();
    this.accounts.db.prepare("INSERT INTO login_codes VALUES(?,?,?,?,?,0,?) ON CONFLICT(account_id,purpose) DO UPDATE SET email=excluded.email,code=excluded.code,expires=excluded.expires,tries=0,sent_at=excluded.sent_at").run(
      accountId, purpose, email, this.#hash(purpose, accountId, code), now + RECOVERY.codeMs, now);
    this.#log(accountId, email);
    for (const [key, p] of this.#places) if (p.until <= now) this.#places.delete(key);
    if (this.#places.size > 5000) this.#places.delete(this.#places.keys().next().value!);
    const here = this.#places.get(place) ?? { count: 0, until: now + DAY };
    here.count++;
    this.#places.set(place, here);
    return code;
  }

  /** ลองรหัสหนึ่งครั้ง (นับก่อนเทียบ ยิงพร้อมกันจึงไม่ได้ครั้งเพิ่ม) · ถูก = อีเมลของรหัสนั้น · ยังไม่ลบ */
  #spend(accountId: string, purpose: Purpose, code: unknown): string | undefined {
    if (typeof code !== "string" || code.length > 20) return undefined;
    const row = this.accounts.db.prepare("UPDATE login_codes SET tries=tries+1 WHERE account_id=? AND purpose=? AND expires>? AND tries<? RETURNING email,code").get(
      accountId, purpose, this.now(), purpose === "staff" ? RECOVERY.staffTries : RECOVERY.tries) as { email: string; code: string } | undefined;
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
