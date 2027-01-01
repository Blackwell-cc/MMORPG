// (G1.46 แชมป์ 1 ม.ค. 2027 เจ้าของสั่ง) ความจำของตัวกรองชื่อ: คำที่ทีมงานสอนเพิ่ม และชื่อที่ผู้เล่นลองตั้ง
// - name_words: คำที่สอนผ่าน tools/server/name-review.mts · มีผลทันทีโดยไม่ปิดเกม เพราะอ่านตารางทุกครั้งที่ตรวจชื่อ (ไม่กี่สิบแถว)
//   และสร้างตัวเทียบใหม่เฉพาะเมื่อตารางเปลี่ยน · ใช้กับชื่อกิลด์และคำอธิบายกิลด์ด้วย
// - name_tries: bad = ถูกปฏิเสธ · near = แก้นิดเดียวจากชื่อที่เพิ่งถูกปฏิเสธ (รอตรวจ) · ok = ชื่อใหม่ที่ผ่าน · seen = ทีมงานตรวจล่าสุดเมื่อไร
//   เก็บ 90 วันหรือ 5,000 แถว · ไม่ผูกกับตารางบัญชีหรือตัวละคร ลบอย่างใดอย่างหนึ่งแล้วแถวยังอยู่ได้
// - เกมไม่เติมคำเข้า name_words เอง: มีคนแกล้งสอนคำดีให้ถูกห้ามทั้งเกมได้ จึงต้องมีคนยืนยันเสมอ
// ตารางเสริมนอกเลขรุ่นเซฟ (14) เซิร์ฟเวอร์รุ่นก่อนเปิดไฟล์ได้และไม่อ่าน · log ห้ามมีชื่อผู้เล่น
import type { DatabaseSync, StatementSync } from "node:sqlite";
import { normalizePlayerName, type PlayerNameProblem } from "@upclass/shared/rules/player-name.ts";
import { compileTaught, isBadName, newNameProblem, unfitName, type Taught, type TaughtKind } from "./bad-names.ts";
import { nearRefused } from "./near-name.ts";

export const NAME_TRIES = { keepMs: 90 * 86_400_000, rows: 5000, refusedPerAccount: 50, learnMs: 30 * 60_000, sameMs: 60_000, nameChars: 64 } as const;
export type TryResult = "bad" | "near" | "ok";

export function ensureNameMemorySchema(db: DatabaseSync): void {
  db.exec(`CREATE TABLE IF NOT EXISTS name_words (
    word TEXT PRIMARY KEY,
    kind TEXT NOT NULL CHECK(kind IN ('any','word','allow')),
    note TEXT NOT NULL DEFAULT '',
    at INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS name_tries (
    account_id TEXT NOT NULL,
    name TEXT NOT NULL,
    result TEXT NOT NULL CHECK(result IN ('bad','near','ok','seen')),
    at INTEGER NOT NULL,
    PRIMARY KEY(account_id,name,result)
  ) STRICT;
  CREATE INDEX IF NOT EXISTS name_tries_at ON name_tries(at);`);
}

export class NameMemory {
  readonly #db: DatabaseSync;
  readonly #now: () => number;
  readonly #statements = new Map<string, StatementSync>();
  #signature = "";
  #taught: Taught = {};

  constructor(db: DatabaseSync, now: () => number = Date.now) {
    this.#db = db;
    this.#now = now;
    ensureNameMemorySchema(db);
  }

  #sql(text: string): StatementSync {
    let statement = this.#statements.get(text);
    if (!statement) this.#statements.set(text, (statement = this.#db.prepare(text)));
    return statement;
  }

  /** คำที่สอนไว้ตอนนี้ */
  get taught(): Taught {
    const rows = this.#sql("SELECT word,kind FROM name_words ORDER BY word").all() as unknown as { word: string; kind: TaughtKind }[];
    const signature = JSON.stringify(rows.map((r) => [r.word, r.kind]));
    if (signature !== this.#signature) {
      this.#taught = compileTaught(rows);
      this.#signature = signature;
    }
    return this.#taught;
  }

  /** กติกาของชื่อใหม่ (ตัวละครและกิลด์) รวมคำที่สอน */
  problem = (raw: string): PlayerNameProblem | undefined => newNameProblem(raw, this.taught);
  /** คำในข้อความยาว (คำอธิบายกิลด์) */
  badWord = (raw: string): boolean => isBadName(raw, this.taught);
  /** (G1.48) ชื่อที่ใช้อยู่ต้องตั้งใหม่ */
  unfit = (raw: string): boolean => unfitName(raw, this.taught);

  /** ผู้เล่นลองชื่อนี้: กติกาเต็ม + ชื่อที่แก้นิดเดียวจากชื่อที่บัญชีนี้เพิ่งถูกปฏิเสธ · จดชื่อที่ไม่ผ่านไว้ให้ทีมงาน */
  judge(accountId: string, raw: string): PlayerNameProblem | undefined {
    const problem = this.problem(raw);
    if (problem === "not-allowed") this.#remember(accountId, raw, "bad");
    if (problem) return problem;
    const taught = this.taught;
    const refused = this.#sql("SELECT name FROM name_tries WHERE account_id=? AND result='bad' AND at>? ORDER BY at DESC").all(accountId, this.#now() - NAME_TRIES.learnMs);
    if (!refused.some((row) => nearRefused(raw, String(row.name), taught))) return undefined;
    this.#remember(accountId, raw, "near");
    return "not-allowed";
  }

  /** ชื่อใหม่ที่ตั้งสำเร็จ */
  passed(accountId: string, name: string): void {
    this.#remember(accountId, name, "ok");
  }

  /** จดไม่ได้ (ไฟล์ไม่ว่าง) ไม่ทำให้การตั้งชื่อล้ม */
  #remember(accountId: string, raw: string, result: TryResult): void {
    const now = this.#now(), name = [...normalizePlayerName(raw)].slice(0, NAME_TRIES.nameChars).join("");
    try {
      const wrote = this.#sql(`INSERT INTO name_tries VALUES(?,?,?,?) ON CONFLICT(account_id,name,result) DO UPDATE SET at=excluded.at WHERE excluded.at-at>=${NAME_TRIES.sameMs}`)
        .run(accountId, name, result, now);
      if (!wrote.changes) return;
      // คนเดียวส่งชื่อรัว ๆ ไล่แถวของคนอื่นออกไม่ได้
      if (result !== "ok")
        this.#sql("DELETE FROM name_tries WHERE account_id=?1 AND result IN ('bad','near') AND rowid NOT IN (SELECT rowid FROM name_tries WHERE account_id=?1 AND result IN ('bad','near') ORDER BY at DESC,rowid DESC LIMIT ?2)")
          .run(accountId, NAME_TRIES.refusedPerAccount);
      this.#sql("DELETE FROM name_tries WHERE at<? AND result<>'seen'").run(now - NAME_TRIES.keepMs);
      this.#sql("DELETE FROM name_tries WHERE result<>'seen' AND rowid IN (SELECT rowid FROM name_tries WHERE result<>'seen' ORDER BY at DESC,rowid DESC LIMIT -1 OFFSET ?)").run(NAME_TRIES.rows);
    } catch (err) {
      console.error("[names] จดชื่อที่ลองไม่สำเร็จ", (err as Error).message);
    }
  }
}

// ---- เครื่องมือทีมงาน (tools/server/name-review.mts) ----

export interface TaughtWord {
  word: string;
  kind: TaughtKind;
  note: string;
  at: number;
}
const hasTable = (db: DatabaseSync, name: string): boolean => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(name);

export function taughtWords(db: DatabaseSync): TaughtWord[] {
  return hasTable(db, "name_words") ? (db.prepare("SELECT word,kind,note,at FROM name_words ORDER BY at,word").all() as unknown as TaughtWord[]) : [];
}
export function teachWord(db: DatabaseSync, word: string, kind: TaughtKind, note = "", now = Date.now()): void {
  ensureNameMemorySchema(db);
  db.prepare("INSERT INTO name_words VALUES(?,?,?,?) ON CONFLICT(word) DO UPDATE SET kind=excluded.kind,note=excluded.note,at=excluded.at").run(word, kind, note, now);
}
/** false = ไม่ได้สอนคำนี้ไว้ */
export function forgetWord(db: DatabaseSync, word: string): boolean {
  return hasTable(db, "name_words") && db.prepare("DELETE FROM name_words WHERE word=?").run(word).changes > 0;
}

export interface TriedName {
  name: string;
  result: TryResult;
  /** กี่บัญชีที่ลองชื่อนี้ */
  accounts: number;
  at: number;
}
/** ชื่อที่ลองตั้งหลังการตรวจครั้งก่อน ใหม่สุดก่อน */
export function triesSinceReview(db: DatabaseSync): { since: number; tries: TriedName[] } {
  if (!hasTable(db, "name_tries")) return { since: 0, tries: [] };
  const since = Number(db.prepare("SELECT max(at) AS at FROM name_tries WHERE result='seen'").get()?.at ?? 0);
  const tries = db.prepare("SELECT name,result,count(*) AS accounts,max(at) AS at FROM name_tries WHERE result<>'seen' AND at>? GROUP BY name,result ORDER BY at DESC,name").all(since) as unknown as TriedName[];
  return { since, tries };
}
export function markReviewed(db: DatabaseSync, now = Date.now()): void {
  ensureNameMemorySchema(db);
  db.prepare("INSERT INTO name_tries VALUES('','','seen',?) ON CONFLICT(account_id,name,result) DO UPDATE SET at=excluded.at").run(now);
}
