// ข้อความภาษาไทยทั้งหมดที่ขึ้นบนจอ รวมไว้ที่เดียวเพื่อแก้คำได้ง่าย
import type { PickupFailReason } from "@upclass/shared";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";

/** transferring = ได้ตั๋วย้ายแมพแล้ว กำลังออกห้องเดิมไปเข้าห้องของแมพใหม่ */
export type LinkStatus = "connecting" | "connected" | "reconnecting" | "offline" | "transferring" | "moved" | "stopped";

export const TH = {
  status: {
    connecting: "กำลังเชื่อมต่อ...",
    connected: "เชื่อมต่อแล้ว",
    reconnecting: "กำลังเชื่อมต่อใหม่...",
    offline: "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กำลังลองใหม่...",
    transferring: "กำลังเดินทาง...",
    /** ถูกปิดด้วย CLOSE_CODE_MOVED: ตัวละครไปเล่นที่หน้าอื่นแล้ว หน้านี้ไม่ต่อใหม่เอง */
    moved: "ตัวละครของคุณย้ายไปเล่นที่หน้าอื่นแล้ว",
    movedHint: "หน้านี้จะไม่เชื่อมต่อเอง รีเฟรชหน้าถ้าต้องการเล่นที่หน้านี้",
    /** หยุดเชื่อมต่อเองแล้ว (ไม่ลองใหม่) เหตุผลอยู่ในบรรทัดรอง */
    stopped: "หยุดเชื่อมต่อแล้ว",
    /** เซิร์ฟเวอร์ส่งให้ไปห้องอื่น (JOIN_REDIRECT_CODE) เกินจำนวนที่ตามได้: หยุด ไม่วนลองใหม่ */
    redirectFailed: "พาไปแมพล่าสุดของตัวละครไม่สำเร็จ รีเฟรชหน้าเพื่อลองใหม่",
    rejoining: "กำลังเข้าเกมใหม่...",
    offlineHint: "เปิดเซิร์ฟเวอร์ด้วยคำสั่ง npm run dev",
    backOnline: "กลับมาเชื่อมต่อแล้ว",
    alreadyPlaying: "ตัวละครนี้เล่นอยู่ในแท็บหรือเครื่องอื่น",
    alreadyPlayingHint: "ปิดหน้านั้นก่อน แล้วหน้านี้จะเข้าเกมให้เอง",
  } satisfies Record<LinkStatus, string> & Record<string, string>,
  help: "WASD หรือคลิกขวา เดิน · Shift พุ่ง · คลิกซ้ายตี (กดค้างได้) · Q สกิล · F เก็บของ · M แผนที่",
  /** ในเมืองไม่มีการต่อสู้ */
  helpTown: "WASD หรือคลิกขวา เดิน · E หรือคลิก คุยกับ NPC / เปิดกระดาน · M แผนที่",
  /** (ลูกทีม ง 13 ธ.ค.) พุ่ง (Shift) */
  dash: {
    /** เซิร์ฟเวอร์ที่ต่ออยู่ยังไม่มีระบบพุ่ง (ยังไม่ได้รวมงานของลูกทีม ก) */
    unsupported: "เซิร์ฟเวอร์นี้ยังพุ่งไม่ได้",
    /** มอนตีโดนตอนกำลังพุ่ง (ช่วงหลบ) เซิร์ฟเวอร์ไม่หักเลือด */
    dodged: "หลบได้!",
  },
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
    /** v71: หัวกรอบแผนที่ใหญ่ (ชื่อแมพอยู่ถัดไป) */
    heading: "แผนที่",
  },
  /** ชื่อแมพที่แสดงบนมินิแมป แผนที่ใหญ่ และจอเปลี่ยนแมพ (ชื่อจากงานของ Codex ยังไม่ใช่ชื่อที่เจ้าของล็อก) */
  mapNames: {
    "meadow-01": "ทุ่งใบอ่อน",
    "town-01": "หมู่บ้านนักผจญภัย",
  } as Readonly<Record<string, string>>,
  /** เมือง: คุยกับ NPC กระดานภารกิจ ตัวติดตามภารกิจ */
  town: {
    talkKey: "E",
    talkHint: "คุย",
    boardHint: "เปิด",
    tooFar: "อยู่ไกลเกินไป เดินเข้าไปใกล้อีกนิด",
    nothingNear: "ไม่มีใครให้คุยใกล้ ๆ",
    next: "ต่อไป",
    close: "ปิด",
    closeHint: "E ต่อไป · Esc ปิด",
    boardTitle: "กระดานภารกิจ",
    boardEmpty: "ยังไม่มีภารกิจบนกระดาน",
    boardNote: "ภารกิจใหม่จะติดประกาศที่นี่",
    boardCloseHint: "Esc ปิด",
    /** v71: ท้ายกล่องบทพูด (ชิป E วางด้วยโค้ดหน้าข้อความ) */
    dialogHintNext: "ต่อไป　·　Esc ปิด",
    dialogHintLast: "หรือ Esc ปิด",
    /** v71: หัวรายการบนกระดาน */
    guildName: "กิลด์นักผจญภัย",
    escClose: "Esc ปิด",
    /** v71: เปิดรายการจากตัวติดตาม (อ่านอย่างเดียว) */
    boardNoteTracker: "รับและส่งภารกิจที่กระดานในเมือง",
    trackerOpen: "เปิดรายการภารกิจ",
    questDone: "สำเร็จ",
    questProgress: (n: number, goal: number) => `${n} / ${goal}`,
    questComplete: (title: string) => `ภารกิจสำเร็จ: ${title}`,
  },
  /** จอเปลี่ยนแมพ */
  transfer: {
    going: (mapName: string) => `กำลังเดินทางไป ${mapName}`,
    wait: "รอสักครู่...",
    arrived: (mapName: string) => `มาถึง ${mapName}`,
    /** v71 การ์ดย้ายพื้นที่: บรรทัดบน (ชื่อแมพอยู่บรรทัดล่าง) */
    goingPhase: "กำลังเดินทางไป",
    arrivedPhase: "มาถึง",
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
  /** r8 (13 ธ.ค.): HUD ตามแบบ V34 · ปุ่มของระบบที่ยังไม่มี แชท กระเป๋า ร้านรับซื้อ ตั้งค่า */
  r8: {
    /** ปุ่มของระบบที่ยังไม่มี: กดแล้วบอกสั้น ๆ ไม่ส่งอะไรไปเซิร์ฟเวอร์ */
    locked: (name: string) => `${name} ยังไม่เปิด`,
    notOpen: "ยังไม่เปิด",
    className: "Warrior",
    jobLv: "Job Lv.",
    baseExp: "Base EXP",
    jobExp: "Job EXP",
    shortcuts: ["รางวัล", "กิจกรรม", "อันดับ", "สมุดล่า", "ตลาด", "จดหมาย"] as const,
    menu: ["กระเป๋า", "สกิล", "ภารกิจ", "แผนที่", "ปาร์ตี้", "กิลด์", "คลัง", "ตั้งค่า"] as const,
    chat: "แชท",
    chatInput: "แชทยังไม่เปิด",
    auto: "AUTO",
    dashName: "Dash",
    dashKey: "Shift",
    dashHint: "กด Shift",
    emptySlot: (n: string) => `ช่อง ${n}`,
    sweepKey: "Q",
    // แชทระบบ (บรรทัดละเหตุการณ์ที่เซิร์ฟเวอร์ยืนยัน)
    chatEntered: (mapName: string) => `เข้าสู่${mapName}`,
    chatExp: (n: number) => `ได้รับ ${n} Base EXP`,
    chatLevel: (level: number) => `เลเวลอัปเป็น Lv. ${level}`,
    chatPicked: (name: string, qty: number) => `${name} ×${qty}`,
    /** ท่ามอนโดนตอนช่วงหลบของ Dash (HitEvent.dodged ของทีม ก): ลอยเหนือตัวแทนเลขดาเมจ */
    dodged: "หลบ",
    chatDodged: "หลบการโจมตีด้วย Dash",
    chatQuest: (title: string, progress: number, goal: number) => `${title} ${progress} / ${goal}`,
    chatQuestDone: (title: string) => `${title} สำเร็จ`,
    chatSold: (name: string, qty: number, coins: string) => `${name} ×${qty} ได้ ${coins} เหรียญ`,
    // หน้าต่าง
    escClose: "Esc ปิด",
    bagTitle: "กระเป๋า",
    owned: (n: string) => `มี ${n} ชิ้น`,
    shopTitle: "ร้านรับซื้อ",
    shopHint: "ขายของที่เก็บได้ รับเป็นเหรียญ",
    priceEach: (p: string) => `ชิ้นละ ${p} เหรียญ`,
    notBuying: "ร้านไม่รับ",
    noOffers: "ร้านยังไม่ได้บอกราคา",
    sellOne: "ขาย 1",
    sellAll: "ขายทั้งหมด",
    selling: "กำลังขาย…",
    sold: (name: string, qty: number, coins: string) => `ขาย ${name} ×${qty} ได้ ${coins} เหรียญ`,
    sellFail: "ขายไม่สำเร็จ",
    /** เหตุที่ขายไม่สำเร็จ (SellFailReason ของลูกทีม ข) */
    sellReasons: {
      "too-far": "อยู่ไกลร้านเกินไป เดินเข้าไปใกล้อีกนิด",
      "not-shop": "ร้านนี้ไม่รับซื้อของ",
      "not-sellable": "ร้านไม่รับซื้อของชิ้นนี้",
      "not-enough": "ของในกระเป๋าไม่พอ",
      "bad-qty": "จำนวนที่ขายไม่ถูกต้อง",
    } as Record<string, string>,
    settingsTitle: "ตั้งค่า",
    hudSize: "ขนาด HUD",
    reset: "คืนค่า",
    savedHere: "บันทึกในเครื่องนี้",
  },
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) แท็บซื้อและปุ่มใช้ยา · ราคา ฟื้น คูลดาวน์ เป็นค่าทดลอง ยังไม่อนุมัติ */
  potion: {
    tabSell: "ขาย",
    tabBuy: "ซื้อ",
    buyHint: "ยาฟื้นพลัง · ราคาทดลอง ยังไม่อนุมัติ",
    noStock: "ร้านนี้ยังไม่มีของขาย",
    buyQty: (n: number) => `ซื้อ ${n}`,
    buying: "กำลังซื้อ…",
    bought: (name: string, qty: number, coins: string) => `ซื้อ ${name} ×${qty} จ่าย ${coins} เหรียญ`,
    chatBought: (name: string, qty: number, coins: string) => `ซื้อ ${name} ×${qty} จ่าย ${coins} เหรียญ`,
    buyFail: "ซื้อไม่สำเร็จ",
    buyReasons: {
      "too-far": "อยู่ไกลร้านเกินไป เดินเข้าไปใกล้อีกนิด",
      "not-shop": "ร้านนี้ไม่ขายของ",
      "not-for-sale": "ร้านไม่ขายของชิ้นนี้",
      "bad-qty": "จำนวนที่ซื้อไม่ถูกต้อง",
      "not-enough-coins": "เหรียญไม่พอ",
      "bag-full": "กระเป๋าเต็ม",
    } as Record<string, string>,
    used: (heal: number) => `ใช้ยาฟื้นพลัง +${heal} HP`,
    chatUsed: (name: string, heal: number) => `ใช้${name} ฟื้น ${heal} HP`,
    useFail: "ใช้ยาไม่สำเร็จ",
    useReasons: {
      dead: "หมดแรงอยู่ ใช้ยาไม่ได้",
      "full-hp": "HP เต็มแล้ว",
      cooldown: "ยายังไม่พร้อม รอคูลดาวน์",
      "none-left": "ไม่มียาฟื้นพลังในกระเป๋า",
      "not-usable": "ของชิ้นนี้ใช้ไม่ได้",
      "not-here": "ใช้ยาได้ในทุ่งเท่านั้น",
    } as Record<string, string>,
  },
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
  "no-combat": "ในเมืองต่อสู้ไม่ได้",
  "not-interactive": "คนนี้ยังไม่มีเรื่องจะคุย",
  "unknown-target": "ไม่พบคนที่จะคุยด้วย",
  "bad-request": "คำขอไม่ถูกต้อง",
  transferring: "กำลังเดินทางไปแมพอื่น",
  "dash-cooldown": "ยังพุ่งไม่ได้ รอคูลดาวน์",
  "dash-busy": "ตอนนี้พุ่งไม่ได้",
  "dash-bad-direction": "ทิศพุ่งไม่ถูกต้อง",
};

/**
 * เหตุผลที่ไม่ต้องแจ้งผู้เล่นเป็นข้อผิดพลาด: transferring = ถือตั๋วย้ายแมพอยู่ (จอเปลี่ยนแมพบอกแล้ว)
 * dash-cooldown = ช่องพุ่งบน HUD บอกคูลดาวน์อยู่แล้ว (ฝั่งเกมไม่ส่งตอนติดคูลดาวน์ ถ้าเกิดคือนาฬิกาคลาดเล็กน้อย)
 */
export const QUIET_REJECTS: ReadonlySet<string> = new Set(["transferring", "dash-cooldown"]);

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
