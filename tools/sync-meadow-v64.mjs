// คัดแมพทุ่งใบอ่อนเต็มพื้นที่ v64 ของ Codex เข้าเกม โดยไม่ merge ข้ามสาขา (หัวหน้า · 12 ธันวาคม 2026)
// - ข้อมูลโลก ผัง และขอบชน (map.json, meadow-01.layout.json, prop-defs.json)
//   → packages/shared/src/data/meadow-v64.generated.ts ใช้ร่วมกันทั้งเซิร์ฟเวอร์และเครื่องผู้เล่น
// - ภาพ (พื้น 48 ชิ้น ของประกอบ ลำธาร สะพาน มินิแมป และ manifest.json)
//   → packages/client/public/art/v64/ คัดไฟล์ตรงตัว ไม่แก้ภาพ
//
// ใช้: node tools/sync-meadow-v64.mjs            (ใช้ commit ที่ปักไว้ด้านล่าง)
//      node tools/sync-meadow-v64.mjs <commit>   (เมื่อ Codex ส่งรุ่นใหม่ ต้องตรวจภาพและเทสต์ซ้ำทุกครั้ง)
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const COMMIT = process.argv[2] ?? "a3c11436e563c12ce77e9c650dc4c25d20629d3d";
const SRC = "art/final/meadow-v64/";
const root = fileURLToPath(new URL("..", import.meta.url));
const ART_OUT = `${root}packages/client/public/art/v64/`;
const DATA_OUT = `${root}packages/shared/src/data/meadow-v64.generated.ts`;

const git = (args, encoding) => execFileSync("git", args, { cwd: root, encoding, maxBuffer: 1 << 26 });
const full = git(["rev-parse", COMMIT], "utf8").trim();
const showText = (path) => git(["show", `${full}:${SRC}${path}`], "utf8");
const showBytes = (path) => git(["show", `${full}:${SRC}${path}`]);

// ---------- ข้อมูลร่วม ----------
const map = JSON.parse(showText("map.json"));
const placements = JSON.parse(showText("meadow-01.layout.json"));
const defs = JSON.parse(showText("prop-defs.json"));
const manifest = JSON.parse(showText("manifest.json"));

for (const p of placements) if (!defs[p.id]) throw new Error(`ผังอ้างถึงของที่ไม่มีใน prop-defs: ${p.id}`);
if (map.width !== manifest.width || map.height !== manifest.height) throw new Error("map.json กับ manifest.json ขนาดไม่ตรงกัน");

const ts = `// สร้างอัตโนมัติด้วย tools/sync-meadow-v64.mjs ห้ามแก้มือ
// ที่มา: Codex ${SRC} ที่ commit ${full}
// ข้อมูลโลก ผังของประกอบ ${placements.length} ตำแหน่ง และขอบชน ${Object.keys(defs).length} ชนิด (สถานะ: ${manifest.status})
import type { PropDef, PropPlacement } from "./maps.ts";

export const MEADOW_V64_SOURCE = ${JSON.stringify(full)};

export const MEADOW_V64_MAP = ${JSON.stringify(map)} as const;

export const MEADOW_V64_LANDMARKS: readonly { id: string; name: string; x: number; y: number }[] = ${JSON.stringify(manifest.landmarks)};

/** สะพาน 3 แห่ง [x, y] จุดกลางทางข้าม */
export const MEADOW_V64_CROSSINGS: readonly (readonly [number, number])[] = ${JSON.stringify(manifest.crossings)};

/** ลานว่าง [x, y, รัศมี] ที่ Codex เสนอให้ทีมพิจารณา (เช่น ที่เกิดมอน) */
export const MEADOW_V64_CLEARINGS: readonly (readonly [number, number, number])[] = ${JSON.stringify(manifest.clearings)};

export const MEADOW_V64_DEFS: Readonly<Record<string, PropDef>> = ${JSON.stringify(defs)};

export const MEADOW_V64_PLACEMENTS: readonly PropPlacement[] = [
${placements.map((p) => "  " + JSON.stringify(p)).join(",\n")},
];
`;
writeFileSync(DATA_OUT, ts);

// ---------- ภาพ ----------
rmSync(ART_OUT, { recursive: true, force: true });
const files = git(["ls-tree", "-r", "--name-only", full, "--", SRC], "utf8")
  .split("\n")
  .filter(Boolean)
  .map((f) => f.slice(SRC.length))
  // ข้อมูลผังอยู่ใน shared แล้ว ไม่ต้องเสิร์ฟซ้ำ (manifest ยังต้องใช้วาดภาพ)
  .filter((f) => f !== "map.json" && f !== "meadow-01.layout.json" && f !== "prop-defs.json");
let bytes = 0;
for (const f of files) {
  const out = ART_OUT + f;
  mkdirSync(dirname(out), { recursive: true });
  const b = showBytes(f);
  bytes += b.length;
  writeFileSync(out, b);
}
writeFileSync(
  ART_OUT + "SOURCE.txt",
  `คัดจาก Codex ${SRC} ที่ commit ${full}\nด้วย tools/sync-meadow-v64.mjs · ${files.length} ไฟล์ · ${(bytes / 1e6).toFixed(1)} MB\nดูที่มาและสิทธิ์ภาพใน coord/visual-handoff-v64.md บนสาขา codex/youngleaf-full-v64\n`,
);
console.log(`ข้อมูล: ${placements.length} ตำแหน่ง ${Object.keys(defs).length} ชนิด → ${DATA_OUT}`);
console.log(`ภาพ: ${files.length} ไฟล์ ${(bytes / 1e6).toFixed(1)} MB → ${ART_OUT}`);
