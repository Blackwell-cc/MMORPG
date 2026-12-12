// ข้อความภาษาไทยทั้งหมดที่ขึ้นบนจอ รวมไว้ที่เดียวเพื่อแก้คำได้ง่าย
import type { PickupFailReason } from "@upclass/shared";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";

export type LinkStatus = "connecting" | "connected" | "reconnecting" | "offline";

export const TH = {
  status: {
    connecting: "กำลังเชื่อมต่อ...",
    connected: "เชื่อมต่อแล้ว",
    reconnecting: "กำลังเชื่อมต่อใหม่...",
    offline: "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กำลังลองใหม่...",
    rejoining: "กำลังเข้าเกมใหม่...",
    offlineHint: "เปิดเซิร์ฟเวอร์ด้วยคำสั่ง npm run dev",
    backOnline: "กลับมาเชื่อมต่อแล้ว",
    alreadyPlaying: "ตัวละครนี้เล่นอยู่ในแท็บหรือเครื่องอื่น",
    alreadyPlayingHint: "ปิดหน้านั้นก่อน แล้วหน้านี้จะเข้าเกมให้เอง",
  } satisfies Record<LinkStatus, string> & Record<string, string>,
  help: "WASD เดิน · คลิกซ้ายตี (กดค้างได้) · Q สกิล · F เก็บของ · M แผนที่",
  helpFake: "โหมดจำลอง (ไม่ได้ต่อเซิร์ฟเวอร์) · F9 ลองหลุดการเชื่อมต่อ",
  you: "คุณ",
  disconnectedTag: "หลุด",
  bagTitle: "กระเป๋า",
  bagEmpty: "ว่าง",
  skillReady: "Q สกิล: พร้อม",
  skillWait: (sec: string) => `Q สกิล: อีก ${sec} วิ`,
  /** HUD ภาพจริง (src/art/hud) */
  hud: {
    wallet: "เงิน",
    bagMore: (n: number) => `อีก ${n} รายการ`,
    basicName: "โจมตีปกติ",
    basicKey: "คลิก",
    basicHint: "คลิกซ้าย · กดค้างเพื่อฟันต่อเนื่อง",
    skillKey: "Q",
    skillHint: "กด Q",
    /** ชื่อพื้นที่จากแผนที่ของ Codex (previews/maps/area) ใช้เมื่อฉากไม่ส่งชื่อมา */
    mapFallback: "ทุ่งใบอ่อน",
    zoomIn: "ขยายมินิแมป",
    zoomOut: "ย่อมินิแมป",
  },
  /** แผนที่ใหญ่ (ปุ่ม M) */
  worldMap: {
    title: (mapName: string) => `แผนที่ · ${mapName}`,
    closeHint: "M หรือ Esc ปิด",
    closeLabel: "ปิดแผนที่",
    notOpen: "ยังไม่เปิด",
    you: "ตัวเรา",
    others: "ผู้เล่นอื่น",
    landmark: "จุดสำคัญ",
    exit: "ทางไปแมพอื่น",
  },
  level: (level: number) => `เลเวล ${level}`,
  exp: (exp: number, next: number) => (next > 0 ? `EXP ${exp}/${next}` : `EXP ${exp}`),
  hp: (hp: number, max: number) => `HP ${Math.max(0, Math.round(hp))}/${Math.round(max)}`,
  perf: (fps: number, players: number, monsters: number, pingMs: number) =>
    `เฟรมเรต ${Math.round(fps)} · ผู้เล่น ${players} · มอน ${monsters} · หน่วง ${Math.round(pingMs)} ms`,
  expGained: (n: number) => `+${n} EXP`,
  levelUp: (level: number) => `เลเวลอัป! ตอนนี้เลเวล ${level}`,
  picked: (name: string, qty: number) => `เก็บ ${name} ×${qty} แล้ว`,
  nothingToPick: "ไม่มีของใกล้ ๆ ให้เก็บ",
  notConnected: "ยังไม่ได้เชื่อมต่อ รอสักครู่",
  requestTimeout: "เซิร์ฟเวอร์ไม่ตอบคำขอ ลองอีกครั้ง",
  pickupFail: {
    "not-found": "ของชิ้นนี้ไม่อยู่แล้ว",
    "not-yet-yours": "ยังเก็บไม่ได้ เจ้าของมีสิทธิ์เก็บก่อน 10 วินาที",
    "too-far": "อยู่ไกลเกินไป เดินเข้าไปใกล้อีกนิด",
    "bag-full": "กระเป๋าเต็ม",
  } satisfies Record<PickupFailReason, string>,
};

/** เหตุผลที่เซิร์ฟเวอร์ปฏิเสธ แปลเป็นไทย ถ้าไม่รู้จักแสดงรหัสเดิม */
const REJECT_REASONS: Record<string, string> = {
  cooldown: "ยังใช้ไม่ได้ รอคูลดาวน์",
  "too-far": "เป้าอยู่ไกลเกินไป",
  "out-of-range": "เป้าอยู่ไกลเกินไป",
  "no-target": "ไม่มีเป้าให้ตี",
  "invalid-target": "เป้านี้ตีไม่ได้",
  dead: "ตัวละครหมดแรงอยู่",
  "getting-up": "กำลังลุกขึ้น",
  busy: "กำลังทำท่าอื่นอยู่",
  "unknown-skill": "ยังไม่มีสกิลนี้",
  "rate-limited": "ส่งคำขอถี่เกินไป",
};

export function rejectText(reason: string): string {
  return REJECT_REASONS[reason] ?? `เซิร์ฟเวอร์ไม่รับคำขอ (${reason})`;
}

/** ชื่อไอเทมจากตารางไอเทมกลาง (data/items.ts) รหัสที่ยังไม่อยู่ในตารางแสดงรหัสเดิม */
export function itemName(itemTypeId: string): string {
  return ITEM_TYPES[itemTypeId]?.name ?? itemTypeId;
}

export function formatSeconds(ms: number): string {
  return (Math.ceil(ms / 100) / 10).toFixed(1);
}
