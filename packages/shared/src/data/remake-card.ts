// (G1.41 เจ้าของสั่ง 30 ธ.ค. 2026) การ์ดเปลี่ยนชื่อ ทรงผม และสีผม: ใช้ได้ 1 ครั้ง (เจ้าของเพิ่มทรงผมวันเดียวกัน)
// เลเวล ค่าสถานะ สกิล ของ เงิน และเควสไม่เปลี่ยน · เซิร์ฟเวอร์ตัดสินที่ save.remakeCharacter
import { ITEM } from "./items.ts";

/**
 * แจกตัวละครที่สร้างก่อนเวลานี้ ตัวละ 1 ใบ ครั้งเดียว
 * >>> หัวหน้าตั้งเป็นเวลาเปิดรุ่นจริงทุกครั้งก่อนเปิด <<< ตัวละครที่สร้างตั้งแต่เวลานี้ไม่ได้รับ
 */
export const REMAKE_CARD_CREATED_BEFORE = Date.parse("2026-12-30T20:40:00+07:00");

/** true = การ์ดเปลี่ยนทรงผมได้ด้วย (เพศเดิม) ทั้งหน้าจอและเซิร์ฟเวอร์ · false = เฉพาะชื่อและสีผม */
export const REMAKE_CARD_HAIRSTYLE: boolean = true;

export const REMAKE_CARD = {
  itemTypeId: ITEM.renameCard,
  /** ใบรับใน applied_rewards · รหัสเดิม = ไม่แจกซ้ำ ห้ามเปลี่ยนหลังเปิดรุ่น */
  receipt: "gift:rename-card:v1",
} as const;
