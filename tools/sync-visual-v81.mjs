// คัดชุดคนในหมู่บ้านแบบเบา V81 ของ Codex เข้าเกม โดยไม่ merge ข้ามสาขา (ลูกทีม ข รอบ 9 · 13 ธันวาคม 2026)
// ที่มา: codex/visual-team-v71 · coord/visual-handoff-v81.md ข้อ 1 (แบบเดียวกับ tools/sync-visual-v71.mjs)
// - art/final/npc-lite-v81/idle/      ท่าพัก 8 แผ่น WebP 24 เฟรม 6 × 4 ช่อง (ช่องสูง ~260)  → packages/client/public/art/v81/npc/idle/
// - art/final/npc-lite-v81/portraits/ ภาพคุย 8 ภาพ WebP 254 × 292 (แสดง 127 × 146)        → packages/client/public/art/v81/npc/portraits/
// คัดเฉพาะเมื่อ manifest ทั้งสองชุดและทุกคนเป็น "approved" ชุดที่ยังเป็น proposal ปฏิเสธพร้อมบอกเหตุผล ไม่เปลี่ยนสถานะเอง
// ไม่แตะ public/art/v71/ (ชุดเดิมอยู่ครบไว้ย้อนกลับ: ลบ public/art/v81/ ออก เกมกลับไปใช้ v71 เองทันที)
// ตรวจก่อนเขียน: ไฟล์มีจริง · ขนาดไบต์และ sha256 ตรง manifest · ขนาดภาพ = ช่อง × คอลัมน์/แถว · ภาพคุย 254 × 292
//   คนครบคู่ทั้งสองชุด · ชุด V81 ทำจากแผ่น v71 ไฟล์เดียวกับที่เกมมี (sourceSha256 = sha256 ของ public/art/v71/npc/*.png)
//   (แทนส่วนที่ไม่ต้องใช้ Chrome ของ previews/npc-lite-v81/verify.mjs ซึ่งต้องเช็กเอาต์สาขาของ Codex)
//
// ใช้: node tools/sync-visual-v81.mjs                (ใช้ commit ที่ปักไว้ด้านล่าง)
//      node tools/sync-visual-v81.mjs <commit>       (เมื่อ Codex ส่งรุ่นที่เจ้าของรับแล้ว ต้องตรวจภาพและเทสต์ซ้ำทุกครั้ง)
//      node tools/sync-visual-v81.mjs --check [commit]   ตรวจอย่างเดียว ไม่เขียนไฟล์ (บอกว่าคัดได้ไหม)
//      node tools/sync-visual-v81.mjs --preview <โฟลเดอร์> [commit]
//          ไว้ลองตอนพัฒนาเท่านั้น: เขียนชุดที่ยังเป็น proposal ลงโฟลเดอร์ทิ้งได้ที่ git ไม่เก็บ (เช่น test-results/npc-lite-v81)
//          ห้ามเป็นโฟลเดอร์ที่ git เก็บ แล้วเปิดเกมด้วย ?npclite=/@fs/<ที่อยู่เต็มของโฟลเดอร์>/ (vite dev เท่านั้น)
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** commit ที่อ่านในรอบ 9 (ทั้งสองชุดยังเป็น proposal = เครื่องมือปฏิเสธจนกว่า Codex ส่งรุ่นที่เจ้าของรับ) */
const PINNED = "e502134452cd1bcc39820ed7a6190d7728af880f";
const SRC = "art/final/npc-lite-v81/";
const SETS = [
  { key: "idle", src: `${SRC}idle/`, out: "idle/" },
  { key: "portraits", src: `${SRC}portraits/`, out: "portraits/" },
];
const PORTRAIT_CELL = [254, 292];

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = path.join(root, "packages/client/public/art/v81/npc/");
const V71_NPC = path.join(root, "packages/client/public/art/v71/npc/");

const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const previewAt = args.indexOf("--preview");
const PREVIEW = previewAt >= 0 ? args[previewAt + 1] : undefined;
if (previewAt >= 0 && (!PREVIEW || PREVIEW.startsWith("--"))) fail("--preview ต้องตามด้วยโฟลเดอร์");
// ตัวเลือกที่ไม่ขึ้นต้นด้วย -- คือ commit (ยกเว้นโฟลเดอร์ที่ตามหลัง --preview)
const COMMIT = args.filter((a, i) => !a.startsWith("--") && !(previewAt >= 0 && i === previewAt + 1))[0] ?? PINNED;

const git = (argv, encoding) => execFileSync("git", argv, { cwd: root, encoding, maxBuffer: 1 << 27 });
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

function fail(msg) {
  console.error(`sync-visual-v81: ${msg}`);
  process.exit(1);
}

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

// ---------- เลือกโฟลเดอร์ปลายทาง ----------
let out = OUT;
let allowProposal = false;
if (PREVIEW) {
  out = path.resolve(PREVIEW) + path.sep;
  const rel = path.relative(root, out);
  const insideRepo = rel && !rel.startsWith("..") && !path.isAbsolute(rel);
  if (insideRepo) {
    // ในคลัง: ต้องเป็นที่ git ไม่เก็บ (ห้ามคัดชุดที่ยังไม่อนุมัติไปไว้ในไฟล์ที่ commit ได้)
    let ignored = false;
    try {
      git(["check-ignore", "-q", rel]);
      ignored = true;
    } catch {}
    if (!ignored) fail(`--preview ${PREVIEW}: โฟลเดอร์นี้ git เก็บได้ ใช้โฟลเดอร์ที่ git ไม่เก็บ เช่น test-results/npc-lite-v81`);
  }
  allowProposal = true;
}

// ---------- อ่านและตรวจ ----------
let full;
try {
  full = git(["rev-parse", "--verify", `${COMMIT}^{commit}`], "utf8").trim();
} catch {
  fail(`ไม่พบ commit ${COMMIT} (git fetch origin codex/visual-team-v71 ก่อน)`);
}

const refused = [];
const sets = [];
for (const set of SETS) {
  let manifest;
  try {
    manifest = JSON.parse(git(["show", `${full}:${set.src}manifest.json`], "utf8"));
  } catch {
    fail(`ไม่มี ${set.src}manifest.json ที่ ${full}`);
  }
  if (manifest.status !== "approved") refused.push(`${set.src}manifest.json สถานะ "${manifest.status}"`);
  const entries = Object.entries(manifest.cast ?? {});
  if (entries.length === 0) fail(`${set.src}manifest.json ไม่มี cast`);
  for (const [id, e] of entries) if (e.status !== "approved") refused.push(`${set.src}${e.file} (${id}) สถานะ "${e.status}"`);
  sets.push({ ...set, manifest, entries });
}

if (refused.length > 0 && !allowProposal && !CHECK) {
  fail(
    [
      `ชุด V81 ที่ ${full.slice(0, 7)} ยังไม่อนุมัติ ไม่คัดเข้าเกม (ห้ามเปลี่ยนสถานะเอง รอ Codex ส่งรุ่นที่เจ้าของรับแล้ว):`,
      ...refused.slice(0, 6).map((r) => `  - ${r}`),
      refused.length > 6 ? `  - และอีก ${refused.length - 6} รายการ` : "",
      "ลองตอนพัฒนา: node tools/sync-visual-v81.mjs --preview test-results/npc-lite-v81",
    ]
      .filter(Boolean)
      .join("\n"),
  );
}

const [idleSet, faceSet] = sets;
const idleIds = idleSet.entries.map(([id]) => id).sort();
const faceIds = faceSet.entries.map(([id]) => id).sort();
if (JSON.stringify(idleIds) !== JSON.stringify(faceIds)) fail(`คนไม่ครบคู่: ท่าพัก [${idleIds}] ภาพคุย [${faceIds}]`);

const files = [];
for (const set of sets) {
  const tree = new Set(
    git(["ls-tree", "--name-only", full, set.src], "utf8")
      .trim()
      .split("\n")
      .map((p) => p.slice(set.src.length)),
  );
  for (const [id, e] of set.entries) {
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.(webp|png)$/.test(e.file ?? "")) fail(`${set.src} ${id}: ชื่อไฟล์ไม่ถูกต้อง ${e.file}`);
    if (!tree.has(e.file)) fail(`manifest อ้างถึงไฟล์ที่ไม่มี: ${set.src}${e.file}`);
    const buf = git(["show", `${full}:${set.src}${e.file}`]);
    if (typeof e.bytes === "number" && buf.length !== e.bytes) fail(`${set.src}${e.file} ขนาด ${buf.length} ไบต์ ไม่ตรง manifest ${e.bytes}`);
    if (typeof e.sha256 === "string" && sha256(buf) !== e.sha256) fail(`${set.src}${e.file} sha256 ไม่ตรง manifest`);
    const [w, h] = imageSize(buf, e.file);
    const frames = e.frames ?? 1;
    const cols = e.columns ?? 1;
    const rows = Math.ceil(frames / cols);
    if (!Array.isArray(e.cell) || w !== e.cell[0] * cols || h !== e.cell[1] * rows) {
      fail(`${set.src}${e.file} ขนาด ${w}×${h} ไม่ตรงกับช่อง ${e.cell?.join("×")} × ${cols}×${rows}`);
    }
    if (set.key === "portraits" && (w !== PORTRAIT_CELL[0] || h !== PORTRAIT_CELL[1])) fail(`${set.src}${e.file} ต้องเป็น ${PORTRAIT_CELL.join("×")}`);
    if (set.key === "idle" && Array.isArray(e.frameMs) && e.frameMs.length !== frames) fail(`${set.src}${e.file} frameMs ไม่ครบ ${frames} เฟรม`);
    // ทำจากแผ่น v71 ไฟล์เดียวกับที่เกมมี (ภาพคุยบอกที่มาไว้ใน source เป็นแผ่น v71 ของคนเดียวกัน)
    if (typeof e.sourceSha256 === "string") {
      const v71 = idleSet.manifest.cast[id]?.sourcePath?.split("/").pop();
      const local = v71 && path.join(V71_NPC, v71);
      if (!local || !existsSync(local)) fail(`${set.src}${e.file}: ไม่มีแผ่น v71 ต้นทาง ${v71} ในเกม`);
      if (sha256(readFileSync(local)) !== e.sourceSha256) fail(`${set.src}${e.file}: ทำจากแผ่น v71 คนละไฟล์กับที่เกมมี (${v71})`);
    }
    files.push({ set, file: e.file, buf });
  }
}

const bytesOf = (key) => files.filter((f) => f.set.key === key).reduce((n, f) => n + f.buf.length, 0);
const summary = `ท่าพัก ${idleSet.entries.length} แผ่น ${bytesOf("idle")} ไบต์ · ภาพคุย ${faceSet.entries.length} ภาพ ${bytesOf("portraits")} ไบต์ · รวม ${(
  (bytesOf("idle") + bytesOf("portraits")) /
  1048576
).toFixed(2)} MB`;

if (CHECK) {
  // ตรวจไฟล์ครบทุกข้อแม้ยังเป็น proposal จะได้รู้ว่าติดแค่สถานะ
  console.log(`ไฟล์ตรวจผ่านทุกข้อ · ${summary} · ${full}`);
  if (refused.length > 0) console.log(`ยังไม่อนุมัติ ${refused.length} รายการ (เช่น ${refused[0]}) = คัดเข้าเกมไม่ได้`);
  else console.log("อนุมัติแล้วทั้งหมด = คัดได้");
  process.exit(refused.length > 0 ? 1 : 0);
}

// ---------- เขียน ----------
rmSync(out, { recursive: true, force: true });
for (const set of sets) {
  mkdirSync(path.join(out, set.out), { recursive: true });
  writeFileSync(path.join(out, set.out, "manifest.json"), JSON.stringify(set.manifest, null, 2) + "\n");
}
for (const f of files) writeFileSync(path.join(out, f.set.out, f.file), f.buf);
writeFileSync(
  path.join(out, "SOURCE.txt"),
  [
    PREVIEW
      ? `ชุด V81 สำหรับลองตอนพัฒนาเท่านั้น (${refused.length ? "ยังไม่อนุมัติ " : ""}ห้าม commit) คัดด้วย tools/sync-visual-v81.mjs --preview`
      : "ชุด V81 ที่เจ้าของอนุมัติ คัดด้วย tools/sync-visual-v81.mjs (ห้ามแก้มือ)",
    `ที่มา: Codex codex/visual-team-v71 ที่ commit ${full}`,
    `${SRC}idle/ → idle/ · ${SRC}portraits/ → portraits/ · ${summary}`,
    "ชุด v71 เดิมอยู่ที่ public/art/v71/npc/ (ลบโฟลเดอร์นี้ = เกมกลับไปใช้ v71)",
    "วิธีใช้: coord/visual-handoff-v81.md บนสาขาเดียวกัน · ฝั่งเกม: packages/client/src/art/world/npc-lite.ts",
    "",
  ].join("\n"),
);
console.log(`${PREVIEW ? "เขียนชุดลองตอนพัฒนา (ห้าม commit)" : "คัดชุดอนุมัติ"} ไปที่ ${out} · ${summary} · ${full}`);
