// คัดภาพลานกิลด์ หมู่บ้านนักผจญภัย v68 ของ Codex เข้าเกม โดยไม่ merge ข้ามสาขา (หัวหน้า · 12 ธันวาคม 2026)
// ที่มา: previews/main-town/village/scale/ บนสาขา codex/village-handoff-v68 (ตาม coord/visual-handoff-v68.md)
// - square.png    พื้นลานกิลด์ 1672 × 941 วาดเต็มโลก 1920 × 1080 (อาคาร รั้ว กระดาน อยู่ในภาพแล้ว)
// - cast.png      NPC 8 แบบ ตาราง 4 × 2 ช่องละ 384 × 512
// - reference.json ขอบตัดของแต่ละ NPC จุดเท้า และตำแหน่งในภาพอ้างอิง (Codex ระบุว่าใช้ตรวจภาพ ขนาดยังเป็นค่าทดลอง)
//   → packages/client/public/art/v68/ คัดไฟล์ตรงตัว ไม่แก้ภาพ
// ขอบชนลากด้วยมือใน packages/shared/src/data/town-01.ts (ภาพเป็นชั้นเดียว ไม่มีข้อมูลขอบชนจาก Codex)
//
// ใช้: node tools/sync-village-v68.mjs            (ใช้ commit ที่ปักไว้ด้านล่าง)
//      node tools/sync-village-v68.mjs <commit>   (เมื่อ Codex ส่งรุ่นใหม่ ต้องลากขอบชนและเทสต์ซ้ำ)
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const COMMIT = process.argv[2] ?? "bf304f10952b4b198b31556c39d47432b9974c5b";
const SRC = "previews/main-town/village/scale/";
const FILES = ["square.png", "cast.png", "reference.json"];
const root = fileURLToPath(new URL("..", import.meta.url));
const OUT = `${root}packages/client/public/art/v68/`;

const git = (args, encoding) => execFileSync("git", args, { cwd: root, encoding, maxBuffer: 1 << 26 });
const full = git(["rev-parse", COMMIT], "utf8").trim();

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
let bytes = 0;
for (const f of FILES) {
  const b = git(["show", `${full}:${SRC}${f}`]);
  writeFileSync(OUT + f, b);
  bytes += b.length;
}
const mb = (bytes / 1048576).toFixed(1);
writeFileSync(
  OUT + "SOURCE.txt",
  `คัดจาก Codex ${SRC} ที่ commit ${full}\nด้วย tools/sync-village-v68.mjs · ${FILES.length} ไฟล์ · ${mb} MB\nดูที่มาและสิทธิ์ภาพใน coord/visual-handoff-v68.md บนสาขา codex/village-handoff-v68\n`,
);
console.log(`ภาพลานกิลด์: ${FILES.length} ไฟล์ ${mb} MB → packages/client/public/art/v68/`);
