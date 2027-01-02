// (G15.88 แชมป์ 2 ม.ค. 2027 · เจ้าของสั่ง) NPC นักผจญภัยเดินเล่นในเมือง: เส้นทาง เวลาเดิน เวลาพัก และคำแนะนำในกล่องพูด · ไม่วาด ไม่แตะ DOM
// ภาพตกแต่งบนเครื่องผู้เล่นเท่านั้น: ไม่อยู่ในสถานะของห้อง ไม่นับเป็นผู้เล่น ไม่อยู่บนแผนที่ เลือกหรือคลิกไม่ได้ (ตัววาด art/town/adventurers.ts)
// ตำแหน่งขึ้นกับเวลาเซิร์ฟเวอร์อย่างเดียว ทุกคนจึงเห็นตัวเดียวกันอยู่ที่เดียวกัน · test/town-adventurers.test.ts ตรวจกับขอบชนจริงของเมือง
import { TRADE_MIN_LEVEL } from "@upclass/shared/player-interaction.ts";
import { DEATH } from "@upclass/shared/data/death.ts";
import { PARTY_BONUSES } from "@upclass/shared/data/party.ts";
import { LOOT_PRIORITY_MS } from "@upclass/shared/constants.ts";
import { SPAR } from "@upclass/shared/sparring.ts";
import { bubbleMs } from "./chat-bubble.ts";

export const ADVENTURER = {
  /** เดินช้า (หน่วยโลกต่อวินาที) · ผู้เล่นเดิน 242 */
  speed: 95,
  /** ทุกคนเริ่มออกเดินจากจุดพักทุกเท่านี้ · เวลาพัก = ที่เหลือหลังเดินถึง */
  slotMs: 24_000,
  /** เดินถึงจุดถัดไปภายในเท่านี้ · ไม่เกินครึ่งช่วง คนที่ 1 กับ 2 จึงไม่เดินพร้อมกัน = ไม่มีตอนที่ทุกคนเดินหมด */
  walkMaxMs: 12_000,
  tipEveryMs: 20_000,
  tipJitterMs: 5_000,
} as const;

/** คนน้อยทั้งเซิร์ฟเวอร์ (ต่ำกว่านี้) = เดินเล่นหลายคน */
export const QUIET_UNDER = 10;

/** ตัดสินครั้งเดียวตอนเข้าเมือง · ยังไม่รู้จำนวนคน = ใช้จำนวนน้อย (ไม่โหลดเกินจำเป็น) */
export function adventurerCount(online: number | undefined, touch: boolean): number {
  const quiet = online !== undefined && online < QUIET_UNDER;
  return touch ? (quiet ? 4 : 2) : quiet ? 6 : 3;
}

export type AdventurerLook = "swordsman" | "mage" | "novice";

/** x y = จุดเท้า · look = มุมที่หันตอนพัก (องศา 0 = ขวา 90 = ลงล่าง) · ไม่มี look = ทางผ่าน ไม่หยุด */
export interface RoutePoint { x: number; y: number; look?: number }

export interface Adventurer {
  /** บทบาท ไม่ใช่ชื่อคน และมีคำว่า NPC เสมอ */
  label: string;
  look: AdventurerLook;
  /** หน้าและทรงผมแบบเดียวกับตัวผู้เล่น · lite = จอสัมผัส: ใช้แค่สองทรงที่เป็นทรงตั้งต้นของเกม ต่างกันที่สีผม (ไม่โหลดหน้าและผมเพิ่มอีกราว 0.9 MB) */
  appearance: string;
  lite: string;
  /** ออกเดินช้ากว่าต้นช่วงเท่านี้ (ms) */
  offsetMs: number;
  /** วนตามลำดับ จุดแรกต้องเป็นจุดพัก */
  route: readonly RoutePoint[];
}

/** ลำดับ = ลำดับที่ใช้ (2 3 4 หรือ 6 คนแรก) · มือถือใช้ 4 คนแรก */
export const ADVENTURERS: readonly Adventurer[] = [
  { label: "นักดาบพเนจร · NPC", look: "swordsman", appearance: "M02:5:0", lite: "M01:5:0", offsetMs: 0, route: [
    { x: 3400, y: 2085, look: 150 }, { x: 3570, y: 2110 }, { x: 3590, y: 2380 },
    { x: 3640, y: 2500, look: -40 },
    { x: 3690, y: 2930, look: 90 }, { x: 3640, y: 2560 }, { x: 3600, y: 2490 }, { x: 3420, y: 2490 },
    { x: 3200, y: 2440, look: -90 }, { x: 3385, y: 2410 }, { x: 3385, y: 2300 },
  ] },
  { label: "นักเวทฝึกหัด · NPC", look: "mage", appearance: "F03:4:0", lite: "M08:4:0", offsetMs: 12_000, route: [
    { x: 3690, y: 1540, look: 60 }, { x: 3980, y: 1980, look: 110 }, { x: 3590, y: 2010, look: 30 },
  ] },
  { label: "นักเดินทางมือใหม่ · NPC", look: "novice", appearance: "F05:3:0", lite: "M01:2:0", offsetMs: 6_000, route: [
    { x: 4240, y: 3030, look: -60 }, { x: 3830, y: 3020, look: 180 }, { x: 3770, y: 2610, look: -90 }, { x: 3830, y: 2990 },
  ] },
  { label: "นักดาบฝึกหัด · NPC", look: "swordsman", appearance: "M04:1:0", lite: "M01:1:0", offsetMs: 18_000, route: [
    { x: 4480, y: 2230, look: 160 }, { x: 4660, y: 2080 }, { x: 4740, y: 1690, look: 0 }, { x: 4620, y: 1300, look: 200 }, { x: 4740, y: 1600 }, { x: 4720, y: 1900 }, { x: 4660, y: 2080 },
  ] },
  { label: "นักเวทพเนจร · NPC", look: "mage", appearance: "M08:9:0", lite: "M08:9:0", offsetMs: 3_000, route: [
    { x: 5990, y: 1560, look: 190 }, { x: 6260, y: 1990, look: -30 }, { x: 6140, y: 2100 },
    { x: 6200, y: 2390, look: 180 }, { x: 6110, y: 2100 },
  ] },
  { label: "นักผจญภัยมือใหม่ · NPC", look: "novice", appearance: "M01:2:0", lite: "M01:3:0", offsetMs: 15_000, route: [
    { x: 2920, y: 2120, look: 30 }, { x: 2890, y: 2560, look: -40 }, { x: 3070, y: 2540 },
    { x: 3150, y: 2900, look: 90 }, { x: 3070, y: 2540 }, { x: 2920, y: 2400 },
  ] },
];

export interface Leg {
  from: RoutePoint;
  /** จุดที่เดินผ่านตามลำดับ จุดสุดท้าย = จุดพักถัดไป */
  path: readonly RoutePoint[];
  length: number;
  walkMs: number;
}

export function legsOf(route: readonly RoutePoint[]): Leg[] {
  const legs: Leg[] = [];
  const stops = route.flatMap((p, i) => (p.look === undefined ? [] : [i]));
  for (const [n, at] of stops.entries()) {
    const next = stops[(n + 1) % stops.length]!;
    const path: RoutePoint[] = [];
    for (let i = (at + 1) % route.length; ; i = (i + 1) % route.length) {
      path.push(route[i]!);
      if (i === next) break;
    }
    let length = 0, p = route[at]!;
    for (const q of path) { length += Math.hypot(q.x - p.x, q.y - p.y); p = q; }
    legs.push({ from: route[at]!, path, length, walkMs: (length / ADVENTURER.speed) * 1000 });
  }
  return legs;
}

const LEGS = ADVENTURERS.map((a) => legsOf(a.route));
const mod = (a: number, n: number): number => ((a % n) + n) % n;

export interface AdventurerPose { x: number; y: number; /** เรเดียน */ facing: number; walking: boolean }

/** คนที่ index อยู่ตรงไหน ณ เวลาเซิร์ฟเวอร์นี้ */
export function adventurerAt(index: number, serverNow: number): AdventurerPose {
  const legs = LEGS[index]!, t = serverNow - ADVENTURERS[index]!.offsetMs;
  const leg = legs[mod(Math.floor(t / ADVENTURER.slotMs), legs.length)]!;
  let left = (mod(t, ADVENTURER.slotMs) / 1000) * ADVENTURER.speed;
  let p = leg.from;
  for (const q of leg.path) {
    const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy);
    if (left < d) return { x: p.x + (dx * left) / d, y: p.y + (dy * left) / d, facing: Math.atan2(dy, dx), walking: true };
    left -= d;
    p = q;
  }
  return { x: p.x, y: p.y, facing: ((p.look ?? 90) * Math.PI) / 180, walking: false };
}

const bonus = (kind: (typeof PARTY_BONUSES)[number]["kind"]) => PARTY_BONUSES.find((b) => b.kind === kind)!;
const seconds = (ms: number): number => Math.round(ms / 1000);

/** คำแนะนำสั้น ตัวเลขทุกตัวอ่านจากกติกาจริง · touch = คำของนิ้วแตะ · ห้ามพูดถึงอัตรา EXP อาชีพขั้น 2 หรือลิงก์ */
export function townTips(touch: boolean): readonly string[] {
  const carry = bonus("carry"), drop = bonus("drop");
  return [
    "อยากรับเควส ไปหาเจ้าหน้าที่กิลด์ที่หน้ากิลด์ได้เลย",
    touch ? "เปิดแผนที่ ดูทางไปแมพอื่นได้" : "กด M เปิดแผนที่ ดูทางไปแมพอื่นได้",
    touch ? "ปุ่มพุ่งใช้หลบท่าของมอนสเตอร์ได้" : "กด Shift พุ่งหลบท่าของมอนสเตอร์ได้",
    "พักในเมือง เลือดและมานาจะค่อย ๆ ฟื้นจนเต็ม",
    `ตลาดโลกซื้อได้ทุกเลเวล ส่วนลงขายต้อง Lv. ${TRADE_MIN_LEVEL} ขึ้นไป`,
    `ปาร์ตี้ออนไลน์ครบ ${carry.members} คน แบกของได้เพิ่ม ${carry.pct}%`,
    `ปาร์ตี้ออนไลน์ครบ ${drop.members} คน โอกาสดรอปไอเทมเพิ่ม ${drop.pct}%`,
    "เลือดตอนประลองแยกจากเลือดจริง แพ้ก็ไม่ตาย",
    `ประลองสู้กัน ${seconds(SPAR.round)} วินาที หมดเวลาแล้วใครเหลือเลือดกี่ % มากกว่าชนะ`,
    "เครื่องประดับใส่ได้ 2 ชิ้นพร้อมกันนะ",
    "อยู่ไกลเมืองเมื่อไร ใช้ใบวาปกลับเมืองได้นะ",
    `เพื่อนในปาร์ตี้ล้ม ยืนข้าง ๆ แล้วดึงขึ้น ${seconds(DEATH.partyRescuePullMs)} วินาที`,
    "ล็อกของชิ้นโปรดไว้ จะได้ไม่เผลอขาย",
    `ของที่เราล่าได้ คนอื่นยังเก็บไม่ได้ ${seconds(LOOT_PRIORITY_MS)} วินาทีแรก`,
  ];
}

export interface TownTip { speaker: number; text: string; startAt: number; endAt: number }

/** สุ่มแบบคงที่จากเลขรอบ 0–1 (ทุกเครื่องได้ค่าเดียวกัน) */
function roll(n: number): number {
  let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 2 ** 32;
}

/** กล่องพูดเดียวของทั้งเมืองตอนนี้ · เริ่มห่างกัน 15–25 วินาที คนพูดคือคนที่ยืนพักอยู่ */
export function townTipAt(serverNow: number, count: number, touch: boolean): TownTip | undefined {
  if (count <= 0) return undefined;
  const round = Math.floor(serverNow / ADVENTURER.tipEveryMs);
  const startAt = round * ADVENTURER.tipEveryMs + Math.floor(roll(round) * ADVENTURER.tipJitterMs);
  const tips = townTips(touch);
  const text = tips[mod(round * 5, tips.length)]!; // 5 กับ 14 ไม่มีตัวหารร่วม = วนครบทุกข้อก่อนซ้ำ
  const endAt = startAt + bubbleMs(text);
  if (serverNow < startAt || serverNow >= endAt) return undefined;
  const first = Math.floor(roll(round + 7919) * count);
  for (let i = 0; i < count; i++) {
    const speaker = (first + i) % count;
    if (!adventurerAt(speaker, startAt).walking) return { speaker, text, startAt, endAt };
  }
  return undefined;
}
