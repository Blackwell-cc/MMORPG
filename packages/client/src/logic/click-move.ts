// คลิกขวาที่พื้นแล้วเดินไปเอง · เจ้าของไฟล์: ลูกทีม ง (ควบคุม) เพิ่ม 13 ธันวาคม 2026
//
// หาทางด้วย A* ตัวเดียวกับสคริปต์ทดสอบ (logic/route.ts กติกาชนเดียวกับเซิร์ฟเวอร์) แล้วบอกทิศ 8 ทิศทีละเฟรม
// ฉากส่งทิศนี้เป็น InputMessage ธรรมดาเหมือนกดปุ่ม WASD ค้าง เซิร์ฟเวอร์ไม่รู้ว่าเป็นการคลิก กติกาไม่เปลี่ยน
// หยุดเมื่อ: ถึงที่หมาย · เดินไม่ไปไหน (ติด) · หาทางไม่ได้ · ฉากสั่งหยุด (กด WASD ย้ายแมพ เปิดบทพูด ล้ม)
// (G2.16 แชมป์ 26 ธ.ค. 2026 เจ้าของสั่ง) พุ่งไม่หยุดเดินแล้ว: พุ่งจบ หาทางใหม่จากจุดที่ไปถึงแล้วเดินต่อ (dashed)
import { PLAYER } from "@upclass/shared/data/player.ts";
import { moveBody, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Vec2 } from "./input.ts";
import { RouteFollower, RouteGrid, eightWay, findRoute, routeLength, type RoutePoint } from "./route.ts";

/** เหตุที่หยุดเดินตามคลิก (ใช้ทดสอบและดูย้อนหลัง) */
export type ClickMoveStop =
  | "arrived"
  | "blocked"
  | "no-route"
  | "keys"
  | "map"
  | "dialog"
  /** (G2.11) ตีหรือใช้สกิลระหว่างเดินตามคลิกบนแผนที่ใหญ่ */
  | "attack"
  | "down"
  | "transfer"
  | "replaced"
  | "disconnected";

export interface ClickMoveOptions {
  /** รัศมีตัว (PLAYER.bodyRadius) */
  radius: number;
  /** ขนาดช่องตารางหาทาง (เท่าสคริปต์ทดสอบ) */
  cell?: number;
  /** ระยะเผื่อจากขอบของกีดขวาง */
  margin?: number;
  /** ถึงจุดเลี้ยวเมื่อห่างไม่เกินนี้ */
  turnReach?: number;
  /** ถึงจุดสุดท้ายเมื่อห่างไม่เกินนี้ */
  arriveWithin?: number;
  /** ไม่ขยับเกิน progressPx นานเท่านี้ = ติด หยุดเดิน */
  stuckMs?: number;
  progressPx?: number;
  /**
   * (G2.9) เฟรมเดียวนับเป็นเวลาติดได้ไม่เกินเท่านี้: เกมค้างเฟรมเดียวนาน (โหลดภาพ สลับหน้าต่าง เครื่องหนัก)
   * ตำแหน่งที่ steer เห็นยังเป็นก่อนเดินของเฟรมนั้น ไม่ใช่ตัวติด · เฟรมปกติ (≤ 100 ms) นับเท่าเดิม
   */
  frameCapMs?: number;
  /** เป้าที่ขยับได้ (มอน): ถามตำแหน่งใหม่ทุกเท่านี้ ขยับเกิน retargetPx แล้วหาทางใหม่ */
  retargetMs?: number;
  retargetPx?: number;
  /** ตำแหน่งที่เซิร์ฟเวอร์ยืนยันห่างตัวที่ทายไว้ไม่เกินนี้จึงใช้ตรวจทิศ (เกินนี้ = เพิ่งต่อใหม่/หน่วงมาก ไม่ใช้) */
  confirmedWithin?: number;
  /** (G2.10) ทางเดินเว้นห่างวงประตูที่ไม่ใช่ที่หมายเท่านี้ (นอกเหนือรัศมีตัว) */
  ringMargin?: number;
  /**
   * (G2.10) ระยะตามทางที่เหลือไม่ลดลงอย่างน้อย gainPx ภายใน noGainMs (นับแบบเดียวกับเวลาติด) = เดินวนอยู่กับที่
   * หาทางใหม่จากตรงนั้น ไม่เกิน maxReplans ครั้ง แล้วหยุดเป็น "blocked" (เดิมวนได้เกิน 1 นาทีเพราะยังขยับอยู่ ตัวจับติดไม่ทำงาน)
   */
  noGainMs?: number;
  gainPx?: number;
  maxReplans?: number;
}

/** (G2.10) วงประตูบนแมพ: เข้าวงแล้วเซิร์ฟเวอร์ย้ายแมพ ทางเดินจึงเลี่ยงวงที่ไม่ใช่ที่หมาย */
export interface ClickMoveRing {
  x: number;
  y: number;
  radius: number;
}

/** สิ่งที่คลิก */
export interface ClickMoveTarget {
  x: number;
  y: number;
  /** เดินไปหาสิ่งนี้ (มอน/NPC): หยุดเมื่อห่างไม่เกินนี้ ไม่ใส่ = เดินไปถึงจุดที่คลิก */
  stopWithin?: number;
  /** ตำแหน่งล่าสุดของเป้าที่ขยับได้ · คืน undefined = เป้าหายไปแล้ว เดินต่อไปจุดล่าสุด */
  follow?: () => RoutePoint | undefined;
  /**
   * ชนิดของสิ่งที่คลิก · (G10.66) "npc" ที่มี stopWithin = เดินไปจุดยืนคุยหน้าหรือข้าง NPC (npcStand)
   * ไม่หยุดหลังตัว (ตัวเราถูกตัว NPC และป้ายชื่อบัง) · ไม่มีจุดแบบนั้นที่เดินถึง = หยุดแบบเดิม
   */
  kind?: "ground" | "monster" | "npc";
  id?: string;
}

/** บันทึกการเดินตามคลิกแต่ละครั้ง (สคริปต์ทดสอบอ่าน) */
export interface ClickMoveRecord {
  at: number;
  kind: "ground" | "monster" | "npc";
  id?: string;
  from: RoutePoint;
  clicked: RoutePoint;
  route?: RoutePoint[];
  routePx?: number;
  planMs: number;
  stop?: ClickMoveStop;
  stoppedAt?: number;
  stopPos?: RoutePoint;
  /** (G2.10) หาทางใหม่ระหว่างเดินกี่ครั้ง (เดินวนไม่ใกล้ขึ้น) */
  replans?: number;
  /** (G2.16) พุ่งระหว่างเดินครั้งนี้กี่ครั้ง (หาทางใหม่หลังพุ่งจบทุกครั้ง) */
  dashes?: number;
  /** (G10.66) จุดยืนคุยที่เลือก (หน้าหรือข้าง NPC) · ไม่มี = หยุดแบบเดิม (ห่าง NPC ไม่เกิน stopWithin) */
  stand?: RoutePoint;
}

/**
 * คลิกขวาที่มอน/NPC: หยุดห่างเท่านี้ (มอน = ในระยะตีปกติ 165 · NPC = ในระยะคุย TALK_RANGE ลบส่วนนี้)
 * เผื่อลึกเข้าไป: ตอนหยุด ตัวที่เซิร์ฟเวอร์ยืนยันมักขาดจากตัวที่ทายไว้ 10–30 px แล้วตัวเราค่อย ๆ ถอยไปตรงนั้น
 * (ทดสอบในเมือง: หยุดที่ 110 แล้วจบที่ 132 เกินระยะคุยฝั่งเกม 128)
 */
/**
 * (G2.10) น้ำหนักระยะจากตัวเราตอนเลือกจุดแทนคลิกบนของกีดขวาง: เล็กพอที่จุดริมฝั่งข้าง ๆ กันไม่เปลี่ยน
 * แต่ฝั่งตรงข้ามของบ้าน (ห่างกันหลายร้อย px) เลือกฝั่งที่เรายืน
 */
export const NEAR_SIDE_WEIGHT = 0.1;

/**
 * (G10.66 แชมป์ 25 ธ.ค. 2026) จุดยืนคุยรอบ NPC (เทียบเท้า NPC): ช่องพื้นที่ห่าง NPC_STAND_MIN ถึง NPC_STAND_MAX และไม่อยู่หลัง NPC
 * = หน้า (ล่างบนจอ) หน้าเฉียง หรือข้าง · ไม่ใกล้กว่า MIN (ตัวเราไม่ทับตัว NPC) · ไม่ไกลกว่า MAX: ตัวบนเซิร์ฟเวอร์ขาดจาก
 * ตัวที่ทายไว้อีก 10–30 px ยังอยู่ในระยะคุย (TALK_RANGE 140) · หลายช่องเดินถึง = เลือกช่องที่ใกล้ตัวเราที่สุด (มาจากบน = ยืนข้าง)
 */
export const NPC_STAND_MIN = 64;
export const NPC_STAND_MAX = 92;
/** (G10.66) "หลัง NPC" = สูงกว่าเท้า NPC และห่างข้างไม่ถึงเท่านี้ (ครึ่งกว้างกรอบคลิก NPC 42 + ตัวเรา 42) */
export const NPC_STAND_SIDE = 84;

/** (G10.66) ยืนตรงนี้แล้วตัว NPC และป้ายชื่อบังตัวเรา (อยู่หลัง NPC บนจอ) */
export function behindNpc(p: RoutePoint, npc: RoutePoint): boolean {
  return p.y < npc.y && Math.abs(p.x - npc.x) < NPC_STAND_SIDE;
}

export const CLICK_STOP = {
  monster: 90,
  npcInsideTalkRange: 60,
  /** คลิกห่างตัวมอน (จุดกลางตัวหรือสูงขึ้นไปครึ่งตัว) ไม่เกินนี้นับว่าคลิกที่มอน */
  monsterPickPx: 40,
} as const;

const ZERO: Vec2 = { x: 0, y: 0 };
/** ก้าวที่ลองว่าเดินได้จริง: ราวหนึ่งเฟรม และหนึ่งจังหวะเซิร์ฟเวอร์ (ความเร็วเดิน × 50 ms) */
const PROBE_STEPS = [4, PLAYER.walkSpeed * 0.05] as const;
/** ถือทิศเดิมจนเป้าห่างจากทิศนั้นเกินครึ่งช่องทิศ (22.5°) อีก 12° */
const HOLD_ANGLE = ((22.5 + 12) * Math.PI) / 180;

export class ClickMover {
  private readonly opts: Required<ClickMoveOptions>;
  private readonly grids = new WeakMap<CollisionWorld, RouteGrid>();
  private readonly areas = new WeakMap<RouteGrid, Int32Array>();
  private world: CollisionWorld | undefined;
  private follower: RouteFollower | undefined;
  private target: ClickMoveTarget | undefined;
  /** ที่หมายตอนนี้ (เป้าที่ขยับได้ = ตำแหน่งล่าสุดของเป้า) */
  private goal: RoutePoint | undefined;
  private progressFrom: RoutePoint | undefined;
  /** เวลาที่ไม่ขยับสะสม (แต่ละเฟรมนับไม่เกิน frameCapMs) */
  private stillMs = 0;
  /** เวลาที่ steer ครั้งก่อน (หรือตอนเริ่มเดิน) */
  private lastSteerAt = 0;
  private retargetAt = 0;
  /** ทิศที่ตั้งใจเดินเฟรมก่อน (ก่อนเลี่ยงขอบ) ไว้ถือทิศเดิมเมื่อเป้าอยู่แถวเส้นแบ่งทิศ */
  private heading: Vec2 | undefined;
  private current: ClickMoveRecord | undefined;
  /** (G2.10) วงประตูที่ย้ายแมพได้ของแมพนี้ */
  private rings: readonly ClickMoveRing[] = [];
  /** (G2.10) ช่องที่การเดินครั้งนี้ห้ามผ่าน (วงประตูที่ไม่ใช่ที่หมาย) */
  private avoid: Uint8Array | undefined;
  /** (G2.10) วงประตูที่การเดินครั้งนี้เลี่ยง: ตัวเข้าใกล้วงเกินขอบ = หยุด (กันหลุดเข้าประตูเมื่อตำแหน่งที่ใช้วางทางคลาดจากตัวจริง) */
  private avoidRings: ClickMoveRing[] = [];
  /** (G2.10) ระยะตามทางที่เหลือที่สั้นที่สุดที่เคยถึง และเวลาที่ผ่านมาโดยไม่ใกล้ขึ้น */
  private bestLeft = Infinity;
  /** (G2.10) ตำแหน่งเฟรมก่อน: ระยะก้าวต่อเฟรม (เฟรมช้า = ก้าวยาว) ใช้ขยายรัศมีถึงจุดเลี้ยว */
  private lastPos: RoutePoint | undefined;
  private sinceGainMs = 0;
  private replans = 0;
  /** (G2.16) กำลังพุ่งจนถึงเวลานี้: ไม่นับติด ไม่ตัดสินว่าถึง · ครบแล้วหาทางใหม่จากตรงนั้น */
  private dashUntil: number | undefined;
  /** การเดินตามคลิกล่าสุด (เก่าสุดถูกลบ) */
  readonly log: ClickMoveRecord[] = [];
  /**
   * (ลูกทีม ง 14 ธ.ค.) เรียกทุกครั้งที่การเดินตามคลิกหยุด (ทุกเหตุ ยกเว้นหาทางไม่ได้ตอนเริ่ม ซึ่ง start คืน false อยู่แล้ว)
   * แสงจุดคลิก V96.4 ใช้รู้ว่าติดจริง (blocked) · อ่านอย่างเดียว ไม่มีผลกับการเดิน
   */
  onStop: ((rec: Readonly<ClickMoveRecord>) => void) | undefined;

  constructor(opts: ClickMoveOptions) {
    this.opts = {
      cell: 16,
      margin: 4,
      turnReach: 12,
      arriveWithin: 8,
      stuckMs: 600,
      progressPx: 3,
      frameCapMs: 100,
      retargetMs: 300,
      retargetPx: 40,
      confirmedWithin: 64,
      ringMargin: 12,
      noGainMs: 3000,
      gainPx: 24,
      maxReplans: 2,
      ...opts,
    };
  }

  /**
   * โลกชนของแมพปัจจุบัน · เปลี่ยนแมพแล้วหยุดเดิน (ตารางหาทางสร้างครั้งแรกที่คลิกในแมพนั้น)
   * (G2.10) rings = วงประตูที่ย้ายแมพได้ (to ไม่ว่าง) ทางเดินไม่ผ่านวงเหล่านี้ เว้นแต่ที่หมายอยู่ในวงนั้นเอง
   */
  setWorld(world: CollisionWorld, rings: readonly ClickMoveRing[] = []): void {
    this.rings = rings;
    if (world === this.world) return;
    this.cancel("map", undefined, 0);
    this.world = world;
  }

  get active(): boolean {
    return this.follower !== undefined;
  }

  /**
   * (G10.20 แชมป์) บันทึกของการเดินที่กำลังเดินอยู่ (ตัวเดียวกับที่ onStop ส่งตอนหยุด) · ไม่ได้เดิน = undefined
   * ใช้แทน "รายการสุดท้ายใน log" ซึ่งอาจเป็นการคลิกที่หาทางไม่ได้
   */
  get walking(): Readonly<ClickMoveRecord> | undefined {
    return this.current;
  }

  /** ทางที่กำลังเดิน (จุดเลี้ยว) */
  get route(): readonly RoutePoint[] | undefined {
    return this.follower?.points;
  }

  /** เหตุที่หยุดครั้งล่าสุด */
  get lastStop(): ClickMoveStop | undefined {
    return this.log[this.log.length - 1]?.stop;
  }

  /** ตารางหาทางของแมพนี้ (สร้างครั้งเดียวต่อแมพ) */
  grid(): RouteGrid | undefined {
    const world = this.world;
    if (!world) return undefined;
    let g = this.grids.get(world);
    if (!g) {
      g = new RouteGrid(world, { radius: this.opts.radius, cell: this.opts.cell, margin: this.opts.margin });
      this.grids.set(world, g);
    }
    return g;
  }

  /**
   * ป้ายพื้นที่ของแต่ละช่อง: ช่องว่างที่ป้ายเท่ากันเดินถึงกันได้ · -1 = ช่องติดของ (คำนวณครั้งเดียวต่อแมพ)
   * A* เดินเฉียงได้เฉพาะเมื่อสองช่องข้างว่าง จึงนับแค่ช่องติดกัน 4 ทิศก็ได้ผลเดียวกัน
   */
  private areasOf(grid: RouteGrid): Int32Array {
    let areas = this.areas.get(grid);
    if (areas) return areas;
    const { cols, rows } = grid;
    areas = new Int32Array(cols * rows).fill(-1);
    const queue = new Int32Array(cols * rows);
    let label = 0;
    for (let i = 0; i < areas.length; i++) {
      if (areas[i] !== -1 || !grid.isFree(i)) continue;
      let head = 0;
      let tail = 0;
      queue[tail++] = i;
      areas[i] = label;
      while (head < tail) {
        const cur = queue[head++]!;
        const c = cur % cols;
        const r = (cur - c) / cols;
        const visit = (n: number) => {
          if (areas![n] === -1 && grid.isFree(n)) {
            areas![n] = label;
            queue[tail++] = n;
          }
        };
        if (c > 0) visit(cur - 1);
        if (c < cols - 1) visit(cur + 1);
        if (r > 0) visit(cur - cols);
        if (r < rows - 1) visit(cur + cols);
      }
      label++;
    }
    this.areas.set(grid, areas);
    return areas;
  }

  /**
   * จุดที่จะเดินไปจริงเมื่อคลิกที่ p: ช่องว่างที่ใกล้ p ที่สุดที่เดินจาก from ไปถึงได้
   * (คลิกในน้ำ/ต้นไม้/ที่ปิดล้อม = ไปจุดที่ใกล้ที่สุดที่ไปได้) · ไม่มีในระยะ maxRings ช่องคืน undefined
   * ไม่ให้ A* ค้นทั้งแมพเพื่อจะรู้ว่าไปไม่ถึง (ทุ่งทั้งแมพราว 60 ms ต่อคลิก)
   * (G2.10) จุดที่ห่างคลิกพอ ๆ กัน เลือกฝั่งที่ใกล้ตัวเรา (คะแนน = ห่างคลิก + NEAR_SIDE_WEIGHT × ระยะจากตัวเรา):
   * คลิกบนหลังคาบ้านไปหน้าบ้านฝั่งที่เรายืน ไม่อ้อมไปหลังบ้าน · avoid = ช่องที่ห้ามใช้ (วงประตูที่ไม่ใช่ที่หมาย)
   */
  reachableNear(from: RoutePoint, p: RoutePoint, maxRings = 24, avoid?: Uint8Array): RoutePoint | undefined {
    const grid = this.grid();
    if (!grid) return undefined;
    const startCell = grid.nearestFree(from);
    if (startCell < 0) return undefined;
    const areas = this.areasOf(grid);
    const want = areas[startCell]!;
    const center = grid.cellOf(p);
    if (areas[center] === want && !(avoid && avoid[center] === 1)) return grid.centerOf(center);
    const cc = center % grid.cols;
    const cr = (center - cc) / grid.cols;
    // ค้นเป็นวงสี่เหลี่ยมออกไป · เจอแล้วค้นต่ออีกจนวงถัดไปไม่มีทางใกล้กว่า (มุมวงไกลกว่ากลางขอบวง)
    let best = -1;
    let bestD = Infinity;
    for (let ring = 1; ring <= maxRings; ring++) {
      if ((ring - 1) * grid.cell > bestD) break;
      for (let dr = -ring; dr <= ring; dr++) {
        for (let dc = -ring; dc <= ring; dc++) {
          if (Math.max(Math.abs(dr), Math.abs(dc)) !== ring) continue;
          const c = cc + dc;
          const r = cr + dr;
          if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows) continue;
          const i = r * grid.cols + c;
          if (areas[i] !== want || (avoid && avoid[i] === 1)) continue;
          const q = grid.centerOf(i);
          // คะแนนไม่น้อยกว่าระยะห่างคลิก จึงหยุดค้นตามเงื่อนไขเดิมได้ (วงถัดไปห่างคลิกเกินคะแนนที่ดีที่สุดแล้ว)
          const d = Math.hypot(q.x - p.x, q.y - p.y) + NEAR_SIDE_WEIGHT * Math.hypot(q.x - from.x, q.y - from.y);
          if (d < bestD) {
            bestD = d;
            best = i;
          }
        }
      }
    }
    return best >= 0 ? grid.centerOf(best) : undefined;
  }

  /**
   * (G10.66) จุดยืนคุยกับ NPC ที่ npc (เท้า): กลางช่องตารางที่เดินจาก from ถึงได้ ห่าง NPC_STAND_MIN–MAX ไม่อยู่หลัง NPC
   * ไม่อยู่ในวงประตูที่ย้ายแมพ · เลือกช่องที่ใกล้ตัวเราที่สุด
   * undefined = ใช้การหยุดแบบเดิม: ยืนในระยะ stop และไม่อยู่หลัง NPC อยู่แล้ว (ไม่ต้องขยับ) หรือไม่มีจุดที่เดินถึง
   */
  npcStand(from: RoutePoint, npc: RoutePoint, stop: number): RoutePoint | undefined {
    if (Math.hypot(from.x - npc.x, from.y - npc.y) <= stop && !behindNpc(from, npc)) return undefined;
    const grid = this.grid();
    if (!grid) return undefined;
    const start = grid.nearestFree(from);
    if (start < 0) return undefined;
    const areas = this.areasOf(grid);
    const want = areas[start]!;
    const pad = this.opts.radius + this.opts.ringMargin;
    const reach = Math.ceil(NPC_STAND_MAX / grid.cell);
    const center = grid.cellOf(npc);
    const cc = center % grid.cols;
    const cr = (center - cc) / grid.cols;
    let best: RoutePoint | undefined;
    let bestD = Infinity;
    for (let r = Math.max(0, cr - reach); r <= Math.min(grid.rows - 1, cr + reach); r++) {
      for (let c = Math.max(0, cc - reach); c <= Math.min(grid.cols - 1, cc + reach); c++) {
        const i = r * grid.cols + c;
        if (areas[i] !== want) continue;
        const q = grid.centerOf(i);
        const gap = Math.hypot(q.x - npc.x, q.y - npc.y);
        if (gap < NPC_STAND_MIN || gap > NPC_STAND_MAX || behindNpc(q, npc)) continue;
        if (this.rings.some((g) => Math.hypot(q.x - g.x, q.y - g.y) <= g.radius + pad)) continue;
        const d = Math.hypot(q.x - from.x, q.y - from.y);
        if (d < bestD) {
          bestD = d;
          best = q;
        }
      }
    }
    return best;
  }

  /** ทางจาก from ไปจุดที่ไปได้ใกล้ p ที่สุด (ไม่ผ่านช่องใน this.avoid) */
  private plan(from: RoutePoint, p: RoutePoint): RoutePoint[] | undefined {
    const grid = this.grid();
    const reachable = this.reachableNear(from, p, 24, this.avoid);
    return grid && reachable ? findRoute(grid, from, reachable, this.avoid) : undefined;
  }

  /**
   * (G2.10) ช่องในวงประตูที่การเดินนี้ต้องเลี่ยง: ทุกวงที่ย้ายแมพได้ ยกเว้นวงที่ที่หมายอยู่ข้างใน (ตั้งใจเข้าประตูนั้น)
   * และวงที่ตัวเรายืนทับอยู่ (เพิ่งมาถึงหรือยืนในวงปิด ต้องเดินออกได้) · ไม่มีวงต้องเลี่ยง = undefined
   */
  private avoidFor(from: RoutePoint, goal: RoutePoint): Uint8Array | undefined {
    const grid = this.grid();
    if (!grid || this.rings.length === 0) return undefined;
    const pad = this.opts.radius + this.opts.ringMargin;
    let mask: Uint8Array | undefined;
    for (const ring of this.rings) {
      if (Math.hypot(goal.x - ring.x, goal.y - ring.y) <= ring.radius + pad) continue;
      if (Math.hypot(from.x - ring.x, from.y - ring.y) <= ring.radius + this.opts.radius) continue;
      this.avoidRings.push(ring);
      mask ??= new Uint8Array(grid.cols * grid.rows);
      const reach = ring.radius + pad;
      const c0 = Math.max(0, Math.floor((ring.x - reach) / grid.cell));
      const c1 = Math.min(grid.cols - 1, Math.floor((ring.x + reach) / grid.cell));
      const r0 = Math.max(0, Math.floor((ring.y - reach) / grid.cell));
      const r1 = Math.min(grid.rows - 1, Math.floor((ring.y + reach) / grid.cell));
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          if (Math.hypot((c + 0.5) * grid.cell - ring.x, (r + 0.5) * grid.cell - ring.y) < reach) mask[r * grid.cols + c] = 1;
        }
      }
    }
    return mask;
  }

  /** เริ่มเดินจาก from ไปสิ่งที่คลิก · หาทางไม่ได้คืน false (ไม่เดิน) · กำลังเดินอยู่ = เปลี่ยนที่หมาย */
  start(from: RoutePoint, target: ClickMoveTarget, now: number): boolean {
    if (this.active) this.cancel("replaced", from, now);
    const t0 = performance.now();
    const clicked = { x: target.x, y: target.y };
    // (G10.66) เดินไปคุย NPC: ไปจุดยืนหน้าหรือข้าง แทนหยุดตรงที่เข้าระยะ (มาจากบนจะหยุดหลังตัว NPC)
    const stand = target.kind === "npc" && target.stopWithin !== undefined ? this.npcStand(from, clicked, target.stopWithin) : undefined;
    if (stand) {
      const { stopWithin: _skip, ...rest } = target;
      target = { ...rest, x: stand.x, y: stand.y };
    }
    const goal = { x: target.x, y: target.y };
    this.avoidRings = [];
    this.avoid = this.avoidFor(from, goal);
    const route = this.plan(from, goal);
    const record: ClickMoveRecord = {
      at: now,
      kind: target.kind ?? "ground",
      from: { x: from.x, y: from.y },
      clicked,
      planMs: Math.round((performance.now() - t0) * 10) / 10,
      ...(target.id ? { id: target.id } : {}),
      ...(stand ? { stand } : {}),
    };
    this.push(record);
    if (!route) {
      record.stop = "no-route";
      record.stoppedAt = now;
      record.stopPos = record.from;
      return false;
    }
    record.route = route.map((p) => ({ x: p.x, y: p.y }));
    record.routePx = Math.round(routeLength(route));
    this.current = record;
    this.follower = new RouteFollower(route, this.opts.turnReach);
    this.heading = undefined;
    this.target = target;
    this.goal = goal;
    this.progressFrom = { x: from.x, y: from.y };
    this.stillMs = 0;
    this.lastSteerAt = now;
    this.retargetAt = now + this.opts.retargetMs;
    this.bestLeft = Infinity;
    this.sinceGainMs = 0;
    this.replans = 0;
    this.lastPos = { x: from.x, y: from.y };
    return true;
  }

  /**
   * ทิศที่ควรกดเฟรมนี้จากตำแหน่งตัวเราที่เห็นบนจอ (ตำแหน่งที่ทายไว้)
   * confirmed = ตำแหน่งตัวเราที่เซิร์ฟเวอร์ยืนยันล่าสุด (ถ้ามี) ใช้ตรวจว่าทิศนี้ฝั่งเซิร์ฟเวอร์ก็เดินได้
   * ไม่ได้เดินตามคลิกอยู่ หรือเพิ่งหยุด = ทิศ 0
   */
  steer(pos: RoutePoint, now: number, confirmed?: RoutePoint): Vec2 {
    if (this.dashUntil !== undefined) {
      if (now < this.dashUntil) {
        this.lastSteerAt = now;
        return this.follower ? (this.heading ?? ZERO) : ZERO;
      }
      this.dashUntil = undefined;
      if (!this.replanAfterDash(pos, now)) return ZERO;
    }
    const f = this.follower;
    const target = this.target;
    if (!f || !target || !this.goal) return ZERO;

    // เป้าที่ขยับได้: ตามตำแหน่งใหม่ หาทางใหม่เมื่อเป้าขยับไปไกล
    if (target.follow && now >= this.retargetAt) {
      this.retargetAt = now + this.opts.retargetMs;
      const p = target.follow();
      if (p && Math.hypot(p.x - this.goal.x, p.y - this.goal.y) > this.opts.retargetPx) {
        const route = this.plan(pos, p);
        if (route) {
          this.follower = new RouteFollower(route, this.opts.turnReach);
          this.goal = { x: p.x, y: p.y };
          this.bestLeft = Infinity;
          this.sinceGainMs = 0;
          if (this.current) {
            this.current.route = route.map((q) => ({ x: q.x, y: q.y }));
            this.current.routePx = Math.round(routeLength(route));
          }
        }
      }
    }

    const goal = this.goal;
    if (target.stopWithin !== undefined && Math.hypot(goal.x - pos.x, goal.y - pos.y) <= target.stopWithin) {
      this.cancel("arrived", pos, now);
      return ZERO;
    }
    const route = this.follower!;
    const last = route.points[route.points.length - 1]!;
    // ก้าวเฟรมล่าสุด (ไม่เกิน 64 px: ตำแหน่งกระโดดเพราะเซิร์ฟเวอร์แก้ ไม่ใช่ก้าว)
    const step = this.lastPos ? Math.min(64, Math.hypot(pos.x - this.lastPos.x, pos.y - this.lastPos.y)) : 0;
    this.lastPos = { x: pos.x, y: pos.y };
    if (route.done || Math.hypot(last.x - pos.x, last.y - pos.y) <= Math.max(this.opts.arriveWithin, step / 2 + 1)) {
      this.cancel("arrived", pos, now);
      return ZERO;
    }

    // (G2.10) ตัวหลุดเข้าใกล้วงประตูที่ไม่ใช่ที่หมาย (ห่างขอบวงไม่ถึงครึ่งตัว): หยุดก่อนเซิร์ฟเวอร์ย้ายแมพ
    if (this.avoidRings.some((r) => Math.hypot(pos.x - r.x, pos.y - r.y) <= r.radius + this.opts.radius / 2)) {
      this.cancel("blocked", pos, now);
      return ZERO;
    }

    // ติด: ไม่ขยับมานานเกิน stuckMs (ชนอะไรที่ทางไม่รู้ หรือเดินไม่ได้)
    // (G2.9) นับเวลาทีละเฟรม เฟรมละไม่เกิน frameCapMs: เกมค้างเฟรมเดียว 0.7 วินาทีไม่ทำให้หยุดเป็น "ติด"
    const frameMs = Math.max(0, now - this.lastSteerAt);
    this.lastSteerAt = now;
    const from = this.progressFrom!;
    if (Math.hypot(pos.x - from.x, pos.y - from.y) > this.opts.progressPx) {
      this.progressFrom = { x: pos.x, y: pos.y };
      this.stillMs = 0;
    } else if ((this.stillMs += Math.min(frameMs, this.opts.frameCapMs)) > this.opts.stuckMs) {
      this.cancel("blocked", pos, now);
      return ZERO;
    }

    // (G2.10) ยังขยับแต่ไม่ใกล้ขึ้น (วนชนมุมบ้าน แผงตลาด หรือเซิร์ฟเวอร์ดึงกลับซ้ำ ๆ): หาทางใหม่จากตรงนี้ ครบแล้วหยุด
    const left = route.remaining(pos);
    if (left < this.bestLeft - this.opts.gainPx) {
      this.bestLeft = left;
      this.sinceGainMs = 0;
    } else if ((this.sinceGainMs += Math.min(frameMs, this.opts.frameCapMs)) > this.opts.noGainMs) {
      const again = this.replans < this.opts.maxReplans ? this.plan(pos, goal) : undefined;
      if (!again) {
        this.cancel("blocked", pos, now);
        return ZERO;
      }
      this.replans++;
      this.follower = new RouteFollower(again, this.opts.turnReach);
      this.heading = undefined;
      this.bestLeft = Infinity;
      this.sinceGainMs = 0;
      if (this.current) {
        this.current.route = again.map((q) => ({ x: q.x, y: q.y }));
        this.current.routePx = Math.round(routeLength(again));
        this.current.replans = this.replans;
      }
      return this.steer(pos, now, confirmed);
    }

    const aimedAt = route.target;
    const raw = route.steer(pos, step);
    if (raw.x === 0 && raw.y === 0) {
      // ผ่านจุดสุดท้ายแล้วแต่ยังไม่ถึงระยะหยุด: เดินตรงเข้าหาจุดสุดท้ายระยะสั้น ๆ
      const d = eightWay(last.x - pos.x, last.y - pos.y);
      this.heading = undefined;
      return this.passable(pos, { x: d.x, y: d.y }, last, confirmed);
    }
    const toward = route.target ?? last;
    const dir = this.hold(pos, { x: raw.x, y: raw.y }, toward, toward === aimedAt);
    this.heading = dir;
    return this.passable(pos, dir, toward, confirmed);
  }

  /**
   * ถือทิศเดิมไว้ถ้าเป้ายังห่างจากทิศเดิมไม่เกิน HOLD_ANGLE (ยังเป้าเดิม)
   * ไม่ถือ: เป้าที่อยู่แถวเส้นแบ่งทิศทำให้ทิศสลับไปมาทุกเฟรม (เช่น ใต้/ตะวันออกเฉียงใต้)
   * เซิร์ฟเวอร์อ่านทิศจังหวะละครั้ง (50 ms) เลยได้ทิศที่สลับนั้นไม่ครบ เดินเพี้ยนจากตัวที่ทายไว้จนชนมุมที่ตัวเราผ่านได้
   */
  private hold(pos: RoutePoint, dir: Vec2, toward: RoutePoint, sameTarget: boolean): Vec2 {
    const had = this.heading;
    if (!sameTarget || !had || (had.x === dir.x && had.y === dir.y)) return dir;
    let diff = Math.abs(Math.atan2(toward.y - pos.y, toward.x - pos.x) - Math.atan2(had.y, had.x));
    if (diff > Math.PI) diff = 2 * Math.PI - diff;
    return diff <= HOLD_ANGLE ? had : dir;
  }

  /**
   * ทิศ 8 ทางที่เดินไปได้จริงทั้งตัวที่ทายไว้และตัวที่เซิร์ฟเวอร์ยืนยัน
   * ทิศตรง ๆ เข้าหาขอบของกีดขวางเดินไม่ไป (ไม่ไถล) เช่น ปลายราวสะพาน: ตัวที่ทายไว้เลี้ยวผ่านมุมได้แล้ว
   * แต่เซิร์ฟเวอร์ (ช้ากว่าหนึ่งถึงสองจังหวะ) ได้ทิศใหม่ตอนยังชิดหน้าราว แล้วติดอยู่ตรงนั้น
   * ทิศเดิมไปไม่ได้ฝั่งใดฝั่งหนึ่ง: ลองทิศข้าง ๆ (45° แล้ว 90°) ที่ทั้งสองฝั่งไปได้และยังเข้าใกล้จุดเลี้ยวถัดไป
   * ลองทั้งก้าวสั้น (1 เฟรม) และก้าวยาวเท่าหนึ่งจังหวะเซิร์ฟเวอร์
   */
  private passable(pos: RoutePoint, dir: Vec2, toward: RoutePoint, confirmed?: RoutePoint): Vec2 {
    const world = this.world;
    if (!world || (dir.x === 0 && dir.y === 0)) return dir;
    const r = this.opts.radius;
    const moves = (from: RoutePoint, d: Vec2, needCloser: boolean) => {
      const tx = toward.x - from.x;
      const ty = toward.y - from.y;
      const len = Math.hypot(d.x, d.y);
      for (const step of PROBE_STEPS) {
        const q = moveBody(world, from.x, from.y, (d.x / len) * step, (d.y / len) * step, r);
        const mx = q.x - from.x;
        const my = q.y - from.y;
        if (Math.hypot(mx, my) < step * 0.4) return false;
        if (needCloser && mx * tx + my * ty <= 0) return false;
      }
      return true;
    };
    // ตัวที่เซิร์ฟเวอร์ยืนยันอยู่ไกลเกิน (เพิ่งต่อใหม่ หรือหน่วงมาก) ไม่ใช้ตรวจ
    const server = confirmed && Math.hypot(confirmed.x - pos.x, confirmed.y - pos.y) <= this.opts.confirmedWithin ? confirmed : undefined;
    const ok = (d: Vec2, needCloser: boolean) => moves(pos, d, needCloser) && (!server || moves(server, d, needCloser));
    if (ok(dir, false)) return dir;
    const base = Math.atan2(dir.y, dir.x);
    for (const k of [1, -1, 2, -2]) {
      const a = base + (k * Math.PI) / 4;
      const d = { x: Math.round(Math.cos(a)), y: Math.round(Math.sin(a)) };
      if (ok(d, true)) return d;
    }
    return dir;
  }

  /** (G6.186) เฟรมนี้เท้าติดอยู่ (ถูกมอนตรึง): ไม่นับว่าติดหรือไม่คืบหน้า ทางเดินเดิมยังอยู่ พ้นแล้วเดินต่อเอง */
  held(now: number): void {
    this.lastSteerAt = now;
    this.stillMs = 0;
    this.sinceGainMs = 0;
  }

  /**
   * (G2.16) ตัวเรากำลังพุ่งจนถึง until (รวมช่วงหยุดหลังพุ่ง): การเดินครั้งนี้ยังอยู่ (บันทึกเดิม คนที่สั่งเดินไม่ต้องสั่งใหม่)
   * พุ่งจบแล้ว steer ครั้งถัดไปหาทางใหม่จากจุดที่พุ่งไปถึง
   */
  dashed(until: number): void {
    this.dashUntil = until;
    if (this.current) this.current.dashes = (this.current.dashes ?? 0) + 1;
  }

  /** (G2.16) หลังพุ่งจบ: ทางใหม่จาก pos ไปที่หมายเดิม · ไปไม่ถึง = หยุดเป็น "blocked" */
  private replanAfterDash(pos: RoutePoint, now: number): boolean {
    if (!this.follower || !this.target || !this.goal) return true;
    const goal = this.target.follow?.() ?? this.goal;
    this.avoidRings = [];
    this.avoid = this.avoidFor(pos, goal);
    const route = this.plan(pos, goal);
    if (!route) {
      this.cancel("blocked", pos, now);
      return false;
    }
    this.goal = { x: goal.x, y: goal.y };
    this.follower = new RouteFollower(route, this.opts.turnReach);
    this.heading = undefined;
    this.progressFrom = { x: pos.x, y: pos.y };
    this.lastPos = { x: pos.x, y: pos.y };
    this.stillMs = 0;
    this.lastSteerAt = now;
    this.retargetAt = now + this.opts.retargetMs;
    this.bestLeft = Infinity;
    this.sinceGainMs = 0;
    if (this.current) {
      this.current.route = route.map((p) => ({ x: p.x, y: p.y }));
      this.current.routePx = Math.round(routeLength(route));
    }
    return true;
  }

  /**
   * (G2.16) ทิศพุ่งตามทางที่กำลังเดิน (ยาว 1): ไปจุดบนทางที่ไกลที่สุดในระยะพุ่งที่เส้นตรงไม่ชนอะไร
   * ทางที่พุ่งแล้วตัวจะเข้าวงประตูที่ไม่ใช่ที่หมาย ลองเบนออกทีละ 45° (ไม่ให้ย้ายแมพเอง) · ไม่ได้เดินอยู่ = undefined
   */
  dashDir(pos: RoutePoint, distance: number): Vec2 | undefined {
    const route = this.follower;
    const world = this.world;
    if (!route || !world || route.done) return undefined;
    const run = (dx: number, dy: number, length: number) => moveBody(world, pos.x, pos.y, dx * length, dy * length, this.opts.radius);
    let aim: Vec2 | undefined;
    for (const reach of [distance, distance / 2, distance / 4]) {
      const p = route.ahead(pos, reach);
      const d = Math.hypot(p.x - pos.x, p.y - pos.y);
      if (d < 1) continue;
      const dir = { x: (p.x - pos.x) / d, y: (p.y - pos.y) / d };
      aim ??= dir;
      const end = run(dir.x, dir.y, d);
      if (Math.hypot(end.x - p.x, end.y - p.y) > 4) continue;
      aim = dir;
      break;
    }
    if (!aim) return undefined;
    const enters = (d: Vec2) => {
      for (let i = 1; i <= 9; i++) {
        const q = run(d.x, d.y, (distance * i) / 9);
        if (this.avoidRings.some((r) => Math.hypot(q.x - r.x, q.y - r.y) <= r.radius + this.opts.radius / 2)) return true;
      }
      return false;
    };
    const base = Math.atan2(aim.y, aim.x);
    for (const k of [0, 1, -1, 2, -2, 3, -3, 4]) {
      const d = k === 0 ? aim : { x: Math.cos(base + (k * Math.PI) / 4), y: Math.sin(base + (k * Math.PI) / 4) };
      if (!enters(d)) return d;
    }
    return aim;
  }

  /** หยุดเดินตามคลิก (ไม่ได้เดินอยู่ไม่ทำอะไร) */
  cancel(reason: ClickMoveStop, pos: RoutePoint | undefined, now: number): void {
    if (!this.follower) return;
    this.follower = undefined;
    this.target = undefined;
    this.goal = undefined;
    this.progressFrom = undefined;
    this.avoid = undefined;
    this.avoidRings = [];
    const rec = this.current;
    this.current = undefined;
    if (rec && rec.stop === undefined) {
      rec.stop = reason;
      rec.stoppedAt = now;
      if (pos) rec.stopPos = { x: pos.x, y: pos.y };
      this.onStop?.(rec);
    }
  }

  private push(rec: ClickMoveRecord): void {
    this.log.push(rec);
    if (this.log.length > 30) this.log.shift();
  }
}
