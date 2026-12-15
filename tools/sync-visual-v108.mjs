// คัดท่าตั้งโล่แบบบัฟ DEF ของ Codex V108 เข้าเกม (แชมป์ · G5.19 · 16 ธันวาคม 2026) · แบบเดียวกับ tools/sync-visual-v103.mjs
// ที่มา: previews/warrior-play-v108 ที่ commit 757c1a6 (coord/warrior-handoff-v108.md · G16.27–30) · เจ้าของขอเปลี่ยน B เป็นบัฟ DEF
// สถานะ: ทดลองเล่นตามที่เจ้าของขอ ตัวเลขและภาพยังเป็นข้อเสนอ (V108 ไม่มี manifest)
// โมดูล → packages/client/src/art/world/codex/warrior-v99g/warrior-play-v108/<ไฟล์เดิม> (import แบบ ../ ของ Codex ใช้ได้โดยไม่แก้)
//   ทุกไฟล์ = บรรทัดหัว 1 บรรทัด (ที่มา + commit) ตามด้วยไบต์ต้นฉบับตรงทุกตัว
// ไม่คัด: controller.mjs room.mjs serve.mjs profile.mjs check.mjs verify.mjs · เกมเขียนตัวต่อเองใน art/world/warrior-strikes.ts
// ตรวจเพิ่ม: โมดูลที่ V108 import (โครง V99g ink V101 motion V103 sound) ที่ 757c1a6 ต้องตรงกับที่คัดไว้แล้ว
// ตรวจกับ manifest ของ Codex (previews/warrior-play-v108/manifest.json · G16.34 9c5d252): sourceCommit และ sha256 ของ 3 โมดูล + 4 ไฟล์ที่ import
//   ชุดไฟล์เดียว art/proposals/warrior-guard-v108 ไม่คัดเข้าเกม (Codex: สาขา G5.19 ใช้ตัวนำเข้านี้และ RigState.setWard ห้ามลงทะเบียนตัววาดซ้ำ)
//
// ใช้: node tools/sync-visual-v108.mjs            คัดจาก 757c1a6
//      node tools/sync-visual-v108.mjs --check    ตรวจอย่างเดียว: ไฟล์ในเกม = 757c1a6 = origin/main (sha256) · ไม่ตรง exit 1
// ย้อนกลับ: ลบโฟลเดอร์ codex/warrior-v99g/warrior-play-v108 กับ SOURCE-v108.json แล้วคืน guard ใน warrior-strikes.ts เป็น V103
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PINNED = "757c1a6e2cc174518732ac3f8cb89a397b8999ec";
const MAIN = "origin/main";
export const MODULES = ["warrior-play-v108/ward.mjs", "warrior-play-v108/aegis.mjs", "warrior-play-v108/chime.mjs"];
/** โมดูลที่ V108 import ซึ่งคัดไว้แล้วด้วยเครื่องมือก่อนหน้า (ต้องตรงไบต์กับ 757c1a6) */
const DEPENDS = {
  "warrior-rig-v99/skeleton.mjs": "sync-visual-v99g",
  "warrior-play-v99f/ink.mjs": "sync-visual-v99g",
  "warrior-play-v101/motion.mjs": "sync-visual-v103",
  "warrior-play-v103/sound.mjs": "sync-visual-v103",
};
const MANIFEST = "previews/warrior-play-v108/manifest.json";
const header = (rel) => `// คัดจาก previews/${rel} @ 757c1a6 (Codex V108 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v108.mjs · ห้ามแก้มือ\n`;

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
  console.error(`sync-visual-v108: ${msg}`);
  process.exit(1);
};

const files = [];
for (const rel of MODULES) {
  const src = `previews/${rel}`;
  const pinned = show(PINNED, src);
  if (!pinned) fail(`ไม่มี ${src} ที่ ${PINNED.slice(0, 7)} (git fetch origin ก่อน)`);
  if (pinned.includes(13)) fail(`${src} ใน git มี CR (ต้องเป็น LF)`);
  const main = show(MAIN, src);
  if (!main) problems.push(`${src} ไม่มีใน ${MAIN}`);
  else if (!main.equals(pinned)) problems.push(`${src} ใน ${MAIN} (${sha256(main).slice(0, 12)}) ไม่ตรง ${PINNED.slice(0, 7)} (${sha256(pinned).slice(0, 12)}) · Codex แก้ไฟล์นี้แล้ว ต้องคัดใหม่และตรวจภาพ`);
  files.push({ rel, src, pinned });
}
for (const [rel, tool] of Object.entries(DEPENDS)) {
  const pinned = show(PINNED, `previews/${rel}`);
  const p = path.join(OUT, rel);
  if (!pinned) problems.push(`ไม่มี previews/${rel} ที่ ${PINNED.slice(0, 7)}`);
  else if (!existsSync(p)) problems.push(`ยังไม่มี ${rel} ในเกม (คัดด้วย tools/${tool}.mjs ก่อน)`);
  else {
    const buf = readFileSync(p);
    const body = buf.subarray(buf.indexOf(10) + 1);
    if (!body.equals(pinned)) problems.push(`${rel} ในเกม (${sha256(body).slice(0, 12)}) ไม่ตรงที่ V108 ใช้ (${sha256(pinned).slice(0, 12)}) · คัดใหม่ด้วย tools/${tool}.mjs`);
  }
}

// manifest ของ Codex: ที่มาและ sha256 ต้องตรงกับไฟล์ที่คัด (ถ้ามี manifest ใน ${MAIN})
const manifestText = show(MAIN, MANIFEST)?.toString("utf8");
const manifest = manifestText ? JSON.parse(manifestText) : undefined;
if (!manifest) problems.push(`ไม่มี ${MANIFEST} ใน ${MAIN}`);
else {
  if (manifest.sourceCommit !== PINNED) problems.push(`${MANIFEST} sourceCommit ${String(manifest.sourceCommit).slice(0, 7)} ไม่ตรง ${PINNED.slice(0, 7)} · Codex ส่งรุ่นใหม่ ต้องคัดใหม่`);
  const want = new Map([...(manifest.modules ?? []), ...(manifest.dependencies ?? [])].map((m) => [m.path, m.sha256]));
  for (const f of files) if (want.get(f.src) !== sha256(f.pinned)) problems.push(`${f.src} sha256 ไม่ตรง manifest`);
  for (const rel of Object.keys(DEPENDS)) {
    const p = path.join(OUT, rel);
    if (!existsSync(p)) continue;
    const buf = readFileSync(p);
    if (want.get(`previews/${rel}`) !== sha256(buf.subarray(buf.indexOf(10) + 1))) problems.push(`${rel} ในเกมไม่ตรง sha256 ใน manifest`);
  }
  if (want.size !== files.length + Object.keys(DEPENDS).length) problems.push(`${MANIFEST} มี ${want.size} ไฟล์ แต่เครื่องมือนี้รู้จัก ${files.length + Object.keys(DEPENDS).length} · Codex เพิ่มหรือลดไฟล์`);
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
  if (problems.length) {
    for (const p of problems) console.error(`ไม่ผ่าน: ${p}`);
    process.exit(1);
  }
  console.log(`ตรวจผ่าน: ${files.length} โมดูลตรง ${PINNED.slice(0, 7)} และ ${MAIN} (sha256) · โมดูลที่ import ${Object.keys(DEPENDS).length} ไฟล์ตรง · manifest ${manifest.status} (ทดลองเล่น)`);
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
const record = {
  set: "warrior-v108-ward",
  tool: "tools/sync-visual-v108.mjs",
  use: "ท่าตั้งโล่ B แบบบัฟ DEF ในเกม (ทดลองเล่น) ห้ามแก้มือ คัดซ้ำด้วยเครื่องมือนี้เท่านั้น · ไฟล์ .mjs = บรรทัดหัว 1 บรรทัด + ไบต์ต้นฉบับ",
  status: `owner-requested play-test (16 Dec 2026) · manifest status ${manifest.status} · DEF numbers are trial values`,
  manifest: { path: MANIFEST, status: manifest.status, sourceCommit: manifest.sourceCommit },
  portableKitNotCopied: "art/proposals/warrior-guard-v108 (single-file kit for other uses; this game uses these modules + RigState.setWard)",
  source: { repo: "Blackwell-cc/MMORPG", commit: PINNED, path: "previews/warrior-play-v108/", handoff: "coord/warrior-handoff-v108.md" },
  notCopied: ["controller.mjs", "room.mjs", "serve.mjs", "profile.mjs", "check.mjs", "verify.mjs", "Start-V108.cmd"],
  dependsOn: Object.entries(DEPENDS).map(([p, tool]) => ({ path: p, tool: `tools/${tool}.mjs` })),
  rollback: "ลบโฟลเดอร์ warrior-play-v108 และ SOURCE-v108.json · คืน guard ใน art/world/warrior-strikes.ts เป็น V103",
  modules: files.map((f) => ({ path: f.rel, source: f.src, bytes: f.pinned.length, sha256: sha256(f.pinned) })),
};
writeFileSync(path.join(OUT, "SOURCE-v108.json"), JSON.stringify(record, null, 2) + "\n");
console.log(`คัด ${files.length} โมดูลจาก ${PINNED.slice(0, 7)} ไปที่ ${OUT}`);
