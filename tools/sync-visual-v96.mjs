// คัดตัววาดแสงจุดคลิกเดิน V96.4 ของ Codex เข้าเกม (ลูกทีม ง · 14 ธันวาคม 2026) · แบบเดียวกับ tools/sync-visual-v82.mjs
// ที่มา: codex/walk-marker-v96 (รวมเข้า main แล้วที่ 6d30b6a) · coord/visual-handoff-v96.md หัวข้อ "การส่งให้ทีม Claude หลังอนุมัติ"
// - art/proposals/walk-marker-v96/paint-walk-marker.mjs   ตัววาด Canvas 2D: paintWalkMarker(ctx, t, { x, y, result }, calm) · durationS · touchS
// - art/proposals/walk-marker-v96/manifest.json           ที่มา สถานะ เวลา ขอบวาด และสัญญาเรียกใช้
//   → packages/client/src/art/world/codex/walk-marker-v96/ (คัดไบต์ตรงทั้งสองไฟล์ ไม่แก้สักตัวอักษร)
// คัดเมื่อ manifest เป็น "approved" หรือเมื่อเจ้าของอนุมัติแล้วแต่ manifest ยังเป็น proposal
//   (--owner-approved "<ข้อความอนุมัติ>") ไม่มีทั้งสองอย่าง = ปฏิเสธพร้อมบอกเหตุผล · ไม่เปลี่ยนสถานะเอง ไม่แก้ manifest
// manifest เก็บ sha256 ของตัววาดแบบ UTF-8 ท้ายบรรทัด LF: ไฟล์ใน git เป็น LF อยู่แล้ว (text=auto) ตรวจตรงกับ manifest ก่อนเขียน
// เขียน SOURCE.json (commit ต้นทาง ข้อความอนุมัติ ขนาดและ sha256) · paint-walk-marker.d.mts (ชนิดข้อมูล)
//   และ .gitattributes "* -text" ในโฟลเดอร์ ให้ไฟล์ที่เช็กเอาต์ทุกเครื่องเป็นไบต์ตรงต้นฉบับ (เครื่อง Windows ตั้ง autocrlf)
// test/walk-marker-v96-source.test.ts ตรวจว่าไฟล์ในเกมยังตรงกับบันทึกนี้และกับ sha256 ใน manifest
//
// ใช้: node tools/sync-visual-v96.mjs --owner-approved "<ข้อความ>" [commit]   (เจ้าของอนุมัติแล้ว manifest ยังเป็น proposal)
//      node tools/sync-visual-v96.mjs [commit]                                (เมื่อ manifest เป็น approved)
//      node tools/sync-visual-v96.mjs --check [commit]                        ตรวจอย่างเดียว ไม่เขียนไฟล์
// ย้อนกลับ: ลบโฟลเดอร์ walk-marker-v96/ ชั้นวาดใน art/world/world.ts (drawWalkMarkers) และ logic/walk-marker.ts
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** commit ของ Codex ที่สร้างตัววาดชุดนี้ (coord/visual-handoff-v96.md: "ชุดภาพและตัววาด 4175271") · main 36d5bf7 ยังเป็นไบต์เดียวกัน */
const PINNED = "4175271a84d7752db660e13ce01bbceec6623306";
const SRC = "art/proposals/walk-marker-v96/";
const PAINTER = "paint-walk-marker.mjs";
const FILES = [PAINTER, "manifest.json"];

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = path.join(root, "packages/client/src/art/world/codex/walk-marker-v96/");

const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const ownerAt = args.indexOf("--owner-approved");
const OWNER_NOTE = ownerAt >= 0 ? args[ownerAt + 1]?.trim() : undefined;
if (ownerAt >= 0 && (!OWNER_NOTE || OWNER_NOTE.startsWith("--"))) fail("--owner-approved ต้องตามด้วยข้อความอนุมัติของเจ้าของ");
const COMMIT = args.filter((a, i) => !a.startsWith("--") && i !== ownerAt + 1)[0] ?? PINNED;

const git = (argv, encoding) => execFileSync("git", argv, { cwd: root, encoding, maxBuffer: 1 << 24 });
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

function fail(msg) {
  console.error(`sync-visual-v96: ${msg}`);
  process.exit(1);
}

let full;
try {
  full = git(["rev-parse", "--verify", `${COMMIT}^{commit}`], "utf8").trim();
} catch {
  fail(`ไม่พบ commit ${COMMIT} (git fetch origin ก่อน)`);
}

const bufs = {};
for (const f of FILES) {
  try {
    bufs[f] = git(["show", `${full}:${SRC}${f}`]);
  } catch {
    fail(`ไม่มี ${SRC}${f} ที่ ${full}`);
  }
}
let manifest;
try {
  manifest = JSON.parse(bufs["manifest.json"].toString("utf8"));
} catch {
  fail(`${SRC}manifest.json อ่านไม่ได้`);
}

// ---------- ตรวจ ----------
if (manifest.id !== "walk-marker-v96") fail(`manifest.id = ${manifest.id} ไม่ใช่ walk-marker-v96`);
if (manifest.file !== PAINTER) fail(`manifest.file = ${manifest.file} ไม่ใช่ ${PAINTER}`);
if (manifest.hashEncoding !== "UTF-8 with LF") fail(`manifest.hashEncoding = ${manifest.hashEncoding} (คาด UTF-8 with LF)`);
const lf = Buffer.from(bufs[PAINTER].toString("utf8").replace(/\r\n/g, "\n"), "utf8");
if (sha256(lf) !== manifest.sha256) fail(`sha256 (LF) ของ ${PAINTER} = ${sha256(lf)} ไม่ตรง manifest ${manifest.sha256}`);
if (!lf.equals(bufs[PAINTER])) fail(`${PAINTER} ใน git ไม่ใช่ท้ายบรรทัด LF (คัดไบต์ตรงแล้ว sha256 จะไม่ตรง manifest)`);
const code = bufs[PAINTER].toString("utf8");
if (/^\s*import\b|\bimport\s*\(/m.test(code)) fail(`${PAINTER} มี import (ต้องเป็นไฟล์เดียวที่ไม่พาไฟล์อื่นมา)`);
let mod;
try {
  mod = await import(`data:text/javascript;base64,${bufs[PAINTER].toString("base64")}`);
} catch (e) {
  fail(`โหลด ${PAINTER} ไม่ได้: ${e.message}`);
}
if (typeof mod.paintWalkMarker !== "function") fail(`${PAINTER} ไม่ export paintWalkMarker`);
if (mod.durationS !== manifest.durationS) fail(`durationS ในตัววาด ${mod.durationS} ไม่ตรง manifest ${manifest.durationS}`);
if (mod.touchS !== manifest.timing?.touchS) fail(`touchS ในตัววาด ${mod.touchS} ไม่ตรง manifest ${manifest.timing?.touchS}`);

const proposal = manifest.status === "proposal";
const approved = manifest.status === "approved";
const allowed = approved || (proposal && OWNER_NOTE);
const summary = `${PAINTER} ${bufs[PAINTER].length} ไบต์ · manifest.json ${bufs["manifest.json"].length} ไบต์ · durationS ${manifest.durationS} · ${full}`;

if (CHECK) {
  console.log(`ไฟล์ตรวจผ่านทุกข้อ · ${summary}`);
  if (approved) console.log("manifest เป็น approved = คัดได้");
  else if (allowed) console.log(`manifest ยังเป็น proposal แต่เจ้าของอนุมัติแล้ว (${OWNER_NOTE}) = คัดได้`);
  else console.log(`manifest สถานะ "${manifest.status}" = คัดเข้าเกมไม่ได้${proposal ? ' (เจ้าของอนุมัติแล้ว: --owner-approved "<ข้อความ>")' : ""}`);
  process.exit(allowed ? 0 : 1);
}
if (!allowed) {
  fail(
    `manifest สถานะ "${manifest.status}" ที่ ${full.slice(0, 7)} ยังไม่อนุมัติ ไม่คัดเข้าเกม (ห้ามเปลี่ยนสถานะเอง)` +
      (proposal ? '\nเจ้าของอนุมัติแล้วแต่ manifest ยังเป็น proposal: --owner-approved "<วันที่ ที่ไหน: ข้อความอนุมัติ>"' : ""),
  );
}

// ---------- เขียน ----------
const DTS = `// ชนิดข้อมูลของ paint-walk-marker.mjs (ตัววาดของ Codex คัดไบต์ตรง) · สร้างด้วย tools/sync-visual-v96.mjs ห้ามแก้ด้วยมือ
/** เวลารวมของภาพ (วินาที) */
export const durationS: number;
/** เวลาที่ปลายริ้วแสงบรรจบที่จุด (วินาที) */
export const touchS: number;
/** ผลของคำสั่งเดิน: direct = ถึงช่องที่คลิก · adjusted = ช่องที่ใกล้ที่สุดที่ไปได้ · no-route / blocked = กากบาท */
export type WalkMarkerResult = "direct" | "adjusted" | "no-route" | "blocked";
/** วาดเป็นพิกเซลโลก หลังพื้นและสะพาน ก่อนตัวละครและวงเตือน · t = วินาทีนับจากคลิก · calm = โหมดลดเอฟเฟกต์ (วงคงที่แล้วจาง) */
export function paintWalkMarker(
  ctx: CanvasRenderingContext2D,
  t: number,
  params: { x: number; y: number; result: WalkMarkerResult },
  calm?: boolean,
): void;
`;
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const f of FILES) writeFileSync(path.join(OUT, f), bufs[f]);
writeFileSync(path.join(OUT, "paint-walk-marker.d.mts"), DTS);
writeFileSync(path.join(OUT, ".gitattributes"), "# คัดไบต์ตรงจาก Codex (tools/sync-visual-v96.mjs): ห้ามแปลงท้ายบรรทัด\n* -text\n");
const record = {
  set: "walk-marker-v96",
  revision: manifest.revision,
  tool: "tools/sync-visual-v96.mjs",
  use: "ตัววาดในเกม ห้ามแก้มือ คัดซ้ำด้วยเครื่องมือนี้เท่านั้น",
  source: {
    repo: "Blackwell-cc/MMORPG",
    branch: "codex/walk-marker-v96",
    commit: full,
    path: SRC,
    handoff: "coord/visual-handoff-v96.md (หัวข้อ การส่งให้ทีม Claude หลังอนุมัติ)",
  },
  manifestStatus: manifest.status,
  // เกมยอมรับ manifest ที่ยังเป็น proposal เฉพาะเมื่อ approval.by เป็น "owner" (ตรวจใน test/walk-marker-v96-source.test.ts)
  approval: OWNER_NOTE ? { by: "owner", note: OWNER_NOTE } : { by: "manifest", note: 'manifest เป็น "approved"' },
  rollback: "ลบ packages/client/src/art/world/codex/walk-marker-v96/ ชั้นวาด drawWalkMarkers ใน art/world/world.ts และ logic/walk-marker.ts",
  spec: "coord/visual-handoff-v96.md · ฝั่งเกม packages/client/src/logic/walk-marker.ts, scenes/FieldScene.ts (controlDir) และ art/world/world.ts (drawWalkMarkers)",
  files: FILES.map((f) => ({ path: f, bytes: bufs[f].length, sha256: sha256(bufs[f]) })),
};
writeFileSync(path.join(OUT, "SOURCE.json"), JSON.stringify(record, null, 2) + "\n");
console.log(`${OWNER_NOTE ? `คัดตัววาดที่เจ้าของอนุมัติ (${OWNER_NOTE})` : "คัดตัววาดที่อนุมัติแล้ว"} ไปที่ ${OUT} · ${summary}`);
