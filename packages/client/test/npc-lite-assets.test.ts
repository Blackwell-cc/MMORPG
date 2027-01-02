// ชุด V81 ที่คัดเข้าเกมแล้ว (packages/client/public/art/v81/npc/) · ลูกทีม ข รอบ 9 (13 ธ.ค. 2026)
// เจ้าของอนุมัติ V81 ในแชต แต่ manifest ของ Codex ยังเป็น proposal → tools/sync-visual-v81.mjs --owner-approved เขียน SOURCE.json
// ตรวจ: บันทึกการคัดตรงกับไฟล์จริงทุกไฟล์ (ไม่ขาด ไม่เกิน ไบต์ตรง) · ตัวเกมยอมรับชุดนี้ · ขนาดภาพ = ช่อง × ตาราง
//       ภาพคุย 254 × 292 · ทำจากแผ่น v71 ที่เกมมี · ชุด v71 ยังอยู่ครบไว้ย้อนกลับ
// ไม่มีโฟลเดอร์ V81 (ย้อนกลับไปใช้ v71 โดยลบโฟลเดอร์) = ข้ามเทสต์ที่ต้องใช้ชุด V81
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LITE_PORTRAIT_CELL, LITE_RECORD, loadNpcLite, type LitePortrait } from "../src/art/world/npc-lite.ts";

const ROOT = fileURLToPath(new URL("../public/art/v81/npc/", import.meta.url));
const V71 = fileURLToPath(new URL("../public/art/v71/npc/", import.meta.url));
const URL_ROOT = "/art/v81/npc/";
const present = existsSync(path.join(ROOT, LITE_RECORD));
const skip = present ? false : "ไม่มีชุด V81 ในเกม (ใช้ v71)";

type Rec = {
  source: { commit: string; branch: string };
  manifestStatus: Record<string, string>;
  approval: { by: string; note: string } | null;
  files: { path: string; bytes: number; sha256: string }[];
};
const sha256 = (buf: Buffer) => createHash("sha256").update(buf).digest("hex");
const readJson = (rel: string) => JSON.parse(readFileSync(path.join(ROOT, rel), "utf8"));
const record = (): Rec => readJson(LITE_RECORD);
/** ตัวอ่านแบบเดียวกับ fetchJson ของเกม แต่อ่านจากดิสก์ */
const fromDisk = async (url: string) => {
  const rel = url.slice(URL_ROOT.length);
  return existsSync(path.join(ROOT, rel)) ? readJson(rel) : undefined;
};

/** ขนาดภาพจากหัวไฟล์ WebP (VP8 / VP8L / VP8X) หรือ PNG */
function imageSize(buf: Buffer): [number, number] {
  if (buf.readUInt32BE(0) === 0x89504e47) return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
  assert.equal(buf.toString("ascii", 0, 4), "RIFF");
  assert.equal(buf.toString("ascii", 8, 12), "WEBP");
  const kind = buf.toString("ascii", 12, 16);
  if (kind === "VP8X") return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)];
  if (kind === "VP8 ") return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff];
  assert.equal(kind, "VP8L");
  const b = buf.readUInt32LE(21);
  return [1 + (b & 0x3fff), 1 + ((b >> 14) & 0x3fff)];
}

test("V81 in the game: the sync record lists every file, byte for byte, and nothing else", { skip }, () => {
  const r = record();
  // (G6.224) ภาพหน้าเจ้าหน้าที่ตลาดโลกตัดจากภาพศาลา ไม่ได้มาจากชุด V81 จึงไม่อยู่ในบันทึกการคัด
  const onDisk = ["idle", "portraits"].flatMap((d) => readdirSync(path.join(ROOT, d)).map((f) => `${d}/${f}`)).filter((f) => f !== "portraits/world-market.webp").sort();
  assert.deepEqual(r.files.map((f) => f.path).sort(), onDisk, "ไฟล์ในโฟลเดอร์ = ไฟล์ในบันทึก");
  assert.deepEqual(readdirSync(ROOT).sort(), [LITE_RECORD, "idle", "portraits"].sort(), "ไม่มีไฟล์อื่นข้างบันทึก");
  for (const f of r.files) {
    const buf = readFileSync(path.join(ROOT, f.path));
    assert.equal(buf.length, f.bytes, `${f.path} ขนาด`);
    assert.equal(sha256(buf), f.sha256, `${f.path} sha256`);
  }
  assert.match(r.source.commit, /^[0-9a-f]{40}$/, "บันทึก commit ต้นทางเต็ม");
  assert.equal(r.source.branch, "codex/visual-team-v71");
  // manifest คัดมาไม่แก้: สถานะในบันทึก = สถานะในไฟล์
  for (const set of ["idle", "portraits"]) assert.equal(readJson(`${set}/manifest.json`).status, r.manifestStatus[set], `${set} สถานะไม่ถูกแก้`);
  const images = r.files.filter((f) => !f.path.endsWith(".json"));
  assert.equal(images.length, 16, "ท่าพัก 8 + ภาพคุย 8");
  const mb = images.reduce((n, f) => n + f.bytes, 0) / 1048576;
  assert.ok(mb < 4, `ชุดเบา: ภาพรวม ${mb.toFixed(2)} MB (v71 ~27.6 MB)`);
});

test("V81 in the game: the client accepts it (approved in the manifests, or by the owner in the record)", { skip }, async () => {
  const r = record();
  const lite = await loadNpcLite({ root: URL_ROOT, allowProposal: false }, fromDisk);
  assert.ok(lite, "เกมใช้ชุด V81 ไม่ถอยไป v71");
  assert.equal(lite.status, "approved");
  const allApproved = Object.values(r.manifestStatus).every((s) => s === "approved");
  if (allApproved) assert.equal(lite.ownerApproval, null);
  else {
    assert.equal(r.approval?.by, "owner", "manifest ยังเป็น proposal ต้องมีการอนุมัติของเจ้าของในบันทึก");
    assert.equal(lite.ownerApproval, r.approval?.note);
  }
  assert.deepEqual(Object.keys(lite.idle).sort(), Object.keys(lite.portraits).sort());
  assert.equal(Object.keys(lite.idle).length, 8);
});

test("V81 images: sheet = cell × grid, portraits 254 × 292 with a facing, made from the game's own v71 sheets", { skip }, async () => {
  const lite = await loadNpcLite({ root: URL_ROOT, allowProposal: false }, fromDisk);
  assert.ok(lite);
  const idleCast = readJson("idle/manifest.json").cast as Record<string, { sourcePath: string; sourceSha256: string }>;
  const faceCast = readJson("portraits/manifest.json").cast as Record<string, { sourceSha256: string }>;
  for (const [id, s] of Object.entries(lite.idle)) {
    const [w, h] = imageSize(readFileSync(path.join(ROOT, "idle", s.file)));
    assert.deepEqual([w, h], [s.cell[0] * s.columns, s.cell[1] * Math.ceil(s.frames / s.columns)], `${id} ขนาดแผ่น`);
    assert.ok(s.cell[1] <= 270, `${id} ช่องสูง ${s.cell[1]} (ชุดย่อ ~260)`);
    const p: LitePortrait | undefined = lite.portraits[id];
    assert.ok(p, `${id} มีภาพคุย`);
    assert.deepEqual(imageSize(readFileSync(path.join(ROOT, "portraits", p.file))), [...LITE_PORTRAIT_CELL], `${id} ภาพคุย`);
    // ทำจากแผ่น v71 ไฟล์เดียวกับที่เกมมี (ท่าพักและภาพคุยชี้แผ่นเดียวกัน)
    const v71 = readFileSync(path.join(V71, path.basename(idleCast[id]!.sourcePath)));
    assert.equal(idleCast[id]!.sourceSha256, sha256(v71), `${id} ท่าพักทำจากแผ่น v71 ของเกม`);
    assert.equal(faceCast[id]!.sourceSha256, sha256(v71), `${id} ภาพคุยทำจากแผ่น v71 ของเกม`);
  }
  assert.equal(lite.portraits["potion-seller"]?.faces, "left", "แม่ค้าน้ำยาหันซ้ายในไฟล์");
});

test("the v71 NPC set stays in the game for rollback (manifest + 8 PNG sheets)", () => {
  const manifest = JSON.parse(readFileSync(path.join(V71, "manifest.json"), "utf8"));
  const sheets = Object.values(manifest.cast) as { file: string }[];
  assert.equal(sheets.length, 8);
  for (const s of sheets) assert.ok(existsSync(path.join(V71, s.file)), `${s.file} อยู่ครบ`);
});
