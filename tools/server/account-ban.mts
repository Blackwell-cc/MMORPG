// (G1.51 แชมป์ 2 ม.ค. 2027 เจ้าของสั่ง) แบนบัญชี: เข้าสู่ระบบไม่ได้ และคนที่เล่นอยู่หลุดออกภายใน 30 วินาที
//   node --import tsx tools/server/account-ban.mts <ชื่อบัญชีหรือชื่อตัวละคร> [--note "เหตุ"] [--save <ไฟล์เซฟ>] [--go]
//   node --import tsx tools/server/account-ban.mts <ชื่อบัญชี> --lift [--go]     ปลดแบน รหัสผ่านเดิมกลับมาใช้ได้
//   node --import tsx tools/server/account-ban.mts                                ดูบัญชีที่แบนอยู่
// ไม่ใส่ --go = ดูอย่างเดียว · ใช้ได้ระหว่างเกมเปิดอยู่ · ไม่ลบตัวละครและของ จึงปลดกลับได้ครบ
// วิธี: เก็บรหัสผ่านที่เข้ารหัสแล้วไว้ใน login_bans แล้วใส่ค่าที่ไม่มีรหัสไหนตรง ลบการล็อกอินที่ค้าง รหัสกู้ และเมลที่ผูก
// กันได้เฉพาะบัญชีนี้: คนเดิมสมัครบัญชีใหม่ด้วยรหัสเชิญเดิมได้
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { findAccounts } from "./account-reset.mts";

interface Ban { password: string; email: string | null; note: string; at: number }
const has = (db: DatabaseSync, table: string) => !!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?").get(table);
const banOf = (db: DatabaseSync, id: string) => (has(db, "login_bans") ? (db.prepare("SELECT password,email,note,at FROM login_bans WHERE account_id=?").get(id) as Ban | undefined) : undefined);

function together(db: DatabaseSync, work: () => void): void {
  db.exec("BEGIN IMMEDIATE");
  try { work(); db.exec("COMMIT"); } catch (e) { db.exec("ROLLBACK"); throw e; }
}

/** false = แบนอยู่แล้ว */
export function banAccount(db: DatabaseSync, id: string, note = "", now = Date.now()): boolean {
  if (banOf(db, id)) return false;
  together(db, () => {
    db.exec("CREATE TABLE IF NOT EXISTS login_bans(account_id TEXT PRIMARY KEY, password TEXT NOT NULL, email TEXT, note TEXT NOT NULL, at INTEGER NOT NULL) STRICT");
    const { password } = db.prepare("SELECT password FROM login_accounts WHERE id=?").get(id) as { password: string };
    const email = has(db, "login_emails") ? (db.prepare("SELECT email FROM login_emails WHERE account_id=?").get(id) as { email: string } | undefined)?.email : undefined;
    db.prepare("INSERT INTO login_bans VALUES(?,?,?,?,?)").run(id, password, email ?? null, note, now);
    // ความยาวต้องเท่าเดิม: ตัวเทียบรหัสผ่านของเกมโยนข้อผิดพลาดเมื่อยาวไม่เท่ากัน
    db.prepare("UPDATE login_accounts SET password=? WHERE id=?").run(`${password.split(":")[0]}:${"0".repeat(128)}`, id);
    db.prepare("DELETE FROM login_tickets WHERE session_token IN (SELECT token FROM login_sessions WHERE account_id=?)").run(id);
    db.prepare("DELETE FROM login_sessions WHERE account_id=?").run(id);
    for (const table of ["login_codes", "login_emails"]) if (has(db, table)) db.prepare(`DELETE FROM ${table} WHERE account_id=?`).run(id);
  });
  return true;
}

/** false = ไม่ได้แบนอยู่ · เมลเดิมกลับมาเมื่อยังไม่มีใครใช้ */
export function liftBan(db: DatabaseSync, id: string, now = Date.now()): boolean {
  const ban = banOf(db, id);
  if (!ban) return false;
  together(db, () => {
    db.prepare("UPDATE login_accounts SET password=? WHERE id=?").run(ban.password, id);
    if (ban.email) db.prepare("INSERT OR IGNORE INTO login_emails(account_id,email,verified_at) VALUES(?,?,?)").run(id, ban.email, now);
    db.prepare("DELETE FROM login_bans WHERE account_id=?").run(id);
  });
  return true;
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { save: { type: "string" }, note: { type: "string", default: "" }, lift: { type: "boolean", default: false }, go: { type: "boolean", default: false } } });
  const file = values.save ?? process.env.UPCLASS_SAVE_FILE ?? "/srv/upclass/save/game.sqlite";
  if (!existsSync(file)) { console.error(`ไม่พบไฟล์เซฟ ${file}`); process.exit(1); }
  const db = new DatabaseSync(file, { readOnly: !(values.go && positionals[0]) });
  db.exec("PRAGMA busy_timeout=5000");
  const when = (ms: number) => new Date(ms).toLocaleString("th-TH", { timeZone: "Asia/Bangkok", dateStyle: "medium", timeStyle: "short" });
  if (!positionals[0]) {
    const rows = has(db, "login_bans") ? (db.prepare("SELECT a.username,b.note,b.at FROM login_bans b JOIN login_accounts a ON a.id=b.account_id ORDER BY b.at").all() as { username: string; note: string; at: number }[]) : [];
    console.log(`บัญชีที่แบนอยู่ ${rows.length}`);
    for (const r of rows) console.log(`  ${r.username} · ${when(r.at)}${r.note ? ` · ${r.note}` : ""}`);
  } else {
    const found = findAccounts(db, positionals[0]);
    for (const a of found) console.log(`บัญชี ${a.username} · ${a.characters.join(" · ") || "ยังไม่มีตัวละคร"}${banOf(db, a.id) ? " · แบนอยู่" : ""}`);
    if (found.length !== 1) {
      console.log(found.length ? "เจอหลายบัญชี ใส่ชื่อบัญชีให้ชัด" : "ไม่พบบัญชี");
      process.exitCode = 1;
    } else if (!values.go) console.log(`ดูอย่างเดียว ใส่ --go เพื่อ${values.lift ? "ปลดแบน" : "แบน"}`);
    else if (values.lift) console.log(liftBan(db, found[0]!.id) ? "ปลดแบนแล้ว" : "ไม่ได้แบนอยู่");
    else console.log(banAccount(db, found[0]!.id, values.note) ? "แบนแล้ว ถ้ากำลังเล่นอยู่จะหลุดภายใน 30 วินาที" : "แบนอยู่แล้ว");
  }
  db.close();
}
