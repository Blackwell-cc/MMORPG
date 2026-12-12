// ดึงฟังก์ชันวาดภาพของ Codex จาก commit ที่เจ้าของอนุมัติ มารวมเป็นไฟล์เดียวให้ตัวเกมเรียกใช้
// ใช้โค้ดเดิมของ Codex ตรงตัว ไม่วาดใหม่ เปลี่ยนเฉพาะการ import/export ให้อยู่ไฟล์เดียว
// (วิธีเดียวกับ previews/warrior-wide-sweep/build.mjs ของ Codex)
//
// ใช้: node tools/sync-codex-painters.mjs            (ใช้ commit ที่ปักไว้ด้านล่าง)
//      node tools/sync-codex-painters.mjs <commit>   (เมื่อ Codex ส่งรุ่นใหม่ ต้องตรวจภาพซ้ำทุกครั้ง)
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const COMMIT = process.argv[2] ?? "233379a1459d9405d5136c167f0e31f454a50f4c";
const DIR = "previews/warrior-wide-sweep/";
const OUT = new URL("../packages/client/src/art/world/codex/painters.js", import.meta.url);
const MODULES = [
  "equipment.mjs",
  "sim.mjs",
  "effects.mjs",
  "ground-effects.mjs",
  "slime-slam.mjs",
  "starter-slime.mjs",
  "warrior-hurt.mjs",
  "level-up.mjs",
  "audio.mjs",
];

const show = (path) => execFileSync("git", ["show", `${COMMIT}:${DIR}${path}`], { encoding: "utf8", maxBuffer: 1 << 24 });
const strip = (src) => src.replace(/^import [^\n]*\r?\n/gm, "");

// loot.mjs เป็นฉากสาธิตที่ผูกกับหน้าเว็บ ดึงเฉพาะฟังก์ชันวาด (glow ถึง label) มาห่อเป็นตัวสร้างที่รับ ctx
const loot = show("loot.mjs");
const from = loot.indexOf("  function glow(");
const to = loot.indexOf("  function panel(");
if (from < 0 || to < 0) throw new Error("ไม่พบฟังก์ชันวาดใน loot.mjs รุ่นนี้ ต้องตรวจโค้ดใหม่");
const lootPainters =
  "// จาก loot.mjs (เฉพาะฟังก์ชันวาด) · calm รับ { checked } เหมือนกล่องลดแสงของเดโม\n" +
  "export function makeLootPainters(c, calm) {\n" +
  loot.slice(from, to) +
  "  return { glow, poly, star, icon, beacon, label };\n}\n";

// ตารางตัดภาพ Warrior อยู่ใน app.mjs (ผูกกับหน้าเว็บ) ดึงเฉพาะตารางตัวเลข
const app = show("app.mjs");
const table = (name) => {
  const m = app.match(new RegExp("^const " + name + "=[\\s\\S]*?;\\r?$", "m"));
  if (!m) throw new Error("ไม่พบตาราง " + name + " ใน app.mjs รุ่นนี้");
  return m[0];
};
const frameTables =
  "// ---------- " + DIR + "app.mjs (เฉพาะตารางตัดภาพและจุดยึดดาบ) ----------\n" +
  ["poses", "swordMarks", "combatMounts", "idleMount", "runMount"].map(table).join("\n") +
  "\nexport { poses as WARRIOR_POSES, swordMarks as SWORD_MARKS, combatMounts as COMBAT_MOUNTS, idleMount as IDLE_MOUNT, runMount as RUN_MOUNT, BASICS as BASIC_ATTACKS };\n";

const parts = MODULES.map((m) => `// ---------- ${DIR}${m} ----------\n${strip(show(m))}`);
const header = `// @ts-nocheck
// ไฟล์นี้สร้างอัตโนมัติด้วย tools/sync-codex-painters.mjs ห้ามแก้ด้วยมือ
// ที่มา: https://github.com/Blackwell-cc/MMORPG ${DIR} ที่ commit ${COMMIT} (ผลงาน Codex ที่ส่งต่อใน coord/visual-handoff-v62.md)
// ตัวเกมใช้เฉพาะฟังก์ชันวาดและเสียง ส่วนจำลองการต่อสู้ (WideArena) ติดมาด้วยแต่ไม่ถูกเรียก ผลจริงมาจากเซิร์ฟเวอร์
`;
writeFileSync(OUT, header + parts.join("\n") + "\n" + frameTables + "\n// ---------- " + DIR + "loot.mjs ----------\n" + lootPainters);
console.log("เขียน", OUT.pathname);
