// ข้อความภาษาไทยทั้งหมดที่ขึ้นบนจอ รวมไว้ที่เดียวเพื่อแก้คำได้ง่าย
import type { BuybackFailReason, LockFailReason, PickupFailReason, SellCartFailReason } from "@upclass/shared";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { NOVICE } from "@upclass/shared/data/novice.ts";
import { handWords } from "./touch-mode.ts";
import { noviceStatCost } from "@upclass/shared/rules/novice.ts";

/** (G4.35) ค่าที่ราคาแต้มขึ้นสองขั้นแรก (10 และ 20) คิดจากกฎจริง ข้อความจึงตรงกับราคาเสมอ */
const COST_STEPS = [1, 2].map((n) => n * NOVICE.statCostStep);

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
    offlineHint: "เซิร์ฟเวอร์ยังไม่พร้อม กำลังลองใหม่ให้เอง",
    backOnline: "กลับมาเชื่อมต่อแล้ว",
    alreadyPlaying: "ตัวละครนี้เล่นอยู่ในแท็บหรือเครื่องอื่น",
    alreadyPlayingHint: "ปิดหน้านั้นก่อน แล้วหน้านี้จะเข้าเกมให้เอง",
    /** (ลูกทีม ก รอบ 19) เข้าห้องค้างเกินเวลา กำลังลองใหม่เอง */
    retryingJoin: "กำลังลองเชื่อมต่อใหม่…",
    /** เข้าห้องหมดเวลาติดกันหลายครั้ง: หยุดลองเอง ขึ้นปุ่มลองอีกครั้ง */
    joinFailed: "เชื่อมต่อไม่สำเร็จ",
    joinFailedHint: "เซิร์ฟเวอร์ไม่ตอบ กดลองอีกครั้ง หรือรีเฟรชหน้า",
    retry: "ลองอีกครั้ง",
  } satisfies Record<LinkStatus, string> & Record<string, string>,
  // (G2.15) Z เปิด/ปิด AUTO · ไม่มี Q แล้ว (G2.12) · (ตรวจจอ 1366×768) ต้องกว้างไม่เกินช่องระหว่างกล่องแชตกับปุ่มเมนู ~690 px
  help: "WASD/คลิกขวา เดิน · Shift พุ่ง · คลิกซ้ายตี (กดค้างได้) · 1–0 สกิลและยา · Z AUTO · เดินทับเก็บของ · M แผนที่",
  /** ในเมืองไม่มีการต่อสู้ */
  helpTown: "WASD หรือคลิกขวา เดิน · E คุยหรือทำเควสต่อ · คลิก NPC เพื่อคุย · M แผนที่",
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
  skillReady: "สกิลช่อง 1: พร้อม",
  skillWait: (sec: string) => `สกิลช่อง 1: อีก ${sec} วิ`,
  /** HUD ภาพจริง (src/art/hud) */
  hud: {
    wallet: "เงิน",
    bagMore: (n: number) => `อีก ${n} รายการ`,
    basicName: "โจมตีปกติ",
    basicKey: "คลิก",
    basicHint: "คลิกซ้าย · กดค้างเพื่อฟันต่อเนื่อง",
    skillKey: "1",
    skillHint: "กด 1",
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
    "hollowwood-01": "ป่าโพรงไม้",
    "forest-stairs-01": "บันไดป่า",
    "windmill-bluff-01": "กังหันกลางผา",
    "moon-mirror-01": "แอ่งจันทร์สะท้อน",
    "frostglass-basin-01": "แอ่งเกลือเหมันต์",
    "embercliff-flats-01": "ลานผาอัคนี",
    "shadowveil-pavilion-01": "ศาลาม่านเงา",
    "winterstorm-pass-01": "ช่องผาพายุเหมันต์",
    "dawnsteam-gorge-01": "หุบผาธารอรุณ",
    "cloudwing-ridge-01": "สันเขาวิหคเมฆา",
    "jadecrag-valley-01": "หุบเขาศิลาหยก",
    "whitecrown-glacier-01": "ธารน้ำแข็งมงกุฎขาว",
    "spirit-wreck-01": "สุสานเรือวิญญาณ",
    "ironwhorl-quarry-01": "เหมืองเกลียวเหล็ก",
    "thunder-plateau-01": "ที่ราบอัสนีบาต",
    "wind-rise-01": "เนินรวงลม",
    "pollen-bells-01": "ทุ่งกระดิ่งเกสร",
    "wildwood-01": "ป่าพฤกษาบรรพกาล",
    "sun-ruins-01": "ซากนครสุริยศิลา",
    "plum-ridge-01": "เนินเหมยชายสน",
    "bell-pines-01": "หุบสนระฆังเก่า",
    "crystal-cavern-01": "ถ้ำผลึก",
    "amber-root-01": "ป่ารากอำพัน",
    "caravan-camp-01": "ค่ายกระโจม",
    "watchtower-01": "หอคอย",
    "town-01": "หมู่บ้านนักผจญภัย",
  } as Readonly<Record<string, string>>,
  /** เมือง: คุยกับ NPC กระดานภารกิจ ตัวติดตามภารกิจ */
  /** (G1.41) การ์ดเปลี่ยนชื่อและสีผม */
  remake: {
    name: "ใช้การ์ดเปลี่ยนชื่อ",
    waiting: "กระเป๋าเต็ม การ์ดเปลี่ยนชื่อและทรงผมรออยู่ เหลือที่ว่าง 1 ช่องแล้วเปลี่ยนแมพหรือเข้าเกมใหม่จะได้รับ",
  },
  town: {
    talkKey: "E",
    talkHint: "คุย",
    boardHint: "เปิด",
    tooFar: "อยู่ไกลเกินไป เดินเข้าไปใกล้อีกนิด",
    nothingNear: "ไม่มีใครให้คุยใกล้ ๆ",
    next: "ต่อไป",
    close: "ปิด",
    boardTitle: "กระดานภารกิจ",
    boardEmpty: "ยังไม่มีภารกิจบนกระดาน",
    boardNote: "ภารกิจใหม่จะติดประกาศที่นี่",
    boardMine: "ภารกิจของฉัน",
    boardGuild: "เควสกิลด์",
    boardGuildNote: "รับแล้วทั้งกิลด์ช่วยกันนับ · ทำต่อได้จนเสร็จ",
    boardCloseHint: "Esc ปิด",
    /** v71: หัวรายการบนกระดาน */
    guildName: "กิลด์นักผจญภัย",
    escClose: "Esc ปิด",
    /** v71: เปิดรายการจากตัวติดตาม (อ่านอย่างเดียว) */
    boardNoteTracker: "รับและส่งภารกิจที่กระดานในเมือง",
    trackerOpen: "เปิดรายการภารกิจ",
    questDone: "สำเร็จ",
    /** (G15.41) ป้ายเควสใหม่บนกรอบเควสขวา */
    questNew: "NEW",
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
  perf: (players: number, fps: number, pingMs: number, played?: number) =>
    played === undefined
      ? `ผู้เล่นออนไลน์ ${players} · เฟรมเรต ${Math.round(fps)} · หน่วง ${Math.round(pingMs)} ms`
      : players < 10 && played > players // (G15.97 เจ้าของสั่ง 3 ม.ค. 2027) ช่วงคนน้อยให้เห็นยอดจริงของทั้งวันแทนเลขเล็ก
      ? `เล่นใน 24 ชม. ${played} คน · เฟรมเรต ${Math.round(fps)} · หน่วง ${Math.round(pingMs)} ms`
      : `ผู้เล่นออนไลน์ ${players} · เล่นใน 24 ชม. ${played} · เฟรมเรต ${Math.round(fps)} · หน่วง ${Math.round(pingMs)} ms`,
  /** pct = มอนเลเวลต่ำกว่าเรามาก ได้ EXP ไม่เต็ม (G4.27) */
  expGained: (n: number, pct?: number) => pct ? `+${n} EXP (มอนเลเวลต่ำ ได้ ${pct}%)` : `+${n} EXP`,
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
    shortcuts: ["รางวัล", "กิจกรรม", "อันดับ", "สมุดล่า", "ตลาด", "จดหมาย", "บันทึกอัปเดต", "Discord"] as const,
    menu: ["กระเป๋า", "สกิล", "ภารกิจ", "แผนที่", "ปาร์ตี้", "กิลด์", "คลัง", "ตั้งค่า", "เพื่อน"] as const,
    chat: "แชท",
    chatInput: "แชทยังไม่เปิด",
    auto: "AUTO",
    dashName: "Dash",
    dashKey: "Shift",
    dashHint: "กด Shift",
    emptySlot: (n: string) => `ช่อง ${n}`,
    // แชทระบบ (บรรทัดละเหตุการณ์ที่เซิร์ฟเวอร์ยืนยัน)
    /** (G12.37) กด E ตอน AUTO ล่าอยู่: ไม่หยุด AUTO */
    autoKeepsE: "AUTO กำลังล่าอยู่ · จะไปทำเควสให้กดนำทางในกล่องเควส",
    chatEntered: (mapName: string) => `เข้าสู่${mapName}`,
    // (G15.39) EXP บอกในแชตบรรทัดเดียว (ไม่ขึ้นกลางจอแล้ว) · Job EXP 0 (เลเวลอาชีพเต็ม) ไม่บอก
    chatExp: (n: number, pct?: number, job?: number, above?: boolean) =>
      `ได้รับ ${n} Base EXP${job ? ` · ${job} Job EXP` : ""}${pct ? ` (มอนเลเวล${above ? "สูง" : "ต่ำ"}กว่าเรา ได้ ${pct}%)` : ""}`,
    /** (G4.45) เลเวลห่างจนได้ 0: บอกเหตุผลแทนเลข EXP */
    chatNoReward: "มอนเลเวลต่ำกว่าเรามาก ไม่ได้ EXP · ของยังดรอปได้แต่ยากขึ้น",
    /** (G4.45) บนแถบ HP ของกรอบมอน แสดงเฉพาะเมื่อได้ไม่เต็ม */
    gapExp: (pct: number) => `EXP ${pct}%`,
    gapDrop: (pct: number) => ` · ของ ${pct}%`,
    chatLevel: (level: number) => `เลเวลอัปเป็น Lv. ${level}`,
    chatPicked: (name: string, qty: number) => `${name} ×${qty}`,
    /** ท่ามอนโดนตอนช่วงหลบของ Dash (HitEvent.dodged ของทีม ก): ลอยเหนือตัวแทนเลขดาเมจ */
    dodged: "หลบ",
    chatDodged: "หลบการโจมตีได้", // (G4.28) ใช้ทั้งหลบด้วยพุ่งและหลบจาก AGI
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
  /** (ลูกทีม ค รอบ 11) ร้านค้า D2 และกระเป๋าแบบ D2 · ข้อความหน้าจอตามภาพที่เจ้าของอนุมัติ (coord/screens-v86) */
  d2: {
    shopTitle: "ร้านค้าหมู่บ้าน",
    bagTitle: "กระเป๋าของฉัน",
    move: "ลากเพื่อย้ายหน้าต่าง",
    close: "ปิด",
    bagSearch: "ค้นหาในกระเป๋า",
    allCategories: "ทุกหมวด",
    lockMode: "ล็อกไอเทม",
    lockModeOn: "เลือกช่องที่จะล็อก",
    lockTownOnly: "ล็อกได้ในเมืองเท่านั้น",
    lockPending: "กำลังล็อก…",
    lockedTag: "ล็อกไว้",
    tabs: { buy: "ซื้อ", sell: "ขาย", buyback: "ซื้อคืน" } as Record<string, string>,
    categories: { all: "ทั้งหมด", use: "ของใช้", weapon: "อาวุธ", gear: "อุปกรณ์", material: "วัตถุดิบ" } as Record<string, string>,
    section: { buy: "สินค้าในร้าน", sell: "สินค้าที่ร้านรับซื้อ", buyback: "สินค้าที่ขายไป" } as Record<string, string>,
    buyHint: "เลือกสินค้าเข้าตะกร้า",
    buybackCount: (n: number) => `ซื้อคืนได้ ${n} รายการ`,
    auto: "เลือกอัตโนมัติ",
    autoSettings: "ตั้งค่าเลือกอัตโนมัติ",
    autoTitle: "เงื่อนไขเลือกขายอัตโนมัติ",
    autoKeep: "เก็บไว้ชนิดละ",
    autoKeepUnit: "ชิ้น",
    autoNoteLocked: "ข้ามของที่ล็อกไว้เสมอ",
    autoNoteSaved: "บันทึกในเครื่องนี้",
    autoNoteAccount: "บันทึกไว้ในบัญชีของคุณ",
    autoNone: "ไม่มีของที่ตรงเงื่อนไข",
    search: "ค้นหาไอเทม...",
    sort: { shop: "ลำดับในร้าน", recent: "ขายล่าสุด", price: "ราคาสูงสุด", qty: "จำนวนมากสุด", name: "ชื่อ ก–ฮ" } as Record<string, string>,
    cart: "ตะกร้า",
    cartCount: (lines: number, items: number) => `${lines} รายการ · ${items} ชิ้น`,
    min: "ต่ำสุด",
    max: "สูงสุด",
    less: "ลดจำนวน",
    more: "เพิ่มจำนวน",
    qty: "จำนวน",
    removeLine: "เอาออกจากตะกร้า",
    clear: "ล้าง",
    total: { buy: "ยอดซื้อ", sell: "ยอดขาย", buyback: "ยอดซื้อคืน" } as Record<string, string>,
    wallet: "เงินที่มี",
    after: { buy: "เงินหลังซื้อ", sell: "เงินหลังขาย", buyback: "เงินหลังซื้อคืน" } as Record<string, string>,
    confirm: { buy: "ยืนยันซื้อ", sell: "ยืนยันขาย", buyback: "ยืนยันซื้อคืน" } as Record<string, string>,
    sending: "กำลังส่ง…",
    note: { buy: "ปรับจำนวนได้ก่อนยืนยันซื้อ", sell: "ของที่ล็อกไว้จะไม่ถูกเลือกขาย", buyback: "ซื้อคืนได้ไม่เกินจำนวนที่ขายไป" } as Record<string, string>,
    notEnough: "ยอดไม่พอ",
    oneLineOnly: "ร้านนี้ขายได้ครั้งละ 1 รายการ",
    buyEmpty: "ร้านนี้ยังไม่มีสินค้าขาย",
    sellEmpty: "ไม่มีของที่ร้านรับซื้อในกระเป๋า",
    buybackEmpty: "ยังไม่มีของที่ขายไป",
    buybackOff: "ร้านนี้ยังซื้อคืนไม่ได้",
    noMatch: "ไม่พบไอเทมที่ค้นหา",
    cartEmpty: "ยังไม่มีของในตะกร้า",
    cartHint: { buy: "เลือกสินค้าจากร้าน", sell: "คลิกขวาที่ของในกระเป๋า หรือลากมาวางที่นี่", buyback: "เลือกของที่อยากได้คืน" } as Record<string, string>,
    inCart: (n: number) => `ในตะกร้า ${n} ชิ้น`,
    each: (p: string) => `ชิ้นละ ${p} เหรียญ`,
    categoryName: { use: "ของใช้", weapon: "อาวุธ", gear: "อุปกรณ์", material: "วัตถุดิบ" } as Record<string, string>,
    soldItem: "วัตถุดิบที่เพิ่งขาย",
    notBought: (name: string) => `ร้านนี้ไม่รับซื้อ${name}`,
    lockedNoSell: "ของที่ล็อกไว้ขายไม่ได้",
    merchantSays: {
      buy: ["เตรียมเสบียงให้พร้อม", "ก่อนออกไปทุ่งใบอ่อนนะครับ"],
      sell: ["เลือกของที่จะขายได้เลยครับ", "ผมจะเว้นของที่ล็อกไว้ให้"],
      buyback: ["ของที่เพิ่งขายยังอยู่ที่นี่ครับ", "เลือกชิ้นที่อยากได้คืนเลยครับ"],
    } as Record<string, string[]>,
    bagTip: { buy: "เลือกสินค้าจากร้านเพื่อใส่ตะกร้า", sell: "ลากของไปที่ตะกร้า หรือคลิกขวาเพื่อเลือกขาย", buyback: "เลือกซื้อคืนจากรายการที่ขายไป" } as Record<string, string>,
    menuTip: "กด ล็อกไอเทม แล้วคลิกช่องเพื่อล็อกหรือปลดล็อก",
    sold: (coins: string) => `ขายแล้ว ได้ ${coins} เหรียญ`,
    boughtBack: (coins: string) => `ซื้อคืนแล้ว จ่าย ${coins} เหรียญ`,
    /** (G8.43) ตะกร้าใหญ่ส่งหลายชุด แล้วหยุดกลางทาง */
    soldPart: (coins: string, why: string) => `ขายได้บางส่วน ได้ ${coins} เหรียญ · ${why}`,
    moreKinds: (text: string, more: string) => `${text} และอีก ${more} ชนิด`,
    chatSoldCart: (lines: string, coins: string) => `ขาย ${lines} ได้ ${coins} เหรียญ`,
    chatBoughtBack: (lines: string, coins: string) => `ซื้อคืน ${lines} จ่าย ${coins} เหรียญ`,
    locked: (name: string) => `ล็อก${name}แล้ว`,
    unlocked: (name: string) => `ปลดล็อก${name}แล้ว`,
    sellFail: "ขายไม่สำเร็จ",
    buybackFail: "ซื้อคืนไม่สำเร็จ",
    lockFail: "ล็อกไม่สำเร็จ",
    /** เหตุที่ขายทั้งตะกร้าไม่สำเร็จ (SellCartFailReason ของลูกทีม ข) */
    cartReasons: {
      "too-far": "อยู่ไกลร้านเกินไป เดินเข้าไปใกล้อีกนิด",
      "not-shop": "ร้านนี้ไม่รับซื้อของ",
      "bad-cart": "ตะกร้าไม่ถูกต้อง ลองเลือกใหม่",
      "empty-cart": "ตะกร้ายังว่าง",
      "too-many-lines": "ตะกร้ามีรายการมากเกินไป",
      "duplicate-stack": "มีของกองเดียวกันซ้ำในตะกร้า",
      "bad-qty": "จำนวนไม่ถูกต้อง",
      "stack-not-found": "ไม่พบของชิ้นนี้ในกระเป๋าแล้ว",
      locked: "ของที่ล็อกไว้ขายไม่ได้",
      "not-sellable": "ร้านไม่รับซื้อของชิ้นนี้",
      "not-enough": "ของในกระเป๋าไม่พอ",
    } satisfies Record<SellCartFailReason, string> as Record<string, string>,
    /** เหตุที่ซื้อคืนไม่สำเร็จ (BuybackFailReason) */
    buybackReasons: {
      "too-far": "อยู่ไกลร้านเกินไป เดินเข้าไปใกล้อีกนิด",
      "not-shop": "ร้านนี้ซื้อคืนไม่ได้",
      "bad-cart": "ตะกร้าไม่ถูกต้อง ลองเลือกใหม่",
      "empty-cart": "ตะกร้ายังว่าง",
      "too-many-lines": "ตะกร้ามีรายการมากเกินไป",
      "duplicate-entry": "มีรายการซ้ำในตะกร้า",
      "bad-qty": "จำนวนไม่ถูกต้อง",
      "entry-not-found": "รายการนี้ซื้อคืนไม่ได้แล้ว (หมดเวลาหรือซื้อคืนไปแล้ว)",
      "not-enough-qty": "ซื้อคืนได้ไม่เกินจำนวนที่ขายไป",
      "not-enough-coins": "ยอดไม่พอ",
      "bag-full": "กระเป๋าหนักเกินไป ขายหรือฝากของก่อน",
    } satisfies Record<BuybackFailReason, string> as Record<string, string>,
    /** เหตุที่ล็อกไม่สำเร็จ (LockFailReason) */
    lockReasons: {
      "not-found": "ไม่พบของชิ้นนี้ในกระเป๋า",
      "not-lockable": "ของชิ้นนี้ล็อกไม่ได้",
      "bad-request": "คำขอไม่ถูกต้อง",
    } satisfies Record<LockFailReason, string> as Record<string, string>,
  },
  /**
   * (ลูกทีม ค รอบ 12) หน้าต่างตัวละคร + กระเป๋า V88 ที่เปิดจากเมนู (ในร้านยังใช้กระเป๋า D2)
   * ข้อความทุกบรรทัดในส่วนนี้เป็นข้อเสนอ รอเจ้าของอนุมัติ · describe = คำอธิบายสั้นตามข้อมูลจริงเท่านั้น
   */
  /** (G7.126 เจ้าของสั่ง 27 ธ.ค.) กล่องรายละเอียดไอเทมแบบแบ่งช่อง (logic/item-card.ts · ui/item-card-view.ts) */
  /** (G2.21 เจ้าของสั่ง 28 ธ.ค.) เล่นด้วยนิ้ว · ข้อความเป็นข้อเสนอ */
  touch: {
    move: "แป้นเดิน",
    use: "แตะเพื่อใช้ · ย้ายช่องได้ในหน้าสกิล",
    talk: "คุย",
    check: "ตรวจ",
    survey: "สำรวจ",
    fullscreen: "เต็มจอ",
    buttons: {
      attack: "ตี", skill1: "สกิลปุ่ม 1", skill2: "สกิลปุ่ม 2", skill3: "สกิลปุ่ม 3", skill4: "สกิลปุ่ม 4",
      dash: "พุ่ง", go: "ไปทำเควสต่อ", swap: "สลับชุดสกิล", potion1: "ยาปุ่ม 1", potion2: "ยาปุ่ม 2", auto: "AUTO กดค้างเพื่อตั้งค่า", talk: "คุยหรือตรวจ",
    },
    slots: {
      title: "จัดช่องลัด",
      idle: "แตะช่องเพื่อย้ายหรือเอาออก",
      put: (name: string) => `แตะช่องที่จะใส่ ${name}`,
      move: (name: string) => `แตะช่องใหม่เพื่อย้าย ${name}`,
      remove: "เอาออก",
      close: "ปิดแถบจัดช่อง",
      page: (n: number) => `หน้า ${n}`,
      slot: (key: string, name: string | undefined) => `ช่อง ${key}${name ? ` มี ${name}` : " ว่าง"}`,
    },
  },
  /** (G9.107 เจ้าของสั่ง 27 ธ.ค.) แผนที่โลก: แมพที่ยังไม่เคยไปเป็นขาวดำ */
  atlas: {
    unseen: "ยังไม่เคยไป",
    unseenHow: "เดินไปที่นี่เองหนึ่งครั้ง แล้วแผนที่จะเป็นสี ใช้วาร์ปและเดินไปอัตโนมัติได้",
    notVisited: "ยังไม่เคยไปแมพนี้ ต้องเดินไปเองก่อนหนึ่งครั้ง จึงจะวาร์ปได้",
    opened: (name: string) => `เปิดแมพ${name}แล้ว · ใช้วาร์ปและเดินมาที่นี่อัตโนมัติจากแผนที่โลกได้`,
    ways: "ทางเข้า",
    /** (G8.42) ใต้ปุ่มวาร์ประหว่างสู้ */
    fighting: (sec: number) => `ออกจากการต่อสู้ก่อน · อีก ${sec} วิ`,
    fightingAuto: (sec: number) => `ปิด AUTO หรือหยุดสู้ก่อน · อีก ${sec} วิ`,
  },
  itemCard: {
    power: "ค่าพลัง",
    attrs: "สเตตัส",
    options: "ออปชั่นเสริม",
    /** (G7.195) พลังของเครื่องประดับสีส้ม */
    unique: (name: string) => `พลังเฉพาะ · ${name}`,
    set: (name: string) => `เซต ${name}`,
    setTitle: "ไอเทมเซต",
    setHave: (n: number, need: number) => `ใส่แล้ว ${n}/${need} ชิ้น`,
    tier: (n: number) => `ครบ ${n} ชิ้น`,
    tierOn: "ได้แล้ว",
    more: (n: number) => `+${n} แบบ`,
    setOther: (name: string) => `ตอนนี้ใช้โบนัสเซต${name}อยู่ (ได้ทีละเซต)`,
    noSet: (level: number) => `ชิ้นนี้ไม่อยู่ในเซต · ของเซตเริ่มที่ Lv. ${level}`,
    none: "ไม่มี",
    noOption: "ชิ้นนี้ไม่มีออปชั่นเสริม",
    noOptionGrade: (a: string, n: number, b: string, m: number) => `ระดับ${a}มี ${n} อย่าง · ระดับ${b}มี ${m} อย่าง`,
    forged: (n: number) => `ตีบวก +${n}`,
    level: (n: number) => `Lv. ${n} ขึ้นไป`,
    anyClass: "ทุกอาชีพ",
    classes: { "soul-binder":"Soul Binder", novice: "Novice", warrior: "Warrior", mage: "Mage", archer: "Archer", assassin: "Assassin", cleric: "Cleric" },
    hands: { scythe:"เคียว · มือหลัก", lantern:"ตะเกียง · มือรอง", sword: "ดาบ · มือหลัก", shield: "โล่ · มือรอง", staff: "คทา · มือหลัก", spellbook: "ตำราเวท · มือรอง", bow: "ธนู · มือหลัก", quiver: "ซองลูกธนู · มือรอง", dagger: "มีด · มือหลัก", offDagger: "มีด · มือรอง", axe: "ขวาน · มือหลัก", offAxe: "ขวาน · มือรอง" },
    parts: { hand: "มือ", "right-hand": "มือหลัก", "left-hand": "มือรอง", head: "หมวก", body: "เสื้อ", legs: "กางเกง", "accessory-1": "ประดับ" },
    weight: (each: string) => `น้ำหนัก ${each} WT`,
    weightAll: (each: string, all: string) => `น้ำหนัก ${each} WT · รวม ${all} WT`,
  },
  /** (G7.129) เทียบอุปกรณ์ที่ชี้กับชิ้นที่ใส่อยู่ (logic/gear-compare.ts · ui/item-compare-view.ts) */
  compare: {
    worn: "ใส่อยู่ตอนนี้",
    pointed: "ชิ้นที่ชี้",
    nothingWorn: "ยังไม่ได้ใส่",
    wornInactive: "อาชีพนี้ใช้ไม่ได้ จึงไม่ได้ค่าจากชิ้นนี้",
    better: "▲ ดีกว่าที่ใส่อยู่",
    worse: "▼ ด้อยกว่าที่ใส่อยู่",
    betterOverall: "▲ ดีกว่าโดยรวม",
    worseOverall: "▼ ด้อยกว่าโดยรวม",
    mixed: "● เด่นคนละด้าน",
    same: "= เท่ากัน",
    betterThanNone: "▲ ใส่แล้วเก่งขึ้น",
    sameAsNone: "= ใส่แล้วค่าพลังเท่าเดิม",
    after: "ใส่แล้ว:",
    gain: "ได้",
    lose: "เสีย",
    level: (n: number) => `ใส่ได้ที่ Lv. ${n}`,
    setLost: (name: string) => `เสียโบนัสเซต${name}`,
    setGained: (name: string, n: number) => `ได้โบนัสเซต${name} ครบ ${n}`,
    setDropped: (name: string, n: number) => `โบนัสเซต${name}เหลือแค่ครบ ${n}`,
    equal: "เท่ากัน",
    none: "–",
    pending: "ยังไม่มีผล",
    mark: "ดีกว่าที่ใส่อยู่",
    /** ค่าของตัวละครในแถบสรุป */
    values: {
      atk: "โจมตี", matk: "โจมตีเวท", maxHp: "เลือด", def: "ป้องกัน", mdef: "ป้องกันเวท", maxMp: "มานา",
      critPct: "คริติคอล", critDamagePct: "แรงคริติคอล", attackSpeedPct: "ตีไว", dodgePct: "หลบ", penetrationPct: "เจาะเกราะ", magicPenetrationPct: "เจาะเกราะเวท", castSpeedPct: "ร่ายไว",
      damage: "ดาเมจ", guard: "ลดเจ็บ", break: "ทุบโล่มอน",
    },
    /** ค่าบนไอเทมในสองกล่อง */
    rows: { atk: "พลังโจมตี", matk: "โจมตีเวท", def: "พลังป้องกัน", mdef: "ป้องกันเวท", hp: "เลือดสูงสุด", mp: "มานาสูงสุด", crit: "คริติคอล", damage: "ดาเมจ", break: "ลดโล่มอน", guard: "ลดดาเมจที่โดน" },
  },
  v88: {
    bagTitle: "กระเป๋า",
    charTitle: "ตัวละคร",
    search: "ค้นหาในกระเป๋า",
    /** (G7.3) "น้ำหนัก 560 / 5,250 WT" */
    load: (text: string) => `น้ำหนัก ${text}`,
    categories: { all: "ทั้งหมด", weapon: "อาวุธ", gear: "อุปกรณ์", fashion: "แฟชั่น", use: "ยา/ของใช้", refine: "วัสดุตีบวก", drop: "ของดรอป", quest: "ของเควส" } as Record<string, string>,
    // (G7.159 G7.160 เจ้าของสั่ง 31 ธ.ค.) กดครั้งเดียวจัดเลย · บรรทัดสั้นเหนือช่องค้นหา
    arrange: "จัดอัตโนมัติ",
    arrangeTip: "อุปกรณ์ ของใช้ วัสดุ อื่น ๆ · หายากก่อน",
    dragHint: "ลากของเพื่อย้ายช่อง",
    dragHintTouch: "กดค้างแล้วลากย้ายช่อง",
    dragOff: "กรองอยู่ ลากย้ายช่องไม่ได้",
    lock: "ล็อกไอเทม",
    lockOn: "เลือกช่องที่จะล็อก",
    unlock: "ปลดล็อก",
    lockTownOnly: "ล็อกได้ในเมืองเท่านั้น",
    lockPending: "กำลังส่ง…",
    newTag: "ของใหม่",
    lockedTag: "ล็อกไว้",
    coins: "เหรียญ",
    qty: (n: string) => `${n} ชิ้น`,
    from: "ได้จาก",
    sourceWhere: (monster: string, map: string) => `${monster} · ${map}`,
    sourceOdds: (chance: string, range: string) => `โอกาส ${chance} · ครั้งละ ${range} ชิ้น`,
    // (G7.30) แผงอ่านทุกทางที่เซิร์ฟเวอร์ให้ของจริงแล้ว ว่าง = ตอนนี้ได้ไม่ได้ (เช่น ของในข้อเสนอดรอปที่ยังไม่เปิด) · ร่างข้อความ รอเจ้าของ
    noSource: "ตอนนี้ยังไม่มีทางได้",
    /** (G7.110) ชื่อมอนเกิน 6 ชื่อ: แสดง 4 ชื่อแรกแล้วบอกที่เหลือ (รายชื่อเต็มอยู่ในคำอธิบายเมื่อชี้) */
    fromMore: (n: number) => `และอีก ${n} ชนิด`,
    /** (G7.30) ที่มาที่ไม่ใช่มอน ตาม data/item-origins.ts (ตารางเดียวกับที่เซิร์ฟเวอร์ให้ของ) */
    origin: {
      starter: "ติดตัวมาตั้งแต่สร้างตัวละคร",
      classChange: "ได้ 1 ชิ้นตอนเปลี่ยนอาชีพ",
      shop: (npc: string) => `ซื้อจาก ${npc}`,
      workshop: (npc: string) => `ทำได้ที่ ${npc}`,
      guildReport: (npc: string) => `รางวัลรายงานตัวกับ${npc}`,
      mainQuest: (title: string) => `รางวัลเควสหลัก "${title}"`,
      mainQuests: (n: number) => `รางวัลเควสหลัก ${n} เควส`,
    },
    sell: "ร้านรับซื้อ",
    sellEach: (p: string) => `ชิ้นละ ${p} เหรียญ`,
    sellNo: "ร้านไม่รับซื้อ",
    describe: {
      "weapon.shade-dagger": "มีดเงาจันทร์สำหรับ Assassin · มือหลัก · Lv.10",
      "offhand.shade-dagger-red": "มีดพู่แดงเข้าคู่กับมีดเงาจันทร์สำหรับ Assassin · มือรอง · Lv.10",
      "weapon.acorn-bow": "คันธนูปีกด้วงสำหรับ Archer · มือหลัก · Lv.10",
      "weapon.leaf-staff": "คทาสำหรับ Mage · มือหลัก · Lv.10",
      "offhand.puffcap-book": "ตำราเวทสำหรับ Mage · มือรอง · Lv.10",
      "mat.slime-jelly": "เยลลี่ที่สไลม์ใบไม้ทำตก ขายให้ร้านในหมู่บ้านได้",
      "offhand.traveler-shield": "โล่ไม้ขอบโลหะสำหรับมือซ้ายของ Warrior",
      "hat.leather-cap": "ผ้าคาดหัวใบโอ๊ก สวมได้ทุกอาชีพ",
      "top.traveler-outfit": "เสื้อนักเดินทางพร้อมเข็มขัด สวมได้ทุกอาชีพ",
      "bottom.traveler-pants": "กางเกงนักเดินทาง สวมได้ทุกอาชีพ",
      // (G7.30 แชมป์ 22 ธ.ค.) ร่างข้อความ รอเจ้าของ · ไม่บอกค่าพลังหรือราคา
      "weapon.traveler-sword": "ดาบของนักเดินทาง ถือมือหลัก ใช้ได้ตอนเป็น Novice และ Warrior",
      "weapon.starter-sword": "ดาบเล่มแรกที่ติดตัวมาตั้งแต่เริ่ม ใช้ได้ตอนเป็น Novice และ Warrior",
      "offhand.starter-shield": "โล่ใบแรกที่ติดตัวมาตั้งแต่เริ่ม ใช้ได้ตอนเป็น Novice และ Warrior",
      // (G7.117 แชมป์ 25 ธ.ค.) ร่างข้อความ รอเจ้าของ
      "revive.dawn-drop": "แสงแรกของรุ่งอรุณในหยดน้ำค้าง ล้มแล้วใช้ลุกขึ้นตรงนั้นได้ทันที",
      // (G7.125) ร่างข้อความ รอเจ้าของ
      "ticket.skill-reset": "คืนแต้มสกิลทั้งหมดที่ครูนาเดีย หลังเลเวล 30 ใช้ 1 ใบ รีเซ็ตฟรีถึงเลเวล 30",
      "ticket.stat-reset": "คืนแต้มสเตตัสที่ลงไว้ทั้งหมดเพื่อจัดใหม่ ใช้ 1 ใบ ไม่กระทบแต้มสกิลหรือเลเวล",
      // (G7.158) การ์ดที่แจกฟรี
      "ticket.skill-reset-bound": "คืนแต้มสกิลทั้งหมดที่ครูนาเดีย หลังเลเวล 30 ใช้ 1 ใบ ใช้ได้เฉพาะตัวละครนี้",
      "ticket.stat-reset-bound": "คืนแต้มสเตตัสที่ลงไว้ทั้งหมดเพื่อจัดใหม่ ใช้ 1 ใบ ใช้ได้เฉพาะตัวละครนี้",
      // (G7.204) หีบของขวัญขอบคุณ
      "use.gift-chest": "เปิดแล้วได้การ์ดติดตัว 4 ใบ: คูณ Base EXP คูณ Job EXP เพิ่มอัตราดรอป และเพิ่มน้ำหนักกระเป๋า อย่างละ 1 ใบ",
      "service.rename-card": "ใช้เปลี่ยนชื่อ ทรงผม และสีผมได้ 1 ครั้ง เลเวล ค่าสถานะ ของ และเงินเท่าเดิม",
      // (G7.175) ร่างข้อความ รอเจ้าของ
      "service.town-scroll": "ใช้แล้วกลับเมืองทันที ไม่เสียเหรียญ ใช้ครั้งละ 1 ใบ · หลังต่อสู้ต้องรอ 5 วินาที · วางบนแถบสกิลได้",
    } as Record<string, string>,
    describeNone: "ยังไม่มีคำอธิบาย",
    /**
     * (G7.115 แชมป์ 23 ธ.ค.) คำอธิบายที่สร้างจากข้อมูลเกม (logic/item-lore.ts) · ข้อเท็จจริงเท่านั้น ไม่แต่งเรื่อง · รอเจ้าของ
     * ยา: ตัวเลขจาก CONSUMABLES ตัวเดียวกับเซิร์ฟเวอร์ · ของดรอป: กลุ่มของในตารางดรอปของ Codex + แมพ + ใช้ปรุงที่โต๊ะทำของไหม
     */
    lore: {
      potion: (stat: "HP" | "MP", amount: number, seconds: string) => `ฟื้น ${stat} ${amount} · ใช้ซ้ำได้ทุก ${seconds} วินาที`,
      // ชื่อกลุ่มตามตารางดรอปทุ่งใบอ่อนของ Codex (data/Monster/loot/meadow-01.md): วัตถุดิบหลัก สมุนไพร ของขาย ทั่วไป / ราคาดี / ของสะสม แรร์ประจำแมพ
      pool: { material: "วัตถุดิบหลัก", herb: "สมุนไพร", trade: "ของขายทั่วไป", collectible: "ของขายราคาดี", treasure: "ของสะสม", mapRare: "ของหายาก" } as Record<string, string>,
      drop: (kind: string, place: string, moreMaps: number) => `${kind}จาก${place}${moreMaps > 0 ? ` และอีก ${moreMaps} แมพ` : ""}`,
      brew: (npc: string) => ` · ใช้ปรุงยาที่${npc}`,
      craft: (npc: string) => ` · ใช้ทำอุปกรณ์ที่${npc}`,
    },
    detailClose: "ปิดรายละเอียด",
    equipTitle: "อุปกรณ์สวมใส่",
    equip: { head: "หมวก", body: "เสื้อ", "right-hand": "มือหลัก", legs: "กางเกง", "left-hand": "มือรอง", "accessory-1": "ประดับ 1", "accessory-2": "ประดับ 2" } as Record<string, string>,
    emptySlot: "ว่าง",
    className: "Warrior",
    level: (lv: number) => `Lv. ${lv}`,
    baseLv: (lv: number) => `Base Lv. ${lv}`,
    hp: "HP",
    maxLevel: "สูงสุด",
    // (G7.115) ดับเบิลคลิกสวมและถอดได้แล้ว (G7.114) · บรรทัดเดียวในกล่องกว้าง 361 หน่วยผัง (test/item-lore.test.ts)
    equipTip: "ดับเบิลคลิกของเพื่อสวม · ดับเบิลคลิกช่องเพื่อถอด",
    // (แชมป์ 15 ธ.ค. G4.4) ครึ่งขวาค่าสเตตัส และ MP / Job Lv ฝั่งซ้าย ตามภาพ V88-shield · ข้อเสนอ รอเจ้าของอนุมัติ
    mp: "MP",
    jobLv: (lv: number) => `Job Lv. ${lv}`,
    jobLvUnknown: "Job Lv. —",
    statTitle: "ค่าสเตตัส",
    statLeft: (n: number) => `เหลือ ${n} แต้ม`,
    // (G4.29 · แชมป์ ทีม G 23 ธ.ค. · เจ้าของขอ "บอกด้วยว่าใช้กี่แต้มในการอัพค่า status นั้นๆ") ค่ายิ่งสูงยิ่งใช้แต้มมาก
    // ตัวเลขแรกต้องเป็นแต้มที่เหลือ (tools/e2e/town.mjs อ่านตัวเลขแรก)
    statLeftPlan: (left: number, use: number) => `เหลือ ${left} · ใช้ ${use} แต้ม`,
    statCost: (n: number) => `ใช้ ${n} แต้ม`,
    statMissing: (n: number) => `ขาดอีก ${n} แต้ม`,
    statAtCap: (key: string, cap: number) => `${key} สูงสุดแล้ว (${cap})`,
    // (G4.29) ค่าที่ใช้คิดแต้ม = 5 + แต้มที่ลงเอง ไม่นับโบนัสอาชีพและอุปกรณ์ (ค่าที่หน้าต่างแสดงรวมทั้งหมด)
    statCostRule: ["นับแต้มที่ลงเอง", ...COST_STEPS.map((v) => `ถึง ${v} ใช้ ${noviceStatCost(v)}`)].join(" · "),
    // (G4.35 เจ้าของสั่ง 27 ธ.ค.) บอกครั้งเดียวหลังจอโหลดปิด เมื่อเซิร์ฟเวอร์คืนแต้มทั้งหมดให้ (S2C.growth.statsRefunded)
    statRefunded: "ปรับสมดุลสเตตัสใหม่ · คืนแต้มทั้งหมดให้ลงใหม่ที่หน้าตัวละคร",
    // (G4.40 เจ้าของสั่ง 30 ธ.ค.) Assassin ที่ลง STR ไว้ ได้แต้มคืนครั้งเดียว
    statRefundedAssassin: "Assassin ใช้ AGI เพิ่มพลังโจมตี · คืนแต้มสเตตัสทั้งหมดให้ลงใหม่ที่หน้าตัวละคร",
    // (G5.111 เจ้าของสั่ง 28 ธ.ค.) ผังสกิลใหม่: คืนแต้มสกิลทั้งหมดฟรีครั้งเดียว (S2C.growth.skillsRefunded)
    skillRefunded: (n: number) => `ผังสกิลใหม่ · คืนแต้มสกิล ${n} แต้มให้แล้ว ลงใหม่ได้ที่หน้าต่างสกิล`,
    bothRefunded: (n: number) => `ปรับสเตตัสและผังสกิลใหม่ · คืนแต้มสเตตัสทั้งหมดและแต้มสกิล ${n} แต้มให้ลงใหม่`,
    statCounted: (n: number) => `นับที่ลงเอง ${n}`,
    statNames: { str: "พลัง", agi: "ว่องไว", vit: "ความอึด", int: "ปัญญา", dex: "แม่นยำ", luk: "โชค" } as Record<string, string>,
    statLess: (key: string) => `ลด ${key}`,
    statMore: (key: string) => `เพิ่ม ${key}`,
    statReset: "คืนแต้ม",
    statConfirm: "ยืนยัน",
    statSending: "กำลังส่ง…",
  },
  /**
   * (Session B 14 ธ.ค. อุปกรณ์ขั้น B) สวมและถอด · ข้อความทุกบรรทัดในส่วนนี้เป็นข้อเสนอ รอเจ้าของอนุมัติ
   * เลเวลต่ำสุดของแต่ละชิ้นเป็นค่าทดลอง ยังไม่อนุมัติ (data/equipment.ts)
   */
  // (G7.161 เจ้าของสั่ง 31 ธ.ค. 2026) ทิ้งของ
  discard: {
    title: "ทิ้งของ",
    go: "ทิ้ง",
    cancel: "ไม่ทิ้ง",
    noReturn: "ทิ้งแล้วเอาคืนไม่ได้",
    qty: "จำนวนที่จะทิ้ง",
    less: "ลดจำนวน",
    more: "เพิ่มจำนวน",
    all: "ทั้งหมด",
    sureTitle: "แน่ใจไหม?",
    sure: (forge: number) => `${forge > 0 ? `ชิ้นนี้ตีบวก +${forge} แล้ว` : "ชิ้นนี้เป็นของหายาก"} · ทิ้งแล้วหายถาวร`,
    sureGo: "ทิ้งถาวร",
    lockedFirst: "ปลดล็อกก่อนจึงทิ้งได้",
    waiting: "รอผลการทิ้งครั้งก่อนสักครู่",
    done: (name: string, qty: number) => `ทิ้ง${name}${qty > 1 ? ` ${qty} ชิ้น` : ""}แล้ว`,
    fail: "ทิ้งของไม่สำเร็จ",
    reasons: {
      "not-found": "ไม่พบของชิ้นนี้ในกระเป๋า",
      worn: "สวมอยู่ ถอดก่อนจึงทิ้งได้",
      locked: "ของชิ้นนี้ล็อกอยู่ ปลดล็อกก่อนจึงทิ้งได้",
      "quest-item": "ของเควสทิ้งไม่ได้",
      "bad-qty": "จำนวนไม่ถูกต้อง",
      "not-enough": "มีไม่ถึงจำนวนที่จะทิ้ง",
      "need-sure": "ของมีค่า ต้องยืนยันอีกครั้ง",
      dead: "หมดแรงอยู่ ทิ้งของไม่ได้",
      loading: "รอแมพโหลดเสร็จก่อน",
      transferring: "กำลังย้ายแมพ ลองอีกครั้ง",
      trading: "แลกของอยู่ ทิ้งของไม่ได้",
      duel: "ดวลอยู่ ทิ้งของไม่ได้",
      unavailable: "ตอนนี้ทิ้งของไม่ได้",
    } as Record<string, string>,
  },
  equip: {
    wear: "สวมใส่",
    takeOff: "ถอด",
    /** ข้างปุ่มสวมเมื่อเลเวลถึง */
    needLevel: (lv: number) => `ต้องเลเวล ${lv} ขึ้นไป`,
    /** ข้างปุ่มสวมเมื่อเลเวลไม่ถึง (ปุ่มกดไม่ได้) */
    levelTooLow: (lv: number) => `เลเวลไม่ถึง (ต้อง Lv. ${lv})`,
    /** ข้างปุ่มถอด */
    wornTag: "สวมอยู่",
    shieldOnly: "เฉพาะ Warrior",
    wrongClass: "อาชีพนี้ใช้ไม่ได้",
    /** (G7.205) ลากของไปวางช่องที่ใส่ชิ้นนั้นไม่ได้ */
    wrongSlot: "ช่องนี้ใส่ของชิ้นนี้ไม่ได้",
    inactiveGear: "ใช้ไม่ได้ · ถอดคืนได้",
    worn: (name: string) => `สวม${name}แล้ว`,
    removed: (name: string) => `ถอด${name}แล้ว`,
    fail: "สวมใส่ไม่สำเร็จ",
    reasons: {
      "not-found": "ไม่พบของชิ้นนี้ในกระเป๋า",
      "not-equippable": "ของชิ้นนี้สวมใส่ไม่ได้",
      "level-too-low": "เลเวลยังไม่ถึง",
      dead: "หมดแรงอยู่ สวมใส่ไม่ได้",
      "bag-full": "กระเป๋าเต็ม ไม่มีที่เก็บของที่ถอด",
      "slot-empty": "ช่องนี้ว่างอยู่",
      "weapon-required": "ถอดอาวุธให้มือว่างไม่ได้ สวมอาวุธอื่นแทนเพื่อเปลี่ยน",
    } as Record<string, string>,
  },
  /** (แชมป์ 15 ธ.ค. G4.6) หน้าต่างสกิลแบบ B ตามภาพ V47 · ข้อเสนอ รอเจ้าของอนุมัติ */
  skills: {
    title: "ผังสกิลนักรบ",
    sub: "Warrior · คลาส 1",
    points: (n: number) => `แต้มสกิลคงเหลือ ${n}`,
    pointsUnknown: "แต้มสกิลคงเหลือ —",
    close: "ปิดผังสกิล",
    lines: { blade: "คมดาบ", shield: "โล่พิทักษ์", heart: "ใจนักรบ", "novice-active": "ท่ากดใช้", "novice-passive": "ติดตัว" } as Record<string, string>,
    /** (G5.82) Novice เห็นผังของตัวเองจนกว่าจะเปลี่ยนอาชีพ */
    noviceTitle: "ผังสกิล Novice",
    noviceSub: "Novice · เริ่มต้น",
    noviceNote: "ลากท่ากดใช้ที่เรียนแล้วลงแถบลัด · ติดตัวทำงานเอง",
    /** (G4.8 เจ้าของสั่ง 25 ธ.ค.) ปุ่มรีเซ็ตแต้มสกิลทุกอาชีพ แทนปุ่ม "ดูแผน" · logic/skill-reset.ts */
    resetPoints: {
      label: "รีเซ็ตแต้ม",
      sending: "กำลังรีเซ็ต…",
      rule: (level: number) => `ฟรีถึงเลเวล ${level} หลังจากนั้นใช้ตั๋ว 1 ใบ`,
      hint: (level: number) => `รีเซ็ตได้ที่ครูนาเดียในเมือง\nฟรีถึงเลเวล ${level} หลังจากนั้นใช้การ์ดคืนแต้มสกิล 1 ใบ`,
      /** (G4.41 เจ้าของสั่ง 30 ธ.ค. 2026) อยู่ไกลครู: กล่องพาไปหา · ปุ่มในหน้าคุยของครู */
      goTitle: "ไปหาครูนาเดียก่อน",
      goWhere: "รีเซ็ตแต้มสกิลได้ที่ลานฝึกในเมือง",
      goYes: "พาไปหาครู",
      going: "กำลังพาไปหาครูนาเดีย ถึงแล้วคุยกับครูเพื่อรีเซ็ตแต้มสกิล",
      talk: "รีเซ็ตแต้มสกิล",
      free: "ตอนนี้: ฟรี",
      ticket: (n: number) => `ตอนนี้: ใช้การ์ดคืนแต้มสกิล 1 ใบ · มี ${n} ใบ`,
      noTicket: "ตอนนี้: ไม่มีการ์ดคืนแต้มสกิล ซื้อได้ที่ร้านพริม",
      nothing: "ยังไม่มีแต้มที่ลงไว้ให้คืน",
      offline: "เซิร์ฟเวอร์นี้ยังรีเซ็ตแต้มไม่ได้",
      refund: (n: number) => `ได้แต้มคืน ${n} แต้ม`,
      title: "รีเซ็ตแต้มสกิล?",
      payFree: "ฟรี ไม่ใช้ตั๋ว",
      payTicket: (n: number) => `ใช้การ์ดคืนแต้มสกิล 1 ใบ (เหลือ ${Math.max(0, n - 1)} ใบ)`,
      yes: "รีเซ็ต",
      no: "ยกเลิก",
      done: (n: number, ticket: boolean) => `รีเซ็ตแต้มสกิลแล้ว · ได้คืน ${n} แต้ม${ticket ? " · ใช้การ์ดคืนแต้มสกิล 1 ใบ" : ""}`,
      fail: "รีเซ็ตแต้มไม่สำเร็จ",
      reasons: {
        "not-at-trainer": "ต้องยืนใกล้ครูนาเดียที่ลานฝึกในเมืองจึงรีเซ็ตได้",
        "no-ticket": "ไม่มีการ์ดคืนแต้มสกิล",
        "nothing-to-reset": "ยังไม่มีแต้มที่ลงไว้ให้คืน",
        dead: "ล้มอยู่ รีเซ็ตแต้มไม่ได้",
        busy: "กำลังออกท่า ลองอีกครั้ง",
        transferring: "กำลังย้ายแมพ ลองอีกครั้ง",
        "save-error": "บันทึกไม่สำเร็จ ยังไม่หักตั๋ว ลองอีกครั้ง",
        "bad-request": "คำขอไม่ถูกต้อง",
      } as Record<string, string>,
    },
    kinds: { active: "กดใช้", buff: "บัฟ", passive: "ติดตัว" } as Record<string, string>,
    lv: (n: number) => `Lv. ${n}`,
    lvOf: (n: number, max: number) => `Lv. ${n} / ${max}`,
    learnable: "เรียนได้",
    legendLearned: "เรียนแล้ว",
    legendReady: "เรียนได้",
    legendLocked: "ยังไม่ครบเงื่อนไข",
    legendSoon: "ยังไม่มีท่าในเกม",
    legendNote: "Lv. บนเส้นคือระดับที่ต้องมีของท่าก่อนหน้า",
    mana: "มานา",
    manaValue: (n: number) => (n > 0 ? `${n} MP` : "—"),
    needsTitle: "เงื่อนไข",
    needDone: (name: string, lv: number) => `✓ ผ่านแล้ว ${name} Lv. ${lv}`,
    needTodo: (name: string, lv: number) => `ต้องมี ${name} Lv. ${lv}`,
    // (G5.92) สกิลอาชีพเริ่มที่ 0 ทุกท่า: ไม่มีระดับฟรี ลงแต้มเอง
    noNeeds: "ไม่มีเงื่อนไข · ลงแต้มเรียนได้เลย",
    up: (lv: number) => `อัปเป็น Lv. ${lv}`,
    upCost: (left: number) => `ใช้ 1 แต้ม · เหลือ ${left} แต้ม`,
    // (G15.72 เจ้าของสั่ง 1 ม.ค. 2027) ยืนยันแล้วหน้าสกิลเปิดค้าง: ทุกอาชีพใช้คำเดียวกันบนปุ่ม
    sending: "กำลังบันทึก…",
    unsent: "ยังไม่ได้ส่ง กดยืนยันอีกครั้ง",
    learnedNow: "เรียนสกิลสำเร็จ",
    noPoints: "แต้มสกิลหมด",
    block: {
      "not-in-game": "ยังไม่มีท่าในเกม เรียนไม่ได้ตอนนี้",
      max: "ระดับสูงสุดแล้ว",
      needs: "ยังไม่ครบเงื่อนไข",
      "no-points": "แต้มสกิลไม่พอ (ได้เพิ่มเมื่อ Job Lv ขึ้น)",
      "no-data": "รอข้อมูลจากเซิร์ฟเวอร์",
      unknown: "ไม่มีสกิลนี้",
    } as Record<string, string>,
    dragTip: handWords("ลากสกิลที่เรียนแล้วไปวางที่แถบลัดด้านล่าง", "แตะสกิลที่เรียนแล้ว แล้วแตะช่องที่จะวาง"),
    learned: (name: string, lv: number) => `${name} เป็น Lv. ${lv} แล้ว`,
    fail: "อัปสกิลไม่สำเร็จ",
    reasons: {
      "bad-request": "คำขอไม่ถูกต้อง",
      "unknown-skill": "ไม่มีสกิลนี้",
      "skill-not-ready": "สกิลนี้ยังไม่มีท่าในเกม",
      "rank-down": "ลดระดับสกิลไม่ได้",
      "nothing-to-learn": "ระดับนี้เรียนไปแล้ว",
      "over-cap": "ระดับสูงสุดแล้ว",
      "needs-prerequisite": "ยังไม่ครบเงื่อนไขของสกิลก่อนหน้า",
      "not-enough-points": "แต้มสกิลไม่พอ",
    } as Record<string, string>,
  },
  /** (แชมป์ 15 ธ.ค. G4.4) ผลลงแต้มสเตตัส · ข้อเสนอ รอเจ้าของอนุมัติ */
  growth: {
    statDone: (n: number) => `ลงแต้มสเตตัสแล้ว ${n} แต้ม`,
    statFail: "ลงแต้มสเตตัสไม่สำเร็จ",
    statReasons: {
      "bad-request": "คำขอไม่ถูกต้อง",
      "unknown-stat": "ไม่มีค่าสเตตัสนี้",
      "nothing-to-add": "ยังไม่ได้เลือกแต้มที่จะลง",
      "not-enough-points": "แต้มสเตตัสไม่พอ",
      "over-cap": "ค่าสเตตัสถึงสูงสุดแล้ว",
    } as Record<string, string>,
  },
  /**
   * (will 14 ธ.ค. คลัง N10) หน้าต่างคลัง · **ชั่วคราว ทุกข้อความเป็นข้อเสนอ รอเจ้าของอนุมัติคำและภาพจาก Codex** · ไม่มีค่าฝาก (ไม่แสดงเหรียญ)
   * จำนวนช่องคลังเป็นค่าทดลอง มาจากเซิร์ฟเวอร์
   */
  storage: {
    title: "คลังเก็บของ",
    bagTitle: "กระเป๋า",
    tempTag: "หน้าต่างชั่วคราว",
    slots: (used: number, max: number) => `${used} / ${max} ช่อง`,
    tip: "คลิกของเพื่อย้ายทั้งกอง · Shift+คลิก ครึ่งกอง · คลิกขวา ใส่จำนวน",
    /** (G8.19 แชมป์ · คำตามภาพ A ที่เจ้าของเลือก 16 ธ.ค. · "ถอน" ในภาพ = เบิกของออกจากคลัง) */
    /** ตัวเลขหลังจำนวนที่ใช้ในแถบความจุ (ภาพ A: "28 / 40 ช่อง" ตัวหนาเฉพาะ 28) */
    slotsOf: (max: number) => `/ ${max} ช่อง`,
    storageSearch: "ค้นหาในคลัง",
    bagSearch: "ค้นหาในกระเป๋า",
    allCategories: "ทุกหมวด",
    categoryLabel: (side: "storage" | "bag") => (side === "storage" ? "หมวดของในคลัง" : "หมวดของในกระเป๋า"),
    toBag: "ถอนเข้ากระเป๋า",
    toStorage: "ฝากเข้าคลัง",
    /** (G7.162 เจ้าของสั่ง 31 ธ.ค. 2026) ปุ่มเลือกว่าคลิกแล้วย้ายเท่าไร (คีย์ลัดอยู่ในปุ่ม) และกล่องใส่จำนวน */
    amount: {
      click: "คลิก =",
      all: "ทั้งกอง",
      half: "ครึ่งกอง",
      ask: "ใส่จำนวน",
      halfKey: "Shift",
      askKey: "คลิกขวา",
      deposit: "ฝากกี่ชิ้น",
      withdraw: "ถอนกี่ชิ้น",
      trade: "แลกกี่ชิ้น",
      qty: "จำนวนที่จะย้าย",
      halfOf: "ครึ่ง",
      go: "ยืนยัน",
      cancel: "ยกเลิก",
      have: (n: string) => `มี ${n} ชิ้น`,
      limit: {
        have: (n: string) => `มีแค่ ${n} ชิ้น`,
        storage: (n: string) => `คลังเหลือที่อีก ${n} ชิ้น`,
        bag: (n: string) => `กระเป๋ารับน้ำหนักได้อีก ${n} ชิ้น`,
        trade: (n: string) => `แลกได้ครั้งละ ${n} ชิ้น`,
      },
    },
    lockedHint: "ของที่ล็อกไว้จะอยู่ในกระเป๋า",
    noMatch: "ไม่พบของที่ค้นหา",
    confirm: {
      title: (kind: "deposit" | "withdraw") => (kind === "deposit" ? "ฝากทั้งหมด" : "ถอนทั้งหมด"),
      body: (kind: "deposit" | "withdraw", move: number, filtered: boolean) =>
        `${kind === "deposit" ? "ฝาก" : "ถอน"}${filtered ? "ของที่แสดงอยู่" : "ของ"} ${move} กอง${kind === "deposit" ? "เข้าคลัง" : "เข้ากระเป๋า"}`,
      locked: (n: number) => `ข้าม ${n} กองที่ล็อกไว้`,
      hidden: (n: number) => `ไม่รวม ${n} กองที่ไม่ตรงคำค้นหรือหมวด`,
      yes: "ยืนยัน",
      no: "ยกเลิก",
    },
    close: "ปิดคลัง",
    deposited: (name: string, qty: number) => `ฝาก ${name} ×${qty} เข้าคลังแล้ว`,
    withdrew: (name: string, qty: number) => `ถอน ${name} ×${qty} ออกจากคลังแล้ว`,
    fail: "ย้ายของไม่สำเร็จ",
    reasons: {
      "too-far": "อยู่ไกลเจ้าหน้าที่คลังเกินไป เดินเข้าไปใกล้อีกนิด",
      "not-storage": "ตรงนี้ไม่ใช่เจ้าหน้าที่คลัง",
      "not-found": "ไม่พบของชิ้นนี้",
      locked: "ของชิ้นนี้ล็อกอยู่ ปลดล็อกก่อนฝาก",
      bound: "ของชิ้นนี้ผูกกับตัวละคร ฝากคลังไม่ได้",
      "bad-qty": "จำนวนไม่ถูกต้อง",
      "not-enough": "ของไม่พอตามจำนวนที่ระบุ",
      "storage-full": "คลังเต็ม",
      "personal-locked": "ปลดล็อกคลังกับเรนเมื่อ Base Lv.10 หลังเปลี่ยนอาชีพ",
      "bag-full": "กระเป๋าหนักเกินไป ขายหรือฝากของก่อน",
      "storage-unavailable": "คลังปิดอยู่ชั่วคราว ลองใหม่อีกครั้ง",
      "account-required": "คลังรวมต้องใช้บัญชีเกม",
      "account-locked": "ยังไม่ปลดล็อกคลังรวม",
      "account-level": "ตัวละครต้องมี Base Lv.30",
      "account-item": "ไอเทมนี้โอนผ่านคลังรวมไม่ได้",
      "item-level": "เลเวลยังไม่ถึงที่อุปกรณ์กำหนด",
      "item-class": "อาชีพไม่ตรงกับอุปกรณ์",
      "account-quest": "ทำภารกิจของเรนให้สำเร็จก่อน",
      "account-coins": "เหรียญไม่พอสำหรับปลดล็อกคลังรวม",
      "account-stale": "คลังรวมมีการเปลี่ยนแปลง กรุณาเลือกไอเทมใหม่",
      "not-here": "ฝากของได้ในเมืองเท่านั้น",
    } as Record<string, string>,
    wallet: "เงินฝากไม่ได้",
    /** (N19) ปุ่มฝากทั้งหมด/เบิกทั้งหมด · **ชั่วคราว ข้อความเป็นข้อเสนอ รอเจ้าของอนุมัติคำ** */
    bulk: {
      depositAll: "ฝากทั้งหมด",
      withdrawAll: "ถอนทั้งหมด",
      running: (kind: "deposit" | "withdraw", done: number, total: number) => `${kind === "deposit" ? "กำลังฝาก" : "กำลังถอน"} ${done}/${total} กอง`,
      depositDone: (n: number) => `ฝากทั้งหมดแล้ว ${n} กอง`,
      withdrawDone: (n: number) => `ถอนทั้งหมดแล้ว ${n} กอง`,
      nothing: (kind: "deposit" | "withdraw", reason: string) => `${kind === "deposit" ? "ฝาก" : "ถอน"}ไม่ได้เลย: ${reason}`,
      partial: (kind: "deposit" | "withdraw", moved: number, total: number, reason: string) => `${kind === "deposit" ? "ฝาก" : "ถอน"}ได้ ${moved} จาก ${total} กอง หยุดเพราะ ${reason}`,
      nothingToMove: (kind: "deposit" | "withdraw") => (kind === "deposit" ? "ไม่มีของที่ฝากได้" : "คลังว่างอยู่"),
      cancelled: "ปิดหน้าต่างหรือเดินห่างเจ้าหน้าที่",
    },
  },
  /** (หัวหน้าเพิ่ม 13 ธ.ค. ร้านยา) ซื้อในแท็บซื้อของร้าน D2 และปุ่มใช้ยา · ราคา ฟื้น คูลดาวน์ เป็นค่าทดลอง ยังไม่อนุมัติ */
  potion: {
    brewed: (name: string, qty: number) => "ปรุง" + name + " สำเร็จ " + qty + " ขวด",
    brewFail: "ปรุงยาไม่สำเร็จ",
    brewReasons: {
      "too-far": "เดินเข้าไปใกล้พริมอีกนิดเพื่อปรุงยา",
      "not-shop": "ปรุงยาได้ที่ร้านของพริมเท่านั้น",
      "bad-qty": "จำนวนขวดที่ขอปรุงไม่ถูกต้อง",
      "unknown-recipe": "ไม่พบสูตรยานี้",
      "not-enough": "วัตถุดิบไม่พอ ตรวจจำนวนและของที่ล็อกไว้ในกระเป๋า",
      "bag-full": "กระเป๋าหนักเกินไป ขายหรือฝากของก่อนผสมยา",
    },
    bought: (name: string, qty: number, coins: string) => `ซื้อ ${name} ×${qty} จ่าย ${coins} เหรียญ`,
    chatBought: (name: string, qty: number, coins: string) => `ซื้อ ${name} ×${qty} จ่าย ${coins} เหรียญ`,
    buyFail: "ซื้อไม่สำเร็จ",
    buyReasons: {
      "too-far": "อยู่ไกลร้านเกินไป เดินเข้าไปใกล้อีกนิด",
      "not-shop": "ร้านนี้ไม่ขายของ",
      "not-for-sale": "ร้านไม่ขายของชิ้นนี้",
      "bad-qty": "จำนวนที่ซื้อไม่ถูกต้อง",
      "not-enough-coins": "เหรียญไม่พอ",
      "bag-full": "กระเป๋าหนักเกินไป ขายหรือฝากของก่อน",
      // (รอบ 2) ตะกร้าซื้อ
      "bad-cart": "ตะกร้าไม่ถูกต้อง",
      "empty-cart": "ตะกร้ายังว่าง",
      "too-many-lines": "ตะกร้ามีหลายรายการเกินไป",
      "duplicate-item": "มีของชนิดเดียวกันซ้ำในตะกร้า",
    } as Record<string, string>,
    /** (รอบ 2) ซื้อทั้งตะกร้าสำเร็จ: "ยาเล็ก ×3, ยากลาง ×1" */
    boughtCart: (lines: string, coins: string) => `ซื้อ ${lines} จ่าย ${coins} เหรียญ`,
    /** ปุ่มยืนยันซื้อปิดเพราะเซิร์ฟเวอร์รับครั้งละ 1 ชนิด ไม่เกินเพดาน (รอบ 1 · ไม่ใช้แล้วตั้งแต่ซื้อทั้งตะกร้า) */
    oneKindOnly: (max: number) => `ซื้อได้ครั้งละ 1 ชนิด ไม่เกิน ${max} ชิ้น`,
    used: (heal: number) => `ใช้ยาฟื้นพลัง +${heal} HP`,
    chatUsed: (name: string, heal: number) => `ใช้${name} ฟื้น ${heal} HP`,
    /** (ยา MP · ลูกทีม ข 14 ธ.ค.) */
    usedMp: (mp: number) => `ใช้ยาฟื้นมานา +${mp} MP`,
    chatUsedMp: (name: string, mp: number) => `ใช้${name} ฟื้น ${mp} MP`,
    useFail: "ใช้ยาไม่สำเร็จ",
    /** (G7.175) ใบวาปกลับเมือง · ทุกเหตุที่ใช้ไม่ได้ ใบไม่หาย */
    scroll: {
      use: "ใช้",
      bound: "ติดตัวละคร · ขาย แลก หรือฝากไม่ได้",
      used: (left: number) => `ใช้ใบวาปกลับเมืองแล้ว · เหลือ ${left} ใบ`,
      fail: "ใช้ใบวาปไม่สำเร็จ ลองอีกครั้ง",
      reasons: {
        "in-town": "อยู่ในเมืองแล้ว ไม่ต้องใช้ใบวาป",
        "not-here": "อยู่ในเมืองแล้ว ไม่ต้องใช้ใบวาป",
        dead: "ล้มอยู่ ใช้ใบวาปไม่ได้",
        duel: "ดวลอยู่ ใช้ใบวาปไม่ได้",
        trading: "แลกของอยู่ ใช้ใบวาปไม่ได้",
        rescuing: "กำลังช่วยเพื่อนลุก ใช้ใบวาปไม่ได้",
        "none-left": "ใบวาปกลับเมืองหมดแล้ว",
      } as Record<string, string>,
    },
    useReasons: {
      dead: "หมดแรงอยู่ ใช้ยาไม่ได้",
      "full-hp": "HP เต็มแล้ว",
      "full-mp": "MP เต็มแล้ว",
      cooldown: "ยายังไม่พร้อม รอคูลดาวน์",
      "none-left": "ไม่มียาฟื้นพลังในกระเป๋า",
      "not-usable": "ของชิ้นนี้ใช้ไม่ได้",
      "not-here": "ใช้ยาได้ในทุ่งเท่านั้น",
    } as Record<string, string>,
    /** (รอบ 2) แถบลัด: ลากยาจากกระเป๋าไปวางช่อง 1–8 (G2.12) */
    slotHint: "ลากยาจากกระเป๋ามาวาง · ลากออกเพื่อเอาออก",
    slotItemHint: (n: string) => `กด ${n} เพื่อใช้ · ลากออกเพื่อเอาออก`,
    slotOnlyUsable: "ช่องนี้ใส่ได้เฉพาะยาและใบวาปกลับเมือง",
    slotSet: (name: string, n: string) => `วาง${name}ที่ช่อง ${n}`,
    slotCleared: (n: string) => `เอาของออกจากช่อง ${n}`,
  },
  /** (ลูกทีม ง เฟส 2 14 ธ.ค.) แถบลัด 1–8 (สกิลและยาช่องไหนก็ได้ · G2.12) และกล่อง Shift / คลิก */
  hotbar: {
    dashLabel: "พุ่ง",
    basicLabel: "โจมตี",
    skillHint: (n: string) => `กด ${n} เพื่อใช้ · ลากออกเพื่อเอาออก`,
    emptyHint: (_n: string) => "ลากยาจากกระเป๋าหรือสกิลจากหน้าต่างสกิล (K) มาวาง",
    potionKeys: "ยาวางได้ที่ช่องของแถบลัด",
    /** (G2.27) ปุ่มเลือกหน้าของแถบลัด */
    page: (n: number) => `แถบสกิลหน้า ${n}`,
    skillCleared: (n: string) => `เอาสกิลออกจากช่อง ${n} · กด K ลากกลับมาได้`,
    skillSet: (name: string, n: string) => `วาง${name}ที่ช่อง ${n}`,
    /** (G5.128) แถบเพิ่งรู้จักอาชีพนี้: สกิลที่เรียนไว้ก่อนแล้วลงแถบให้ครั้งเดียว */
    classFilled: (count: number) => `สกิลที่เรียนไว้ ${count} ท่า ลงแถบและ AUTO ให้แล้ว`,
    /** (G5.121) อัปสกิลแล้วลงแถบเอง */
    autoPlaced: (list: string) => `ลงแถบและ AUTO แล้ว · ${list}`,
    barFull: (names: string) => handWords(`แถบเต็ม · ลาก${names}ไปทับช่องที่ต้องการ`, `แถบเต็ม · แตะ${names} แล้วแตะช่องที่ต้องการ`),
    skillCannot: "สกิลนี้วางบนแถบลัดไม่ได้",
    notLearned: (name: string) => `ยังไม่ได้เรียน${name}`,
    /** (G2.12) พักหายใจลึก (สกิล Novice) ฟื้นเลือดแล้ว · hp = ที่ฟื้นจริงจากเซิร์ฟเวอร์ */
    breathHealed: (hp: number) => `พักหายใจลึก ฟื้น +${hp} HP`,
  },
  pickupFail: {
    "not-found": "ของชิ้นนี้ไม่อยู่แล้ว",
    "not-yet-yours": "ยังเก็บไม่ได้ เจ้าของมีสิทธิ์เก็บก่อน 10 วินาที",
    "too-far": "อยู่ไกลเกินไป เดินเข้าไปใกล้อีกนิด",
    "bag-full": "กระเป๋าหนักเกินไป ขายหรือฝากของก่อน",
  } satisfies Record<PickupFailReason, string>,
};

/** เหตุผลที่เซิร์ฟเวอร์ปฏิเสธ แปลเป็นไทย ถ้าไม่รู้จักแสดงรหัสเดิม */
const REJECT_REASONS: Record<string, string> = {
  "knife-no-target": "เลือกมอนที่อยู่ในระยะขว้างมีดและไม่มีสิ่งกีดขวาง",
  "shadow-no-target": "ขยับเข้าใกล้มอนหรือเลือกเป้าที่มีที่ว่างด้านหลัง",
  cooldown: "ยังใช้ไม่ได้ รอคูลดาวน์",
  // (ลูกทีม ก 14 ธ.ค.) ใช้สกิลแต่มานาไม่พอ (เซิร์ฟเวอร์ตอบ หรือฉากทายไว้ก่อนส่ง)
  "no-mp": "มานาไม่พอ",
  "too-far": "เป้าอยู่ไกลเกินไป",
  "out-of-range": "เป้าอยู่ไกลเกินไป",
  "no-target": "ไม่มีเป้าให้ตี",
  "mage-no-target": "ไม่มีเป้าในระยะ หรือมีสิ่งกีดขวาง",
  "invalid-target": "เป้านี้ตีไม่ได้",
  dead: "ตัวละครหมดแรงอยู่",
  "getting-up": "กำลังลุกขึ้น",
  busy: "กำลังทำท่าอื่นอยู่",
  "unknown-skill": "ยังไม่มีสกิลนี้",
  // (G5.19) สกิลที่เริ่มระดับ 0 ต้องลงแต้มก่อน (เซิร์ฟเวอร์ตรวจระดับ ≥ 1)
  "not-learned": "ยังไม่ได้เรียนสกิลนี้ ลงแต้มในหน้าต่างสกิลก่อน",
  // (G2.12 · ทีม H G5.81) พักหายใจลึกตอน HP เต็ม · Novice ใช้หรือลงแต้มสกิลอาชีพ
  "full-hp": "HP เต็มแล้ว",
  "class-locked": "สกิลของอาชีพนี้ใช้ได้หลังเปลี่ยนอาชีพ ตอนนี้ใช้สกิล Novice",
  "rate-limited": "ส่งคำขอถี่เกินไป",
  "no-combat": "ในเมืองต่อสู้ไม่ได้",
  "not-interactive": "คนนี้ยังไม่มีเรื่องจะคุย",
  "unknown-target": "ไม่พบคนที่จะคุยด้วย",
  "bad-request": "คำขอไม่ถูกต้อง",
  transferring: "กำลังเดินทางไปแมพอื่น",
  "dash-cooldown": "ยังพุ่งไม่ได้ รอคูลดาวน์",
  "dash-busy": "ตอนนี้พุ่งไม่ได้",
  "dash-bad-direction": "ทิศพุ่งไม่ถูกต้อง",
  // (ลูกทีม ค รอบ 11) ร้าน D2 ปฏิเสธก่อนตัดสิน
  "shop-unavailable": "ร้านปิดอยู่ชั่วคราว ลองใหม่อีกครั้ง",
  "save-error": "บันทึกไม่สำเร็จ ลองใหม่อีกครั้ง",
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
