// คัดชุดภาพ v71 ที่เจ้าของอนุมัติแล้วของ Codex เข้าเกม โดยไม่ merge ข้ามสาขา (หัวหน้า · 13 ธันวาคม 2026)
// ที่มา: codex/visual-team-v71 (coord/visual-handoff-v71.md, v72.md, v73.md, quest-ui-v71.md, map-ui-v71.md)
// - art/final/npc-motion-v71/ ท่าพัก NPC 8 แบบ (แผ่น 6 × 4 ช่อง 24 เฟรม)        → packages/client/public/art/v71/npc/
// - art/final/quest-ui-v71/   บทสนทนา ปุ่มต่อไป กระดาน แถวภารกิจ ตรา ตัวติดตาม ปุ่ม E → packages/client/public/art/v71/quest/
// - art/final/map-ui-v71/     กรอบแผนที่ใหญ่ ไอคอน ป้าย การ์ดย้ายพื้นที่ และแผนที่ WebP 2 ผืน → packages/client/public/art/v71/map/
// คัดเฉพาะไฟล์ภาพกับ manifest.json ตรงตัว ไม่แก้ภาพ ไม่คัดโค้ดตัวอย่าง (.mjs) ฝั่งเกมเขียนตัววาดเอง
// ภาพผู้พูด v72 (npc-portraits-v72) ไม่มีไฟล์ภาพใหม่ ใช้เฟรมแรกของแผ่นท่าพักตามวิธีใน visual-handoff-v72.md
// ไม่คัดชุดที่ยังเป็น proposal (cast-lite-v74, town-lite-v74) และท่าเดินที่เจ้าของไม่รับ (warrior-stride-v74, v75)
//
// ใช้: node tools/sync-visual-v71.mjs            (ใช้ commit ที่ปักไว้ด้านล่าง)
//      node tools/sync-visual-v71.mjs <commit>   (เมื่อ Codex ส่งรุ่นใหม่ ต้องตรวจภาพและเทสต์ซ้ำทุกครั้ง)
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const COMMIT = process.argv[2] ?? "1c06a2c7d563b9b04a2bcf42c50e1e34683394f6";
const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = `${root}packages/client/public/art/v71/`;
const SETS = [
  { src: "art/final/npc-motion-v71/", out: "npc/", entries: (m) => Object.values(m.cast) },
  { src: "art/final/quest-ui-v71/", out: "quest/", entries: (m) => Object.values(m.sprites) },
  { src: "art/final/map-ui-v71/", out: "map/", entries: (m) => [...Object.values(m.sprites), ...Object.values(m.maps)] },
];

const git = (args, encoding) => execFileSync("git", args, { cwd: root, encoding, maxBuffer: 1 << 27 });
const full = git(["rev-parse", COMMIT], "utf8").trim();

/** ขนาดภาพจากหัวไฟล์ PNG (IHDR) หรือ WebP (VP8/VP8L/VP8X) */
function imageSize(buf, name) {
  if (buf.readUInt32BE(0) === 0x89504e47) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const kind = buf.toString("ascii", 12, 16);
    if (kind === "VP8X") return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
    if (kind === "VP8 ") return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
    if (kind === "VP8L") {
      const b = buf.readUInt32LE(21);
      return [1 + (b & 0x3fff), 1 + ((b >> 14) & 0x3fff)];
    }
  }
  throw new Error(`อ่านขนาดภาพไม่ได้: ${name}`);
}

rmSync(OUT, { recursive: true, force: true });
let files = 0;
let bytes = 0;
const lines = [];
for (const set of SETS) {
  const manifest = JSON.parse(git(["show", `${full}:${set.src}manifest.json`], "utf8"));
  if (manifest.status !== "approved") throw new Error(`${set.src} สถานะ ${manifest.status} ยังไม่อนุมัติ`);
  const tree = new Set(git(["ls-tree", "--name-only", full, set.src], "utf8").trim().split("\n").map((p) => p.slice(set.src.length)));
  mkdirSync(OUT + set.out, { recursive: true });
  const entries = set.entries(manifest);
  for (const e of entries) {
    if (e.status !== "approved") throw new Error(`${set.src}${e.file} สถานะ ${e.status} ยังไม่อนุมัติ`);
    if (!tree.has(e.file)) throw new Error(`manifest อ้างถึงไฟล์ที่ไม่มี: ${set.src}${e.file}`);
    const buf = git(["show", `${full}:${set.src}${e.file}`]);
    const [w, h] = imageSize(buf, e.file);
    // แผ่นหลายเฟรม: ขนาดต้องเท่ากับ ช่อง × คอลัมน์/แถว · ภาพเดี่ยว: ขนาดต้องเท่ากับช่อง
    const frames = e.frames ?? 1;
    const cols = e.columns ?? (frames > 1 ? Math.ceil(Math.sqrt(frames)) : 1);
    const rows = Math.ceil(frames / cols);
    if (e.cell && (w !== e.cell[0] * cols || h !== e.cell[1] * rows))
      throw new Error(`${set.src}${e.file} ขนาด ${w}×${h} ไม่ตรงกับช่อง ${e.cell.join("×")} × ${cols}×${rows}`);
    writeFileSync(OUT + set.out + e.file, buf);
    files++;
    bytes += buf.length;
  }
  writeFileSync(OUT + set.out + "manifest.json", JSON.stringify(manifest, null, 2) + "\n");
  lines.push(`${set.src} → public/art/v71/${set.out} · ${entries.length} ไฟล์ภาพ + manifest.json (approved)`);
}

writeFileSync(
  OUT + "SOURCE.txt",
  [
    "ชุดภาพ v71 ที่เจ้าของอนุมัติ คัดด้วย tools/sync-visual-v71.mjs (ห้ามแก้มือ)",
    `ที่มา: Codex codex/visual-team-v71 ที่ commit ${full}`,
    ...lines,
    "วิธีใช้: coord/visual-handoff-v71.md, quest-ui-v71.md, map-ui-v71.md, visual-handoff-v72.md (ภาพผู้พูด), visual-handoff-v73.md (เดโมต่อเนื่อง) บนสาขาเดียวกัน",
    "",
  ].join("\n"),
);
console.log(lines.join("\n"));
console.log(`รวม ${files} ไฟล์ภาพ ${(bytes / 1048576).toFixed(1)} MB จาก ${full}`);
