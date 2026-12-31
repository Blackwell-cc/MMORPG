// (G5.11 แชมป์ 31 ธ.ค. 2026) คลาสขั้น 2 ที่รวมมาไว้ลองในเครื่อง ต้องไม่เปิดเองในเกมจริง
// Nightstalker = ตัวเลือกตอน build · Berserker และ Lion Knight = เฉพาะห้องทดลองในเครื่อง ไม่มีทางเปิดจากลิงก์หรือข้อมูลของผู้เล่น
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const read = (p: string) => readFileSync(join(root, p), "utf8");
function sources(dir: string): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? sources(`${dir}/${e.name}`) : /\.(ts|mjs)$/.test(e.name) ? [`${dir}/${e.name}`] : []);
}
const profile = (env: Record<string, string>) => execFileSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e",
  'const m = await import("./packages/shared/src/data/warrior-ii.ts"); console.log(m.warriorII ? m.warriorII.title : "off");'],
  { cwd: root, encoding: "utf8", env: { ...process.env, UPCLASS_ENV: "", UPCLASS_PLAYTEST: "", UPCLASS_WARRIOR_II: "", ...env } }).trim();

test("Warrior ขั้น 2: เซิร์ฟเวอร์จริงปิดเสมอ เปิดได้เฉพาะห้องทดลองในเครื่อง", () => {
  assert.equal(profile({}), "off");
  assert.equal(profile({ UPCLASS_WARRIOR_II: "berserker" }), "off", "ตั้งชื่อคลาสอย่างเดียวไม่พอ");
  assert.equal(profile({ UPCLASS_WARRIOR_II: "berserker", UPCLASS_PLAYTEST: "1", UPCLASS_ENV: "production" }), "off", "เกมจริงไม่เปิดแม้มีสวิตช์ทดลอง");
  assert.equal(profile({ UPCLASS_WARRIOR_II: "berserker", UPCLASS_PLAYTEST: "1" }), "Berserker");
});

test("หน้าเกมไม่ดึงภาพ Warrior ขั้น 2 และไม่มีไฟล์ตั้งค่าที่เปิด Nightstalker", () => {
  const files = ["packages/client/src", "packages/shared/src", "packages/server/src"].flatMap(sources);
  const inside = "packages/client/src/art/world/warrior-ii/";
  assert.deepEqual(files.filter((f) => !f.startsWith(inside) && /warrior-ii\/(live|rig|strike|effects)/.test(read(f))), []);
  assert.deepEqual(files.filter((f) => /VITE_UPCLASS_ARCHER_PATH/.test(read(f))), ["packages/client/src/art/world/archer-art.ts"]);
  for (const f of ["packages/client/vite.config.ts", "packages/client/package.json", "package.json", "tools/server/release.sh"])
    assert.doesNotMatch(read(f), /ARCHER_PATH|WARRIOR_II/, f);
});
