// (G4.20 แชมป์ ทีม H 19 ธ.ค. 2026) สวิตช์ค่าพลัง UPCLASS_COMBAT_STATS ถึงเซิร์ฟเวอร์โหมดจริงไหม
// npm run beta (tools/beta-start.mjs) อ่านไฟล์ค่าตั้งด้วย loadBetaEnv แล้ว import เซิร์ฟเวอร์ในโปรเซสเดียวกัน
// ตรวจด้วยโปรเซสลูกจริง: ค่าในไฟล์ถึงเซิร์ฟเวอร์ · ค่าที่ตั้งในหน้าต่างคำสั่ง (ตัวแปรแวดล้อม) ชนะค่าในไฟล์
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { combatStatsFromEnv } from "../../src/growth/combat-stats.ts";

const root = fileURLToPath(new URL("../../../../", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "upclass-combat-env-"));
after(() => rmSync(dir, { recursive: true, force: true }));

/** เปิดโปรเซสลูกที่เรียก loadBetaEnv แบบ beta-start แล้วคืนค่า UPCLASS_COMBAT_STATS ที่เซิร์ฟเวอร์จะเห็น */
function seenByServer(fileValue: string | undefined, shellValue: string | undefined): boolean {
  const file = join(dir, `beta-${Math.random().toString(36).slice(2)}.env`);
  writeFileSync(file, `UPCLASS_PORT=8080\n${fileValue === undefined ? "" : `UPCLASS_COMBAT_STATS=${fileValue}\n`}`);
  const env: NodeJS.ProcessEnv = {};
  for (const [k, v] of Object.entries(process.env)) if (!/^UPCLASS_/i.test(k)) env[k] = v;
  env.UPCLASS_ENV_FILE = file;
  if (shellValue !== undefined) env.UPCLASS_COMBAT_STATS = shellValue;
  const loader = pathToFileURL(join(root, "tools/beta-env.mjs")).href;
  const code = `const { loadBetaEnv } = await import(${JSON.stringify(loader)}); loadBetaEnv(${JSON.stringify(root)}); console.log(JSON.stringify({ v: process.env.UPCLASS_COMBAT_STATS ?? null }));`;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", code], { cwd: root, env, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const v = (JSON.parse(r.stdout.trim().split("\n").at(-1)!) as { v: string | null }).v;
  return combatStatsFromEnv(v === null ? {} : { UPCLASS_COMBAT_STATS: v });
}

test("ไฟล์ค่าตั้ง (UPCLASS_ENV_FILE) ตั้ง UPCLASS_COMBAT_STATS=1 = เปิด · ไม่ตั้งหรือว่าง = ปิด", () => {
  assert.equal(seenByServer("1", undefined), true);
  assert.equal(seenByServer(undefined, undefined), false);
  assert.equal(seenByServer("", undefined), false);
});

test("ตั้งในหน้าต่างคำสั่งชนะไฟล์ค่าตั้ง: เปิดได้โดยไม่แก้ไฟล์ และปิดทับไฟล์ได้", () => {
  assert.equal(seenByServer(undefined, "1"), true, "ไฟล์ไม่มีบรรทัดนี้");
  assert.equal(seenByServer("", "1"), true, "ไฟล์ตั้งว่างตาม .env.example");
  assert.equal(seenByServer("1", "0"), false, "หน้าต่างคำสั่งปิดทับ");
});
