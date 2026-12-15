// คัดภาพมอนทุ่งใบอ่อนและไอคอนของดรอปของ Codex เข้าเกม (แชมป์ · G6.23 · 15 ธันวาคม 2026) · แบบเดียวกับ tools/sync-visual-v99g.mjs
// เจ้าของขอรุ่นทดลองเล่น (15 ธ.ค. 2026 "เอาสกิลและมอนล่าสุดของ Codex เข้าเกมให้ลองเล่น") · ภาพมอนและท่าสตันยังเป็นข้อเสนอ:
//   **owner-requested play-test, manifest status unchanged** · เครื่องมือนี้บันทึกสถานะเดิมของแต่ละชุดไว้ใน SOURCE.json ไม่เปลี่ยนสถานะใด
// ที่มา (commit ปักไว้ c2d4bbc):
//   ตัววาดท่ามอน  previews/meadow-motion-v2/{glade,forest,shell}.mjs (สไลม์ เห็ด · กระต่าย กอบลิน · ปู ด้วง)
//   ท่าสตันและโล่แตก previews/youngleaf-break/{stun,break-fx}.mjs
//   แผ่นภาพ 6 ช่อง previews/monster-scale-v1/concepts.png (1536 × 1024 · ช่อง 512)
//   ไอคอนดรอป art/final/youngleaf-icons-v1/png/*.png (20 ชิ้น approved) + art/final/items-v93/png/{leaf,violet,amber}.png (approved)
// ปลายทาง:
//   โมดูล → packages/client/src/art/world/codex/youngleaf/<โฟลเดอร์เดิม>/<ไฟล์เดิม> (บรรทัดหัว 1 บรรทัด + ไบต์ต้นฉบับ)
//   ภาพ  → packages/client/public/art/youngleaf/concepts.png และ public/art/youngleaf/icons/<id>.png (ไบต์ตรง)
//   icons.mjs → codex/youngleaf/icons.mjs (เครื่องมือสร้าง) ชื่อไทย → ไฟล์ + สัดส่วนความสูงตัวภาพ (วัดจากช่องโปร่งใสของ PNG) ให้วางบนพื้นเท่ากัน
//     + ป้ายชั่วคราว 3 ชิ้นที่ยังไม่มีภาพ (เศษกระดองหิน เปลือกลูกโอ๊ก เศษผ้าเก่า): คัดเส้น SVG ของ Codex จาก previews/youngleaf-hunt/loot-art.mjs ตรงตัว
//       (พรีวิวที่เจ้าของเปิดเล่น ใช้ป้ายนี้แทนภาพจริงเหมือนกัน · ไม่ใช่ภาพที่ทีมวาดเอง)
// ไฟล์ชนิดข้อมูล *.d.mts ในโฟลเดอร์ทีมเขียนเอง (เครื่องมือนี้ไม่เขียนทับ)
//
// ใช้: node tools/sync-visual-youngleaf.mjs            คัดจาก c2d4bbc
//      node tools/sync-visual-youngleaf.mjs --check    ตรวจอย่างเดียว: ไฟล์ในเกม = c2d4bbc = origin/main (sha256) · ไม่ตรง exit 1
// ย้อนกลับ: ลบ codex/youngleaf/ public/art/youngleaf/ แล้วถอดจุดเรียกใน art/world/youngleaf*.ts และ art/ui/item-art.ts
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { inflateSync } from "node:zlib";

const PINNED = "c2d4bbc2d1b2c9d8403ad111e985f7ab0f5d1643";
const MAIN = "origin/main";
export const MODULES = [
  "meadow-motion-v2/glade.mjs",
  "meadow-motion-v2/forest.mjs",
  "meadow-motion-v2/shell.mjs",
  "youngleaf-break/stun.mjs",
  "youngleaf-break/break-fx.mjs",
];
const ICON_SETS = [
  { manifest: "art/final/youngleaf-icons-v1/manifest.json", dir: "art/final/youngleaf-icons-v1/", pick: undefined },
  { manifest: "art/final/items-v93/manifest.json", dir: "art/final/items-v93/", pick: ["leaf", "violet", "amber"] },
];
const BADGE_SRC = "previews/youngleaf-hunt/loot-art.mjs";
const ATLAS = { src: "previews/monster-scale-v1/concepts.png", out: "packages/client/public/art/youngleaf/concepts.png" };
const header = (rel) => `// คัดจาก previews/${rel} @ c2d4bbc (Codex · ทดลองเล่นตามที่เจ้าของขอ 15 ธ.ค. 2026 ยังไม่อนุมัติ) · tools/sync-visual-youngleaf.mjs · ห้ามแก้มือ\n`;

const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = path.join(root, "packages/client/src/art/world/codex/youngleaf/");
const ICON_OUT = "packages/client/public/art/youngleaf/icons/";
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
  console.error(`sync-visual-youngleaf: ${msg}`);
  process.exit(1);
};

/** ความสูงส่วนที่ไม่โปร่งใส (alpha > 8) ต่อความสูงภาพ · อ่าน PNG RGBA 8 บิต ไม่สลับแถว (ไอคอน Codex ทุกไฟล์เป็นแบบนี้) */
export function contentHeight(png) {
  if (png.readUInt32BE(0) !== 0x89504e47) throw new Error("ไม่ใช่ PNG");
  let off = 8;
  let w = 0;
  let h = 0;
  let type = 0;
  const idat = [];
  while (off < png.length) {
    const len = png.readUInt32BE(off);
    const kind = png.toString("latin1", off + 4, off + 8);
    const body = png.subarray(off + 8, off + 8 + len);
    if (kind === "IHDR") {
      w = body.readUInt32BE(0);
      h = body.readUInt32BE(4);
      if (body[8] !== 8 || body[12] !== 0) throw new Error("ต้องเป็น 8 บิตไม่สลับแถว");
      type = body[9];
    } else if (kind === "IDAT") idat.push(body);
    off += 12 + len;
  }
  const bpp = type === 6 ? 4 : type === 4 ? 2 : 0;
  if (!bpp) return 1;
  const raw = inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  let prev = Buffer.alloc(stride);
  let top = -1;
  let bottom = -1;
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      if (f === 1) line[i] = (line[i] + a) & 255;
      else if (f === 2) line[i] = (line[i] + b) & 255;
      else if (f === 3) line[i] = (line[i] + ((a + b) >> 1)) & 255;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        line[i] = (line[i] + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
      }
    }
    for (let x = bpp - 1; x < stride; x += bpp)
      if (line[x] > 8) {
        if (top < 0) top = y;
        bottom = y;
        break;
      }
    prev = line;
  }
  return top < 0 ? 1 : Math.round(((bottom - top + 1) / h) * 1000) / 1000;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();

function main() {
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

  // ไอคอน: ทุกชิ้นต้องตรง sha256 ใน manifest ของ Codex และ manifest ต้อง approved
  const icons = [];
  const sets = [];
  for (const set of ICON_SETS) {
    const manifest = JSON.parse(show(PINNED, set.manifest)?.toString("utf8") ?? "null");
    if (!manifest) fail(`ไม่มี ${set.manifest} ที่ ${PINNED.slice(0, 7)}`);
    if (manifest.status !== "approved") fail(`${set.manifest} สถานะ "${manifest.status}" (ต้องเป็น approved)`);
    sets.push({ manifest: set.manifest, status: manifest.status, approvedOn: manifest.approvedOn ?? null, approval: manifest.approval ?? null });
    for (const item of manifest.items) {
      if (set.pick && !set.pick.includes(item.id)) continue;
      const src = set.dir + item.file;
      const pinned = show(PINNED, src);
      if (!pinned) fail(`ไม่มี ${src} ที่ ${PINNED.slice(0, 7)}`);
      if (sha256(pinned) !== item.sha256) fail(`${src} sha256 ไม่ตรง manifest (${sha256(pinned).slice(0, 12)} ≠ ${item.sha256.slice(0, 12)})`);
      const main = show(MAIN, src);
      if (!main || !main.equals(pinned)) problems.push(`${src} ใน ${MAIN} ไม่ตรง ${PINNED.slice(0, 7)}`);
      icons.push({ id: item.id, label: item.label, src, out: `${ICON_OUT}${item.id}.png`, pinned, content: contentHeight(pinned) });
    }
  }
  if (icons.length !== 23) fail(`ไอคอนต้องมี 23 ชิ้น (ได้ ${icons.length})`);

  const atlas = show(PINNED, ATLAS.src);
  if (!atlas) fail(`ไม่มี ${ATLAS.src} ที่ ${PINNED.slice(0, 7)}`);
  const atlasMain = show(MAIN, ATLAS.src);
  if (!atlasMain || !atlasMain.equals(atlas)) problems.push(`${ATLAS.src} ใน ${MAIN} ไม่ตรง ${PINNED.slice(0, 7)}`);

  // สถานะของงานภาพมอน (ไม่เปลี่ยน แค่บันทึก): อ่านจาก data/Monster/<key>.json
  const KEYS = ["leaf-slime", "puffcap", "sprout-bun", "pebble-crab", "acorn-beetle", "rookie-goblin"];
  const monsters = KEYS.map((key) => {
    const j = JSON.parse(show(PINNED, `data/Monster/${key}.json`)?.toString("utf8") ?? "null");
    if (!j) fail(`ไม่มี data/Monster/${key}.json`);
    return { key, name: j.name, heightVsWarrior: j.design.visual.heightVsWarrior, approval: { concept: j.approval.concept, scale: j.approval.scale, stunArt: j.approval.stunArt } };
  });

  // ป้ายชั่วคราวของ Codex: ตัวห่อ SVG และเส้นของแต่ละชื่อ (ต้องมีครบ 3 ชิ้น)
  const lootArt = show(PINNED, BADGE_SRC)?.toString("utf8");
  if (!lootArt) fail(`ไม่มี ${BADGE_SRC} ที่ ${PINNED.slice(0, 7)}`);
  if (lootArt !== show(MAIN, BADGE_SRC)?.toString("utf8")) problems.push(`${BADGE_SRC} ใน ${MAIN} ไม่ตรง ${PINNED.slice(0, 7)}`);
  const wrap = /return 'data:image\/svg\+xml;charset=utf-8,'\+encodeURIComponent\('([^']*)'\+paths\+'([^']*)'\);/.exec(lootArt);
  if (!wrap) fail(`หาตัวห่อ badge() ใน ${BADGE_SRC} ไม่พบ`);
  const badges = [...lootArt.matchAll(/'([^']+)':badge\('([^']*)'\)/g)].map((m) => ({ label: m[1], svg: wrap[1] + m[2] + wrap[2] }));
  if (badges.length !== 3) fail(`ป้ายชั่วคราวต้องมี 3 ชิ้น (ได้ ${badges.length})`);
  const iconsJson = icons.map(({ id, label, content }) => ({ id, label, file: `${id}.png`, content }));
  const iconsModule =
    "// สร้างโดย tools/sync-visual-youngleaf.mjs จาก c2d4bbc · ห้ามแก้มือ\n" +
    "/** ไอคอนดรอปทุ่งใบอ่อน (อนุมัติแล้ว) · ชื่อไทย = label ใน manifest · content = สัดส่วนความสูงตัวภาพต่อขนาดไฟล์ */\n" +
    `export const ICONS = ${JSON.stringify(iconsJson, null, 2)};\n` +
    `/** ป้ายชั่วคราวของ Codex (${BADGE_SRC}) สำหรับของที่ยังไม่มีภาพ · SVG viewBox 64 */\n` +
    `export const BADGES = ${JSON.stringify(badges, null, 2)};\n`;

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
      else if (!buf.subarray(head.length).equals(f.pinned)) problems.push(`${f.rel}: เนื้อไฟล์ไม่ตรงต้นฉบับ · มีคนแก้มือ`);
    }
    for (const i of [...icons, { out: ATLAS.out, pinned: atlas, src: ATLAS.src }]) {
      const p = path.join(root, i.out);
      if (!existsSync(p) || sha256(readFileSync(p)) !== sha256(i.pinned)) problems.push(`${i.out} ไม่ตรง ${i.src}`);
    }
    const j = path.join(OUT, "icons.mjs");
    if (!existsSync(j) || readFileSync(j, "utf8") !== iconsModule) problems.push("icons.mjs ไม่ตรงที่เครื่องมือสร้าง");
    if (problems.length) {
      for (const p of problems) console.error(`ไม่ผ่าน: ${p}`);
      process.exit(1);
    }
    console.log(`ตรวจผ่าน: ${files.length} โมดูล + แผ่นภาพ + ไอคอน ${icons.length} ชิ้น + ป้ายชั่วคราว 3 ชิ้น ตรง ${PINNED.slice(0, 7)} และ ${MAIN} (sha256) · ภาพมอนยังเป็นข้อเสนอ (ทดลองเล่นตามที่เจ้าของขอ)`);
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
  for (const i of [...icons, { out: ATLAS.out, pinned: atlas }]) {
    const p = path.join(root, i.out);
    mkdirSync(path.dirname(p), { recursive: true });
    writeFileSync(p, i.pinned);
  }
  writeFileSync(path.join(OUT, ".gitattributes"), "# คัดไบต์ตรงจาก Codex (tools/sync-visual-youngleaf.mjs): ห้ามแปลงท้ายบรรทัด\n*.mjs -text\n");
  writeFileSync(path.join(root, "packages/client/public/art/youngleaf/.gitattributes"), "*.png binary\n");
  writeFileSync(path.join(OUT, "icons.mjs"), iconsModule);
  const record = {
    set: "youngleaf-play-test",
    tool: "tools/sync-visual-youngleaf.mjs",
    use: "ตัววาดมอนทุ่งใบอ่อน ท่าสตัน โล่แตก และไอคอนดรอปในเกม ห้ามแก้มือ คัดซ้ำด้วยเครื่องมือนี้เท่านั้น · ไฟล์ .mjs = บรรทัดหัว 1 บรรทัด + ไบต์ต้นฉบับ",
    note: "owner-requested play-test, manifest status unchanged · ภาพมอนและท่าสตันยังเป็นข้อเสนอของ Codex (ดู monsters[].approval) · ไอคอนอนุมัติแล้ว",
    source: { repo: "Blackwell-cc/MMORPG", commit: PINNED, path: "previews/ และ art/final/" },
    monsters,
    iconSets: sets,
    rollback: "ลบ codex/youngleaf/ public/art/youngleaf/ แล้วถอดจุดเรียกใน art/world และ art/ui/item-art.ts",
    modules: files.map((f) => ({ path: f.rel, source: f.src, bytes: f.pinned.length, sha256: sha256(f.pinned) })),
    images: [
      { source: ATLAS.src, served: ATLAS.out.replace("packages/client/public/", ""), bytes: atlas.length, sha256: sha256(atlas) },
      ...icons.map((i) => ({ source: i.src, served: i.out.replace("packages/client/public/", ""), label: i.label, bytes: i.pinned.length, sha256: sha256(i.pinned), content: i.content })),
    ],
  };
  writeFileSync(path.join(OUT, "SOURCE.json"), JSON.stringify(record, null, 2) + "\n");
  console.log(`คัด ${files.length} โมดูล แผ่นภาพ และไอคอน ${icons.length} ชิ้นจาก ${PINNED.slice(0, 7)} ไปที่ ${OUT}`);
}
