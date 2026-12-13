// คัดไอคอนไอเทม V93 ของ Codex เข้าเกม โดยไม่ merge ข้ามสาขา (ลูกทีม ค รอบ 12 · 13 ธันวาคม 2026)
// ที่มา: codex/visual-team-v71 · coord/visual-handoff-v93.md · art/final/items-v93/manifest.json (approved 13 ธ.ค. 2026)
// คัดเฉพาะภาพที่มีรหัสไอเทมจริงในเกม (manifest.itemTypeIds ∩ ITEM_TYPES ของ packages/shared):
//   ตอนนี้มีแค่ mat.slime-jelly → png/jelly.png (ของตกบนพื้น) · ui/jelly-48@2x.png (การ์ดร้าน D2) · ui/jelly-64@2x.png (ช่องกระเป๋า)
// ภาพอุปกรณ์ หมวก แหวน ยา ใบไม้ หินม่วง: ยังไม่มีรหัสไอเทมในเกม (handoff ให้รอข้อมูลเกม) → ไม่คัด บันทึกไว้ใน SOURCE.json
// แทนเยลลี่ V83 เดิม (art/final/shop-v83/slime-jelly.png ที่เคยอยู่ public/art/v86/shop/) · tools/sync-visual-v86.mjs เลิกคัดไฟล์นั้นแล้ว
// ตรวจก่อนเขียน: manifest และภาพที่คัดเป็น "approved" · sha256 ตรง manifest ทุกไฟล์ · ขนาดภาพ = cell · ไม่แก้ไบต์ใดเลย
//
// ใช้: node tools/sync-visual-v93.mjs            (ใช้ commit ที่ปักไว้ด้านล่าง)
//      node tools/sync-visual-v93.mjs <commit>   (Codex ส่งรุ่นใหม่ที่เจ้าของรับแล้ว ต้องตรวจภาพและเทสต์ซ้ำทุกครั้ง)
//      node tools/sync-visual-v93.mjs --check [commit]   ตรวจอย่างเดียว ไม่เขียนไฟล์
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** commit ที่อ่านในรอบ 12 (ภาพ 7385bf4 · คำแนะนำ b70db68) */
const PINNED = "b70db68";
const SRC = "art/final/items-v93/";
/** รหัสไอเทมที่เกมมีจริง (packages/shared/src/data/items.ts) · เหรียญใช้ภาพเหรียญเดิมของ HUD */
const GAME_ITEMS = ["mat.slime-jelly"];

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = path.join(root, "packages/client/public/art/v93/items/");
const args = process.argv.slice(2);
const CHECK = args.includes("--check");
const COMMIT = args.filter((a) => !a.startsWith("--"))[0] ?? PINNED;

const git = (argv, encoding) => execFileSync("git", argv, { cwd: root, encoding, maxBuffer: 1 << 27 });
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

function fail(msg) {
  console.error(`sync-visual-v93: ${msg}`);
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
const show = (p) => {
  try {
    return git(["show", `${full}:${p}`]);
  } catch {
    return fail(`ไม่มีไฟล์ ${p} ที่ ${full}`);
  }
};

const raw = show(`${SRC}manifest.json`);
let manifest;
try {
  manifest = JSON.parse(raw.toString("utf8"));
} catch {
  fail(`${SRC}manifest.json อ่านไม่ได้`);
}
if (manifest.status !== "approved") fail(`${SRC}manifest.json สถานะ "${manifest.status}" (ต้องเป็น approved · ห้ามเปลี่ยนสถานะเอง)`);
const items = Array.isArray(manifest.items) ? manifest.items : fail("manifest ไม่มี items");
const byId = new Map(items.map((i) => [i.id, i]));
const ids = manifest.itemTypeIds ?? {};

/** ภาพหนึ่งไฟล์: ตรวจสถานะ ชื่อ ขนาด และ sha256 ตาม manifest */
function take(entry, label) {
  if (entry.status !== "approved") fail(`${label} สถานะ "${entry.status}"`);
  if (!/^(png|ui)\/[A-Za-z0-9][A-Za-z0-9@._-]*\.png$/.test(entry.file ?? "")) fail(`${label}: ชื่อไฟล์ไม่ถูกต้อง ${entry.file}`);
  const buf = show(`${SRC}${entry.file}`);
  const [w, h] = pngSize(buf, entry.file);
  if (!Array.isArray(entry.cell) || w !== entry.cell[0] || h !== entry.cell[1]) fail(`${entry.file} ขนาด ${w}×${h} ไม่ตรงช่อง ${entry.cell}`);
  const got = sha256(buf);
  if (got !== entry.sha256) fail(`${entry.file} sha256 ${got} ไม่ตรง manifest ${entry.sha256}`);
  return { file: entry.file, buf, from: `${SRC}${entry.file}`, sha256: got };
}

const files = [{ file: "manifest.json", buf: raw, from: `${SRC}manifest.json`, sha256: sha256(raw) }];
const wired = [];
for (const itemTypeId of GAME_ITEMS) {
  const id = ids[itemTypeId];
  if (!id) fail(`manifest.itemTypeIds ไม่มี ${itemTypeId}`);
  const entry = byId.get(id);
  if (!entry) fail(`manifest.items ไม่มี ${id}`);
  if (entry.itemTypeId !== itemTypeId) fail(`${id}.itemTypeId = ${entry.itemTypeId} ไม่ใช่ ${itemTypeId}`);
  const main = take(entry, id);
  const variants = (entry.variants ?? []).map((v, i) => ({ ...take(v, `${id} variants[${i}]`), uiSize: v.uiSize, pixelRatio: v.pixelRatio }));
  for (const size of [48, 64]) {
    if (!variants.some((v) => v.uiSize?.[0] === size && v.uiSize?.[1] === size && v.pixelRatio === 2)) fail(`${id} ไม่มีภาพ UI ${size}×${size} @2x`);
  }
  files.push(main, ...variants);
  wired.push({ itemTypeId, id, world: main.file, ui: Object.fromEntries(variants.map((v) => [v.uiSize[0], v.file])) });
}
const notCopied = items
  .filter((i) => !wired.some((w) => w.id === i.id))
  .map((i) => ({ id: i.id, label: i.label, role: i.role, file: i.file, why: "ยังไม่มีรหัสไอเทมในเกม (handoff V93: รอข้อมูลเกม)" }));

const bytes = files.reduce((n, f) => n + f.buf.length, 0);
const summary = `${files.length - 1} ภาพ ${(bytes / 1024).toFixed(0)} KB · ผูก ${wired.map((w) => w.itemTypeId).join(", ")} · ไม่คัด ${notCopied.length} ภาพ`;
if (CHECK) {
  console.log(`ตรวจผ่าน · ${summary} · ${full}`);
  process.exit(0);
}

// ---------- เขียน (ไบต์ตรงต้นฉบับทุกไฟล์ · โฟลเดอร์ย่อย png/ ui/ ตามต้นทาง) ----------
rmSync(OUT, { recursive: true, force: true });
for (const f of files) {
  mkdirSync(path.dirname(path.join(OUT, f.file)), { recursive: true });
  writeFileSync(path.join(OUT, f.file), f.buf);
}
const record = {
  set: "items-v93",
  tool: "tools/sync-visual-v93.mjs",
  use: "ชุดในเกม ห้ามแก้มือ คัดซ้ำด้วยเครื่องมือนี้เท่านั้น",
  source: { repo: "Blackwell-cc/MMORPG", branch: "codex/visual-team-v71", commit: full, path: SRC },
  approval: { by: "manifest", status: manifest.status, note: manifest.approval },
  spec: "coord/visual-handoff-v93.md · coord/screens-v93/ บนสาขาเดียวกัน · ฝั่งเกม packages/client/src/art/ui/item-art.ts",
  wired,
  replaces: {
    file: "packages/client/public/art/v86/shop/slime-jelly.png",
    from: "art/final/shop-v83/slime-jelly.png (manifest proposal · ใช้ชั่วคราวภายใต้การอนุมัติ D2 ในรอบ 11)",
    note: "เยลลี่ V93 (approved) แทนเยลลี่ V83 ทุกจุด: การ์ดร้าน ช่องกระเป๋า และของตกบนพื้น · tools/sync-visual-v86.mjs เลิกคัดไฟล์เดิม",
  },
  notCopied,
  files: files.map((f) => ({ path: f.file, from: f.from, bytes: f.buf.length, sha256: f.sha256 })),
};
writeFileSync(path.join(OUT, "SOURCE.json"), JSON.stringify(record, null, 2) + "\n");
console.log(`คัดไอคอน V93 ไปที่ ${OUT} · ${summary} · ${full}`);
