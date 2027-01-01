// (G1.46 แชมป์ 1 ม.ค. 2027) ชื่อที่แก้นิดเดียวจากชื่อที่เพิ่งถูกปฏิเสธ ("ไอ้xวย" → เติมหรือเปลี่ยน 1 ตัว)
// ใช้กับบัญชีที่เพิ่งโดนปฏิเสธเท่านั้น (naming/name-memory.ts) ไม่ได้ห้ามทั้งเกม จึงยอมเข้มกว่ารายการคำได้
// คำธรรมดาที่ห่างจากคำหยาบสั้น ๆ แค่ตัวเดียว ("หมี" "สวย") ไม่นับ: คนพิมพ์ผิดแล้วแก้ให้ถูกต้องตั้งชื่อได้
import { badCores, comparable, unfitName, type Taught } from "./bad-names.ts";

const COMMON = new RegExp(
  `หมี หนี หรี่ หวี ผี ดี สี มี ปี ที พี่ ชี ตี นี สวย รวย ช่วย ด้วย กล้วย ป่วย ม้วย ถ้วย ห้วย คุย เคย คอย ค่อย ควัน ความ ควร ควบ สุด สอด สวด สด รัด จัด มัด วัด สาว เสือ มึน มิ่ง เย็น เด็ด เป็ด เจ็ด เพ็ด`
    .split(/\s+/u)
    .sort((a, b) => b.length - a.length)
    .join("|"),
  "gu",
);
const size = (text: string) => [...text].length;

/** จำนวนตัวที่ต้องเติม ลบ หรือเปลี่ยน */
export function editDistance(a: string, b: string): number {
  const x = [...a], y = [...b];
  let row = y.map((_, i) => i + 1);
  x.forEach((ch, i) => {
    let corner = i, left = i + 1;
    row = y.map((other, j) => {
      const here = Math.min(row[j]! + 1, left + 1, corner + (ch === other ? 0 : 1));
      corner = row[j]!;
      return (left = here);
    });
  });
  return y.length ? row.at(-1)! : x.length;
}
/** คำยาวแก้ได้มากกว่าโดยยังอ่านเป็นคำเดิม */
const limitOf = (core: string) => (size(core) >= 9 ? 2 : 1);

/** มีช่วงในข้อความที่แก้จากแกนคำ 1–2 ตัว · คำสั้นต้องขึ้นต้นและลงท้ายเหมือนเดิม และไม่นับการลบตัว (ไม่งั้นโดนคำดีมาก) */
function closeInside(core: string, text: string): boolean {
  const c = [...core], t = [...text], limit = limitOf(core), short = c.length <= 6;
  if (c.length < 3) return false;
  const thaiShort = c.length <= 4 && !/^[a-z]/u.test(core);
  for (let n = short ? c.length : c.length - limit; n <= c.length + limit; n++)
    for (let at = 0; at + n <= t.length; at++) {
      const piece = t.slice(at, at + n);
      if (short && (piece[0] !== c[0] || piece.at(-1) !== c.at(-1))) continue;
      const d = editDistance(core, piece.join(""));
      if (d === 0 || d > limit) continue;
      // คำไทยสั้น: เปลี่ยนเป็นตัวไทยอื่นมักเป็นคำใหม่จริง ๆ นับเฉพาะเติมตัว หรือแทนด้วยตัวที่ไม่ใช่ไทย
      if (thaiShort && n === c.length && piece.every((ch) => /\p{Script=Thai}/u.test(ch))) continue;
      return true;
    }
  return false;
}

/** name ต่างจากชื่อที่ถูกปฏิเสธ (refused) แค่ 1–2 ตัวตรงแกนคำเดิม */
export function nearRefused(name: string, refused: string, taught: Taught = {}): boolean {
  const old = comparable(refused, taught), now = comparable(name, taught).replace(COMMON, " ");
  let cores = badCores(refused, taught);
  // แอบอ้างทีมงาน: แกนคือทั้งชื่อ · คำสั้น ("GM" "Dev") ใกล้กับชื่อดีมากเกินไป ไม่เรียนรู้
  if (cores.length === 0) cores = unfitName(refused, taught) && size(old) >= 5 ? [{ text: old, any: false }] : [];
  return cores.some(({ text: core, any }) => {
    if (any && now.split(" ").some((part) => closeInside(core, part))) return true;
    // ส่วนที่เหลือของชื่อคงเดิม แก้เฉพาะตรงแกน
    const at = old.indexOf(core);
    if (at < 0) return false;
    const before = old.slice(0, at), after = old.slice(at + core.length);
    if (now.length < before.length + after.length || !now.startsWith(before) || !now.endsWith(after)) return false;
    const middle = now.slice(before.length, now.length - after.length);
    if (middle === "" || middle.includes(" ")) return false;
    if (size(core) <= 6 && [...middle][0] !== [...core][0]) return false; // "Duck" เป็นคำใหม่ ไม่ใช่การเลี่ยง
    return size(core) <= 2 ? size(middle) === size(core) + 1 && editDistance(core, middle) === 1 : editDistance(core, middle) <= limitOf(core) && size(middle) >= size(core);
  });
}
