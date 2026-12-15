// คัดภาพ V97 ของ Codex (กระเป๋า ร้าน ตัวละคร 31 ชิ้น) เข้าเกม (ลูกทีม ค · 14 ธันวาคม 2026)
// ที่มา: art/proposals/bag-shop-v97/ ใน main (Codex merge d5968d7 · ไฟล์ภาพ a3e76a3) · สเปก coord/visual-handoff-v97.md
//   หัวข้อ "สำหรับ Claude หลังเจ้าของอนุมัติ": ผัง 1440 × 810 · PNG 2 เท่า · ยึดมุมซ้ายบน · ไม่บวกขอบแบบ D2 · ไม่ใช้ซูมโลก
// การอนุมัติ: manifest ยังเป็น "proposal" (ห้ามแก้ manifest) · เจ้าของขอ "ทั้งหมดที่ Codex ทำ" 14 ธ.ค. 2026
//   หัวหน้าทีมนับ V97 เป็นงานที่เจ้าของขอแล้ว (coord/codex-integration-progress.md แถว 13) จึงรับสถานะ proposal ได้เฉพาะชุดนี้
//   ถ้า manifest เปลี่ยนสถานะเป็นอย่างอื่นนอกจาก proposal / approved = ไม่คัด
// ตรวจก่อนเขียน: ไฟล์ commit แล้ว · ทุกภาพมีใน manifest · ชื่อไฟล์ปลอดภัย · PNG ขนาด = cell = screenSize × 2 · sha256 ตรง manifest ทุกไฟล์
//   ไม่ตรงแม้แต่ไฟล์เดียว = หยุด ไม่เขียนอะไรเลย · ไม่แก้ไบต์ใด
//
// ใช้: node tools/sync-visual-v97.mjs           คัดไป packages/client/public/art/v97/ (เขียน SOURCE.json)
//      node tools/sync-visual-v97.mjs --check   ตรวจอย่างเดียว ไม่เขียนไฟล์
// Codex ส่งรุ่นใหม่เข้า main แล้ว: ดึง main เข้าสาขา รันใหม่ ตรวจภาพและเทสต์ซ้ำทุกครั้ง
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SRC = "art/proposals/bag-shop-v97/";
const ACCEPT = ["proposal", "approved"];

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = path.join(root, "packages/client/public/art/v97/");
const CHECK = process.argv.slice(2).includes("--check");

const git = (argv) => execFileSync("git", argv, { cwd: root, encoding: "utf8", maxBuffer: 1 << 27 });
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

function fail(msg) {
  console.error(`sync-visual-v97: ${msg}`);
  process.exit(1);
}

function pngSize(buf, name) {
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) fail(`ไม่ใช่ PNG: ${name}`);
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

const dirty = git(["status", "--porcelain", "--", SRC]).trim();
if (dirty) fail(`${SRC} มีไฟล์ที่ยังไม่ commit:\n${dirty}`);
const full = git(["log", "-1", "--format=%H", "--", SRC]).trim() || fail(`ไม่พบ ${SRC} ในประวัติของสาขานี้ (ดึง main เข้าสาขาก่อน)`);
const read = (name) => {
  try {
    return readFileSync(path.join(root, SRC, name));
  } catch {
    return fail(`ไม่มีไฟล์ ${SRC}${name}`);
  }
};

const raw = read("manifest.json");
let manifest;
try {
  manifest = JSON.parse(raw.toString("utf8"));
} catch {
  fail(`${SRC}manifest.json อ่านไม่ได้`);
}
if (manifest.id !== "bag-shop-v97") fail(`manifest.id = ${manifest.id}`);
if (!ACCEPT.includes(manifest.status)) fail(`manifest สถานะ "${manifest.status}" (รับเฉพาะ ${ACCEPT.join(" / ")} · ห้ามเปลี่ยนสถานะเอง)`);
if (manifest.scale !== 2) fail(`manifest.scale = ${manifest.scale} (ต้องเป็น 2)`);
const assets = manifest.assets && typeof manifest.assets === "object" ? manifest.assets : fail("manifest ไม่มี assets");

// ทุก PNG ในโฟลเดอร์ต้องอยู่ใน manifest และกลับกัน (ไม่มีภาพเกินหรือขาด)
const onDisk = git(["ls-files", "--", SRC]).split("\n").filter((f) => f.endsWith(".png")).map((f) => f.slice(SRC.length)).sort();
const listed = Object.values(assets).map((a) => a.file).sort();
if (JSON.stringify(onDisk) !== JSON.stringify(listed)) fail(`ไฟล์ในโฟลเดอร์ไม่ตรง manifest\n  โฟลเดอร์ ${onDisk.join(",")}\n  manifest ${listed.join(",")}`);

const files = [{ file: "manifest.json", buf: raw, sha256: sha256(raw) }];
const bad = [];
for (const [id, a] of Object.entries(assets)) {
  if (a.file !== `${id}.png` || !/^[a-z0-9-]+\.png$/.test(a.file)) fail(`${id}: ชื่อไฟล์ไม่ถูกต้อง ${a.file}`);
  if (!ACCEPT.includes(a.status)) fail(`${id} สถานะ "${a.status}"`);
  const buf = read(a.file);
  const [w, h] = pngSize(buf, a.file);
  if (w !== a.cell?.[0] || h !== a.cell?.[1]) bad.push(`${a.file} ขนาด ${w}×${h} ไม่ตรง cell ${a.cell}`);
  if (a.cell?.[0] !== a.screenSize?.[0] * 2 || a.cell?.[1] !== a.screenSize?.[1] * 2) bad.push(`${a.file} cell ${a.cell} ≠ screenSize ${a.screenSize} × 2`);
  if (a.anchor?.[0] !== 0 || a.anchor?.[1] !== 0) bad.push(`${a.file} anchor ${a.anchor} (ต้องเป็นมุมซ้ายบน 0,0)`);
  const got = sha256(buf);
  if (got !== a.sha256) bad.push(`${a.file} sha256 ${got} ไม่ตรง manifest ${a.sha256}`);
  files.push({ file: a.file, buf, sha256: got });
}
if (bad.length) fail(`ตรวจไม่ผ่าน ${bad.length} ไฟล์ ไม่คัดอะไรเลย:\n  ${bad.join("\n  ")}`);

const bytes = files.reduce((n, f) => n + f.buf.length, 0);
const summary = `${files.length - 1} ภาพ ${(bytes / 1024).toFixed(0)} KB · manifest ${manifest.status}`;
if (CHECK) {
  console.log(`ตรวจผ่าน · ${summary} · ${full}`);
  process.exit(0);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const f of files) writeFileSync(path.join(OUT, f.file), f.buf);
const record = {
  set: "bag-shop-v97",
  tool: "tools/sync-visual-v97.mjs",
  use: "ชุดในเกม ห้ามแก้มือ คัดซ้ำด้วยเครื่องมือนี้เท่านั้น",
  source: { repo: "Blackwell-cc/MMORPG", branch: "main", path: SRC, lastArtCommit: full, codexMerge: "d5968d7", codexArtCommit: "a3e76a3" },
  approval: {
    manifestStatus: manifest.status,
    by: "เจ้าของขอใส่งานทั้งหมดของ Codex 14 ธ.ค. 2026 · หัวหน้าทีมนับ V97 เป็นงานที่เจ้าของขอ (coord/codex-integration-progress.md แถว 13)",
    note: "manifest ไม่ได้แก้ · ถ้า Codex/เจ้าของเปลี่ยนภาพ ให้คัดใหม่ด้วยเครื่องมือนี้",
  },
  spec: "coord/visual-handoff-v97.md · coord/screens-v97/ · ฝั่งเกม packages/client/src/art/ui/v97-art.ts",
  files: files.map((f) => ({ path: f.file, from: `${SRC}${f.file}`, bytes: f.buf.length, sha256: f.sha256 })),
};
writeFileSync(path.join(OUT, "SOURCE.json"), JSON.stringify(record, null, 2) + "\n");
console.log(`คัดภาพ V97 ไปที่ ${OUT} · ${summary} · ${full}`);
