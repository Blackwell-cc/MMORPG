// (G1.49 แชมป์ 1 ม.ค. 2027) ชื่อที่เขียนครึ่งไทยครึ่งอังกฤษ: อ่านเป็นไทยล้วนก่อนตรวจ จึงไม่ต้องสอนทีละแบบ

/** คำและตัวอักษรอังกฤษตามเสียงที่คนไทยอ่าน ("Adมิน" = แอดมิน "จีM" = จีเอ็ม) */
const SOUNDS: Record<string, string> = {
  admin: "แอดมิน", add: "แอด", ad: "แอด", min: "มิน", meen: "มิน", mean: "มิน",
  gm: "จีเอ็ม", a: "แอ", g: "จี", m: "เอ็ม", ngo: "โง่", ngoo: "โง่", kwai: "ควาย",
};
const SOUND = new RegExp(Object.keys(SOUNDS).sort((a, b) => b.length - a.length).join("|"), "gu");
/** ตัวอังกฤษที่หน้าตาเหมือนตัวไทย ("หssม") */
const LOOKS: Record<string, string> = { a: "อ", l: "เ", o: "อ", s: "ร", u: "น", v: "ง", w: "พ" };
/** พยัญชนะอังกฤษแทนพยัญชนะไทย ("คwย") */
const CONSONANTS: Record<string, string> = {
  b: "บ", c: "ค", d: "ด", f: "ฟ", g: "ก", h: "ห", j: "จ", k: "ค", l: "ล", m: "ม", n: "น", p: "พ", q: "ค", r: "ร", s: "ส", t: "ท", v: "ว", w: "ว", x: "", y: "ย",
};

/** รูปไทยล้วนทุกแบบของชื่อ (รับชื่อตัวเล็กที่ตัดตัวคั่นแล้ว) · ไม่มีสองภาษาปนกัน = ไม่มี */
export function thaiReadings(text: string): string[] {
  if (!/\p{Script=Thai}/u.test(text) || !/[a-z]/u.test(text)) return [];
  const sound = text.replace(/[a-z]+/gu, (run) => (run.replace(SOUND, "") === "" ? run.replace(SOUND, (part) => SOUNDS[part]!) : run));
  // หนึ่งหรือสองตัวที่แทรกในคำไทยเท่านั้น คำอังกฤษจริงจึงไม่ถูกอ่านเป็นไทย · แบบสุดท้ายคือแทรกคั่นเฉย ๆ
  const short = (by: (ch: string) => string) => text.replace(/(?<![a-z])[a-z]{1,2}(?![a-z])/gu, (run) => [...run].map(by).join(""));
  return [...new Set([sound, short((ch) => LOOKS[ch] ?? ch), short((ch) => CONSONANTS[ch] ?? ch), short(() => "")])].filter((reading) => reading !== text);
}

/** สระเพี้ยนให้พ้นคำของทีมงาน: "จีเอม" "จิเอ็ม" = จีเอ็ม · "แอดมีน" = แอดมิน ("จีเอมมี่" ใช้ได้) */
export const soundsLikeStaff = (text: string): boolean => /จ[ิี]เอ็?ม(?!ม|[ิีัุู])|แอ[็่้๊๋]*ด+(?:ดี้)?ม[ิี]น/u.test(text);
