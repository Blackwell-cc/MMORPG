#!/usr/bin/env node
// (G7.205) ถอยกลับไปรุ่นที่ยังไม่มีช่องประดับ 2: รุ่นเก่าเปิดหน้าเลือกตัวละครของบัญชีที่ใส่ 2 ชิ้นไม่ได้ (ของไม่หาย)
// จึงย้ายชิ้นในช่องที่ 2 กลับเข้ากระเป๋าก่อน พร้อมเกรด ออปชั่น และตีบวกเดิม · tools/beta-update.mjs rollback เรียกให้เองหลังปิดเกม
// รันเอง (ต้องปิดเกมก่อน): node tools/second-accessory.mjs <ไฟล์เซฟ>
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath } from "node:url";

/** โฟลเดอร์รุ่นนี้รู้จักช่องประดับ 2 ไหม · อ่านไม่ได้ = ไม่รู้จัก */
export function knowsSecondAccessory(root) {
  try {
    return readFileSync(join(root, "packages/shared/src/protocol.ts"), "utf8").includes('"accessory-2"');
  } catch {
    return false;
  }
}

/** คืนจำนวนชิ้นที่ย้าย · ทำทั้งหมดหรือไม่ทำเลย · กระเป๋าเต็มก็ใส่ให้ (เกินได้ ของไม่หาย) */
export function secondAccessoryToBag(file) {
  const db = new DatabaseSync(file);
  try {
    db.exec("PRAGMA busy_timeout=5000; BEGIN IMMEDIATE");
    try {
      // เซฟกันรหัสชิ้นเดียวอยู่สองที่: ต้องเอาออกจากที่สวมก่อนใส่กระเป๋า
      db.exec("CREATE TEMP TABLE back AS SELECT * FROM equipped_items WHERE slot='accessory-2'");
      const moved = Number(db.prepare("DELETE FROM equipped_items WHERE slot='accessory-2'").run().changes);
      db.exec("INSERT INTO item_stacks (stack_id, player_id, item_type_id, qty, created_at, locked, quality_json) SELECT stack_id, player_id, item_type_id, 1, created_at, locked, quality_json FROM back");
      db.exec("DROP TABLE back");
      db.exec("COMMIT");
      return moved;
    } catch (err) {
      db.exec("ROLLBACK");
      throw err;
    }
  } finally {
    db.close();
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) { console.error("ใส่ไฟล์เซฟ"); process.exit(2); }
  console.log("ย้ายเครื่องประดับช่อง 2 กลับกระเป๋า", secondAccessoryToBag(resolve(process.argv[2])), "ชิ้น");
}
