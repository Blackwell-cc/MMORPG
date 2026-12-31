// (G1.45 แชมป์ 31 ธ.ค. 2026) ออกรหัสกู้บัญชีใช้ครั้งเดียว ให้ผู้เล่นที่ลืมรหัสผ่านและยังไม่ได้ผูกอีเมล
//   node --import tsx tools/server/account-reset.mts <ชื่อบัญชีหรือชื่อตัวละคร> [--save <ไฟล์เซฟ>] [--go]
// ไม่ใส่ --go = ดูอย่างเดียวว่าเจอบัญชีไหน · รหัสใช้ได้ 24 ชั่วโมง ผู้เล่นใส่ที่หน้าลืมรหัสผ่าน
// รหัสผ่านเดิมเก็บแบบเข้ารหัสทางเดียว ไม่มีใครเปิดดูได้ · ก่อนออกรหัสให้แน่ใจว่าคนขอเป็นเจ้าของบัญชีจริง
// ใช้ได้ระหว่างเกมเปิดอยู่ (เขียนแถวเดียวในตาราง login_codes)
import { DatabaseSync } from "node:sqlite";
import { existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { playerNameKey } from "@upclass/shared/rules/player-name.ts";
import { issueStaffCode } from "../../packages/server/src/auth/recovery.ts";

export interface FoundAccount {
  id: string;
  username: string;
  characters: string[];
}

/** บัญชีที่ชื่อบัญชีหรือชื่อตัวละครตรงกับที่ค้น */
export function findAccounts(db: DatabaseSync, name: string): FoundAccount[] {
  const accounts = db.prepare("SELECT id,username FROM login_accounts").all() as { id: string; username: string }[];
  const player = db.prepare("SELECT name,name_key,level FROM players WHERE player_key=? AND name_chosen=1");
  const linked = db.prepare("SELECT raw_key FROM login_characters WHERE account_id=? AND job='warrior' AND slot=?");
  const wanted = playerNameKey(name);
  return accounts.flatMap((a) => {
    const rows = ["main", "extra", "third"].flatMap((slot) => {
      const key = (linked.get(a.id, slot) as { raw_key: string } | undefined)?.raw_key ?? `account.${a.id}.${slot}`;
      const row = player.get(key) as { name: string; name_key: string | null; level: number } | undefined;
      return row ? [row] : [];
    });
    const hit = a.username === name.trim().toLowerCase() || rows.some((r) => playerNameKey(r.name) === wanted);
    return hit ? [{ id: a.id, username: a.username, characters: rows.map((r) => `${r.name} Lv.${r.level}`) }] : [];
  });
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { save: { type: "string" }, go: { type: "boolean", default: false } } });
  const file = values.save ?? process.env.UPCLASS_SAVE_FILE ?? "/srv/upclass/save/game.sqlite";
  if (!positionals[0] || !existsSync(file)) {
    console.error(positionals[0] ? `ไม่พบไฟล์เซฟ ${file}` : "ใส่ชื่อบัญชีหรือชื่อตัวละคร");
    process.exit(1);
  }
  const db = new DatabaseSync(file, { readOnly: !values.go });
  db.exec("PRAGMA busy_timeout=5000");
  const found = findAccounts(db, positionals[0]);
  for (const a of found) console.log(`บัญชี ${a.username} · ${a.characters.join(" · ") || "ยังไม่มีตัวละคร"}`);
  if (found.length !== 1) {
    console.log(found.length ? "เจอหลายบัญชี ใส่ชื่อบัญชีให้ชัด" : "ไม่พบบัญชี");
    process.exitCode = 1;
  } else if (values.go) {
    const code = issueStaffCode(db, found[0]!.id);
    console.log(`รหัสกู้ (ใช้ครั้งเดียว ภายใน 24 ชั่วโมง): ${code.match(/.{4}/g)!.join("-")}`);
  } else console.log("ดูอย่างเดียว ใส่ --go เพื่อออกรหัสกู้");
  db.close();
}
