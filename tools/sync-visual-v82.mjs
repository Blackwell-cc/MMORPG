// คัดตัววาดท่าพุ่ง V82 ของ Codex (เส้นลมและฝุ่นออกตัว) เข้าเกม โดยไม่ merge ข้ามสาขา (ลูกทีม ง รอบ 11 · 13 ธันวาคม 2026)
// ที่มา: codex/visual-team-v71 · coord/visual-handoff-v82.md (แบบเดียวกับ tools/sync-visual-v81.mjs)
// - art/final/dash-v82/paint-dash.mjs   ตัววาด Canvas 2D: paintDash(ctx, t, { path, moveS, town }, calm) · durationS
// - art/final/dash-v82/manifest.json    ที่มา สถานะ และสัญญาเรียกใช้
//   → packages/client/src/art/world/codex/dash-v82/ (คัดไบต์ตรงทั้งสองไฟล์ ไม่แก้สักตัวอักษร)
// คัดเมื่อ manifest เป็น "approved" หรือเมื่อเจ้าของอนุมัติแล้วแต่ manifest ของ Codex ยังเป็น proposal
//   (--owner-approved "<ข้อความอนุมัติ>" ยกเว้นได้เฉพาะสถานะ proposal) ไม่มีทั้งสองอย่าง = ปฏิเสธพร้อมบอกเหตุผล
//   ไม่เปลี่ยนสถานะเอง ไม่แก้ manifest
// เขียนบันทึกการคัด SOURCE.json ข้างไฟล์: commit ต้นทาง ข้อความอนุมัติ ขนาดและ sha256 ทุกไฟล์
//   (test/dash-v82-source.test.ts ตรวจว่าไฟล์ในเกมยังตรงกับบันทึกนี้ และเจ้าของอนุมัติแล้ว)
// เขียน paint-dash.d.mts (ชนิดข้อมูลให้ TypeScript) ด้วย เพราะเครื่องมือนี้ล้างโฟลเดอร์ก่อนเขียนทุกครั้ง
// และ .gitattributes "* -text" ในโฟลเดอร์ ให้ git ไม่แปลงท้ายบรรทัด (คลังนี้ใช้ text=auto และเครื่อง Windows ตั้ง autocrlf)
//   ไฟล์ที่เช็กเอาต์ที่ไหนก็ได้ไบต์ตรงต้นฉบับ sha256 ใน SOURCE.json จึงตรวจได้ทุกเครื่อง
// ตรวจก่อนเขียน: มีไฟล์ครบ · manifest.file / renderer ตรงกับไฟล์จริง · ตัววาดไม่ import อะไร (ไม่พาไฟล์อื่นมา)
//   · ตัววาด export paintDash และ durationS ตรงกับ manifest.durationS · manifest บอกว่าไม่มีจุดโจมตี (hit: false)
//
// ใช้: node tools/sync-visual-v82.mjs --owner-approved "<ข้อความ>" [commit]   (เจ้าของอนุมัติแล้ว manifest ยังเป็น proposal)
//      node tools/sync-visual-v82.mjs [commit]                                (เมื่อ manifest เป็น approved)
//      node tools/sync-visual-v82.mjs --check [commit]                        ตรวจอย่างเดียว ไม่เขียนไฟล์
// ย้อนกลับ: ลบโฟลเดอร์ dash-v82/ และชั้นวาดท่าพุ่งใน art/world/world.ts (ไม่มีอย่างอื่นพึ่งตัววาดนี้)
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** commit ที่อ่านในรอบ 11 (ตัววาดเหมือนกับที่ ad0b671 ที่ส่งใน coord/visual-handoff-v82.md ทุกไบต์) */
const PINNED = "572109055cb3f4167d84682f239775b8eba6d266";
const SRC = "art/final/dash-v82/";
const FILES = ["paint-dash.mjs", "manifest.json"];

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = path.join(root, "packages/client/src/art/world/codex/dash-v82/");

const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const ownerAt = args.indexOf("--owner-approved");
const OWNER_NOTE = ownerAt >= 0 ? args[ownerAt + 1]?.trim() : undefined;
if (ownerAt >= 0 && (!OWNER_NOTE || OWNER_NOTE.startsWith("--"))) fail("--owner-approved ต้องตามด้วยข้อความอนุมัติของเจ้าของ");
const COMMIT = args.filter((a, i) => !a.startsWith("--") && i !== ownerAt + 1)[0] ?? PINNED;

const git = (argv, encoding) => execFileSync("git", argv, { cwd: root, encoding, maxBuffer: 1 << 24 });
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

function fail(msg) {
  console.error(`sync-visual-v82: ${msg}`);
  process.exit(1);
}

let full;
try {
  full = git(["rev-parse", "--verify", `${COMMIT}^{commit}`], "utf8").trim();
} catch {
  fail(`ไม่พบ commit ${COMMIT} (git fetch origin codex/visual-team-v71 ก่อน)`);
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
if (manifest.file !== "paint-dash.mjs") fail(`manifest.file = ${manifest.file} ไม่ใช่ paint-dash.mjs`);
if (manifest.renderer !== "paintDash") fail(`manifest.renderer = ${manifest.renderer} ไม่ใช่ paintDash`);
if (manifest.hit !== false) fail("manifest ไม่ได้บอกว่า hit: false (ตัววาดต้องไม่มีจุดโจมตี)");
if (manifest.coordinateSpace !== "world pixels") fail(`manifest.coordinateSpace = ${manifest.coordinateSpace} (ชั้นวาดในเกมวาดเป็นพิกเซลโลก)`);
const code = bufs["paint-dash.mjs"].toString("utf8");
if (/^\s*import\b|\bimport\s*\(/m.test(code)) fail("paint-dash.mjs มี import (ต้องเป็นไฟล์เดียวที่ไม่พาไฟล์อื่นมา)");
let mod;
try {
  mod = await import(`data:text/javascript;base64,${bufs["paint-dash.mjs"].toString("base64")}`);
} catch (e) {
  fail(`โหลด paint-dash.mjs ไม่ได้: ${e.message}`);
}
if (typeof mod.paintDash !== "function") fail("paint-dash.mjs ไม่ export paintDash");
if (mod.durationS !== manifest.durationS) fail(`durationS ในตัววาด ${mod.durationS} ไม่ตรง manifest ${manifest.durationS}`);

const proposal = manifest.status === "proposal";
const approved = manifest.status === "approved";
const allowed = approved || (proposal && OWNER_NOTE);
const summary = `paint-dash.mjs ${bufs["paint-dash.mjs"].length} ไบต์ · manifest.json ${bufs["manifest.json"].length} ไบต์ · durationS ${manifest.durationS} · ${full}`;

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
const DTS = `// ชนิดข้อมูลของ paint-dash.mjs (ตัววาดของ Codex คัดไบต์ตรง) · สร้างด้วย tools/sync-visual-v82.mjs ห้ามแก้ด้วยมือ
/** เวลารวมของภาพ (วินาที) รวมช่วงรอยจาง */
export const durationS: number;
export interface DashPaintInput {
  /** พิกัดเท้าจริงในโลกเรียงตามเวลา ตั้งแต่ออกตัวถึงตำแหน่งปัจจุบันหรือจุดจบ ไม่มีจุดในอนาคต */
  path: ReadonlyArray<{ readonly x: number; readonly y: number }>;
  /** ช่วงเคลื่อนที่ (วินาที) = DASH.durationMs / 1000 */
  moveS?: number;
  /** ในเมือง: ฝุ่นสีพื้นหิน ไม่มีใบไม้ */
  town?: boolean;
}
/** วาดเป็นพิกเซลโลก หลังพื้น ก่อนตัวละคร · t = วินาทีนับจากเริ่มท่า · calm = โหมดลดเอฟเฟกต์ (เส้นเดียวจาง ๆ) */
export function paintDash(ctx: CanvasRenderingContext2D, t: number, input: DashPaintInput, calm?: boolean): void;
`;
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const f of FILES) writeFileSync(path.join(OUT, f), bufs[f]);
writeFileSync(path.join(OUT, "paint-dash.d.mts"), DTS);
writeFileSync(path.join(OUT, ".gitattributes"), "# คัดไบต์ตรงจาก Codex (tools/sync-visual-v82.mjs): ห้ามแปลงท้ายบรรทัด\n* -text\n");
const record = {
  set: "dash-v82",
  tool: "tools/sync-visual-v82.mjs",
  use: "ตัววาดในเกม ห้ามแก้มือ คัดซ้ำด้วยเครื่องมือนี้เท่านั้น",
  source: {
    repo: "Blackwell-cc/MMORPG",
    branch: "codex/visual-team-v71",
    commit: full,
    path: SRC,
    handoff: "coord/visual-handoff-v82.md (สาขาภาพ ad0b671f1358fb32a04936a49acda210469878fb)",
  },
  manifestStatus: manifest.status,
  // เกมยอมรับ manifest ที่ยังเป็น proposal เฉพาะเมื่อ approval.by เป็น "owner" (ตรวจใน test/dash-v82-source.test.ts)
  approval: OWNER_NOTE ? { by: "owner", note: OWNER_NOTE } : { by: "manifest", note: 'manifest เป็น "approved"' },
  rollback: "ลบ packages/client/src/art/world/codex/dash-v82/ และชั้นวาดท่าพุ่งใน art/world/world.ts",
  spec: "coord/visual-handoff-v82.md · ฝั่งเกม packages/client/src/logic/dash-trail.ts และ art/world/world.ts (drawDashes)",
  files: FILES.map((f) => ({ path: f, bytes: bufs[f].length, sha256: sha256(bufs[f]) })),
};
writeFileSync(path.join(OUT, "SOURCE.json"), JSON.stringify(record, null, 2) + "\n");
console.log(`${OWNER_NOTE ? `คัดตัววาดที่เจ้าของอนุมัติ (${OWNER_NOTE})` : "คัดตัววาดที่อนุมัติแล้ว"} ไปที่ ${OUT} · ${summary}`);
