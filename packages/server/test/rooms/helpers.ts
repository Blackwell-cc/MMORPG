// ตัวช่วยทดสอบห้องแมพ · เจ้าของไฟล์: ลูกทีม ก
// ห้องในการทดสอบใช้นาฬิกาที่เดินเอง (manualClock) และตัวสุ่มค่าคงที่ ผลจึงเหมือนเดิมทุกครั้ง

import type { ColyseusTestServer } from "@colyseus/testing";
import type { Room as SdkRoom } from "@colyseus/sdk";
import {
  C2S,
  FIRST_MAP,
  ROOM_FIELD,
  S2C,
  type ActionEvent,
  type GrowthSnapshot,
  type HitEvent,
  type InventorySnapshot,
  type PickupResult,
  type RejectedEvent,
  type RewardEvent,
} from "@upclass/shared";
import { emptyCollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import { FREE_RANKS_BEFORE_G592 } from "@upclass/shared/data/growth.ts";
import type { FirstClass } from "@upclass/shared/data/novice.ts";
import { configureFieldRoom, type FieldRoomConfig, type ManualClock } from "../../src/rooms/config.ts";
import { growthLedger } from "../../src/growth/room-growth.ts";
import type { FieldRoom } from "../../src/rooms/FieldRoom.ts";
import { recordClassPathTalk } from "../../src/world/world-services.ts";

/** ตัวสุ่มค่าคงที่ 0.1: ไม่ติดคริติคอล (โอกาส 5%) และดรอปเยลลี่ 1 ชิ้นทุกตัว (13 ธ.ค. มอนไม่ดรอปเหรียญแล้ว) */
export const FIXED_RANDOM = () => 0.1;

export async function makeRoom(
  colyseus: ColyseusTestServer,
  opts: { slimes: Point[]; spawn: Point } & Partial<FieldRoomConfig>,
): Promise<{ room: FieldRoom; clock: ManualClock }> {
  const clock: ManualClock = { t: 1_000_000 };
  const { slimes, spawn, ...rest } = opts;
  configureFieldRoom({
    manualClock: clock,
    random: FIXED_RANDOM,
    slimeSpawns: slimes,
    playerSpawn: spawn,
    playerSpawnJitter: 0,
    // ไม่มีของกีดขวาง ตำแหน่งในเทสต์เดิมจึงไม่เปลี่ยน · เทสต์การชนใส่ collision เอง
    collision: emptyCollisionWorld(FIRST_MAP.width, FIRST_MAP.height),
    // (G6.3 แชมป์ 15 ธ.ค.) ชุดทดสอบเดิมมีแต่สไลม์ที่วางเอง · เทสต์มอนทุ่งใบอ่อนใส่ youngleafSites เอง
    youngleafSites: [],
    // Tests with fixed HP/kill timing model unshielded targets. BREAK suites opt in via rest.
    monsterBreak: false,
    // (G9.77) ชุดทดสอบเดิมจำลองผู้เล่นที่อยู่ในเกมแล้ว: ไม่มีช่วงกันโดนตอนมาถึง · เทสต์ช่วงนี้ใส่ arrivalGuardMs เอง
    arrivalGuardMs: 0,
    // (G6.102) มอนในทุ่งใบอ่อนเข้าตีก่อนแล้ว · ชุดทดสอบเดิมวางมอนเองและจับเวลาจากการตีของผู้เล่น: ปิดกติกาฝูง · เทสต์กติกาฝูงใส่ monsterPack เอง (undefined = ค่าของแมพ)
    monsterPack: null,
    ...rest,
  });
  const room = (await colyseus.createRoom(ROOM_FIELD, {})) as unknown as FieldRoom;
  return { room, clock };
}

/** เครื่องผู้เล่นจำลอง เก็บทุกข้อความที่เซิร์ฟเวอร์ส่งมา */
export interface TestPlayer {
  sdk: SdkRoom;
  sessionId: string;
  actions: ActionEvent[];
  hits: HitEvent[];
  rewards: RewardEvent[];
  rejected: RejectedEvent[];
  pickups: PickupResult[];
  inventories: InventorySnapshot[];
  /** (14 ธ.ค.) S2C.growth ทุกครั้ง (มานา Job EXP · เจ้าของคนเดียว) */
  growths: GrowthSnapshot[];
  state: any;
}

export function watch(sdk: SdkRoom): TestPlayer {
  const p: TestPlayer = {
    sdk,
    sessionId: sdk.sessionId,
    actions: [],
    hits: [],
    rewards: [],
    rejected: [],
    pickups: [],
    inventories: [],
    growths: [],
    get state() {
      return sdk.state as any;
    },
  };
  sdk.onMessage(S2C.action, (m: ActionEvent) => p.actions.push(m));
  sdk.onMessage(S2C.hit, (m: HitEvent) => p.hits.push(m));
  sdk.onMessage(S2C.reward, (m: RewardEvent) => p.rewards.push(m));
  sdk.onMessage(S2C.rejected, (m: RejectedEvent) => p.rejected.push(m));
  sdk.onMessage(S2C.pickupResult, (m: PickupResult) => p.pickups.push(m));
  sdk.onMessage(S2C.inventory, (m: InventorySnapshot) => p.inventories.push(m));
  sdk.onMessage(S2C.growth, (m: GrowthSnapshot) => p.growths.push(m));
  return p;
}

/**
 * เข้าห้องแล้วฟังข้อความทันที (ก่อนรอสถานะแรก) เพราะห้องส่งกระเป๋าตอนเข้าห้อง
 * เครื่องผู้เล่นจริงก็ต้องตั้ง onMessage ทันทีหลัง join สำเร็จ ไม่อย่างนั้นข้อความแรกหาย
 */
export async function join(colyseus: ColyseusTestServer, room: FieldRoom, playerKey: string, name: string): Promise<TestPlayer> {
  const sdk = (await colyseus.sdk.joinById(room.roomId, { playerKey, name })) as SdkRoom;
  const player = watch(sdk);
  await (sdk as any).waitForInitialState();
  return player;
}

/** รอจนเงื่อนไขเป็นจริง (ข้อความและสถานะเดินทางผ่านเครือข่ายจริงในเครื่อง) */
export async function until(check: () => boolean, label = "condition", timeoutMs = 3000): Promise<void> {
  const started = Date.now();
  while (!check()) {
    if (Date.now() - started > timeoutMs) throw new Error(`รอไม่ครบเวลา: ${label}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}

export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * (G3.7) ลุกตรงที่ล้ม เหมือนหักหยาดรุ่งอรุณสำเร็จแล้ว · ใช้กับชุดทดสอบที่ไม่ได้ตรวจการหักของ (ไม่มีช่วงกันโดน)
 * การเลือก การหักของ และการกลับเมือง: death-revive.test.ts
 */
export function standUp(room: FieldRoom, player: TestPlayer): void {
  const inside = room as unknown as { runtimes: Map<string, unknown>; standUp(rt: unknown): void };
  inside.standUp(inside.runtimes.get(player.sessionId));
}

let requestSeq = 0;
export const newRequestId = (prefix = "req") => `${prefix}-${++requestSeq}`;

/**
 * (G10.65 แชมป์) Novice ต้องคุยกับครูนาเดียก่อนเปลี่ยนอาชีพ (เซิร์ฟเวอร์ล็อก) · เทสต์ที่ไม่ได้ทดสอบการคุยเรียกตัวนี้ก่อนส่ง C2S.changeJob
 * บันทึกแถวเดียวกับที่ TownRoom บันทึกตอนคุยจริง (ไม่ข้ามกฎ: แค่ทำขั้นคุยให้)
 */
export async function metTrainer(room: object, player: { sessionId: string }): Promise<void> {
  const rt = (room as unknown as { runtimes: Map<string, { playerId: string }> }).runtimes.get(player.sessionId);
  if (!rt) throw new Error("metTrainer: ไม่พบผู้เล่นในห้อง");
  await recordClassPathTalk(rt.playerId);
}

/**
 * (G5.92 แชมป์) สกิลอาชีพแรกเริ่มที่ 0 ทุกท่า · เทสต์ที่ตรวจตัวท่า (ไม่ใช่การเรียน) ให้ตัวละครเรียนท่าตั้งต้นก่อน
 * (G5.111) เงื่อนไขทุกขั้นเป็นระดับ 5 แล้ว จึงวางระดับลงบันทึกตรง ๆ ด้วย giveSkills · แต้มที่เหลือยังนับจากระดับที่มี: Warrior ใช้ 5 (ดาบกวาด 2 แทง 1 โล่ 1 ตั้งหลัก 1) Archer 3 Mage 1
 * ระดับที่ได้เท่าระดับที่เคยได้ฟรีก่อน G5.92 · เรียนไว้แล้ว = ไม่ส่งซ้ำ
 * player.growths เหลือค่าหลังเรียนค่าเดียว เทสต์ที่อ่าน growths[0] จึงได้ค่าตั้งต้นของตัวเอง
 */
export async function learnStarters(room: FieldRoom, player: TestPlayer, job: FirstClass = "warrior"): Promise<void> {
  // (G5.111) ดาบกวาดแรงขึ้นทุกระดับแล้ว: ใช้ระดับ 1 = 60 เท่าที่เทสต์ชุดเดิมคิดไว้ (ก่อนนี้ทุกระดับ 60)
  const ranks = job === "warrior" ? { ...FREE_RANKS_BEFORE_G592[job]!, "warrior.skill1": 1 } : FREE_RANKS_BEFORE_G592[job]!;
  const has = (g: GrowthSnapshot | undefined) => !!g && Object.entries(ranks).every(([id, rank]) => (g.skillRanks[id] ?? 0) >= rank);
  await until(() => player.growths.length > 0, "growth แรก");
  if (!has(player.growths.at(-1))) {
    await giveSkills(room, player, ranks);
    await until(() => has(player.growths.at(-1)), `เรียนท่าตั้งต้นของ ${job}`);
  }
  player.growths.splice(0, player.growths.length - 1);
}

/**
 * (G4.60) แต้มสกิลของอาชีพเท่ากับ Job Lv แล้ว (เดิมได้ 9 แต้มตั้งแต่ Job 1): ยก Job ในห้องให้มีแต้มเท่าที่เทสต์ใช้ ไม่บันทึกลงเซฟ
 */
export function jobUp(room: FieldRoom, player: { sessionId: string }, levels = 8): void {
  const rt = (room as unknown as { runtimes: Map<string, { growth: { jobLevel: number } }> }).runtimes.get(player.sessionId);
  if (!rt) throw new Error("jobUp: ไม่พบผู้เล่นในห้อง");
  rt.growth.jobLevel += levels;
}

/**
 * (G4.60) ห้องทดลองเดิม (ไม่ใช่อาชีพจริง Job ตันที่ 10): ให้แต้มตั้งต้น 9 เท่าเดิมสำหรับเทสต์ที่ตรวจเงื่อนไขของท่า ไม่ใช่จำนวนแต้ม
 */
export function ninePoints<T extends object>(growth: T): T {
  return Object.defineProperty(growth, "classPoints", { configurable: true, get: () => 9 });
}

/**
 * (G5.111 แชมป์ ทีม H) วางระดับสกิลลงบันทึกตรง ๆ ข้ามเงื่อนไขและแต้ม แล้วให้ห้องโหลดผ่านทางเดินจริงของคำขอซ้ำ (requestId เดิม)
 * ใช้กับเทสต์ที่ตรวจตัวท่า ไม่ใช่การเรียน: ระดับที่ท่าใช้จึงเลือกได้อิสระเหมือนเดิม
 */
export async function giveSkills(room: FieldRoom, player: { sdk: SdkRoom; sessionId: string }, ranks: Record<string, number>): Promise<void> {
  const rt = (room as unknown as { runtimes: Map<string, { playerId: string }> }).runtimes.get(player.sessionId);
  if (!rt) throw new Error("giveSkills: ไม่พบผู้เล่นในห้อง");
  const requestId = newRequestId("give");
  await growthLedger().commitSkills({ playerId: rt.playerId, requestId,
    decide: (cur) => ({ ok: true, skillsLearned: { ...cur.skillsLearned, ...ranks }, ranks, spent: 1 }) });
  const before = (player as Partial<TestPlayer>).growths?.length ?? 0;
  player.sdk.send(C2S.learnSkills, { requestId, ranks });
  if ((player as Partial<TestPlayer>).growths) await until(() => (player as TestPlayer).growths.length > before, "ระดับสกิลที่วางให้");
}

/** เข้าห้องแล้วเรียนท่าตั้งต้นของ Warrior (G5.92) · ใช้กับเทสต์ที่ตรวจตัวท่า ไม่ใช่การเรียน */
export async function joinReady(colyseus: ColyseusTestServer, room: FieldRoom, playerKey: string, name: string): Promise<TestPlayer> {
  const p = await join(colyseus, room, playerKey, name);
  await learnStarters(room, p);
  return p;
}

/** ส่งข้อความแล้วรอให้ห้องจัดการเสร็จ */
export async function sendAndWait(room: FieldRoom, player: TestPlayer, type: string, payload: unknown) {
  const handled = (room as any).waitForMessage(type);
  player.sdk.send(type, payload);
  await handled;
}
