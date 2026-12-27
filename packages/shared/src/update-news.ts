// (G17.42 แชมป์ 27 ธ.ค. 2026 · เจ้าของสั่ง รอบ 9) ประกาศอัปเดตในเกม
// ทุกครั้งที่เปิดรุ่นใหม่: เพิ่ม 1 รายการไว้ "บนสุด" ของ UPDATE_NEWS (id ใหม่เสมอ) · เซิร์ฟเวอร์ส่งรายการบนสุดให้หน้าเกม
// ผู้เล่นเห็นครั้งเดียวต่อ id · ลืมเพิ่ม = ไม่ขึ้นรายการซ้ำของรอบก่อน
// คลังนี้เป็นสาธารณะและข้อความนี้ถึงผู้เล่นทุกคน: ห้ามใส่ลิงก์ รหัสเชิญ ชื่อคน หรือข้อมูลส่วนตัว (เทสต์ update-news.test.ts ตรวจ)

export interface UpdateNews {
  /** ไม่ซ้ำ เช่น "2026-12-27-r9" (ตัวเล็ก ตัวเลข ขีด) */
  id: string;
  /** วันที่เปิดรุ่น YYYY-MM-DD */
  date: string;
  title: string;
  /** ข้อความไทยสั้น ๆ ไม่เกิน NEWS_MAX_ITEMS ข้อ */
  items: readonly string[];
}

export const NEWS_MAX_ITEMS = 8;
export const NEWS_ITEM_MAX = 90;

/** ล่าสุดก่อน */
export const UPDATE_NEWS: readonly UpdateNews[] = [
  {
    id: "2026-12-28-r10",
    date: "2026-12-28",
    title: "เล่นบนมือถือได้ และผังสกิลใหม่ทุกอาชีพ",
    items: [
      "เล่นบนมือถือได้แล้ว: ซ้ายเดิน ขวาตีและใช้สกิล แตะ NPC เพื่อเดินไปคุย",
      "ผังสกิลใหม่ทุกอาชีพ: ทุกสกิลอัปได้ 5 หรือ 10 เลเวล และทุกเลเวลได้ผลเพิ่ม",
      "ไปสกิลถัดไปต้องอัปสกิลก่อนหน้าถึงเลเวล 5 · ท่าใหญ่ Mage อัปได้ถึงเลเวล 5",
      "ตัวละครเดิมได้แต้มสกิลคืนครบ 1 ครั้ง เปิดหน้าสกิลเพื่อลงใหม่ได้ฟรี",
      "ปรับดาเมจและคูลดาวน์ Warrior Archer Mage ให้ล่ามอนได้เร็วใกล้กัน",
      "ฟันฉับของ Novice เล็กลง เป็นสีเขียวมีใบไม้ เพื่อนเห็นเหมือนเรา",
      "ชุดผู้เฝ้าทุ่งเกสรหน้าตาใหม่ ใส่ได้ทั้งชายและหญิง",
    ],
  },
  {
    // เซิร์ฟเวอร์ส่งเฉพาะรายการบนสุด: งานสองฝั่งที่เปิดพร้อมกันจึงรวมเป็นรายการเดียว
    id: "2026-12-28-r9",
    date: "2026-12-28",
    title: "อัปเดตใหญ่จากที่ผู้เล่นช่วยลอง",
    items: [
      "มอนกระจายเต็มแมพ · Warrior Mage Archer ขึ้น Job ได้ถึง 49",
      "ฟื้นเลือดระหว่างสู้ได้ · ปรับสเตตัสใหม่ แต้มที่ลงเกินได้คืนให้ลงใหม่",
      "ลากสกิลออกจากแถบลัดได้ทุกอาชีพ · เปลี่ยนอาชีพได้คืนแต้มสกิลครบ",
      "อาวุธและชุดหายากขึ้น · ของทั่วไปตกน้อยลงแต่ขายได้แพงขึ้น",
      "AUTO เลือกตีให้หมดก่อนค่อยเก็บของได้ · ชี้อุปกรณ์เห็นกล่องเทียบ",
      "วาร์ปได้หลังสู้ 5 วินาที · สามศรไล่เงาคูลดาวน์ 2 วินาที · ขายของได้ทีละเยอะ ๆ",
      "คลิกขวาผู้เล่น: ชวนปาร์ตี้ · แลกวัตถุดิบและยาได้เมื่อทั้งคู่เลเวล 30 ขึ้นไป",
      "ประลองตรงจุดที่รับคำท้า วง 15 ม. เตรียม 5 วิ ใช้สกิลและชุดจริง ไม่เสียเงินหรือ EXP",
    ],
  },
];

/** รายการมีอะไรผิดรูปแบบ (ว่าง = ใช้ได้) · เทสต์และ beta-update check ใช้ */
export function newsProblems(list: readonly UpdateNews[] = UPDATE_NEWS): string[] {
  const out: string[] = [];
  const ids = new Set<string>();
  list.forEach((n, i) => {
    const bad = (why: string) => out.push(`${n.id || `รายการที่ ${i + 1}`}: ${why}`);
    if (!/^[a-z0-9-]{4,40}$/.test(n.id)) bad("id ต้องเป็นตัวเล็ก ตัวเลข ขีด 4–40 ตัว");
    if (ids.has(n.id)) bad("id ซ้ำ");
    ids.add(n.id);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(n.date) || Number.isNaN(Date.parse(n.date))) bad("วันที่ต้องเป็น YYYY-MM-DD");
    if (i > 0 && n.date > list[i - 1]!.date) bad("ต้องเรียงล่าสุดก่อน");
    if (n.items.length < 1 || n.items.length > NEWS_MAX_ITEMS) bad(`ต้องมี 1–${NEWS_MAX_ITEMS} ข้อ`);
    for (const text of [n.title, ...n.items]) {
      if (!text.trim() || [...text].length > NEWS_ITEM_MAX) bad(`ข้อความต้องไม่ว่างและไม่เกิน ${NEWS_ITEM_MAX} ตัวอักษร: ${text.slice(0, 20)}`);
      if (!/[ก-๙]/.test(text)) bad(`ต้องเป็นภาษาไทย: ${text.slice(0, 20)}`);
      if (/:\/\/|www\.|\.(com|net|org|io|co|dev|app)\b|@|UPC-/i.test(text)) bad(`ห้ามมีลิงก์ อีเมล หรือรหัสเชิญ: ${text.slice(0, 20)}`);
    }
  });
  return out;
}

/** ประกาศล่วงหน้าว่าเกมจะปิดอัปเดต · เวลาที่เหลือ ไม่ใช่เวลานาฬิกา (นาฬิกาเครื่องผู้เล่นไม่ตรงก็ไม่เป็นไร) */
export interface UpdateClosing {
  id: string;
  leftMs: number;
}

/**
 * S2C.updateNotice · ส่งเฉพาะหน้าที่บอก pageBuild ตอนเข้าห้อง (หน้ารุ่นก่อนหน้านี้ไม่มีตัวรับ ได้เป็นบรรทัดแชตแทน)
 * ทุกครั้งบอก closing ทั้งหมดที่เป็นอยู่: ไม่มีช่อง = ไม่มีประกาศปิด (ยกเลิกแล้ว)
 */
export interface UpdateNoticeEvent {
  /** รุ่นสั้นเดียวกับ /health (แสดงให้ผู้เล่นเห็น) */
  version: string;
  /** รุ่นของหน้าเกมที่จะได้เมื่อรีเฟรชตอนนี้ · ไม่มี = เซิร์ฟเวอร์ไม่รู้ (โหมดพัฒนา): ห้ามขึ้นแผงรีเฟรช */
  build?: string;
  /** รายการล่าสุด · มีเฉพาะตอนเข้าห้องและต่อใหม่ */
  news?: UpdateNews;
  closing?: UpdateClosing;
}

/** ชื่อ <meta> ที่บอกรุ่นในหน้าเกมที่ build แล้ว (tools/beta-client-build.mjs stampPages เขียน) */
export const PAGE_BUILD_META = "upclass-build";

/** เกมปิดราวกี่นาทีตอนอัปเดต */
export const CLOSED_ABOUT_MIN = 1;

export function closingText(minutes: number): string {
  return `อีก ${minutes} นาทีเกมจะปิดอัปเดตราว ${CLOSED_ABOUT_MIN} นาที · เสร็จแล้วรีเฟรชหน้าเว็บเข้าเล่นต่อได้เลย`;
}

export const OLD_PAGE_TEXT = "เกมอัปเดตแล้ว · รีเฟรชหน้าเว็บเพื่อเล่นเวอร์ชันใหม่";

/**
 * แชตที่ต้องบอกตอนนี้ (กี่นาที) หรือ undefined · said = นาทีที่บอกไปล่าสุดของประกาศนี้ (undefined = ยังไม่เคยบอก)
 * บอกตอนรู้ครั้งแรก แล้วที่ 5 และ 1 นาที · ข้ามหลายจุดพร้อมกัน (แท็บหลับ) = บอกจุดล่าสุดจุดเดียว
 */
export function closingDue(said: number | undefined, leftMs: number): number | undefined {
  if (leftMs <= 0) return undefined;
  if (said === undefined) return Math.max(1, Math.round(leftMs / 60_000));
  return [1, 5].find((m) => m < said && leftMs <= m * 60_000);
}
