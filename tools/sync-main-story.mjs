// คัดข้อมูลเควสหลัก 6 ตอนของ Codex เข้าโค้ดกลาง (แชมป์ · G10.22 · 16 ธันวาคม 2026)
// ที่มา: data/Quest/main-story/quests.json (โครงตอน) และ dialogue.json (เอาเฉพาะรหัสคิว ไม่คัดคำพูด)
// ปลายทาง: packages/shared/src/data/main-story.generated.ts (ห้ามแก้มือ) · ตัวตรวจอยู่ใน main-story.ts
// เทสต์ packages/shared/test/rules/main-story.test.ts เทียบ sha256 กับไฟล์ต้นทาง: Codex แก้ JSON แล้วต้องรันเครื่องมือนี้ใหม่
//
//   node tools/sync-main-story.mjs          เขียนไฟล์ใหม่
//   node tools/sync-main-story.mjs --check  ตรวจว่าไฟล์ในคลังตรงต้นทาง (ไม่เขียน)
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const QUESTS = "data/Quest/main-story/quests.json";
export const DIALOGUE = "data/Quest/main-story/dialogue.json";
const OUT = "packages/shared/src/data/main-story.generated.ts";

/** อ่านเป็นข้อความ ตัด CRLF เป็น LF (เครื่อง Windows กับ Mac ได้ค่าเดียวกัน) */
export const readText = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
export const sha = (text) => createHash("sha256").update(text, "utf8").digest("hex");

export function render() {
  const questsBuf = readText(QUESTS);
  const dialogueBuf = readText(DIALOGUE);
  const quests = JSON.parse(questsBuf);
  const dialogue = JSON.parse(dialogueBuf);
  if (!Array.isArray(dialogue.cues)) throw new Error(`${DIALOGUE}: ไม่มี cues`);
  const cueIds = dialogue.cues.map((c) => c.id);
  return [
    "// สร้างอัตโนมัติด้วย tools/sync-main-story.mjs ห้ามแก้มือ",
    `// ที่มา: Codex ${QUESTS} และรหัสคิวจาก ${DIALOGUE} (${cueIds.length} คิว ไม่คัดคำพูด)`,
    "// ตรวจและแปลงเป็นชนิดข้อมูลด้วย loadMainStory() ใน main-story.ts",
    "",
    `export const MAIN_STORY_QUESTS_SHA256 = "${sha(questsBuf)}";`,
    `export const MAIN_STORY_DIALOGUE_SHA256 = "${sha(dialogueBuf)}";`,
    "",
    "/** quests.json ทั้งไฟล์ตามต้นฉบับ (ยังไม่ตรวจ) */",
    `export const MAIN_STORY_RAW: unknown = ${JSON.stringify(quests, null, 2)};`,
    "",
    "/** รหัสคิวทั้งหมดใน dialogue.json เรียงตามต้นฉบับ */",
    `export const MAIN_STORY_CUE_IDS: readonly string[] = ${JSON.stringify(cueIds)};`,
    "",
  ].join("\n");
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const next = render();
  const outFile = path.join(ROOT, OUT);
  const current = fs.existsSync(outFile) ? fs.readFileSync(outFile, "utf8").replace(/\r\n/g, "\n") : "";
  if (process.argv.includes("--check")) {
    if (current !== next) {
      console.error(`${OUT} ไม่ตรงต้นทาง · รัน node tools/sync-main-story.mjs`);
      process.exit(1);
    }
    console.log(`${OUT} ตรงต้นทาง`);
  } else {
    fs.writeFileSync(outFile, next);
    console.log(`เขียน ${OUT}`);
  }
}
