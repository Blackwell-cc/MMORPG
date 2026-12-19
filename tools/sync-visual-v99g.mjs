// คัดโครงข้อต่อ Warrior V99g ของ Codex เข้าเกม (แชมป์ · G16.8 · 15 ธันวาคม 2026) · แบบเดียวกับ tools/sync-visual-v96.mjs
// ที่มา: previews/warrior-rig-v99*, warrior-gait-v99c, warrior-play-v99e/f/g ที่ commit 5c24a01 (เจ้าของรับ V99g 15 ธ.ค. 2026)
//   coord/visual-handoff-v99g.md · previews/warrior-play-v99g/manifest.json (status approved, revision 1f314148)
// โมดูล → packages/client/src/art/world/codex/warrior-v99g/<โฟลเดอร์เดิม>/<ไฟล์เดิม>
//   ทุกไฟล์ = บรรทัดหัว 1 บรรทัด (ที่มา + commit) ตามด้วยไบต์ต้นฉบับตรงทุกตัว · คงโฟลเดอร์เดิมไว้ ให้ import แบบ ../ ของ Codex ใช้ได้โดยไม่แก้
// ภาพ: rig.png (art/raw/warrior-v2 · ยังเป็นภาพดิบ พรีวิวที่เจ้าของรับใช้ไฟล์นี้) → packages/client/public/art/v99g/rig.png
//   หน้า (art/final/warrior-v8/idle.png) และโล่หมาป่าคราม (art/final/items-v93/png/azure-wolf-shield.png) มีในเกมแล้ว
//   ที่ public/art/v62/warrior/idle.png และ public/art/v93-extra/azure-wolf-shield.png · ตรวจ sha256 ว่าตรงกัน ไม่คัดซ้ำ
// ไฟล์ชนิดข้อมูล *.d.mts ในโฟลเดอร์ทีมเขียนเอง (เครื่องมือนี้ไม่เขียนทับ)
//
// ใช้: node tools/sync-visual-v99g.mjs            คัดจาก 5c24a01 (manifest ต้องเป็น approved)
//      node tools/sync-visual-v99g.mjs --check    ตรวจอย่างเดียว: ไฟล์ในเกม = 5c24a01 = origin/main (sha256) · ไม่ตรง exit 1
// ย้อนกลับ: ลบโฟลเดอร์ codex/warrior-v99g/ public/art/v99g/ art/world/warrior-rig.ts แล้วถอดจุดเรียกใน warrior.ts/world.ts
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PINNED = "5c24a0119067fab16954d1082f66c8ad7e55995f";
// G7.72: only the attachment module changes. --candidate checks the review branch before merge.
const TRACKER = "40ec711c80d89d1152360992bf950a46719d4dbc";
const revisionOf = (rel) => rel === "warrior-play-v99f/poses.mjs" ? TRACKER : PINNED;
const MAIN = process.argv.includes("--candidate") ? "HEAD" : "origin/main";
export const MODULES = [
  "warrior-rig-v99/skeleton.mjs",
  "warrior-rig-v99/rise.mjs",
  "warrior-rig-v99b/wardrobe.mjs",
  "warrior-rig-v99b/motion.mjs",
  "warrior-gait-v99c/gait.mjs",
  "warrior-play-v99e/poses.mjs",
  "warrior-play-v99f/poses.mjs",
  "warrior-play-v99f/ink.mjs",
  "warrior-play-v99f/blade.mjs",
  "warrior-play-v99f/cast.mjs",
  "warrior-play-v99f/sweep.mjs",
  "warrior-play-v99g/profile.mjs",
];
/** ภาพที่ตัววาดใช้: ต้นฉบับใน git → ไฟล์ในเกม (copy = คัดใหม่ · ไม่ใช่ = มีแล้ว ตรวจอย่างเดียว) */
const IMAGES = [
  { src: "art/raw/warrior-v2/rig.png", out: "packages/client/public/art/v99g/rig.png", copy: true },
  { src: "art/final/warrior-v8/idle.png", out: "packages/client/public/art/v62/warrior/idle.png", copy: false },
  { src: "art/final/items-v93/png/azure-wolf-shield.png", out: "packages/client/public/art/v93-extra/azure-wolf-shield.png", copy: false },
];
const header = (rel) => `// คัดจาก previews/${rel} @ ${revisionOf(rel).slice(0, 7)} (Codex V99g · เจ้าของรับ 15 ธ.ค. 2026) · tools/sync-visual-v99g.mjs · ห้ามแก้มือ\n`;

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = path.join(root, "packages/client/src/art/world/codex/warrior-v99g/");
const CHECK = process.argv.includes("--check");

const git = (argv) => execFileSync("git", argv, { cwd: root, maxBuffer: 1 << 26 });
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");
const show = (rev, p) => {
  try {
    return git(["show", `${rev}:${p}`]);
  } catch {
    return undefined;
  }
};
const problems = [];
const fail = (msg) => {
  console.error(`sync-visual-v99g: ${msg}`);
  process.exit(1);
};

// ที่ 5c24a01 manifest ยังเป็น proposal · เจ้าของรับภายหลัง (6947424) จึงอ่านสถานะจาก origin/main
const manifest = JSON.parse(show(MAIN, "previews/warrior-play-v99g/manifest.json")?.toString("utf8") ?? "{}");
if (manifest.status !== "approved") fail(`manifest V99g ใน ${MAIN} สถานะ "${manifest.status}" (ต้องเป็น approved)`);

const files = [];
for (const rel of MODULES) {
  const src = `previews/${rel}`;
  const revision = revisionOf(rel);
  const pinned = show(revision, src);
  if (!pinned) fail(`ไม่มี ${src} ที่ ${revision.slice(0, 7)} (git fetch origin ก่อน)`);
  if (pinned.includes(13)) fail(`${src} ใน git มี CR (ต้องเป็น LF)`);
  const main = show(MAIN, src);
  if (!main) problems.push(`${src} ไม่มีใน ${MAIN}`);
  else if (!main.equals(pinned)) problems.push(`${src} ใน ${MAIN} (${sha256(main).slice(0, 12)}) ไม่ตรง ${revision.slice(0, 7)} (${sha256(pinned).slice(0, 12)}) · Codex แก้ไฟล์นี้แล้ว ต้องคัดใหม่และตรวจภาพ`);
  files.push({ rel, src, pinned });
}
for (const img of IMAGES) {
  const pinned = show(PINNED, img.src);
  if (!pinned) fail(`ไม่มี ${img.src} ที่ ${PINNED.slice(0, 7)}`);
  const main = show(MAIN, img.src);
  if (!main || !main.equals(pinned)) problems.push(`${img.src} ใน ${MAIN} ไม่ตรง ${PINNED.slice(0, 7)}`);
  img.pinned = pinned;
  if (!img.copy) {
    const here = existsSync(path.join(root, img.out)) ? readFileSync(path.join(root, img.out)) : undefined;
    if (!here || sha256(here) !== sha256(pinned)) problems.push(`${img.out} ไม่ตรง ${img.src} (ต้องเป็นไบต์เดียวกัน)`);
  }
}

if (CHECK) {
  for (const f of files) {
    const p = path.join(OUT, f.rel);
    if (!existsSync(p)) {
      problems.push(`ยังไม่มี ${f.rel} ในเกม`);
      continue;
    }
    const buf = readFileSync(p);
    const head = Buffer.from(header(f.rel), "utf8");
    if (!buf.subarray(0, head.length).equals(head)) problems.push(`${f.rel}: บรรทัดหัวไม่ตรงที่เครื่องมือเขียน`);
    else if (!buf.subarray(head.length).equals(f.pinned)) problems.push(`${f.rel}: เนื้อไฟล์ (${sha256(buf.subarray(head.length)).slice(0, 12)}) ไม่ตรงต้นฉบับ (${sha256(f.pinned).slice(0, 12)}) · มีคนแก้มือ`);
  }
  for (const img of IMAGES.filter((i) => i.copy)) {
    const p = path.join(root, img.out);
    if (!existsSync(p) || sha256(readFileSync(p)) !== sha256(img.pinned)) problems.push(`${img.out} ไม่ตรง ${img.src}`);
  }
  if (problems.length) {
    for (const p of problems) console.error(`ไม่ผ่าน: ${p}`);
    process.exit(1);
  }
  console.log(`ตรวจผ่าน: ${files.length} โมดูล + ${IMAGES.length} ภาพ ตรง ต้นฉบับที่ระบุและ ${MAIN} (sha256) · manifest approved ${manifest.approval?.revision?.slice(0, 8)}`);
  process.exit(0);
}

if (problems.length) {
  for (const p of problems) console.error(`ไม่ผ่าน: ${p}`);
  fail("แก้ข้อข้างบนก่อนคัด");
}
for (const f of files) {
  const p = path.join(OUT, f.rel);
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(p, Buffer.concat([Buffer.from(header(f.rel), "utf8"), f.pinned]));
}
for (const img of IMAGES.filter((i) => i.copy)) {
  const p = path.join(root, img.out);
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(p, img.pinned);
}
writeFileSync(path.join(OUT, ".gitattributes"), "# คัดไบต์ตรงจาก Codex (tools/sync-visual-v99g.mjs): ห้ามแปลงท้ายบรรทัด\n* -text\n");
writeFileSync(path.join(root, "packages/client/public/art/v99g/.gitattributes"), "*.png binary\n");
const record = {
  set: "warrior-v99g",
  tool: "tools/sync-visual-v99g.mjs",
  use: "ตัววาด Warrior ในเกม ห้ามแก้มือ คัดซ้ำด้วยเครื่องมือนี้เท่านั้น · ไฟล์ .mjs = บรรทัดหัว 1 บรรทัด + ไบต์ต้นฉบับ",
  source: {
    repo: "Blackwell-cc/MMORPG",
    commit: PINNED,
    path: "previews/",
    handoff: "coord/visual-handoff-v99g.md",
    manifest: "previews/warrior-play-v99g/manifest.json",
  },
  manifestStatus: manifest.status,
  approval: { by: "owner", date: manifest.approval?.date, revision: manifest.approval?.revision, scope: manifest.approval?.scope },
  rollback: "ลบ codex/warrior-v99g/ public/art/v99g/ art/world/warrior-rig.ts แล้วถอดจุดเรียกใน warrior.ts และ world.ts · หรือเปิดเกมด้วย ?warrior=old",
  modules: files.map((f) => ({ path: f.rel, source: f.src, ...(revisionOf(f.rel) !== PINNED ? { commit: TRACKER } : {}), bytes: f.pinned.length, sha256: sha256(f.pinned) })),
  images: IMAGES.map((i) => ({ source: i.src, served: i.out.replace("packages/client/public/", ""), bytes: i.pinned.length, sha256: sha256(i.pinned), copied: i.copy })),
};
writeFileSync(path.join(OUT, "SOURCE.json"), JSON.stringify(record, null, 2) + "\n");
console.log(`คัด ${files.length} โมดูลและ rig.png จากต้นฉบับที่ระบุไปที่ ${OUT}`);
