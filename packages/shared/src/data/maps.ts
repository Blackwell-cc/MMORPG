// ผังแมพและขอบชนของของประกอบ · เจ้าของไฟล์: หัวหน้า (เพิ่ม 12 ธันวาคม 2026)
// หน่วยเป็นพิกเซลในโลก วัดจากจุดยึดที่โคนของแต่ละชิ้น (ตามสัญญา coord/codex-request-v63.md ข้อ P1)
//
// ตอนนี้เป็นผัง **ชั่วคราว**: ลากตามต้นไม้ หิน รั้ว และลำธารที่วาดติดอยู่ในภาพพื้นต้นแบบ V34
// (ภาพ 1672×941 ขยาย 1.70 เท่า วางกลางแมพ: โลก x = ภาพ x × 1.7 − 221, โลก y = ภาพ y × 1.7)
// พอ Codex ส่งพื้นล้วน ของประกอบ และ meadow-01.layout.json มา จะแทนที่ทั้งไฟล์นี้ได้โดยไม่แก้กติกาการชน

/** ขอบชน 1 ชิ้น วัดจากจุดยึด · กล่องเป็นแนวตรงตามแกน (ไม่หมุน) จุด (dx, dy) คือกลางกล่อง */
export type ColliderShape =
  | { shape: "circle"; dx: number; dy: number; r: number }
  | { shape: "rect"; dx: number; dy: number; w: number; h: number };

export interface PropDef {
  id: string;
  /** ชื่อไทยไว้ดูในเครื่องมือ */
  label: string;
  colliders: readonly ColliderShape[];
  /** ความสูงที่แสดง ใช้วาดภาพชั่วคราวและกะส่วนที่บังตัวละคร */
  height: number;
}

/** 1 ชิ้นบนแมพ รูปแบบเดียวกับ meadow-01.layout.json ที่ขอ Codex */
export interface PropPlacement {
  id: string;
  x: number;
  y: number;
  /** กลับซ้ายขวา ขอบชนกลับตามด้วย */
  flip?: boolean;
}

export interface MapLayout {
  id: string;
  width: number;
  height: number;
  /** จุดเกิดผู้เล่น ห้ามมีขอบชนในรัศมี clearRadius */
  spawn: { x: number; y: number; clearRadius: number };
  /**
   * true = ภาพของประกอบวาดติดอยู่ในพื้นแล้ว (ผังชั่วคราว) ตัววาดภาพจริงไม่ต้องวาดซ้ำ
   * ตัววาดชั่วคราว (?art=0) และโหมดดูขอบชนยังวาดรูปทรงให้เห็นได้
   */
  paintedInGround: boolean;
  props: readonly PropPlacement[];
}

const circle = (r: number, dx = 0, dy = 0): ColliderShape => ({ shape: "circle", dx, dy, r });

export const PROP_DEFS: Readonly<Record<string, PropDef>> = {
  "temp.tree": { id: "temp.tree", label: "ต้นไม้ใหญ่ (ชั่วคราว)", colliders: [circle(30)], height: 230 },
  "temp.pine": { id: "temp.pine", label: "ต้นสน (ชั่วคราว)", colliders: [circle(26)], height: 220 },
  "temp.rock.big": { id: "temp.rock.big", label: "หินใหญ่ (ชั่วคราว)", colliders: [circle(78, 0, -30)], height: 120 },
  "temp.rock.small": { id: "temp.rock.small", label: "หินเล็ก (ชั่วคราว)", colliders: [circle(34, 0, -10)], height: 50 },
  "temp.bush": { id: "temp.bush", label: "พุ่มไม้ (ชั่วคราว)", colliders: [circle(56, 0, -30)], height: 110 },
  "temp.post": { id: "temp.post", label: "เสารั้ว (ชั่วคราว)", colliders: [circle(16)], height: 70 },
  "temp.sign": { id: "temp.sign", label: "ป้ายทาง (ชั่วคราว)", colliders: [circle(14)], height: 110 },
  "temp.water": { id: "temp.water", label: "ลำธาร (ชั่วคราว)", colliders: [circle(58)], height: 0 },
};

/** แปลงตำแหน่งบนภาพพื้นต้นแบบ (1672×941) เป็นพิกเซลในโลก · ใช้เฉพาะผังชั่วคราวนี้ */
const fromGround = (id: string, ix: number, iy: number): PropPlacement => ({
  id,
  x: Math.round(ix * 1.7 - 221),
  y: Math.round(iy * 1.7),
});

/** จุดเรียงตามเส้น ใช้ทำรั้วและลำธารจากวงกลมต่อกัน */
function chain(id: string, points: readonly (readonly [number, number])[], every: number): PropPlacement[] {
  const out: PropPlacement[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, ay] = points[i]!;
    const [bx, by] = points[i + 1]!;
    const len = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.round(len / every));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) out.push(fromGround(id, ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n));
  }
  return out;
}

/** ทุ่งใบอ่อน 1 · ผังชั่วคราวตามภาพพื้น V34 (ตำแหน่งในวงเล็บเป็นพิกัดบนภาพต้นแบบ) */
export const MEADOW_01: MapLayout = {
  id: "meadow-01",
  width: 2400,
  height: 1600,
  spawn: { x: 1200, y: 800, clearRadius: 220 },
  paintedInGround: true,
  props: [
    // แถวบน
    fromGround("temp.tree", 205, 122),
    fromGround("temp.tree", 325, 178),
    fromGround("temp.bush", 478, 108),
    fromGround("temp.bush", 432, 150),
    fromGround("temp.rock.big", 688, 92),
    ...chain("temp.post", [[524, 136], [600, 102], [668, 76]], 24),
    fromGround("temp.tree", 836, 146),
    fromGround("temp.tree", 1000, 68),
    fromGround("temp.rock.small", 1150, 100),
    fromGround("temp.bush", 1216, 86),
    fromGround("temp.tree", 1370, 96),
    fromGround("temp.tree", 1532, 14),
    // ขวา
    fromGround("temp.pine", 1543, 344),
    fromGround("temp.tree", 1470, 512),
    fromGround("temp.rock.big", 1556, 582),
    // ลำธารขวาล่าง (เว้นช่องตรงสะพาน)
    ...chain("temp.water", [[1200, 952], [1220, 921], [1291, 871], [1361, 846], [1415, 833]], 34),
    ...chain("temp.water", [[1528, 722], [1600, 676], [1680, 636]], 34),
    fromGround("temp.rock.small", 1296, 752),
    // แถวล่าง
    fromGround("temp.pine", 1130, 900),
    fromGround("temp.rock.big", 986, 916),
    fromGround("temp.rock.small", 896, 936),
    fromGround("temp.tree", 750, 904),
    fromGround("temp.bush", 620, 912),
    fromGround("temp.rock.big", 492, 900),
    fromGround("temp.tree", 330, 914),
    fromGround("temp.pine", 204, 800),
    ...chain("temp.post", [[150, 832], [222, 862]], 24),
    // ซ้าย
    fromGround("temp.bush", 140, 284),
    fromGround("temp.sign", 322, 400),
  ],
};

export const MAP_LAYOUTS: Readonly<Record<string, MapLayout>> = { [MEADOW_01.id]: MEADOW_01 };
