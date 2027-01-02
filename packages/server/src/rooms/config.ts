// ค่าตั้งของห้องแมพ ทดสอบเปลี่ยนได้ก่อนสร้างห้อง เพื่อให้ผลเดิมทุกครั้ง · เจ้าของไฟล์: ลูกทีม ก
// เครื่องผู้เล่นเปลี่ยนค่าเหล่านี้ไม่ได้ (ไม่ได้อ่านจากตัวเลือกตอนเข้าห้อง)

import { RECONNECT_WINDOW_SECONDS } from "@upclass/shared";
import { ARRIVAL_HOLD_MS } from "./arrival-guard.ts";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { DASH, type DashDef } from "@upclass/shared/data/dash.ts";
import { FIELD_SLIME_COUNT } from "@upclass/shared/data/slime.ts";
import { YOUNGLEAF_SITES, YOUNGLEAF_SPAWN_MIN_DISTANCE, type YoungleafSite } from "@upclass/shared/data/youngleaf.ts";
import type { AttackTurnBand, MonsterPackRule } from "@upclass/shared/data/monster-pack.ts";
import { compileCollision, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { messageLimitFromEnv, type MessageLimit } from "./message-limit.ts";

/**
 * ตัวเลือก ข ของช่องโหว่ตีข้ามน้ำ (รอเจ้าของตัดสิน · ค่าเริ่มปิด เกมจริงไม่เปลี่ยน)
 * สไลม์เลิกไล่ (ไล่ไม่ถึงเพราะติดของ หรือไกลบ้านเกิน leashRadius) → เลือดเต็ม ล้างรายชื่อคนตี (รอบนั้นไม่มี EXP)
 * และไม่รับดาเมจระหว่างเดินกลับ จนกลับเข้าเขตเดินเล่นรอบบ้าน (wanderRadius) หรือครบ shieldMaxMs อย่างใดอย่างหนึ่งก่อน
 * (G6.91 เจ้าของสั่ง 25 ธ.ค.) ช่วงไม่รับดาเมจกันเฉพาะคนที่ยืนอีกฝั่งลำธาร คนที่เดินถึงมอนได้ตีเข้าเสมอ
 *   ติดของฝั่งเดียวกัน = เลิกไล่เฉยๆ ไม่เติมเลือด · เกิน leash เติมครั้งเดียวจนกว่าจะกลับถึงบ้าน
 */
export interface GiveUpReset {
  /** ไม่รับดาเมจจากอีกฝั่งน้ำนานสุดเท่านี้หลังเลิกไล่ (มิลลิวินาที) กันกรณีเดินกลับบ้านไม่ถึง · 0 = ไม่มีช่วงนี้ เลือดเต็มอย่างเดียว */
  shieldMaxMs: number;
  /**
   * ส่วนเสริม (ไม่อยู่ในข้อเสนอ ข เดิม): เป้าอยู่คนละฝั่งลำธาร (เส้นตรงจากสไลม์ถึงเป้าผ่านน้ำ) → เลิกไล่ทันที ไม่รอติด 1.2 วินาที
   * ข อย่างเดียวยังฆ่าข้ามน้ำได้: แรงดันจากดาบกวาดทำให้เดินกลับเข้าริมน้ำนับเป็น "คืบหน้า" สไลม์จึงยังไม่เลิกไล่ก่อนโดนครั้งที่ 2
   * และสไลม์ที่ถูกล่อมาริมน้ำยังไล่อยู่ (เลือดเหลือจากครั้งแรก) ตอนเข้าระยะดาบกวาดจากอีกฝั่ง
   */
  giveUpAcrossWater: boolean;
}

/** นาฬิกาที่ทดสอบเดินเวลาเอง ใช้คู่กับ FieldRoom.advance() */
export interface ManualClock {
  t: number;
}

export interface FieldRoomConfig {
  /** Only installed by isolated trials, never client options. */
  pollenMiniCalendar?: import("./oakheart.ts").LotusPracticeCalendar;
  crystalMiniCalendar?: import("./oakheart.ts").GeodePracticeCalendar;
  amberMiniCalendar?: import("./oakheart.ts").CobraPracticeCalendar;
  millMiniCalendar?: import("./oakheart.ts").MarshalPracticeCalendar;
  campMiniCalendar?: import("./oakheart.ts").BellPracticeCalendar;
  towerMiniCalendar?: import("./oakheart.ts").BastionPracticeCalendar;
  stairsMiniCalendar?: import("./oakheart.ts").PinePracticeCalendar;
  hollowMiniCalendar?: import("./oakheart.ts").OakCalendar;
  meadowMiniCalendar?: import("./oakheart.ts").OakCalendar;
  /** (G6.173) false = ห้องทดสอบที่คุมเลขสุ่มหรือนับมอนเอง ไม่ให้บอสรายชั่วโมงเกิด · เกมจริงไม่ตั้งค่านี้ */
  hourlyBoss?: boolean;
  watchtowerCalendar?: import("./oakheart.ts").OakCalendar;
  questLevelBands?: boolean;
  /**
   * (G18.69 แชมป์ E 23 ธ.ค.) ส่งให้ผู้เล่นแต่ละคนเฉพาะมอนใกล้ตัว (rooms/near-monsters.ts) · ค่าเริ่ม = ปิด
   * เปิดด้วย UPCLASS_NEAR_MONSTERS=1 (เซิร์ฟเวอร์ทดลองและเครื่องมือวัดโหลด) · กฎของเกมทุกอย่างยังอ่านมอนครบจากสถานะห้อง
   */
  nearMonsters?: boolean;
  /**
   * (G18.73 step 2 แชมป์ E 23 ธ.ค.) เหตุการณ์ต่อสู้ (action hit mageBolt) ส่งเฉพาะคนใกล้ (rooms/area-events.ts) · ค่าเริ่มปิด
   * เปิดด้วย UPCLASS_AREA_EVENTS=1 (เซิร์ฟเวอร์ทดลองและเครื่องมือวัดโหลด) · กฎของเกมไม่เปลี่ยน เปลี่ยนแค่ใครได้รับข้อความ
   */
  areaEvents?: boolean;
  /** (G6.76) ชุดมอนเควสหลักของทุ่งใบอ่อน: ไม่ตั้งหรือ true = 32 จุด + จุดเพิ่มทั่วทุ่ง เกิดใหม่ 4 วินาที · false = 32 จุดเดิม 8 วินาที */
  meadowCrowd?: boolean;
  /** (G6.78) แมพฟาร์ม (farm-crowd.ts: ป่าโพรงไม้ บันไดป่า): ไม่ตั้งหรือ true = จุดเดิมของ Codex + จุดเพิ่ม เกิดใหม่ 4 วินาที ไม่โผล่ทับผู้เล่นหรือของบนพื้น
   *  false = จุดเดิมของ Codex เกิดใหม่ 8 วินาทีแบบก่อน G6.78 (เทียบโหลดและทดสอบ) */
  farmCrowd?: boolean;
  /** (G6.93) มอนช่วยกันสู้และเข้าตีก่อน: ไม่ตั้ง = ค่าของแมพ (shared/src/data/monster-pack.ts) · null = ปิด (ทดสอบท่ามอนทีละตัว) */
  monsterPack?: MonsterPackRule | null;
  /** (G6.96) ผลัดกันตีผู้เล่นเลเวลต่ำ: ไม่ตั้ง = ค่าของแมพ (ATTACK_TURNS_BY_MAP) · null = ปิด */
  attackTurns?: readonly AttackTurnBand[] | null;
  /** ตัวสุ่มของห้อง: จุดเกิด การเดินเล่น คริติคอล และของดรอป */
  random: () => number;
  /** ใส่เมื่อทดสอบ: ห้องไม่เดินเวลาเอง ทดสอบเรียก room.advance(ms) แทน */
  manualClock?: ManualClock;
  slimeCount: number;
  /** กำหนดจุดเกิดสไลม์เอง (ทดสอบ) ถ้าไม่ใส่ห้องวางให้ทั่วแมพ */
  slimeSpawns?: readonly Point[];
  /** จุดเกิดผู้เล่น ค่าเริ่มคือจุดเกิดในผังแมพ (กลางแมพ) */
  playerSpawn: Point;
  /** สุ่มจุดเกิดผู้เล่นห่างจากจุดเกิดไม่เกินนี้ */
  playerSpawnJitter: number;
  reconnectWindowSeconds: number;
  /** (G18.74) ข้อความต่อผู้เล่น (message-limit.ts) · ค่าเริ่มจาก UPCLASS_MESSAGE_LIMIT หรือ 200 ต่อวินาที ถัง 1000 */
  messageLimit: MessageLimit;
  /** (G9.77) ช่วงกันโดนตอนมาถึงแมพ (rooms/arrival-guard.ts) · 0 = ไม่กัน (ชุดทดสอบเดิมผ่าน makeRoom) */
  arrivalGuardMs: number;
  /**
   * ขอบชนของแมพ ผู้เล่นและมอนเดินทะลุไม่ได้ จุดเกิดเลื่อนไปที่ว่างที่ใกล้ที่สุด
   * ค่าเริ่มคือผังทุ่งใบอ่อน 1 · ทดสอบที่พึ่งตำแหน่งตายตัวใช้ emptyCollisionWorld()
   */
  collision: CollisionWorld;
  /**
   * (G5.13–G5.15 แชมป์ · หัวหน้าตัดสิน 15 ธ.ค. 2026) ของที่บังแนวสายตาของสกิล: ของแข็งที่เดินทะลุไม่ได้ (หิน กำแพง ต้นไม้ อาคาร)
   * ไม่รวมน้ำ (ลำธารต่ำ ผู้เล่นมองและฟาดข้ามได้) · ค่าเริ่ม = ผังทุ่งใบอ่อนตัดของที่ชื่อขึ้นต้นด้วย stream- ออก
   * ทดสอบที่ใส่ collision เองแต่ไม่ใส่ sight จะได้ sight = collision
   */
  sight: CollisionWorld;
  /** ตัวเลือก ข (ดู GiveUpReset) · null = ปิด */
  slimeGiveUpReset: GiveUpReset | null;
  /** (13 ธ.ค.) ค่า Dash ของห้องทุ่ง · ค่าเริ่ม = DASH ใน shared (ข้อเสนอ รอเจ้าของอนุมัติ) · ทดสอบ/วัดภาระเปลี่ยนได้ */
  dash: DashDef;
  /**
   * (G6.10 แชมป์ 15 ธ.ค.) โล่มอน BREAK สตัน และโบนัส (ค่าโล่ใน MonsterTypeDef.shield ค่าทดลอง ยังไม่อนุมัติ)
   * G6.43 เปิดทุกห้องตามที่เจ้าของยืนยัน ใช้ผลร่วมกันจากเซิร์ฟเวอร์
   */
  monsterBreak: boolean;
  /**
   * (G3.10 แชมป์ ทีม H 25 ธ.ค.) ระหว่างมีโล่ ฮิตลงโล่กี่เปอร์เซ็นต์ ที่เหลือลงเลือด · ไม่ใส่ = SHIELD_FLOW.splitPct (65)
   * 100 = หักโล่ก่อนทั้งฮิตแบบก่อน G3.10 (ชุดทดสอบ BREAK เดิมใช้ค่านี้ตรวจกลไกสตันและโบนัสด้วยตัวเลขเดิม)
   */
  shieldSplitPct?: number;
  /**
   * (G6.3 แชมป์ 15 ธ.ค.) จุดเกิดมอนทุ่งใบอ่อน 5 ชนิด (ระยะจากจุดเกิดผู้เล่น) · ค่าเริ่ม = จุดของ Codex ชนิดละ 3
   * [] = มีแต่สไลม์ (ชุดทดสอบเดิมใช้ค่านี้ผ่าน makeRoom)
   */
  youngleafSites: readonly YoungleafSite[];
  /** (G6.3) จุดเกิดมอนทุ่งใบอ่อนห่างจุดเกิดผู้เล่นอย่างน้อยเท่านี้ (402) · ทดสอบท่ามอนใส่ 0 เพื่อวางมอนข้างผู้เล่น */
  youngleafMinDistance: number;
}

/** ผังแมพแรกแปลงครั้งเดียว ผังไม่เปลี่ยนระหว่างเซิร์ฟเวอร์ทำงาน */
let meadowCollision: CollisionWorld | undefined;
let meadowSight: CollisionWorld | undefined;

/** ของประกอบที่เป็นน้ำ (ไม่บังสายตา) · ชื่อเดียวกับ MEADOW_WATER ใน monsters.ts */
export const isWaterProp = (id: string): boolean => id.startsWith("stream-");

function defaults(): FieldRoomConfig {
  meadowCollision ??= compileCollision(MEADOW_01);
  meadowSight ??= compileCollision({ ...MEADOW_01, props: MEADOW_01.props.filter((p) => !isWaterProp(p.id)) });
  return {
    random: Math.random,
    slimeCount: FIELD_SLIME_COUNT,
    playerSpawn: { x: MEADOW_01.spawn.x, y: MEADOW_01.spawn.y },
    playerSpawnJitter: 100,
    reconnectWindowSeconds: RECONNECT_WINDOW_SECONDS,
    messageLimit: messageLimitFromEnv(),
    arrivalGuardMs: ARRIVAL_HOLD_MS,
    collision: meadowCollision,
    sight: meadowSight,
    // (G6.2 แชมป์ 22 ธ.ค. 2026 · เจ้าของรับตัวเลือก ข ทั้งชุด) เลิกไล่แล้วเลือดเต็ม ไม่ได้ EXP ไม่รับดาเมจตอนเดินกลับ (นานสุด 20 วินาที = ค่าทดลอง)
    // และเลิกไล่ทันทีเมื่อเป้ายืนอีกฝั่งลำธาร (ตัดสินด้วยฝั่งของลำธาร stream-banks.ts ไม่ใช่เส้นตรงอย่างเดียว) · ห้องใช้ค่านี้เฉพาะแผนที่ที่มีลำธาร (FieldRoom.onCreate)
    slimeGiveUpReset: { shieldMaxMs: 20_000, giveUpAcrossWater: true },
    dash: DASH,
    monsterBreak: true,
    youngleafSites: YOUNGLEAF_SITES,
    youngleafMinDistance: YOUNGLEAF_SPAWN_MIN_DISTANCE,
    nearMonsters: process.env.UPCLASS_NEAR_MONSTERS === "1",
    areaEvents: process.env.UPCLASS_AREA_EVENTS === "1",
  };
}

let overrides: Partial<FieldRoomConfig> = {};

/** ทดสอบเท่านั้น: ห้องที่สร้างหลังจากนี้ใช้ค่าตั้งนี้ */
export function configureFieldRoom(next: Partial<FieldRoomConfig>): void {
  overrides = { ...next };
}

export function resetFieldRoomConfig(): void {
  overrides = {};
}

export function currentFieldRoomConfig(): FieldRoomConfig {
  const cfg = { ...defaults(), ...overrides };
  if (overrides.collision && !overrides.sight) cfg.sight = overrides.collision;
  return cfg;
}
