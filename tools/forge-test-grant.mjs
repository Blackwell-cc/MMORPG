// เสกของทดสอบตีบวกให้ตัวละครในเซฟ "ในเครื่อง" เท่านั้น (ไม่ใช่เครื่องมือเบต้า/ออนไลน์)
// ใช้: node tools/forge-test-grant.mjs "ชื่อตัวละคร" [ไฟล์เซฟ]
// ค่าเริ่มต้นแก้ packages/server/data/upclass.sqlite (npm run dev) · โหมดทดลองใช้ playtest.sqlite
// ให้: เงิน +20000 · เศษเปลือก ×80 · สปอร์ ×30 · ดาบนักเดินทาง ×1 · โล่นักเดินทาง ×1 (กระเป๋าเต็มไม่ตรวจ ใช้ทดสอบเท่านั้น)
// ต้องเปิดเกมเข้าตัวละครนี้อย่างน้อยหนึ่งครั้งก่อน (มีชื่อในเซฟ) · เสร็จแล้วเปิดกระเป๋าใหม่เพื่อให้เห็นของ
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";

const name = process.argv[2];
const file = process.argv[3] ?? fileURLToPath(new URL("../packages/server/data/upclass.sqlite", import.meta.url));
if (!name) { console.error('ใช้: node tools/forge-test-grant.mjs "ชื่อตัวละคร" [ไฟล์เซฟ]'); process.exit(1); }
if (/beta|prod|live/i.test(file)) { console.error("ไม่ทำกับไฟล์เซฟเบต้า/ออนไลน์:", file); process.exit(1); }

const db = new DatabaseSync(file);
db.exec("PRAGMA busy_timeout = 5000");
const rows = db.prepare("SELECT player_id, name, coins FROM players WHERE name = ?").all(name);
if (rows.length !== 1) { console.error(`พบตัวละครชื่อ "${name}" ${rows.length} ตัว (ต้องเจอ 1 ตัว)`); process.exit(1); }
const { player_id: id } = rows[0];
const now = Date.now();
db.exec("BEGIN IMMEDIATE");
try {
  db.prepare("UPDATE players SET coins = coins + 20000, updated_at = ? WHERE player_id = ?").run(now, id);
  const stack = db.prepare("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at) VALUES (?, ?, ?, ?, ?)");
  stack.run(randomUUID(), id, "meadow.shell-shard", 80, now);
  stack.run(randomUUID(), id, "meadow.spores", 30, now);
  stack.run(randomUUID(), id, "weapon.traveler-sword", 1, now);
  stack.run(randomUUID(), id, "offhand.traveler-shield", 1, now);
  db.exec("COMMIT");
} catch (e) { db.exec("ROLLBACK"); throw e; }
console.log(`เสกให้ "${name}" แล้ว: เงิน +20000, เศษเปลือก ×80, สปอร์ ×30, ดาบนักเดินทาง, โล่นักเดินทาง · เปิดกระเป๋าใหม่เพื่อดู`);
