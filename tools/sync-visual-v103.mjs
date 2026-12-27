// คัดท่าสกิล Warrior V100–V103 ของ Codex เข้าเกม (แชมป์ · G5.19 · 15 ธันวาคม 2026) · แบบเดียวกับ tools/sync-visual-v99g.mjs
// ที่มา: previews/warrior-play-v100, v101, v102, v102b, v103 ที่ commit b077d28 (coord/warrior-handoff-v103.md · G16.13)
// สถานะ: เจ้าของขอรุ่นทดลองเล่น 15 ธ.ค. 2026 (owner-requested play-test) · manifest ของ Codex ยังเป็น proposal ไม่แก้ ไม่ถือว่าอนุมัติ
// โมดูล → packages/client/src/art/world/codex/warrior-v99g/<โฟลเดอร์เดิม>/<ไฟล์เดิม> (โฟลเดอร์เดียวกับ V99g ให้ import แบบ ../ ของ Codex ใช้ได้โดยไม่แก้)
//   ทุกไฟล์ = บรรทัดหัว 1 บรรทัด (ที่มา + commit) ตามด้วยไบต์ต้นฉบับตรงทุกตัว
// ไม่คัด (หัวหน้าสั่ง): controller.mjs rush.mjs room.mjs control.mjs panel.* serve.mjs · เกมเขียนตัวต่อเองใน art/world/warrior-strikes.ts
// ตัวแทนที่ทีมเขียนเอง (เครื่องมือนี้ไม่เขียนทับ ตรวจว่ามีอยู่): warrior-play-v102b/control.mjs (aegis.mjs ต้องใช้ flightMs stunMs)
//   และไฟล์ชนิดข้อมูล *.d.mts
//
// ใช้: node tools/sync-visual-v103.mjs            คัดจาก b077d28
//      node tools/sync-visual-v103.mjs --check    ตรวจอย่างเดียว: ไฟล์ในเกม = b077d28 = origin/main (sha256) · ไม่ตรง exit 1
// ย้อนกลับ: ลบ 5 โฟลเดอร์ warrior-play-v10x ใน codex/warrior-v99g/ กับ SOURCE-v103.json และ art/world/warrior-strikes.ts
//   แล้วถอดจุดเรียกใน warrior-rig.ts / world.ts · ปิดสกิลใหม่ในเกมด้วย inGame: false ใน shared/data/growth.ts
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PINNED = "b077d2880236da759e7066445a3cfeb03ce14182";
// G7.72: only the attachment module changes. --candidate checks the review branch before merge.
const TRACKER = "40ec711c80d89d1152360992bf950a46719d4dbc";
const GROUND_PATHS = "441671da6e3a3f4f276808f3f217d16ec380a7db"; // G18.91, pixel-equivalent ground effects
const revisionOf = (rel) => {
  if (rel === "warrior-play-v101/motion.mjs") return TRACKER;
  if (rel === "warrior-play-v102/light.mjs" || rel === "warrior-play-v102b/quake.mjs") return GROUND_PATHS;
  return PINNED;
};
const MAIN = process.argv.includes("--candidate") ? "HEAD" : "origin/main";
export const MODULES = [
  "warrior-play-v100/motion.mjs",
  "warrior-play-v100/light.mjs",
  "warrior-play-v100/sound.mjs",
  "warrior-play-v101/motion.mjs",
  "warrior-play-v101/light.mjs",
  "warrior-play-v101/sound.mjs",
  "warrior-play-v102/motion.mjs",
  "warrior-play-v102/light.mjs",
  "warrior-play-v102/sound.mjs",
  "warrior-play-v102b/motion.mjs",
  "warrior-play-v102b/aegis.mjs",
  "warrior-play-v102b/quake.mjs",
  "warrior-play-v102b/sound.mjs",
  "warrior-play-v103/moves.mjs",
  "warrior-play-v103/effects.mjs",
  "warrior-play-v103/ornaments.mjs",
  "warrior-play-v103/passives.mjs",
  "warrior-play-v103/sound.mjs",
];
/** ไฟล์ที่ทีมเขียนเองแทนของ Codex ที่ไม่คัด (ต้องมีอยู่ · เครื่องมือไม่เขียนทับ) */
const SHIMS = ["warrior-play-v102b/control.mjs"];
const MANIFESTS = ["v100", "v101", "v102", "v102b", "v103"].map((v) => `previews/warrior-play-${v}/manifest.json`);
const header = (rel) => `// คัดจาก previews/${rel} @ ${revisionOf(rel).slice(0, 7)} (Codex V100–V103 · ทดลองเล่นตามที่เจ้าของขอ ยังไม่อนุมัติ) · tools/sync-visual-v103.mjs · ห้ามแก้มือ\n`;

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
  console.error(`sync-visual-v103: ${msg}`);
  process.exit(1);
};

// สถานะ manifest บันทึกไว้เฉย ๆ (ทดลองเล่นตามที่เจ้าของขอ ไม่ต้องเป็น approved) · ห้ามแก้ manifest ของ Codex
const statuses = {};
for (const m of MANIFESTS) {
  const j = JSON.parse(show(MAIN, m)?.toString("utf8") ?? "null");
  if (!j) fail(`ไม่มี ${m} ใน ${MAIN} (git fetch origin ก่อน)`);
  statuses[m] = j.status;
}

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
for (const s of SHIMS) if (!existsSync(path.join(OUT, s))) problems.push(`ยังไม่มีตัวแทน ${s} (ทีมเขียนเอง)`);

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
  console.log(`ตรวจผ่าน: ${files.length} โมดูลตรง ต้นฉบับที่ระบุและ ${MAIN} (sha256) · ตัวแทน ${SHIMS.length} ไฟล์ · manifest ${[...new Set(Object.values(statuses))].join("/")} (ทดลองเล่น ยังไม่อนุมัติ)`);
  process.exit(0);
}

if (problems.some((p) => !p.startsWith("ยังไม่มีตัวแทน"))) {
  for (const p of problems) console.error(`ไม่ผ่าน: ${p}`);
  fail("แก้ข้อข้างบนก่อนคัด");
}
for (const f of files) {
  const p = path.join(OUT, f.rel);
  mkdirSync(path.dirname(p), { recursive: true });
  writeFileSync(p, Buffer.concat([Buffer.from(header(f.rel), "utf8"), f.pinned]));
}
const record = {
  set: "warrior-v100-v103",
  tool: "tools/sync-visual-v103.mjs",
  use: "ท่าสกิล Warrior R T G B Y ในเกม (ทดลองเล่น) ห้ามแก้มือ คัดซ้ำด้วยเครื่องมือนี้เท่านั้น · ไฟล์ .mjs = บรรทัดหัว 1 บรรทัด + ไบต์ต้นฉบับ",
  status: "owner-requested play-test (15 Dec 2026) · manifest status unchanged · not approved",
  source: { repo: "Blackwell-cc/MMORPG", commit: PINNED, path: "previews/", handoff: "coord/warrior-handoff-v103.md", manifests: MANIFESTS },
  manifestStatus: statuses,
  notCopied: ["controller.mjs", "rush.mjs", "room.mjs", "control.mjs", "panel.mjs", "panel.css", "serve.mjs"],
  shims: SHIMS.map((s) => ({ path: s, note: "team-written stand-in (not Codex): exports flightMs/stunMs for aegis.mjs" })),
  dependsOn: "SOURCE.json (V99g modules, tools/sync-visual-v99g.mjs)",
  rollback: "ลบโฟลเดอร์ warrior-play-v10x และ SOURCE-v103.json · ลบ art/world/warrior-strikes.ts และจุดเรียก · inGame: false ใน growth.ts",
  modules: files.map((f) => ({ path: f.rel, source: f.src, ...(revisionOf(f.rel) !== PINNED ? { commit: revisionOf(f.rel) } : {}), bytes: f.pinned.length, sha256: sha256(f.pinned) })),
};
writeFileSync(path.join(OUT, "SOURCE-v103.json"), JSON.stringify(record, null, 2) + "\n");
console.log(`คัด ${files.length} โมดูลจากต้นฉบับที่ระบุไปที่ ${OUT}`);
if (problems.length) for (const p of problems) console.warn(`ยังต้องทำ: ${p}`);
