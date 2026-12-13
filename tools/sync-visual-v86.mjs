// คัดชุดร้านค้า D2 (V86) ของ Codex เข้าเกม โดยไม่ merge ข้ามสาขา (ลูกทีม ค รอบ 11 · 13 ธันวาคม 2026)
// ที่มา: codex/visual-team-v71 · coord/visual-handoff-v86.md (แบบเดียวกับ tools/sync-visual-v71.mjs / v81)
// - art/final/shop-v86/  manifest.json + ภาพ PNG 2 เท่าที่เกมใช้จริง  → packages/client/public/art/v86/shop/
// - art/final/shop-v83/slime-jelly.png ไอคอนเยลลี่ (manifest ของ Codex ยังเป็น proposal แต่เป็นเยลลี่ในภาพ D2 ที่เจ้าของอนุมัติ
//   หัวหน้าสั่งให้คัดพร้อมบันทึกว่าใช้ภายใต้การอนุมัติ D2 · ไม่แก้ manifest ของ Codex)  → packages/client/public/art/v86/shop/slime-jelly.png
// ภาพที่อ้างถึงใน manifest แต่เกมมีอยู่แล้ว ไม่คัดซ้ำ: quest-ui-v71 (board crest close next) อยู่ public/art/v71/quest/
//   ไอคอน HUD icons.png อยู่ public/art/v62/hud/ · ภาพคุยพ่อค้า V81 อยู่ public/art/v81/npc/portraits/
// coin-v63/coin.png: คัดเมื่อ manifest เป็น "approved" เท่านั้น (13 ธ.ค. ยังเป็น proposal = ไม่คัด เกมใช้เหรียญจาก icons.png)
// ไอเทมตัวอย่างใน D2 (item-leaf, item-mushroom, ...) ไม่ใช่ของในเกม: ไม่คัด ยกเว้น item-ore ที่ใช้เป็นไอคอนหมวดวัตถุดิบ
// ตรวจก่อนเขียน: manifest และทุกภาพที่คัดเป็น "approved" · ไฟล์มีจริง · ขนาดภาพ = cell · ไม่แก้ไบต์ใดเลย
// เขียนบันทึก SOURCE.json: commit ต้นทาง สถานะ การอนุมัติ ขนาดและ sha256 ทุกไฟล์ และรายการที่ไม่คัดพร้อมเหตุผล
//
// ใช้: node tools/sync-visual-v86.mjs            (ใช้ commit ที่ปักไว้ด้านล่าง)
//      node tools/sync-visual-v86.mjs <commit>   (Codex ส่งรุ่นใหม่ที่เจ้าของรับแล้ว ต้องตรวจภาพและเทสต์ซ้ำทุกครั้ง)
//      node tools/sync-visual-v86.mjs --check [commit]   ตรวจอย่างเดียว ไม่เขียนไฟล์
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** commit ที่อ่านในรอบ 11 (D2 อนุมัติ 13 ธ.ค. 2026 ที่ f1f614e · หัวสาขาตอนอ่าน 5721090) */
const PINNED = "5721090";
const SRC = "art/final/shop-v86/";
const JELLY = { path: "art/final/shop-v83/", file: "slime-jelly.png", cell: [128, 128] };
const COIN = { path: "art/final/coin-v63/", file: "coin.png" };
/** ภาพของ D2 ที่เกมใช้ (ชื่อใน manifest.sprites) · item-ore = ไอคอนหมวดวัตถุดิบในแท็บหมวด */
const USED = [
  "tab",
  "tab-active",
  "quantity-button",
  "quantity-field",
  "search",
  "sort",
  "slot-empty",
  "slot-item",
  "slot-selected",
  "card-item",
  "card-selected",
  "card-full",
  "card-locked",
  "badge-locked",
  "badge-checked",
  "cart",
  "cart-line",
  "summary",
  "move",
  "merchant",
  "item-ore",
];
/** ภาพที่อ้างถึงใน manifest.assets ที่เกมมีอยู่แล้ว (ไม่คัดซ้ำ) */
const REUSED = {
  board: "packages/client/public/art/v71/quest/quest-board.png",
  crest: "packages/client/public/art/v71/quest/guild-crest.png",
  close: "packages/client/public/art/v71/quest/close.png",
  confirm: "packages/client/public/art/v71/quest/next.png",
  merchant: "packages/client/public/art/v81/npc/portraits/merchant.webp",
  icons: "packages/client/public/art/v62/hud/icons.png",
};

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = path.join(root, "packages/client/public/art/v86/shop/");
const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const COMMIT = args.filter((a) => !a.startsWith("--"))[0] ?? PINNED;

const git = (argv, encoding) => execFileSync("git", argv, { cwd: root, encoding, maxBuffer: 1 << 27 });
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

function fail(msg) {
  console.error(`sync-visual-v86: ${msg}`);
  process.exit(1);
}

function pngSize(buf, name) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) throw new Error(`ไม่ใช่ PNG: ${name}`);
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

let full;
try {
  full = git(["rev-parse", "--verify", `${COMMIT}^{commit}`], "utf8").trim();
} catch {
  fail(`ไม่พบ commit ${COMMIT} (git fetch origin codex/visual-team-v71 ก่อน)`);
}
const show = (p) => git(["show", `${full}:${p}`]);
const exists = (p) => {
  try {
    git(["cat-file", "-e", `${full}:${p}`]);
    return true;
  } catch {
    return false;
  }
};

// ---------- D2 ----------
let raw;
let manifest;
try {
  raw = show(`${SRC}manifest.json`);
  manifest = JSON.parse(raw.toString("utf8"));
} catch {
  fail(`ไม่มี ${SRC}manifest.json ที่ ${full}`);
}
if (manifest.status !== "approved") fail(`${SRC}manifest.json สถานะ "${manifest.status}" (ต้องเป็น approved · ห้ามเปลี่ยนสถานะเอง)`);
const sprites = manifest.sprites ?? {};
const files = [{ file: "manifest.json", buf: raw, from: `${SRC}manifest.json` }];
for (const id of USED) {
  const s = sprites[id];
  if (!s) fail(`manifest ไม่มีภาพ ${id}`);
  if (s.status !== "approved") fail(`${id} สถานะ "${s.status}"`);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.png$/.test(s.file ?? "")) fail(`${id}: ชื่อไฟล์ไม่ถูกต้อง ${s.file}`);
  if (!exists(`${SRC}${s.file}`)) fail(`manifest อ้างถึงไฟล์ที่ไม่มี: ${SRC}${s.file}`);
  const buf = show(`${SRC}${s.file}`);
  const [w, h] = pngSize(buf, s.file);
  if (!Array.isArray(s.cell) || w !== s.cell[0] * (s.frames ?? 1) || h !== s.cell[1]) fail(`${s.file} ขนาด ${w}×${h} ไม่ตรงช่อง ${s.cell}`);
  files.push({ file: s.file, buf, from: `${SRC}${s.file}` });
}
const skipped = Object.entries(sprites)
  .filter(([id]) => !USED.includes(id))
  .map(([id, s]) => ({ id, file: s.file, why: id.startsWith("item-") ? "ไอเทมตัวอย่างในภาพ D2 ยังไม่มีในเกม" : "เกมยังไม่ใช้" }));

// ---------- เยลลี่ V83 (ใช้ภายใต้การอนุมัติ D2) ----------
let jellyStatus;
{
  const m = JSON.parse(show(`${JELLY.path}manifest.json`).toString("utf8"));
  jellyStatus = m.status;
  if (m.file !== JELLY.file) fail(`${JELLY.path}manifest.json ชี้ไฟล์ ${m.file} ไม่ใช่ ${JELLY.file}`);
  if (m.itemTypeId !== "mat.slime-jelly") fail(`${JELLY.path} itemTypeId ${m.itemTypeId} ไม่ใช่ mat.slime-jelly`);
  if (m.status === "rejected") fail(`${JELLY.path} ถูกปฏิเสธ (rejected) ไม่คัด`);
  const buf = show(`${JELLY.path}${JELLY.file}`);
  const [w, h] = pngSize(buf, JELLY.file);
  if (w !== JELLY.cell[0] || h !== JELLY.cell[1]) fail(`${JELLY.file} ขนาด ${w}×${h} ไม่ตรง ${JELLY.cell}`);
  files.push({ file: JELLY.file, buf, from: `${JELLY.path}${JELLY.file}` });
}

// ---------- เหรียญ V63: คัดเมื่ออนุมัติเท่านั้น ----------
let coinStatus = "missing";
if (exists(`${COIN.path}manifest.json`)) {
  coinStatus = JSON.parse(show(`${COIN.path}manifest.json`).toString("utf8")).status;
  if (coinStatus === "approved") files.push({ file: COIN.file, buf: show(`${COIN.path}${COIN.file}`), from: `${COIN.path}${COIN.file}` });
}

const bytes = files.reduce((n, f) => n + f.buf.length, 0);
const summary = `${files.length - 1} ภาพ ${(bytes / 1024).toFixed(0)} KB · ไม่คัด ${skipped.length} ภาพ · เยลลี่ "${jellyStatus}" · เหรียญ V63 "${coinStatus}"${coinStatus === "approved" ? " (คัด)" : " (ไม่คัด)"}`;
if (CHECK) {
  console.log(`ตรวจผ่าน · ${summary} · ${full}`);
  process.exit(0);
}

// ---------- เขียน (ไบต์ตรงต้นฉบับทุกไฟล์) ----------
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const f of files) writeFileSync(path.join(OUT, f.file), f.buf);
const record = {
  set: "shop-v86-d2",
  tool: "tools/sync-visual-v86.mjs",
  use: "ชุดในเกม ห้ามแก้มือ คัดซ้ำด้วยเครื่องมือนี้เท่านั้น",
  source: { repo: "Blackwell-cc/MMORPG", branch: "codex/visual-team-v71", commit: full, path: SRC },
  approval: { by: "manifest", status: manifest.status, note: manifest.approval },
  spec: "coord/visual-handoff-v86.md · coord/screens-v86/D2-*.png บนสาขาเดียวกัน · ฝั่งเกม packages/client/src/art/ui/v86-art.ts และ src/ui/shop-d2.ts",
  jelly: {
    from: `${JELLY.path}${JELLY.file}`,
    manifestStatus: jellyStatus,
    note: "ใช้ภายใต้การอนุมัติ D2 (เยลลี่ในภาพ D2 ที่เจ้าของเลือก 13 ธ.ค. 2026) ตามคำสั่งหัวหน้า · ไม่แก้ manifest ของ Codex · หัวหน้าขอให้ Codex เปลี่ยนเป็น approved",
  },
  coin: { from: `${COIN.path}${COIN.file}`, manifestStatus: coinStatus, copied: coinStatus === "approved", fallback: "เหรียญช่อง 9 ของ icons.png (HUD V34)" },
  reused: REUSED,
  notCopied: skipped,
  files: files.map((f) => ({ path: f.file, from: f.from, bytes: f.buf.length, sha256: sha256(f.buf) })),
};
writeFileSync(path.join(OUT, "SOURCE.json"), JSON.stringify(record, null, 2) + "\n");
console.log(`คัดชุด D2 ไปที่ ${OUT} · ${summary} · ${full}`);
