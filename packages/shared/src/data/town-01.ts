// ลานกิลด์ หมู่บ้านนักผจญภัย (town-01) · ผังทดสอบ 1 จอ · เจ้าของไฟล์: หัวหน้า (12 ธันวาคม 2026)
//
// ภาพพื้น: Codex previews/main-town/village/scale/square.png (1672 × 941) จาก codex/village-handoff-v68 @ bf304f1
// วาดเต็มโลก 1920 × 1080 แบบ 1:1 กับภาพอ้างอิง plaza.png (Warrior ส่วนที่มองเห็นสูง ≈ 127 เท่าทุ่ง)
// อาคาร ต้นไม้ รั้ว กระดาน ศาลา วาดติดอยู่ในภาพพื้นแล้ว (paintedInGround) ผังนี้มีแต่ขอบชนที่ลากตามภาพ
//
// กติกาการลาก: ของเตี้ย (รั้ว ดงดอกไม้) กั้นที่ขอบบนของภาพ ไม่ใช่ที่โคน เท้าตัวละครจึงไม่เข้าไปซ้อนภาพที่ควรบังตัว
// (ภาพพื้นเป็นชั้นเดียว วาดของบังตัวละครไม่ได้ ขอ Codex แยกชั้นแล้วใน coord/visual-integration-v68.md)
// ทางเดินได้: ลานดิน บันไดหน้ากิลด์ ถนนตะวันตกเฉียงเหนือ ถนนตะวันออก และทางใต้ไปทุ่งใบอ่อน

import type { ColliderShape, MapLayout, PropDef, PropPlacement } from "./maps.ts";

export const TOWN_01_SOURCE = {
  branch: "codex/village-handoff-v68",
  commit: "bf304f10952b4b198b31556c39d47432b9974c5b",
  ground: "previews/main-town/village/scale/square.png",
  reference: "previews/main-town/village/scale/reference.json",
} as const;

const defs: Record<string, PropDef> = {};
const props: PropPlacement[] = [];

/** กล่องกั้นจาก (x0, y0) ถึง (x1, y1) พิกัดโลก · จุดยึดอยู่กลางขอบล่าง (โคน) ตามสัญญาของประกอบ */
function block(id: string, label: string, x0: number, y0: number, x1: number, y1: number): void {
  const w = x1 - x0;
  const h = y1 - y0;
  const shape: ColliderShape = { shape: "rect", dx: 0, dy: -h / 2, w, h };
  defs[`town.${id}`] = { id: `town.${id}`, label, colliders: [shape], height: h };
  props.push({ id: `town.${id}`, x: x0 + w / 2, y: y1 });
}

/** วงกั้นที่ (x, y) */
function post(id: string, label: string, x: number, y: number, r: number): void {
  defs[`town.${id}`] = { id: `town.${id}`, label, colliders: [{ shape: "circle", dx: 0, dy: 0, r }], height: r * 2 };
  props.push({ id: `town.${id}`, x, y });
}

/**
 * แนวรั้วเฉียง: กั้นทุกอย่างที่อยู่ใต้เส้นหัวรั้ว (เส้นต่อจุด points) ลงไปถึง bottom
 * แบ่งเป็นกล่องกว้าง step ขอบบนของแต่ละกล่องใช้ค่ากลางช่วง (คลาดจากเส้นไม่เกินครึ่งความชัน × step)
 */
function fenceBelow(id: string, label: string, points: readonly (readonly [number, number])[], bottom: number, step = 40): void {
  const x0 = points[0]![0];
  const x1 = points[points.length - 1]![0];
  const lineY = (x: number): number => {
    for (let i = 1; i < points.length; i++) {
      const [ax, ay] = points[i - 1]!;
      const [bx, by] = points[i]!;
      if (x <= bx) return ay + ((by - ay) * (x - ax)) / (bx - ax);
    }
    return points[points.length - 1]![1];
  };
  let n = 0;
  for (let x = x0; x < x1; x += step) {
    const xe = Math.min(x1, x + step);
    const top = Math.round(lineY((x + xe) / 2));
    block(`${id}-${n++}`, label, x, top, xe, bottom);
  }
}

// ---------- ฝั่งเหนือ: อาคารกิลด์ บันได ต้นไม้ บ้าน ----------
block("guild-hall", "อาคารกิลด์", 600, 0, 1330, 228);
block("stair-west", "ราวบันไดและหินซ้าย", 700, 228, 845, 345);
block("stair-east", "ราวบันไดและหินขวา", 1080, 200, 1340, 340);
block("bed-west", "ดงดอกไม้ข้างกระดาน", 600, 228, 700, 368);
block("quest-board", "กระดานภารกิจ", 395, 235, 600, 425);
block("bed-board", "ดงดอกไม้หลังรั้ว", 185, 235, 395, 405);
block("tree-west", "ต้นไม้ใหญ่และบ้านปล่องไฟ", 175, 40, 600, 240);
block("tree-west-top", "พุ่มไม้ริมถนน", 200, 0, 600, 40);
block("house-nw", "บ้านมุมซ้ายบน", 0, 0, 75, 140);
block("banner-nw", "ธงและพุ่มไม้ริมถนน", 110, 130, 175, 250);
block("fence-nw", "รั้วซ้ายบน", 60, 215, 255, 262);
post("fence-nw-0", "รั้วเฉียงซ้าย", 90, 280, 12);
post("fence-nw-1", "รั้วเฉียงซ้าย", 115, 300, 12);
post("fence-nw-2", "รั้วเฉียงซ้าย", 135, 322, 12);
post("fence-nw-3", "รั้วเฉียงซ้าย", 150, 346, 12);
post("fence-nw-4", "รั้วเฉียงซ้าย", 165, 370, 12);
post("fence-nw-5", "รั้วเฉียงซ้าย", 178, 395, 12);
block("fence-west", "รั้วขอบซ้าย", 0, 410, 30, 470);
block("tree-east", "ต้นไม้ใหญ่ขวาบน", 1330, 0, 1745, 205);
block("house-east", "บ้านเล็กขวาบน", 1745, 100, 1800, 205);
block("bush-east", "พุ่มไม้หลังม้านั่ง", 1340, 205, 1410, 300);
block("bench", "ม้านั่ง", 1340, 300, 1425, 378);
block("pavilion", "ศาลาพักและลังไม้", 1410, 205, 1670, 415);
block("fence-ne", "รั้วขวาบนและธง", 1665, 205, 1810, 425);
block("house-ne", "บ้านมุมขวาบน", 1845, 0, 1920, 140);
block("bush-ne", "พุ่มไม้ขอบขวา", 1895, 380, 1920, 475);

// ---------- ฝั่งใต้: รั้วเฉียงสองฝั่งทางลงทุ่ง บ้าน ธง ----------
// หัวรั้วฝั่งซ้ายล่าง วัดจากภาพ 1920 × 1080
fenceBelow("fence-sw", "รั้วซ้ายล่าง บ้านและพุ่มไม้", [[120, 740], [240, 785], [390, 865], [500, 910], [610, 950], [700, 995]], 1080);
block("edge-sw", "ธงและพุ่มไม้ขอบซ้าย", 0, 600, 120, 1080);
block("flowers-sw", "ดอกไม้ข้างทางใต้", 700, 935, 785, 1080);
// หัวรั้วฝั่งขวาล่าง
fenceBelow("fence-se", "รั้วขวาล่าง บ้านและพุ่มไม้", [[1195, 1000], [1300, 940], [1440, 870], [1560, 840], [1660, 790], [1760, 750], [1790, 738]], 1080);
block("flowers-se", "ดอกไม้ข้างทางใต้", 1125, 950, 1195, 1080);
block("edge-se", "ธงและพุ่มไม้ขอบขวา", 1790, 610, 1920, 1080);

// ---------- ตัวละครที่ยืนนิ่ง (ตำแหน่งเท้าจาก reference.json) ----------
// ยามสองคนยืนบนขอบราวบันได ซึ่งกั้นอยู่แล้ว ไม่ต้องเพิ่มวง
post("npc-clerk", "เจ้าหน้าที่กิลด์", 1175, 525, 18);

/** ตำแหน่งที่ระบบเมืองใช้ (เท้า NPC และจุดยืนหน้ากระดาน) พิกัดโลก ตรงกับ reference.json ของ Codex */
export const TOWN_01_SPOTS = {
  clerk: { x: 1175, y: 525 },
  /** โคนกระดานภารกิจ (กลางขอบล่างของภาพกระดาน) จุดโต้ตอบวัดจากตรงนี้ ป้ายชื่ออยู่สูงกว่านี้ที่ (491, 241) */
  board: { x: 495, y: 425 },
  guardWest: { x: 776, y: 335 },
  guardEast: { x: 1143, y: 335 },
} as const;

export const TOWN_01_DEFS: Readonly<Record<string, PropDef>> = defs;

/** ลานกิลด์ 1 จอ · ทางใต้กลับทุ่งใบอ่อน (ยังไม่เปิด จนกว่าระบบย้ายแมพจะพร้อม) */
export const TOWN_01: MapLayout = {
  id: "town-01",
  width: 1920,
  height: 1080,
  // จุดยืนของ Warrior ในภาพอ้างอิง plaza.png
  spawn: { x: 950, y: 579, clearRadius: 60 },
  paintedInGround: true,
  props,
  landmarks: [
    { id: "guild", name: "กิลด์นักผจญภัย", x: 960, y: 300 },
    { id: "board", name: "กระดานภารกิจ", x: 495, y: 470 },
    { id: "pavilion", name: "ศาลาพัก", x: 1540, y: 440 },
  ],
  links: [
    { id: "meadow", label: "ทุ่งใบอ่อน", x: 955, y: 1062, radius: 40, arrive: { x: 955, y: 950 }, to: "meadow-01" },
  ],
};
