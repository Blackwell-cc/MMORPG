// คัดหมู่บ้านนักผจญภัยเต็มพื้นที่ v69 ของ Codex เข้าเกม โดยไม่ merge ข้ามสาขา (หัวหน้า · 13 ธันวาคม 2026)
// - ข้อมูลโลก ผัง ขอบชน ตำแหน่งคนประกอบฉาก และป้าย (map.json, village-01.layout.json, prop-defs.json, manifest.json)
//   → packages/shared/src/data/town-v69.generated.ts ใช้ร่วมกันทั้งเซิร์ฟเวอร์และเครื่องผู้เล่น
// - ภาพ (พื้น 48 ชิ้น อาคาร ของประกอบ คนประกอบฉาก มินิแมป และ manifest.json)
//   → packages/client/public/art/v69/ คัดไฟล์ตรงตัว ไม่แก้ภาพ
// รหัสไฟล์ภาพ village-01 แปลงเป็นรหัสระบบ town-01 ตอนนำเข้า (ใน manifest.json ที่คัดมา และข้อมูลใน shared)
// ชื่อของประกอบบางชื่อซ้ำกับทุ่ง (oak, tent, well ...) แต่ขนาดและขอบชนต่างกัน จึงเก็บ defs แยกต่อแมพ (MapLayout.defs)
//
// ใช้: node tools/sync-village-v69.mjs            (ใช้ commit ที่ปักไว้ด้านล่าง)
//      node tools/sync-village-v69.mjs <commit>   (เมื่อ Codex ส่งรุ่นใหม่ ต้องตรวจภาพและเทสต์ซ้ำทุกครั้ง)
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const COMMIT = process.argv[2] ?? "11142cb4761a9fe7584d2feac5e5a820cb729136";
const SRC = "art/final/village-v69/";
const SOURCE_ID = "village-01";
const SYSTEM_ID = "town-01";
const root = fileURLToPath(new URL("..", import.meta.url));
const ART_OUT = `${root}packages/client/public/art/v69/`;
const DATA_OUT = `${root}packages/shared/src/data/town-v69.generated.ts`;

const git = (args, encoding) => execFileSync("git", args, { cwd: root, encoding, maxBuffer: 1 << 26 });
const full = git(["rev-parse", COMMIT], "utf8").trim();
const showText = (path) => git(["show", `${full}:${SRC}${path}`], "utf8");
const showBytes = (path) => git(["show", `${full}:${SRC}${path}`]);

// ---------- ข้อมูลร่วม ----------
const map = JSON.parse(showText("map.json"));
const placements = JSON.parse(showText(`${SOURCE_ID}.layout.json`));
const defs = JSON.parse(showText("prop-defs.json"));
const manifest = JSON.parse(showText("manifest.json"));

if (map.id !== SOURCE_ID || manifest.id !== SOURCE_ID) throw new Error(`คาดรหัสภาพ ${SOURCE_ID} ได้ ${map.id} / ${manifest.id}`);
for (const p of placements) if (!defs[p.id]) throw new Error(`ผังอ้างถึงของที่ไม่มีใน prop-defs: ${p.id}`);
for (const p of placements) if (!manifest.sprites[p.id]) throw new Error(`ผังอ้างถึงภาพที่ไม่มีใน manifest: ${p.id}`);
if (map.width !== manifest.width || map.height !== manifest.height) throw new Error("map.json กับ manifest.json ขนาดไม่ตรงกัน");
for (const a of manifest.actors) if (!manifest.cast[a.sprite]) throw new Error(`คนประกอบฉากไม่มีภาพ: ${a.sprite}`);

// ข้อมูลโลกโดยไม่มีจุดเชื่อม (จุดเชื่อมกำหนดใน town-01.ts ฝั่งระบบ) และเปลี่ยนรหัสเป็นรหัสระบบ
const { links: proposedLinks, landmarks, ...world } = map;
world.id = SYSTEM_ID;

const ts = `// สร้างอัตโนมัติด้วย tools/sync-village-v69.mjs ห้ามแก้มือ
// ที่มา: Codex ${SRC} ที่ commit ${full} (รหัสภาพ ${SOURCE_ID} → รหัสระบบ ${SYSTEM_ID})
// ผังของประกอบ ${placements.length} ตำแหน่ง ขอบชน ${Object.keys(defs).length} ชนิด คนประกอบฉาก ${manifest.actors.length} ตำแหน่ง (สถานะ: ${manifest.status})
import type { PropDef, PropPlacement } from "./maps.ts";

export const TOWN_V69_SOURCE = ${JSON.stringify(full)};

export const TOWN_V69_MAP = ${JSON.stringify(world)} as const;

export const TOWN_V69_LANDMARKS: readonly { id: string; name: string; x: number; y: number }[] = ${JSON.stringify(landmarks)};

/** จุดเชื่อมที่ Codex เสนอในชุดภาพ (to: null) ไว้เทียบกับจุดเชื่อมจริงใน town-01.ts */
export const TOWN_V69_PROPOSED_LINKS = ${JSON.stringify(proposedLinks)} as const;

/** คนประกอบฉาก (ภาพใน cast ของ manifest) จุดเท้าในพิกัดโลก · role talk = มีบทคุย ambient = ยืนประกอบฉาก */
export const TOWN_V69_ACTORS: readonly { sprite: string; x: number; y: number; flip: boolean; role: string }[] = ${JSON.stringify(manifest.actors)};

/** ป้ายลอยที่ Codex เสนอ (kind talk / interact / exit) จุด x, y คือจุดอ้างอิงบนพื้น offsetY คือความสูงป้าย */
export const TOWN_V69_MARKERS: readonly { kind: string; id: string; label: string; x: number; y: number; offsetY: number }[] = ${JSON.stringify(manifest.markers)};

export const TOWN_V69_DEFS: Readonly<Record<string, PropDef>> = ${JSON.stringify(defs)};

export const TOWN_V69_PLACEMENTS: readonly PropPlacement[] = [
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
  .filter((f) => f !== "map.json" && f !== `${SOURCE_ID}.layout.json` && f !== "prop-defs.json");
let bytes = 0;
for (const f of files) {
  const out = ART_OUT + f;
  mkdirSync(dirname(out), { recursive: true });
  if (f === "manifest.json") {
    // เปลี่ยนเฉพาะรหัสแมพเป็นรหัสระบบ ข้อมูลอื่นตรงตัว
    const text = JSON.stringify({ ...manifest, id: SYSTEM_ID }, null, 2) + "\n";
    bytes += Buffer.byteLength(text);
    writeFileSync(out, text);
    continue;
  }
  const b = showBytes(f);
  bytes += b.length;
  writeFileSync(out, b);
}
writeFileSync(
  ART_OUT + "SOURCE.txt",
  `คัดจาก Codex ${SRC} ที่ commit ${full}\nด้วย tools/sync-village-v69.mjs · ${files.length} ไฟล์ · ${(bytes / 1e6).toFixed(1)} MB\n` +
    `manifest.json: เปลี่ยน id ${SOURCE_ID} → ${SYSTEM_ID} เท่านั้น ไฟล์ภาพตรงตัว\n` +
    `ดูที่มาและสิทธิ์ภาพใน coord/visual-handoff-v69.md บนสาขา codex/village-full-v69\n`,
);
console.log(`ข้อมูล: ${placements.length} ตำแหน่ง ${Object.keys(defs).length} ชนิด ${manifest.actors.length} คนประกอบฉาก → ${DATA_OUT}`);
console.log(`ภาพ: ${files.length} ไฟล์ ${(bytes / 1e6).toFixed(1)} MB → ${ART_OUT}`);
