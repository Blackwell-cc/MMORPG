// (G15.88 G15.96 แชมป์ 3 ม.ค. 2027 · เจ้าของสั่ง) NPC นักผจญภัยในเมือง ยืนอยู่กับที่เหมือน NPC ทั่วไป: ที่ยืน จำนวน และคำแนะนำสั้น
// ภาพตกแต่งบนเครื่องผู้เล่นเท่านั้น: ไม่อยู่ในสถานะของห้อง ไม่นับเป็นผู้เล่น ไม่คุยกับเซิร์ฟเวอร์
// คำพูดขึ้นกับเวลาเซิร์ฟเวอร์อย่างเดียว ทุกคนในเมืองจึงเห็นกล่องเดียวกันพร้อมกัน
import { TRADE_MIN_LEVEL } from "@upclass/shared/player-interaction.ts";
import { DEATH } from "@upclass/shared/data/death.ts";
import { PARTY_BONUSES } from "@upclass/shared/data/party.ts";
import { LOOT_PRIORITY_MS } from "@upclass/shared/constants.ts";
import { SPAR } from "@upclass/shared/sparring.ts";
import { bubbleMs } from "./chat-bubble.ts";

export const ADVENTURER = {
  tipEveryMs: 20_000,
  tipJitterMs: 5_000,
} as const;

/** จอสัมผัสใช้สองคนแรก */
export const adventurerCount = (touch: boolean): number => (touch ? 2 : ADVENTURERS.length);

export type AdventurerLook = "swordsman" | "mage" | "novice";

export interface Adventurer {
  /** บทบาท ไม่ใช่ชื่อคน และมีคำว่า NPC เสมอ */
  label: string;
  kind: AdventurerLook;
  /** หน้าและทรงผมแบบเดียวกับตัวผู้เล่น · lite = จอสัมผัส: ใช้แค่สองทรงที่เป็นทรงตั้งต้นของเกม ต่างกันที่สีผม (ไม่โหลดหน้าและผมเพิ่มอีกราว 0.9 MB) */
  appearance: string;
  lite: string;
  /** จุดเท้า (หน่วยโลก) */
  x: number;
  y: number;
  /** มุมที่หัน (องศา 0 = ขวา 90 = ลงล่าง) */
  look: number;
}

/** ยืนริมทาง ไม่บังร้าน ตลาดโลก จุดเกิด และ NPC เควส */
export const ADVENTURERS: readonly Adventurer[] = [
  { label: "นักดาบพเนจร · NPC", kind: "swordsman", appearance: "M02:5:0", lite: "M01:5:0", x: 3200, y: 2440, look: 0 },
  { label: "นักเวทฝึกหัด · NPC", kind: "mage", appearance: "F03:4:0", lite: "M08:4:0", x: 4480, y: 2230, look: 160 },
  { label: "นักเดินทางมือใหม่ · NPC", kind: "novice", appearance: "F05:3:0", lite: "M01:2:0", x: 3830, y: 3020, look: -60 },
];

const mod = (a: number, n: number): number => ((a % n) + n) % n;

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
  return { speaker: Math.floor(roll(round + 7919) * count), text, startAt, endAt };
}
