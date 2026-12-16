// ห้องแมพทุ่งล่า วง 1 · เจ้าของไฟล์: ลูกทีม ก (ต่อจากฐานของหัวหน้า)
// เซิร์ฟเวอร์ตัดสินทุกอย่าง: การเดิน การโดน ดาเมจ EXP เลเวล ของดรอป และการเก็บของ
// เวลาทุกค่าเป็นมิลลิวินาทีตามนาฬิกาเซิร์ฟเวอร์ (state.serverTime) ตารางท่าและตัวเลขอยู่ใน @upclass/shared/data
// ระบบบันทึกและของบนพื้นเป็นของลูกทีม ข ห้องนี้เรียกผ่าน getServices() เท่านั้น

import { ErrorCode, Room, ServerError, type Client, type Deferred } from "colyseus";
import {
  C2S,
  CLOSE_CODE_MOVED,
  FIRST_MAP,
  REJECT_TRANSFERRING,
  S2C,
  SERVER_TICK_MS,
  type ActionEvent,
  type AreaShape,
  type AttackMessage,
  type HitEvent,
  type EquipResult,
  type EquippedItem,
  type InventorySnapshot,
  type PickupResult,
  type PlayerProgress,
  type RejectedEvent,
  type RewardEvent,
  type UseItemFailReason,
  type UseItemResult,
} from "@upclass/shared";
import { consumableOf, restoresMp } from "@upclass/shared/data/consumables.ts";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import type { MoveBeat, MoveDef } from "@upclass/shared/data/moves.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { expToNextLevel, playerMaxHp } from "@upclass/shared/data/progression.ts";
import { SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { WARRIOR_BASIC_COMBO, WARRIOR_COMBAT, WARRIOR_SKILL1, WARRIOR_SKILLS } from "@upclass/shared/data/warrior.ts";
import {
  nextComboIndex,
  pickLockTarget,
  pickNearestInReach,
  rollDrops,
  rollPlayerDamage,
  skillReach,
  splitExpByDamage,
  topDamagePlayer,
  type AttackRejectReason,
} from "@upclass/shared/rules/combat.ts";
import { isBlocked, nearestFree, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { angleTo, clamp, distance, isInArea, type Point } from "@upclass/shared/rules/geometry.ts";
import { applyShieldHit, shieldHitKey, type MonsterShieldDef } from "@upclass/shared/rules/monster-shield.ts";
import { applyExpGain } from "@upclass/shared/rules/progression.ts";
// (ลูกทีม ก 14 ธ.ค. ขั้น 2) มานาและ Job EXP จากการล่า · ตัวเลขอยู่ใน data/growth.ts
import { GROWTH } from "@upclass/shared/data/growth.ts";
import { applyJobExpGain, jobExpFromBaseExp, skillRanksOf, type JobLevelResult } from "@upclass/shared/rules/growth.ts";
import { canPayMp, huntRefund, mpAfterRespawn, regenMp, REJECT_NO_MP, skillMpCost } from "@upclass/shared/rules/mana.ts";
import { randomBetween, type Rng } from "@upclass/shared/rules/random.ts";
import type { EquipDecision } from "../items/equipment-service.ts";
import { inventorySnapshot } from "../items/inventory-snapshot.ts";
import type { ItemService } from "../items/item-service.ts";
import { getServices } from "../services.ts";
import { isRequestId } from "../shop/shop-service.ts";
import { admitToMap } from "../world/entry.ts";
import { linkLayoutFor } from "../world/layouts.ts";
import { LinkWatcher, placeArrival, readTransferTicket } from "../world/links.ts";
import { assertNotElsewhere, getPresence, PendingWork, SETTLE_WAIT_MS, waitAtMost } from "../world/presence.ts";
import { recordArrival, sendQuestSnapshot } from "../world/world-services.ts";
// (ลูกทีม ข 14 ธ.ค.) ระบบเติบโต: มานา Job สเตตัส แต้มสกิล ดู ../growth/room-growth.ts
import { flushGrowth, GrowthSeat, handleGrowthRequest, loadGrowthFor, sendGrowth } from "../growth/room-growth.ts";
import type { GrowthLoad } from "../persistence/types.ts";
import { currentFieldRoomConfig, type FieldRoomConfig } from "./config.ts";
import { DashMotor } from "./dash.ts";
import { MonsterBrain, layoutSpawns, moveBodyNoSink, type MonsterHost, type PendingAttack } from "./monsters.ts";
import { DropState, FieldState, PlayerState } from "./state.ts";
import { copyGear, GearReads, loadEquipped, syncGear } from "./gear.ts";
import { checkJoinOptions, dashSeqOf, parseAttack, parseDash, parseInput, parsePickup, RequestMemory } from "./validate.ts";

/** ลบของหมดเวลาและซิงก์ของบนพื้นทุกเท่านี้ · ทดลอง */
const LOOT_SWEEP_MS = 1000;

/** (ร้านยา) จำผลใช้ของล่าสุดต่อผู้เล่นไม่เกินเท่านี้ (requestId เดิมระหว่างทำหรือเพิ่งเสร็จได้งานเดิม เก่ากว่านั้นถามฐานข้อมูล) */
const USE_MEMORY = 64;

/** (ร้านยา) ผลใช้ของที่ตัดสินแล้ว · ตอนตอบเติมกระเป๋าปัจจุบัน */
type UseDecision = Omit<UseItemResult, "inventory">;

/** client.auth ของห้องนี้: ตัวละครที่โหลดแล้ว + ตั๋วย้ายแมพจากตัวเลือกตอนเข้า (ยังไม่ตรวจ) */
/** (G7.16) equipped = ของที่สวมที่บันทึกไว้ ใช้ตั้ง PlayerState.gear ก่อนผู้เล่นอื่นเห็นตัวละคร */
type FieldAuth = PlayerProgress & { transferTicket: string | null; growth: GrowthLoad; equipped: EquippedItem[] };

/** ข้อมูลของผู้เล่น 1 คนที่อยู่ฝั่งเซิร์ฟเวอร์เท่านั้น */
interface PlayerRuntime {
  sessionId: string;
  playerId: string;
  state: PlayerState;
  move: Point;
  /** ท่าปัจจุบันจบเวลานี้ ก่อนหน้านั้นเริ่มท่าใหม่ไม่ได้ */
  actionEndsAt: number;
  autoEnabled: boolean;
  autoOrigin: { x: number; y: number } | null;
    autoSkillId?: string;
  autoDetourSide: -1 | 1 | undefined;
  moveAutoOrigin?: boolean;
  autoRadius: number;
  comboIndex: number | null;
  comboEndsAt: number;
  skillReadyAt: Map<string, number>;
  /** คำขอที่กดก่อนท่าเดิมจบไม่เกิน inputBufferMs เริ่มทันทีที่ท่าเดิมจบ */
  buffered: AttackMessage | null;
  requests: RequestMemory;
  lastDamagedAt: number;
  respawnAt: number;
  regenCarry: number;
  reconnection: Deferred<Client> | null;
  /** บันทึกรางวัลต่อคิวทีละรายการ ค่าที่บันทึกจึงเรียงตามลำดับเสมอ */
  saves: Promise<unknown>;
  /** (ลูกทีม ก 13 ธ.ค.) Dash ดู rooms/dash.ts */
  dash: DashMotor;
  /** (ร้านยา) ใช้ของกลุ่มนี้ (cooldownGroup · รอบ 2: ยา HP ทุกขนาดใช้ร่วมกัน) ได้อีกเมื่อ (นาฬิกาเซิร์ฟเวอร์) · จองตอนรับคำขอ คืนเมื่อไม่สำเร็จ · อยู่ในห้องนี้เท่านั้น (ย้ายแมพ = เริ่มใหม่) */
  itemReadyAt: Map<string, number>;
  /** (ร้านยา) งานใช้ของต่อ requestId (ไม่เกิน USE_MEMORY) */
  itemUses: Map<string, Promise<UseDecision>>;
  /** (อุปกรณ์ขั้น B) งานสวม/ถอดต่อ requestId (equip และ unequip ใช้ชุดเดียว ไม่เกิน USE_MEMORY) */
  equips: Map<string, Promise<EquipDecision>>;
  /** (G7.16) อ่านกระเป๋าแล้วตั้ง state.gear ตามลำดับ ดู ./gear.ts · รับช่วงตัวละครแล้วใช้ตัวเดิมต่อ */
  gearReads: GearReads;
  /** (ลูกทีม ข 14 ธ.ค.) มานา Job EXP สเตตัส แต้มสกิล (ส่งให้เจ้าของคนเดียว) · ทีม ก แก้ค่าแล้วเรียก markDirty() */
  growth: GrowthSeat;
  /** (ลูกทีม ก 14 ธ.ค.) มานาที่ฟื้นไม่ถึง 1 ยกไปรอบหน้า */
  mpCarry: number;
}

/** จังหวะโดนของผู้เล่นที่รอถึงเวลา */
interface PendingHit {
  at: number;
  actionId: string;
  hitIndex: number;
  sessionId: string;
  move: MoveDef;
  beat: MoveBeat;
  /** ตีปกติ: เป้าที่ล็อกไว้ */
  targetId?: string;
  /** สกิลกวาด: มุมที่ล็อกไว้ตอนเริ่มท่า */
  angle: number;
}

const requestIdOf = (raw: unknown): string | undefined =>
  typeof raw === "object" && raw !== null && typeof (raw as { requestId?: unknown }).requestId === "string"
    ? (raw as { requestId: string }).requestId.slice(0, 64)
    : undefined;

export class FieldRoom extends Room<{ state: FieldState }> implements MonsterHost {
  private static readonly autoRadius = 160;
  override state = new FieldState();
  /** เวลาเซิร์ฟเวอร์ล่าสุดที่ห้องใช้ตัดสิน */
  now = 0;
  rng: Rng = Math.random;
  private cfg: FieldRoomConfig = currentFieldRoomConfig();

  /** ขอบชนของแมพ (สมองมอนใช้ด้วย) */
  get collision(): CollisionWorld {
    return this.cfg.collision;
  }
  private readonly runtimes = new Map<string, PlayerRuntime>();
  private readonly monsterBrains = new Map<string, MonsterBrain>();
  private pendingHits: PendingHit[] = [];
  private actionSeq = 0;
  private nextLootSweepAt = 0;
  /** ของที่ห้องนี้สร้าง (ระบบของเป็นของทั้งเซิร์ฟเวอร์ จึงกรองเฉพาะของห้องนี้) */
  private readonly spawnedDrops = new Set<string>();
  private readonly visibleDrops = new Set<string>();
  /** จุดเชื่อมแมพ: เดินเข้าวงแล้วได้ตั๋วย้ายห้อง (ระบบของลูกทีม ข) */
  private exits!: LinkWatcher;
  /** คำขอเก็บของที่ยังรอระบบบันทึก (ห้องถัดไปรอให้เสร็จก่อนโหลดกระเป๋า) */
  private readonly pickupWork = new PendingWork();
  /** งานบันทึกของผู้เล่นที่ออกไปแล้วแต่ยังไม่เสร็จ (ปิดห้องต้องรอ) */
  private readonly departing = new PendingWork();

  override messages = {
    [C2S.input]: (client: Client, msg: unknown) => this.handleInput(client, msg),
     [C2S.toggleAuto]: (client: Client) => {
      const rt = this.runtimes.get(client.sessionId);
      if (!rt) return;

      rt.autoEnabled = !rt.autoEnabled;
            rt.autoOrigin = rt.autoEnabled
        ? { x: rt.state.x, y: rt.state.y }
        : null;
            client.send(S2C.autoState, {
        enabled: rt.autoEnabled,
        origin: rt.autoOrigin,
        radius: rt.autoRadius,
      });
    },
        [C2S.setAutoSkill]: (client: Client, msg: unknown) => {
      const rt = this.runtimes.get(client.sessionId);
      if (!rt) return;

      if (msg === "basic") {
        delete rt.autoSkillId;
      } else if (typeof msg === "string" && Object.hasOwn(WARRIOR_SKILLS, msg)) {
        rt.autoSkillId = msg;
      }
    },
        [C2S.setAutoRadius]: (client: Client, msg: unknown) => {
      const rt = this.runtimes.get(client.sessionId);
      if (!rt || typeof msg !== "number" || !Number.isFinite(msg)) return;

           const maxRadius = Math.ceil(Math.hypot(FIRST_MAP.width, FIRST_MAP.height) / 10) * 10;
      rt.autoRadius = Math.max(80, Math.min(maxRadius, Math.round(msg / 10) * 10));
      client.send(S2C.autoState, {
        enabled: rt.autoEnabled,
        origin: rt.autoOrigin,
        radius: rt.autoRadius,
        radiusOnly: true,
      });
    },
    [C2S.attack]: (client: Client, msg: unknown) => this.handleAttack(client, msg),
    [C2S.pickup]: (client: Client, msg: unknown) => this.handlePickup(client, msg),
    [C2S.dash]: (client: Client, msg: unknown) => this.handleDash(client, msg),
    [C2S.useItem]: (client: Client, msg: unknown) => this.handleUseItem(client, msg),
    // (อุปกรณ์ขั้น B) สวม/ถอดในทุ่งได้ · ล้มอยู่ = dead
    [C2S.equip]: (client: Client, msg: unknown) => this.handleEquip(client, msg, "equip"),
    [C2S.unequip]: (client: Client, msg: unknown) => this.handleEquip(client, msg, "unequip"),
    // (ร้านยา) ทุ่งไม่มีร้าน · มีตัวรับไว้ตอบปฏิเสธ (ห้องที่ไม่มีตัวรับข้อความจะตัดการเชื่อมต่อ)
    [C2S.buy]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "not-here"),
    [C2S.buyCart]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "not-here"),
    // (คลัง N10) ทุ่งไม่มีเจ้าหน้าที่คลัง · ตอบปฏิเสธแบบเดียวกับร้าน
    [C2S.storageDeposit]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "not-here"),
    [C2S.storageWithdraw]: (client: Client, msg: unknown) => this.reject(client, requestIdOf(msg), "not-here"),
    // (ลูกทีม ข 14 ธ.ค.) ลงแต้มสเตตัส/สกิล
    [C2S.allocateStats]: (client: Client, msg: unknown) => this.handleGrowth("stats", client, msg),
    [C2S.learnSkills]: (client: Client, msg: unknown) => this.handleGrowth("skills", client, msg),
  };

  // ---------- วงจรชีวิตห้อง ----------

  override onCreate() {
    this.cfg = currentFieldRoomConfig();
    this.rng = this.cfg.random;
    this.now = this.readClock();
    this.exits = new LinkWatcher(FIRST_MAP.id, linkLayoutFor(FIRST_MAP.id) ?? MEADOW_01);
    this.state.mapId = FIRST_MAP.id;
    this.state.serverTime = this.now;
    // บ้านสไลม์อยู่ในเขตล่าฝั่งตะวันตกของลำธาร (HUNT_ZONE x 1840–4240) สุ่มด้วยตัวสุ่มของห้อง ทดสอบกำหนดเองได้ด้วย slimeSpawns
    const homes = this.cfg.slimeSpawns ?? layoutSpawns(this.cfg.slimeCount, this.rng, this.cfg.collision, SLIME_LEAF);
    homes.forEach((spot, i) => {
      // จุดเกิดที่ตกในต้นไม้ หิน หรือน้ำ เลื่อนไปที่ว่างที่ใกล้ที่สุด เกิดใหม่ก็กลับมาที่จุดนี้
      const home = nearestFree(this.cfg.collision, spot.x, spot.y, SLIME_LEAF.bodyRadius);
      const brain = new MonsterBrain(`slime-${i + 1}`, SLIME_LEAF, home, this);
      this.monsterBrains.set(brain.id, brain);
      this.state.monsters.set(brain.id, brain.state);
    });
    if (!this.cfg.manualClock) this.setFixedTimestep((ctx) => this.step(ctx.dtMs), 1000 / SERVER_TICK_MS);
  }

  /** ตรวจตัวเลือกและโหลดตัวละครก่อนให้ที่นั่ง ผลเก็บใน client.auth */
  override async onAuth(_client: Client, options: unknown): Promise<FieldAuth> {
    const check = checkJoinOptions(options);
    if (!check.ok) throw new ServerError(ErrorCode.AUTH_FAILED, check.reason);
    const { playerKey, name } = check.value;
    // ตั๋วย้ายแมพ (ถ้ามี) ใช้ตอนเข้าห้อง · checkJoinOptions ไม่ส่งช่องนี้ต่อ
    const transferTicket = readTransferTicket(options);
    let progress = await getServices().save.loadOrCreatePlayer(playerKey, name);
    // ตัวละครเดียวอยู่ได้ห้องเดียว + ไม่มีตั๋วต้องเข้าแมพล่าสุด (ระบบของลูกทีม ข ใน ../world/entry.ts)
    const released = await admitToMap({ playerId: progress.playerId, mapId: FIRST_MAP.id, roomId: this.roomId, ticketId: transferTicket, now: this.readClock() });
    // ห้องเก่าเพิ่งปล่อยตัวละคร (บันทึกที่ค้างเสร็จแล้ว): อ่านค่าล่าสุดอีกครั้ง
    if (released) progress = await getServices().save.loadOrCreatePlayer(playerKey, name);
    return { ...progress, transferTicket, growth: await loadGrowthFor(progress.playerId), equipped: await loadEquipped(getServices(), progress.playerId) };
  }

  override async onJoin(client: Client) {
    const progress = client.auth as FieldAuth;
    this.now = this.readClock();
    // ตรวจซ้ำว่าตัวละครไม่ได้อยู่ห้องอื่น · จากบรรทัดนี้ถึง takeSeat ห้ามมี await
    assertNotElsewhere(progress.playerId, this.roomId);
    const existing = this.runtimeByPlayerId(progress.playerId);
    let rt: PlayerRuntime;
    if (existing) {
      // ตัวละครเดียวกันเล่นสองที่พร้อมกันไม่ได้ เพราะ EXP จะคำนวณจากค่าเก่าแล้วทับกัน
      if (!existing.state.disconnected) throw new ServerError(ErrorCode.APPLICATION_ERROR, "already-playing");
      // หลุดแล้วเปิดหน้าเกมใหม่ (ไม่มีรหัสต่อใหม่) ภายในเวลารอ: รับสถานะเดิมมาทั้งหมด
      rt = this.takeOver(existing, client.sessionId);
    } else {
      rt = this.createRuntime(client.sessionId, progress);
      this.placeByTicket(rt.state, progress.transferTicket);
    }
    this.runtimes.set(rt.sessionId, rt);
    this.state.players.set(rt.sessionId, rt.state);
    this.takeSeat(rt.playerId);
    if (!existing) this.exits.arm(rt.playerId, rt.state);
    sendGrowth(client, rt.growth, rt.state.level);
    await this.sendInventory(client, rt.playerId);
    this.resendTransfer(client, rt);
    await sendQuestSnapshot(client, rt.playerId, "FieldRoom");
    if (!existing) await recordArrival(rt.playerId, FIRST_MAP.id);
  }

  override onDrop(client: Client) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    rt.state.disconnected = true;
    rt.move = { x: 0, y: 0 };
    rt.buffered = null;
    for (const m of this.monsterBrains.values()) m.forget(rt.sessionId);
    const reconnection = this.allowReconnection(client, this.cfg.reconnectWindowSeconds);
    // ห้องกำลังปิด (เช่นปิดเซิร์ฟเวอร์ขณะยังมีคนอยู่): Colyseus คืน promise ที่ล้มทันที แล้วเรียก onLeave ให้เอง
    // ต้องรับการล้มไว้ ไม่อย่างนั้นเป็น unhandled rejection · ส่วนหมดเวลารอปกติ Colyseus ดักเองและเรียก onLeave เหมือนเดิม
    reconnection.catch(() => {});
    rt.reconnection = reconnection;
  }

  override async onReconnect(client: Client) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    rt.state.disconnected = false;
    rt.reconnection = null;
    this.keepOutOfObstacles(rt.state);
    sendGrowth(client, rt.growth, rt.state.level);
    await this.sendInventory(client, rt.playerId);
    this.resendTransfer(client, rt);
    await sendQuestSnapshot(client, rt.playerId, "FieldRoom");
  }

  /** ออกเอง หรือหลุดแล้วไม่กลับภายในเวลารอ: นำตัวละครออกจากห้อง (ความคืบหน้าบันทึกไว้แล้ว) */
  override onLeave(client: Client) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    this.exits.forget(rt.playerId);
    this.removeRuntime(rt);
    getPresence().stand(rt.playerId, this.roomId, this.departing.track(rt.playerId, this.settleOf(rt)));
  }

  /**
   * ปิดห้อง (รวมปิดเซิร์ฟเวอร์): รองานบันทึกที่ค้างของทุกคนก่อน (EXP และของที่เก็บ) เซิร์ฟเวอร์จึงปิดไฟล์บันทึกหลังงานเสร็จ
   * ตอนนี้ทุกคนผ่าน onLeave แล้ว (ห้องกำลังปิด Colyseus ไม่รอต่อใหม่) งานทั้งหมดจึงอยู่ใน departing
   */
  override async onDispose() {
    getPresence().standRoom(this.roomId);
    await waitAtMost(this.departing.all(), SETTLE_WAIT_MS, `[FieldRoom ${this.roomId}] ปิดห้อง`);
  }

  /** ทดสอบเท่านั้น: เดินเวลาทีละ SERVER_TICK_MS เมื่อตั้ง manualClock */
  advance(ms: number) {
    const clock = this.cfg.manualClock;
    if (!clock) throw new Error("advance() ใช้ได้เมื่อตั้ง manualClock เท่านั้น");
    const steps = Math.max(1, Math.round(ms / SERVER_TICK_MS));
    for (let i = 0; i < steps; i++) {
      clock.t += SERVER_TICK_MS;
      this.step(SERVER_TICK_MS);
    }
  }

  /** ทดสอบเท่านั้น: รอให้การบันทึกรางวัลที่ค้างของผู้เล่นทุกคนเสร็จ */
  async settleSaves() {
    await Promise.all([...this.runtimes.values()].map((rt) => rt.saves));
  }

  monster(id: string): MonsterBrain | undefined {
    return this.monsterBrains.get(id);
  }

  // ---------- ผู้เล่นเข้า ออก และรับช่วงตัวละคร ----------

  private readClock(): number {
    return this.cfg.manualClock ? this.cfg.manualClock.t : Date.now();
  }

  /** จุดเกิดและจุดฟื้นของผู้เล่น: สุ่มรอบจุดเกิด แล้วเลื่อนออกจากของกีดขวางไปที่ว่างที่ใกล้ที่สุด */
  private spawnPoint(): Point {
    const { playerSpawn: s, playerSpawnJitter: j } = this.cfg;
    const x = clamp(s.x + randomBetween(this.rng, -j, j), 0, FIRST_MAP.width);
    const y = clamp(s.y + randomBetween(this.rng, -j, j), 0, FIRST_MAP.height);
    return nearestFree(this.cfg.collision, x, y, PLAYER.bodyRadius);
  }

  /**
   * กันพลาดตอนกลับเข้าเกม (ต่อใหม่ หรือเปิดหน้าใหม่รับช่วงตัวละคร): ตำแหน่งในหน่วยความจำทับของ ให้ย้ายไปที่ว่างที่ใกล้สุด
   * ปกติไม่เกิด เพราะการเดินทุกทางผ่าน moveBodyNoSink · ฐานข้อมูลไม่เก็บตำแหน่ง (เข้าใหม่เกิดที่จุดเกิดเสมอ)
   */
  private keepOutOfObstacles(p: PlayerState) {
    if (!isBlocked(this.cfg.collision, p.x, p.y, PLAYER.bodyRadius)) return;
    const at = nearestFree(this.cfg.collision, p.x, p.y, PLAYER.bodyRadius);
    p.x = at.x;
    p.y = at.y;
  }

  private createRuntime(sessionId: string, progress: FieldAuth): PlayerRuntime {
    const st = new PlayerState();
    st.jobLevel = progress.growth.jobLevel;
    syncGear(st.gear, progress.equipped);
    st.id = progress.playerId;
    st.name = progress.name;
    st.level = progress.level;
    st.exp = progress.exp;
    st.expToNext = expToNextLevel(progress.level);
    st.maxHp = playerMaxHp(progress.level);
    st.hp = st.maxHp;
    const at = this.spawnPoint();
    st.x = at.x;
    st.y = at.y;
    return {
      sessionId,
      playerId: progress.playerId,
      state: st,
      move: { x: 0, y: 0 },
      actionEndsAt: 0,
      autoEnabled: false,
      autoOrigin: null,
      autoDetourSide: undefined,
      autoRadius: FieldRoom.autoRadius,
      comboIndex: null,
      comboEndsAt: 0,
      skillReadyAt: new Map(),
      buffered: null,
      requests: new RequestMemory(),
      lastDamagedAt: 0,
      respawnAt: 0,
      regenCarry: 0,
      reconnection: null,
      saves: Promise.resolve(),
      dash: new DashMotor(this.cfg.dash),
      itemReadyAt: new Map(),
      itemUses: new Map(),
      equips: new Map(),
      gearReads: new GearReads(),
      growth: new GrowthSeat(progress.growth, progress.level),
      mpCarry: 0,
    };
  }

  private takeOver(old: PlayerRuntime, sessionId: string): PlayerRuntime {
    const st = new PlayerState();
    const o = old.state;
    st.id = o.id;
    st.name = o.name;
    st.x = o.x;
    st.y = o.y;
    st.facing = o.facing;
    st.hp = o.hp;
    st.maxHp = o.maxHp;
    st.level = o.level;
    st.exp = o.exp;
    st.expToNext = o.expToNext;
    // ล้มอยู่หรือกำลังลุก: เปิดหน้าใหม่แล้วต้องเห็นท่าเดิมต่อ ไม่เริ่มนับใหม่
    st.downAt = o.downAt;
    st.upAt = o.upAt;
    // (ลูกทีม ก) เปิดหน้าใหม่แล้วคูลดาวน์ Dash ไม่เริ่มนับใหม่
    st.dashUntil = o.dashUntil;
    st.dashReadyAt = o.dashReadyAt;
    st.jobLevel = o.jobLevel;
    copyGear(o, st);
    this.keepOutOfObstacles(st);
    const pending = old.reconnection;
    this.removeRuntime(old);
    // ปิดที่นั่งรอต่อใหม่ของตัวเก่า ห้องจะเรียก onLeave ของตัวเก่า ซึ่งไม่มีอะไรให้ลบแล้ว
    pending?.reject(new Error("taken-over"));
    return { ...old, sessionId, state: st, move: { x: 0, y: 0 }, buffered: null, reconnection: null };
  }

  private removeRuntime(rt: PlayerRuntime) {
    this.runtimes.delete(rt.sessionId);
    this.state.players.delete(rt.sessionId);
    this.pendingHits = this.pendingHits.filter((h) => h.sessionId !== rt.sessionId);
    for (const m of this.monsterBrains.values()) m.forget(rt.sessionId);
  }

  private runtimeByPlayerId(playerId: string): PlayerRuntime | undefined {
    for (const rt of this.runtimes.values()) if (rt.playerId === playerId) return rt;
    return undefined;
  }

  /**
   * (G7.16) กระเป๋าที่จะส่งให้เจ้าของ + ตั้ง PlayerState.gear ให้ทุกคนเห็นตาม equipped ล่าสุด
   * ตัวละครออกจากห้องแล้ว = อ่านอย่างเดียว
   */
  private inventoryOf(playerId: string): Promise<InventorySnapshot> {
    const rt = this.runtimeByPlayerId(playerId);
    if (!rt) return inventorySnapshot(getServices(), playerId);
    return rt.gearReads.snapshot(getServices(), playerId, () => this.runtimeByPlayerId(playerId)?.state);
  }

  private async sendInventory(client: Client, playerId: string) {
    try {
      client.send(S2C.inventory, await this.inventoryOf(playerId));
    } catch (err) {
      console.error("[FieldRoom] อ่านกระเป๋าไม่สำเร็จ", err);
    }
  }

  private sendToPlayer(playerId: string, type: string, payload: unknown) {
    const rt = this.runtimeByPlayerId(playerId);
    if (!rt || rt.state.disconnected) return;
    this.clients.getById(rt.sessionId)?.send(type, payload);
  }

  private reject(client: Client, requestId: string | undefined, reason: AttackRejectReason | string) {
    const event: RejectedEvent = { reason };
    if (requestId !== undefined) event.requestId = requestId;
    client.send(S2C.rejected, event);
  }

  // ---------- ข้อความจากเครื่องผู้เล่น ----------

  private handleInput(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    const msg = parseInput(raw);
    // เก็บทิศไว้แม้ตายอยู่ ฟื้นแล้วเดินต่อได้ทันทีถ้ายังกดค้าง (เครื่องผู้เล่นส่งเฉพาะตอนทิศเปลี่ยน)
    if (!rt || !msg || rt.state.disconnected) return;
    rt.move = { x: msg.moveX, y: msg.moveY };
    rt.moveAutoOrigin = msg.moveAutoOrigin === true;
  }

  private handleAttack(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    this.now = this.readClock();
    const msg = parseAttack(raw);
    if (!msg) return this.reject(client, requestIdOf(raw), "bad-request");
    // requestId เดิมไม่ทำซ้ำ ไม่ตอบซ้ำ (ส่งซ้ำเพราะเน็ตไม่ดีแล้วต้องไม่ได้ตีสองครั้ง)
    if (!rt.requests.remember(msg.requestId)) return;
    if (rt.state.hp <= 0) return this.reject(client, msg.requestId, "dead");
    // ฟื้นแล้วกำลังเล่นท่าลุก PLAYER.getUpMs
    if (this.isGettingUp(rt.state)) return this.reject(client, msg.requestId, "getting-up");
    // ได้ตั๋วย้ายแมพแล้ว: ยืนรอเปลี่ยนห้อง ตีไม่ได้
    if (this.exits.isFrozen(rt.playerId, this.now)) return this.reject(client, msg.requestId, REJECT_TRANSFERRING);
    if (msg.kind === "skill" && !WARRIOR_SKILLS[msg.skillId ?? WARRIOR_SKILL1.moveId])
      return this.reject(client, msg.requestId, "unknown-skill");
    // (ลูกทีม ก 14 ธ.ค. ขั้น 2) มานาไม่พอ: ไม่รับเข้าคิว (ตรวจก่อนคูลดาวน์และ busy) · หักจริงตอนท่าเริ่มใน startAttack
    if (msg.kind === "skill" && !canPayMp(rt.growth.mp, msg.skillId ?? WARRIOR_SKILL1.moveId))
      return this.reject(client, msg.requestId, REJECT_NO_MP);

    this.flushBuffered(rt);
    const readyAt = this.readyAt(rt, msg);
    if (!rt.buffered && this.now >= readyAt) return this.startAttack(rt, msg, this.now);
    if (!rt.buffered && readyAt - this.now <= WARRIOR_COMBAT.inputBufferMs) {
      rt.buffered = msg;
      return;
    }
    const skillId = msg.skillId ?? WARRIOR_SKILL1.moveId;
    const onCooldown = msg.kind === "skill" && this.now < (rt.skillReadyAt.get(skillId) ?? 0);
    this.reject(client, msg.requestId, onCooldown ? "cooldown" : "busy");
  }

  /** (ลูกทีม ก 13 ธ.ค.) Dash: ไม่ว่าง = ล้ม กำลังลุก ได้ตั๋วย้ายแมพแล้ว · กติกาทั้งหมดอยู่ใน rooms/dash.ts */
  private handleDash(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt || rt.state.disconnected) return;
    this.now = this.readClock();
    const p = rt.state;
    const busy = p.hp <= 0 || this.isGettingUp(p) || this.exits.isFrozen(rt.playerId, this.now);
    const outcome = rt.dash.request(p, parseDash(raw), this.now, busy);
    if (outcome === "started") {
      // Dash ตัดท่าตีของตัวเอง: จังหวะที่ยังไม่โดนถูกยกเลิก ไม่อย่างนั้นท่าตีจะไปโดนจากจุดที่พุ่งไปถึง (ระยะตีเพิ่มได้ถึง 180) · รอเจ้าของยืนยัน
      this.pendingHits = this.pendingHits.filter((h) => h.sessionId !== rt.sessionId);
      rt.buffered = null;
      rt.actionEndsAt = Math.min(rt.actionEndsAt, this.now);
    } else if (outcome !== "resent") this.reject(client, dashSeqOf(raw), outcome);
  }

  private async handlePickup(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const msg = parsePickup(raw);
    if (!msg) return this.reject(client, requestIdOf(raw), "bad-request");
    if (rt.state.hp <= 0) return this.reject(client, msg.requestId, "dead");
    // ได้ตั๋วย้ายแมพแล้ว: ยืนรอเปลี่ยนห้อง เก็บของไม่ได้ (ของยังอยู่บนพื้น)
    if (this.exits.isFrozen(rt.playerId, this.now)) return this.reject(client, msg.requestId, REJECT_TRANSFERRING);
    if (!this.spawnedDrops.has(msg.dropId)) {
      const notHere: PickupResult = { requestId: msg.requestId, dropId: msg.dropId, ok: false, reason: "not-found" };
      client.send(S2C.pickupResult, notHere);
      return;
    }
    const { loot } = getServices();
    try {
      const result = await this.pickupWork.track(rt.playerId, loot.pickup({
        requestId: msg.requestId,
        playerId: rt.playerId,
        playerX: rt.state.x,
        playerY: rt.state.y,
        dropId: msg.dropId,
        now: this.readClock(),
      }));
      client.send(S2C.pickupResult, result);
      if (result.ok) await this.sendInventory(client, rt.playerId);
    } catch (err) {
      console.error("[FieldRoom] เก็บของไม่สำเร็จ", err);
      this.reject(client, msg.requestId, "pickup-failed");
    }
    this.syncDrops();
  }

  // ---------- (ร้านยา) ใช้ของ ----------

  /**
   * C2S.useItem: requestId ผิดรูป = bad-request · ไม่มีบริการ items = item-unavailable · คำขอใหม่ตอนถือตั๋ว = transferring
   * requestId เดิมระหว่างทำหรือหลังเสร็จ = ผลเดิม (ไม่หักของซ้ำ ไม่ฟื้นซ้ำ) · บันทึกพัง = save-error (ลืมงาน ส่งซ้ำได้)
   * งานจดใน pickupWork: ย้ายแมพแล้วห้องถัดไปรอให้เสร็จก่อนโหลดกระเป๋า
   */
  private async handleUseItem(client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const requestId = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown }).requestId : undefined;
    if (!isRequestId(requestId)) return this.reject(client, requestIdOf(raw), "bad-request");
    const items = getServices().items;
    if (!items) return this.reject(client, requestId, "item-unavailable");
    let job = rt.itemUses.get(requestId);
    if (!job) {
      if (this.exits.isFrozen(rt.playerId, this.readClock())) return this.reject(client, requestId, REJECT_TRANSFERRING);
      const fresh = this.pickupWork.track(rt.playerId, this.decideUse(rt, items, raw as Record<string, unknown>, requestId));
      job = fresh;
      rt.itemUses.set(requestId, fresh);
      if (rt.itemUses.size > USE_MEMORY) rt.itemUses.delete(rt.itemUses.keys().next().value!);
      fresh.catch(() => {
        if (rt.itemUses.get(requestId) === fresh) rt.itemUses.delete(requestId);
      });
    }
    try {
      const decision = await job;
      const inventory = await this.inventoryOf(rt.playerId);
      client.send(S2C.useItemResult, { ...decision, inventory } satisfies UseItemResult);
      if (decision.ok) client.send(S2C.inventory, inventory);
    } catch (err) {
      console.error("[FieldRoom] ใช้ของไม่สำเร็จ (ระบบบันทึก)", err);
      this.reject(client, requestId, "save-error");
    }
  }

  /**
   * (อุปกรณ์ขั้น B) C2S.equip / C2S.unequip: requestId ผิดรูป = bad-request · ไม่มีบริการ = item-unavailable · คำขอใหม่ตอนถือตั๋ว = transferring
   * ล้มอยู่ = dead (บริการตรวจหลังหาผลเดิม) · requestId เดิมระหว่างทำหรือหลังเสร็จ = ผลเดิม · บันทึกพัง = save-error
   * งานจดใน pickupWork: ย้ายแมพแล้วห้องถัดไปรอให้เสร็จก่อนโหลดกระเป๋า
   */
  private async handleEquip(client: Client, raw: unknown, kind: "equip" | "unequip") {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    const body = typeof raw === "object" && raw !== null ? (raw as { requestId?: unknown; stackId?: unknown; slot?: unknown }) : {};
    const requestId = body.requestId;
    if (!isRequestId(requestId)) return this.reject(client, requestIdOf(raw), "bad-request");
    const equipment = getServices().equipment;
    if (!equipment) return this.reject(client, requestId, "item-unavailable");
    let job = rt.equips.get(requestId);
    if (!job) {
      if (this.exits.isFrozen(rt.playerId, this.readClock())) return this.reject(client, requestId, REJECT_TRANSFERRING);
      const fresh = this.pickupWork.track(
        rt.playerId,
        equipment.answer({ requestId, playerId: rt.playerId, kind, stackId: body.stackId, slot: body.slot, level: rt.state.level, dead: rt.state.hp <= 0 }),
      );
      job = fresh;
      rt.equips.set(requestId, fresh);
      if (rt.equips.size > USE_MEMORY) rt.equips.delete(rt.equips.keys().next().value!);
      fresh.catch(() => {
        if (rt.equips.get(requestId) === fresh) rt.equips.delete(requestId);
      });
    }
    try {
      const decision = await job;
      const inventory = await this.inventoryOf(rt.playerId);
      client.send(S2C.equipResult, { ...decision, inventory } satisfies EquipResult);
      if (decision.ok) client.send(S2C.inventory, inventory);
    } catch (err) {
      console.error("[FieldRoom] สวม/ถอดไม่สำเร็จ (ระบบบันทึก)", err);
      this.reject(client, requestId, "save-error");
    }
  }

  /**
   * ตัดสินการใช้ของ: ใช้สำเร็จแล้ว (requestId เดิม) = ผลเดิมก่อนตรวจอย่างอื่น
   * แล้วตรวจ ของใช้ได้ไหม → ล้มอยู่ → HP เต็ม → คูลดาวน์ (จองทันที กันสองคำขอพร้อมกัน) → มีของไหม (ฐานข้อมูลหัก 1 ชิ้นพร้อมจดคำขอ)
   * ฟื้นหลังบันทึกสำเร็จ ไม่เกิน HP สูงสุด · ล้มระหว่างรอบันทึก = ของหักแล้วแต่ไม่ฟื้น (คนล้มฟื้นไม่ได้)
   * (ยา MP · ลูกทีม ข 14 ธ.ค.) ยา MP ตรวจ "มานาเต็ม" (full-mp) แทน HP เต็ม · เติมที่ growth.mp ไม่เกิน maxMp แล้ว markDirty (ห้องส่ง S2C.growth ท้ายรอบ)
   *   คูลดาวน์กลุ่ม "mp" แยกจากยา HP · บันทึกในตารางเดิม (healed = MP ที่ฟื้น · hp_after = MP หลังใช้) มานาไม่บันทึก ไม่แก้รุ่นไฟล์
   */
  private async decideUse(rt: PlayerRuntime, items: ItemService, raw: Record<string, unknown>, requestId: string): Promise<UseDecision> {
    const itemTypeId = typeof raw.itemTypeId === "string" ? raw.itemTypeId.slice(0, 64) : "";
    const fail = (reason: UseItemFailReason, readyAt = 0): UseDecision =>
      ({ requestId, ok: false, reason, itemTypeId, healed: 0, hpAfter: rt.state.hp, readyAt });
    const stored = await items.findUse(rt.playerId, requestId);
    if (stored && restoresMp(consumableOf(stored.itemTypeId)))
      return { requestId, ok: true, itemTypeId: stored.itemTypeId, healed: 0, hpAfter: rt.state.hp, readyAt: stored.readyAt, mpRestored: stored.healed, mpAfter: stored.hpAfter };
    if (stored) return { requestId, ok: true, itemTypeId: stored.itemTypeId, healed: stored.healed, hpAfter: stored.hpAfter, readyAt: stored.readyAt };

    this.now = this.readClock();
    const def = consumableOf(itemTypeId);
    if (!def) return fail("not-usable");
    const p = rt.state;
    if (p.hp <= 0) return fail("dead");
    const forMp = restoresMp(def);
    const g = rt.growth;
    if (forMp && g.mp >= g.maxMp) return fail("full-mp");
    if (!forMp && p.hp >= p.maxHp) return fail("full-hp");
    // (ร้านยารอบ 2) คูลดาวน์นับตามกลุ่ม: ใช้ยาขนาดไหนก็นับรวม
    const group = def.cooldownGroup;
    const before = rt.itemReadyAt.get(group) ?? 0;
    if (this.now < before) return fail("cooldown", before);
    // ยา MP: healed/hpAfter ที่ส่งให้บันทึก = MP ที่ฟื้น / MP หลังใช้
    const healed = forMp ? Math.min(def.mp!, g.maxMp - g.mp) : Math.min(def.heal, p.maxHp - p.hp);
    const after = (forMp ? g.mp : p.hp) + healed;
    const readyAt = this.now + def.cooldownMs;
    rt.itemReadyAt.set(group, readyAt);
    const undo = () => {
      if (rt.itemReadyAt.get(group) === readyAt) rt.itemReadyAt.set(group, before);
    };
    let outcome: Awaited<ReturnType<ItemService["use"]>>;
    try {
      outcome = await items.use({ requestId, playerId: rt.playerId, itemTypeId, healed, hpAfter: after, readyAt });
    } catch (err) {
      undo();
      throw err;
    }
    if (typeof outcome === "string") {
      undo();
      return fail(outcome);
    }
    // ระหว่างรอบันทึกอาจโดนตี หรือเปิดหน้าใหม่รับช่วงตัวละคร (สถานะเป็นตัวใหม่): ฟื้นที่ตัวปัจจุบัน
    const liveRt = this.runtimeByPlayerId(rt.playerId) ?? rt;
    const live = liveRt.state;
    if (forMp) {
      const lg = liveRt.growth;
      if (live.hp > 0 && lg.mp < lg.maxMp) {
        lg.mp = Math.min(lg.maxMp, lg.mp + outcome.healed);
        lg.markDirty();
      }
      return { requestId, ok: true, itemTypeId, healed: 0, hpAfter: live.hp, readyAt, mpRestored: outcome.healed, mpAfter: lg.mp };
    }
    if (live.hp > 0) live.hp = Math.min(live.maxHp, live.hp + outcome.healed);
    return { requestId, ok: true, itemTypeId, healed: outcome.healed, hpAfter: live.hp, readyAt };
  }

  // ---------- โจมตีของผู้เล่น ----------

  private readyAt(rt: PlayerRuntime, msg: AttackMessage): number {
    if (msg.kind !== "skill") return rt.actionEndsAt;
    return Math.max(rt.actionEndsAt, rt.skillReadyAt.get(msg.skillId ?? WARRIOR_SKILL1.moveId) ?? 0);
  }

  private flushBuffered(rt: PlayerRuntime) {
    const msg = rt.buffered;
    if (!msg) return;
    if (rt.state.hp <= 0 || rt.state.disconnected) {
      rt.buffered = null;
      return;
    }
    const readyAt = this.readyAt(rt, msg);
    if (this.now < readyAt) return;
    rt.buffered = null;
    // เริ่มตรงเวลาที่ท่าเดิมจบ จังหวะคอมโบจึงตรงตามตาราง แม้รอบคำนวณจะช้ากว่านิดหน่อย
    this.startAttack(rt, msg, readyAt);
  }

  private startAttack(rt: PlayerRuntime, msg: AttackMessage, startAt: number) {
    // (ลูกทีม ก 14 ธ.ค. ขั้น 2) หักมานาตอนท่าเริ่มจริง ครั้งเดียวต่อคำขอ: คำขอที่รอคิวหักตอนเริ่ม · ส่ง requestId ซ้ำไม่ถึงที่นี่
    // ตีปกติไม่ใช้มานา · ระหว่างรอคิวไม่มีอะไรหักมานาได้ จึงพอเสมอ (ตรวจซ้ำกันพลาด)
    if (msg.kind === "skill" && !this.spendMp(rt, msg.skillId ?? WARRIOR_SKILL1.moveId)) {
      const client = this.clients.getById(rt.sessionId);
      if (client) this.reject(client, msg.requestId, REJECT_NO_MP);
      return;
    }
    const p = rt.state;
    const aim = { x: msg.aimX, y: msg.aimY };
    const aimAngle = distance(p, aim) < 1 ? p.facing : angleTo(p, aim);
    const actionId = this.newActionId();
    const event: ActionEvent = {
      actionId,
      actorId: rt.sessionId,
      actorKind: "player",
      moveId: "",
      startedAt: startAt,
      resolvesAt: startAt,
      requestId: msg.requestId,
    };

    if (msg.kind === "basic") {
      const index = nextComboIndex({
        lastIndex: rt.comboIndex,
        lastEndsAt: rt.comboEndsAt,
        now: startAt,
        stageCount: WARRIOR_BASIC_COMBO.length,
        windowMs: WARRIOR_COMBAT.comboWindowMs,
      });
      const move = WARRIOR_BASIC_COMBO[index]!;
      const beat = move.beats[0]!;
      const alive = [...this.monsterBrains.values()].filter((m) => m.alive).map((m) => m.state);
      const target = pickLockTarget(p, aim, alive, beat.reach, msg.targetId, WARRIOR_COMBAT.reachTolerance);
      p.facing = target ? angleTo(p, target) : aimAngle;
      rt.comboIndex = index;
      rt.comboEndsAt = startAt + move.durationMs;
      rt.actionEndsAt = startAt + move.durationMs;
      event.moveId = move.moveId;
      event.comboIndex = index;
      event.resolvesAt = startAt + beat.atMs;
      // ไม่มีมอนในระยะ: ยังฟันได้ (ฟันวืด) แต่ไม่มีจังหวะโดนให้ตัดสิน
      if (target) {
        event.targetId = target.id;
        this.pendingHits.push({ at: event.resolvesAt, actionId, hitIndex: 0, sessionId: rt.sessionId, move, beat, targetId: target.id, angle: p.facing });
      }
    } else {
      const move = WARRIOR_SKILLS[msg.skillId ?? WARRIOR_SKILL1.moveId]!;
      // (ลูกทีม ง 14 ธ.ค. เจ้าของสั่ง) สกิลหันหามอนที่ใกล้ตัวที่สุดในระยะสกิล ไม่ดูเมาส์ · เป้าที่เครื่องผู้เล่นเสนอตรวจซ้ำที่นี่
      // ไม่มีมอนในระยะ = ไปทางเมาส์เหมือนเดิม · เลือกแค่ทิศของพัด ระยะ ความกว้าง ดาเมจ และเวลาเท่าเดิม
      const alive = [...this.monsterBrains.values()].filter((m) => m.alive).map((m) => m.state);
      const target = pickNearestInReach(p, alive, skillReach(move), msg.targetId, WARRIOR_COMBAT.reachTolerance);
      const angle = target ? angleTo(p, target) : aimAngle;
      p.facing = angle;
      rt.comboIndex = null;
      rt.actionEndsAt = startAt + move.durationMs;
      rt.skillReadyAt.set(move.moveId, startAt + move.cooldownMs);
      event.moveId = move.moveId;
      event.resolvesAt = startAt + (move.beats[0]?.atMs ?? 0);
      event.angle = angle;
      if (target) event.targetId = target.id;
      move.beats.forEach((beat, hitIndex) =>
        this.pendingHits.push({ at: startAt + beat.atMs, actionId, hitIndex, sessionId: rt.sessionId, move, beat, angle }),
      );
    }
    this.broadcast(S2C.action, event);
  }

  /** หักมานาของสกิล (พอ = หักแล้วคืน true · ไม่พอ = ไม่หัก คืน false) ห้องส่ง S2C.growth ท้ายรอบ */
  private spendMp(rt: PlayerRuntime, moveId: string): boolean {
    const g = rt.growth;
    if (!canPayMp(g.mp, moveId)) return false;
    const cost = skillMpCost(moveId);
    if (cost > 0) {
      g.mp -= cost;
      g.markDirty();
    }
    return true;
  }

  private resolveDueHits() {
    if (this.pendingHits.length === 0) return;
    const due: PendingHit[] = [];
    const later: PendingHit[] = [];
    for (const h of this.pendingHits) (h.at <= this.now ? due : later).push(h);
    if (due.length === 0) return;
    this.pendingHits = later;
    due.sort((a, b) => a.at - b.at || a.hitIndex - b.hitIndex);
    for (const h of due) this.resolveHit(h);
  }

  private resolveHit(h: PendingHit) {
    const rt = this.runtimes.get(h.sessionId);
    if (!rt || rt.state.hp <= 0) return;
    const p = rt.state;
    if (h.move.targeting === "lock") {
      const m = h.targetId ? this.monsterBrains.get(h.targetId) : undefined;
      // เป้าต้องยังอยู่ในระยะตอนถึงจังหวะโดน ไม่อย่างนั้นฟันวืด
      if (!m || !m.alive || distance(p, m.state) > h.beat.reach + WARRIOR_COMBAT.reachTolerance) return;
      this.hitMonster(rt, m, h);
      return;
    }
    const area: AreaShape = { shape: "cone", x: p.x, y: p.y, radius: h.beat.reach, angle: h.angle, spread: h.move.spread ?? Math.PI / 2 };
    const inside = [...this.monsterBrains.values()]
      .filter((m) => m.alive && isInArea(area, m.state.x, m.state.y, m.def.bodyRadius))
      .sort((a, b) => distance(p, a.state) - distance(p, b.state))
      .slice(0, WARRIOR_COMBAT.maxTargetsPerBeat);
    for (const m of inside) if (m.alive) this.hitMonster(rt, m, h);
  }

  private hitMonster(rt: PlayerRuntime, m: MonsterBrain, h: PendingHit) {
    const roll = rollPlayerDamage({
      baseDamage: h.beat.damage,
      level: rt.state.level,
      rng: this.rng,
      criticalChance: WARRIOR_COMBAT.criticalChance,
      criticalMultiplier: WARRIOR_COMBAT.criticalMultiplier,
    });
    const shieldDef = m.shielded ? undefined : m.shieldDef;
    if (shieldDef) {
      // (G6.10) โล่ BREAK สตัน: ฮิตรหัสเดิม (ผู้ตี ท่า จังหวะ รุ่นการเกิด) ไม่คิดซ้ำ
      if (!m.acceptHit(shieldHitKey(rt.playerId, h.actionId, h.hitIndex, m.id, m.spawnSeq))) return;
      this.hitShieldedMonster(rt, m, h, shieldDef, roll.damage, roll.critical);
      return;
    }
    const dealt = m.shielded ? 0 : Math.min(roll.damage, m.state.hp); // ทีม ก: ตัวเลือก ข (ปิดอยู่ shielded เป็น false เสมอ)
    m.state.hp -= dealt;
    m.onDamaged(rt.playerId, rt.sessionId, dealt, rt.state, h.beat.push);
    const killed = m.state.hp <= 0;
    const hit: HitEvent = {
      actionId: h.actionId,
      hitIndex: h.hitIndex,
      targetId: m.id,
      targetKind: "monster",
      damage: dealt,
      critical: roll.critical,
      hpAfter: m.state.hp,
      killed,
    };
    this.broadcast(S2C.hit, hit);
    if (killed) this.onMonsterKilled(m);
  }

  /**
   * (G6.10 แชมป์) ฮิตมอนที่มีโล่ · ดาเมจหลังคริติคอลหักโล่ก่อน ส่วนเกินเข้า HP · โล่แตกและยังไม่ตาย = สตัน (ยกเลิกท่าที่ค้าง)
   * ระหว่างสตันได้โบนัส · ฮิตที่ฆ่าล้างสตัน · ใช้เวลาจังหวะโดน (h.at) ตัดสินสตันและโบนัส
   * เครดิต EXP = โล่ที่หักจริง + HP ที่หักจริง (ชั่วคราว รอเจ้าของ · หัวหน้าตัดสิน 15 ธ.ค. 2026)
   */
  private hitShieldedMonster(rt: PlayerRuntime, m: MonsterBrain, h: PendingHit, def: MonsterShieldDef, damage: number, critical: boolean) {
    const s = m.state;
    const r = applyShieldHit({ hp: s.hp, shield: s.shield, stunUntil: s.stunUntil }, def, damage, h.at);
    s.hp = r.hpAfter;
    s.shield = r.shieldAfter;
    if (r.broke && !r.killed) m.stun(r.stunUntil);
    else s.stunUntil = r.stunUntil;
    m.onDamaged(rt.playerId, rt.sessionId, r.credit, rt.state, h.beat.push);
    const hit: HitEvent = {
      actionId: h.actionId,
      hitIndex: h.hitIndex,
      targetId: m.id,
      targetKind: "monster",
      damage: r.absorbed + r.dealt,
      critical,
      hpAfter: s.hp,
      killed: r.killed,
      absorbed: r.absorbed,
      shieldAfter: r.shieldAfter,
      broke: r.broke,
      bonusPct: r.bonusPct,
      stunUntil: r.stunUntil,
    };
    this.broadcast(S2C.hit, hit);
    if (r.killed) this.onMonsterKilled(m);
  }

  // ---------- มอนตาย: EXP และของดรอป ----------

  private onMonsterKilled(m: MonsterBrain) {
    const shares = [...m.damageBy].map(([playerId, damage]) => ({ playerId, damage }));
    const life = m.spawnSeq;
    const at = { x: m.state.x, y: m.state.y };
    m.die(this.now);

    // กติกาทดลอง: แบ่ง EXP ตามสัดส่วนดาเมจ คนที่ออกจากห้องไปแล้วไม่ได้ส่วนของตัวเอง
    // (ลูกทีม ก 14 ธ.ค. ขั้น 2) Job EXP: ก้อนของมอน = EXP × อัตราในตาราง (ปัดลง) แล้วแบ่งตามดาเมจด้วยฟังก์ชันเดียวกับ EXP
    const jobShare = new Map(splitExpByDamage(jobExpFromBaseExp(m.def.exp), shares).map((r) => [r.playerId, r.exp]));
    for (const row of splitExpByDamage(m.def.exp, shares)) {
      const job = jobShare.get(row.playerId) ?? 0;
      if (row.exp <= 0 && job <= 0) continue;
      const rt = this.runtimeByPlayerId(row.playerId);
      if (!rt) continue;
      // รหัสรางวัลรวมรหัสห้อง เพราะรหัสมอนและลำดับชีวิตเริ่มใหม่ทุกครั้งที่เปิดห้องหรือเซิร์ฟเวอร์ใหม่ (แก้ตอนรวมงาน · หัวหน้า)
      this.grantKillExp(rt, m.id, `${this.roomId}:${m.id}:${life}:${row.playerId}`, row.exp, job);
      this.refundHuntMp(rt);
    }

    const drops = rollDrops(m.def.drops, this.rng);
    if (drops.length > 0) {
      const records = getServices().loot.spawnDrops({
        monsterId: m.id,
        x: at.x,
        y: at.y,
        topDamagePlayerId: topDamagePlayer(shares),
        drops,
        now: this.now,
      });
      for (const r of records) this.spawnedDrops.add(r.dropId);
      this.syncDrops();
    }
  }

  /**
   * EXP และ Job EXP ของรางวัลเดียวกัน บันทึกในรายการเดียว (rewardId เดิมไม่บวกซ้ำ ค่าไม่ถอยหลัง)
   * Job Lv ตันที่ GROWTH.job.maxLevel (applyJobExpGain) · Job ขึ้นได้แต้มสกิลเอง (คิดจาก Job Lv ใน S2C.growth)
   */
  private grantKillExp(rt: PlayerRuntime, monsterId: string, rewardId: string, gained: number, jobGained: number) {
    const p = rt.state;
    const r = applyExpGain(p.level, p.exp, gained);
    p.level = r.level;
    p.exp = r.exp;
    p.expToNext = r.expToNext;
    if (r.leveledUp) {
      p.maxHp = playerMaxHp(r.level);
      if (p.hp > 0) p.hp = p.maxHp;
    }
    let job: JobLevelResult | undefined;
    // Job เต็มแล้ว (ฮันเตอร์ฝึกหัด Job 10): ไม่ได้ Job EXP อีก รางวัลจึงไม่บอกและไม่บันทึกส่วน Job
    if (jobGained > 0 && rt.growth.jobLevel < GROWTH.job.maxLevel) {
      job = applyJobExpGain(rt.growth.jobLevel, rt.growth.jobExp, jobGained);
      // ตั้ง Job Lv ในสถานะห้องด้วย (ทุกคนเห็น) และส่ง S2C.growth ท้ายรอบ
      rt.growth.applyJob(job, p);
    }
    const reward: RewardEvent = {
      playerId: rt.playerId,
      monsterId,
      expGained: gained,
      level: r.level,
      exp: r.exp,
      expToNext: r.expToNext,
      leveledUp: r.leveledUp,
      ...(job ? { jobExpGained: jobGained, jobLevel: job.jobLevel, jobLeveledUp: job.leveledUp } : {}),
    };
    const jobSave = job ? { jobExpGained: jobGained, newJobLevel: job.jobLevel, newJobExp: job.jobExp } : {};
    const { save } = getServices();
    const playerId = rt.playerId;
    rt.saves = rt.saves
      .then(() => save.applyKillReward({ rewardId, playerId, expGained: gained, newLevel: r.level, newExp: r.exp, ...jobSave }))
      .then(() => this.sendToPlayer(playerId, S2C.reward, reward))
      .catch((err) => console.error(`[FieldRoom] บันทึกรางวัล ${rewardId} ไม่สำเร็จ`, err));
  }

  /** (ลูกทีม ก 14 ธ.ค.) สกิลติดตัว "แรงใจนักล่า" คืนมานาเมื่อได้ส่วนแบ่งจากมอน · ปิดในตาราง (GROWTH.mp.huntRefund) = ไม่ทำอะไร */
  private refundHuntMp(rt: PlayerRuntime) {
    if (!GROWTH.mp.huntRefund.enabled) return;
    const g = rt.growth;
    const back = huntRefund(skillRanksOf(g.record.skillsLearned));
    const next = Math.min(g.maxMp, g.mp + back);
    if (next === g.mp) return;
    g.mp = next;
    g.markDirty();
  }

  // ---------- ของบนพื้น ----------

  private syncDrops() {
    const { loot } = getServices();
    const live = new Set<string>();
    for (const d of loot.listDrops()) {
      if (!this.spawnedDrops.has(d.dropId)) continue;
      live.add(d.dropId);
      let s = this.state.drops.get(d.dropId);
      if (!s) {
        s = new DropState();
        s.id = d.dropId;
        s.itemTypeId = d.itemTypeId;
        s.qty = d.qty;
        s.x = d.x;
        s.y = d.y;
        s.priorityOwnerId = d.priorityOwnerId ?? "";
        s.priorityUntil = d.priorityUntil;
        this.state.drops.set(d.dropId, s);
        this.visibleDrops.add(d.dropId);
        continue;
      }
      if (s.qty !== d.qty) s.qty = d.qty;
      if (s.x !== d.x) s.x = d.x;
      if (s.y !== d.y) s.y = d.y;
      const owner = d.priorityOwnerId ?? "";
      if (s.priorityOwnerId !== owner) s.priorityOwnerId = owner;
      if (s.priorityUntil !== d.priorityUntil) s.priorityUntil = d.priorityUntil;
    }
    for (const id of [...this.visibleDrops]) {
      if (live.has(id)) continue;
      this.visibleDrops.delete(id);
      this.state.drops.delete(id);
    }
  }

  // ---------- รอบคำนวณ ----------

  /** 1 รอบคำนวณ ห้องเรียกเองทุก SERVER_TICK_MS (หรือทดสอบเรียกผ่าน advance) */
  private tryAutoAttack(rt: PlayerRuntime, dt: number) {
    const player = rt.state;
    const origin = rt.autoOrigin;
    const radius = rt.autoRadius;
    if (
      !rt.autoEnabled ||
      !origin ||
      player.hp <= 0 ||
      player.disconnected ||
      this.isGettingUp(player) ||
      this.exits.isFrozen(rt.playerId, this.now) ||
      rt.buffered ||
      this.now < rt.actionEndsAt ||
      rt.move.x !== 0 ||
      rt.move.y !== 0 ||
      distance(player, origin) > radius
    ) {
      return;
    }

    const monsters = [...this.monsterBrains.values()]
      .filter((monster) => monster.alive && distance(monster.state, origin) <= radius)
      .map((monster) => monster.state);
    const target = pickNearestInReach(player, monsters, radius * 2);
    if (!target) return;

    const comboIndex = nextComboIndex({
      lastIndex: rt.comboIndex,
      lastEndsAt: rt.comboEndsAt,
      now: this.now,
      stageCount: WARRIOR_BASIC_COMBO.length,
      windowMs: WARRIOR_COMBAT.comboWindowMs,
    });
    const beat = WARRIOR_BASIC_COMBO[comboIndex]!.beats[0]!;
    const gap = distance(player, target);

    const approachRange = Math.min(90, beat.reach);
    if (gap > approachRange) {
      const travel = Math.min(PLAYER.walkSpeed * dt, gap - approachRange + 4);
      const heading = Math.atan2(target.y - player.y, target.x - player.x);
      const side = rt.autoDetourSide ?? 1;

      // TODO(G12.1): ใช้ระบบหาเส้นทางร่วมกับคลิกขวาเดิน
      // การเบี่ยงเฉพาะหน้าด้านล่างอาจติดเมื่อมีสิ่งกีดขวางหลายชิ้นหรือกำแพงยาว
      const turns = [0, side * 60, side * 90, side * 120, -side * 60, -side * 90, -side * 120];

      for (const turn of turns) {
        const angle = heading + (turn * Math.PI) / 180;
        const next = moveBodyNoSink(
          this.cfg.collision,
          player.x,
          player.y,
          Math.cos(angle) * travel,
          Math.sin(angle) * travel,
          PLAYER.bodyRadius,
        );

        if (distance(next, origin) > radius) continue;
        if (distance(player, next) < travel * 0.7) continue;
        if (turn === 0 && gap - distance(next, target) < travel * 0.85) continue;

        rt.autoDetourSide = turn < 0 ? -1 : turn > 0 ? 1 : undefined;
        player.facing = Math.atan2(next.y - player.y, next.x - player.x);
        player.x = next.x;
        player.y = next.y;
        break;
      }
      return;
    }

    rt.autoDetourSide = undefined;

       const skillId = rt.autoSkillId;
    const useSkill = skillId !== undefined &&
      this.now >= (rt.skillReadyAt.get(skillId) ?? 0) &&
      canPayMp(rt.growth.mp, skillId);

    this.startAttack(rt, {
      requestId: `auto-${rt.sessionId}-${this.now}`,
      kind: useSkill ? "skill" : "basic",
      ...(useSkill ? { skillId } : {}),
      aimX: target.x,
      aimY: target.y,
      targetId: target.id,
    }, this.now);
  }

  private step(dtMs: number) {
    this.now = this.readClock();
    this.state.serverTime = this.now;
    const dt = dtMs / 1000;
    for (const rt of this.runtimes.values()) {
      this.flushBuffered(rt);
      this.updatePlayer(rt, dt);
      this.tryAutoAttack(rt, dt);
    }
    this.resolveDueHits();
    for (const m of this.monsterBrains.values()) m.update(this, dt);
    if (this.now >= this.nextLootSweepAt) {
      this.nextLootSweepAt = this.now + LOOT_SWEEP_MS;
      getServices().loot.expire(this.now);
      this.syncDrops();
    }
    // (ลูกทีม ข) ค่าเติบโตที่เปลี่ยนรอบนี้ (มานา Job EXP · ทีม ก ขั้น 2) ส่งให้เจ้าของไม่เกินรอบละครั้ง
    for (const rt of this.runtimes.values()) {
      if (rt.growth.dirty) flushGrowth(this.clients.getById(rt.sessionId), rt.growth, rt.state.level);
    }
  }

  private updatePlayer(rt: PlayerRuntime, dt: number) {
    const p = rt.state;
    if (p.hp <= 0) {
      if (rt.respawnAt > 0 && this.now >= rt.respawnAt) this.respawnPlayer(rt);
      return;
    }
    if (p.disconnected) return;
    this.regenMana(rt, dt);

    const len = Math.hypot(rt.move.x, rt.move.y);
    // กำลังลุก: ยืนนิ่งจนท่าลุกจบ (ยังจำทิศที่กดค้างไว้ ลุกเสร็จแล้วเดินต่อทันที)
    // ได้ตั๋วย้ายแมพแล้ว: ยืนรอเปลี่ยนห้องในวงจุดเชื่อม
    // (ลูกทีม ก) กำลัง Dash: พุ่งแทนการเดินรอบนี้ (ทิศเดินที่กดค้างยังจำไว้ พุ่งจบแล้วเดินต่อ)
    const dashed = rt.dash.step(this.cfg.collision, p, this.now);
    if (!dashed && len > 0 && !this.isGettingUp(p) && !this.exits.isFrozen(rt.playerId, this.now)) {
      const attacking = this.now < rt.actionEndsAt;
      const speed = PLAYER.walkSpeed * (attacking ? PLAYER.attackMoveFactor : 1);
      // ชนต้นไม้ หิน น้ำ แล้วไถลไปตามขอบ และไม่ออกนอกแมพ
      const next = moveBodyNoSink(this.cfg.collision, p.x, p.y, (rt.move.x / len) * speed * dt, (rt.move.y / len) * speed * dt, PLAYER.bodyRadius);
            if (
        rt.autoEnabled &&
        rt.moveAutoOrigin &&
        (next.x !== p.x || next.y !== p.y)
      ) {
        rt.autoOrigin = { x: next.x, y: next.y };
        this.clients.getById(rt.sessionId)?.send(S2C.autoState, {
          enabled: true,
          origin: rt.autoOrigin,
          radius: rt.autoRadius,
          radiusOnly: true,
        });
      }
      p.x = next.x;
      p.y = next.y;
      if (!attacking) p.facing = Math.atan2(rt.move.y, rt.move.x);
    }
    this.watchExit(rt);

    if (p.hp < p.maxHp && this.now - rt.lastDamagedAt >= PLAYER.regenDelayMs) {
      rt.regenCarry += p.maxHp * PLAYER.regenPerSecond * dt;
      const whole = Math.floor(rt.regenCarry);
      if (whole > 0) {
        rt.regenCarry -= whole;
        p.hp = Math.min(p.maxHp, p.hp + whole);
      }
    }
  }

  /**
   * (ลูกทีม ก 14 ธ.ค. ขั้น 2) มานาฟื้นตามเวลา ตอนยืนอยู่ (ล้มหรือหลุด = ไม่ฟื้น เหมือน HP) · อัตราใน GROWTH.mp.regenPerSecond
   * ส่ง S2C.growth เฉพาะรอบที่เลขจำนวนเต็มเปลี่ยน (ท้ายรอบ ไม่เกินรอบละครั้ง)
   */
  private regenMana(rt: PlayerRuntime, dt: number) {
    const g = rt.growth;
    const r = regenMp(g.mp, g.maxMp, rt.mpCarry, dt * 1000);
    rt.mpCarry = r.carry;
    if (r.mp === g.mp) return;
    g.mp = r.mp;
    g.markDirty();
  }

  // ---------- ย้ายแมพ (ระบบของลูกทีม ข ใน ../world) ----------

  /** เข้าห้องพร้อมตั๋วที่ใช้ได้: ยืนที่จุดมาถึงแทนจุดเกิด · ไม่มีตั๋ว ตั๋วผิด ใช้แล้ว หรือหมดอายุ = จุดเกิดปกติ */
  private placeByTicket(p: PlayerState, ticketId: string | null) {
    const radius = PLAYER.bodyRadius;
    const { at } = placeArrival({ ticketId, playerId: p.id, mapId: FIRST_MAP.id, now: this.now, world: this.cfg.collision, radius });
    if (!at) return;
    p.x = at.x;
    p.y = at.y;
  }

  /** เดินเข้าวงจุดเชื่อม: ส่งตั๋วให้ผู้เล่นคนนั้นและหยุดเดิน (ยืนรอจนตั๋วหมดอายุ แล้วต้องเดินออกก่อนขอใหม่) */
  private watchExit(rt: PlayerRuntime) {
    const transfer = this.exits.update(rt.playerId, rt.state, this.now);
    if (!transfer) return;
    rt.move = { x: 0, y: 0 };
    rt.buffered = null;
    rt.dash.stop(rt.state, this.now);
    this.clients.getById(rt.sessionId)?.send(S2C.transfer, transfer);
  }

  /** ลงทะเบียนว่าตัวละครอยู่ห้องนี้ (ห้องอื่นสั่งปล่อยได้เมื่อผู้เล่นถือตั๋วย้ายออกจากที่นี่) */
  private takeSeat(playerId: string) {
    getPresence().sit({
      playerId,
      mapId: FIRST_MAP.id,
      roomId: this.roomId,
      roomName: this.roomName,
      release: () => this.releasePlayer(playerId),
    });
  }

  /**
   * ผู้เล่นเข้าห้องอื่นด้วยตั๋ว: เอาตัวละครออก ปิดที่นั่งรอต่อใหม่ ตัดหน้าเก่า (CLOSE_CODE_MOVED)
   * แล้วรอ EXP ที่กำลังบันทึกให้เสร็จ ห้องใหม่จึงโหลดค่าล่าสุด · ของอยู่ในระบบบันทึก ไม่มีอะไรตกพื้น
   */
  private async releasePlayer(playerId: string): Promise<void> {
    const rt = this.runtimeByPlayerId(playerId);
    getPresence().stand(playerId, this.roomId);
    if (!rt) return;
    const client = this.clients.getById(rt.sessionId);
    const pending = rt.reconnection;
    this.exits.forget(playerId);
    this.removeRuntime(rt);
    pending?.reject(new Error("moved"));
    client?.leave(CLOSE_CODE_MOVED);
    await this.departing.track(playerId, this.settleOf(rt));
  }

  /** งานบันทึกที่ค้างของผู้เล่น (EXP + ของที่กำลังเก็บ + ลงแต้ม) ไม่ล้ม */
  private settleOf(rt: PlayerRuntime): Promise<void> {
    return Promise.allSettled([rt.saves, this.pickupWork.of(rt.playerId), rt.growth.settle()]).then(() => {});
  }

  /** (ลูกทีม ข 14 ธ.ค.) ลงแต้มสเตตัส/สกิล · กติกาทั้งหมดอยู่ใน ../growth/room-growth.ts */
  private async handleGrowth(kind: "stats" | "skills", client: Client, raw: unknown) {
    const rt = this.runtimes.get(client.sessionId);
    if (!rt) return;
    await handleGrowthRequest(kind, client, rt.growth, raw, {
      playerId: rt.playerId,
      level: rt.state.level,
      frozen: this.exits.isFrozen(rt.playerId, this.readClock()),
      room: "FieldRoom",
    });
  }

  /** ตั๋วที่ยังไม่หมดอายุส่งซ้ำ (ต่อใหม่ หรือเปิดหน้าใหม่รับช่วงตัวละคร) */
  private resendTransfer(client: Client, rt: PlayerRuntime) {
    const pending = this.exits.pendingTransfer(rt.playerId, this.readClock());
    if (pending) client.send(S2C.transfer, pending);
  }

  /** ฟื้นที่จุดเกิดแล้วเล่นท่าลุก: เดินและตียังไม่ได้จนครบ PLAYER.getUpMs (ไม่อมตะ มอนยังตีได้) */
  private isGettingUp(p: PlayerState): boolean {
    return p.upAt > 0 && this.now < p.upAt + PLAYER.getUpMs;
  }

  private respawnPlayer(rt: PlayerRuntime) {
    const p = rt.state;
    const at = this.spawnPoint();
    p.x = at.x;
    p.y = at.y;
    p.hp = p.maxHp;
    p.downAt = 0;
    p.upAt = this.now;
    rt.respawnAt = 0;
    rt.lastDamagedAt = this.now;
    rt.regenCarry = 0;
    // (ลูกทีม ก 14 ธ.ค.) มานาหลังฟื้น: ตาม GROWTH.mp.refillOnRespawn (ตอนนี้เต็มเหมือน HP · รอเจ้าของ)
    const g = rt.growth;
    const mp = mpAfterRespawn(g.mp, g.maxMp);
    rt.mpCarry = 0;
    if (mp !== g.mp) {
      g.mp = mp;
      g.markDirty();
    }
  }

  private onPlayerKilled(rt: PlayerRuntime) {
    // วง 1 ตายไม่มีโทษ (ฮันเตอร์ฝึกหัด เลเวล 1–10) ล้มลง แล้วฟื้นที่จุดเกิดหลัง PLAYER.respawnMs
    rt.state.downAt = this.now;
    rt.respawnAt = this.now + PLAYER.respawnMs;
    rt.buffered = null;
    rt.comboIndex = null;
    rt.dash.stop(rt.state, this.now);
    this.pendingHits = this.pendingHits.filter((h) => h.sessionId !== rt.sessionId);
    for (const m of this.monsterBrains.values()) m.forget(rt.sessionId);
  }

  // ---------- สิ่งที่สมองมอนเรียกใช้ (MonsterHost) ----------

  targetablePlayer(sessionId: string): PlayerState | undefined {
    const rt = this.runtimes.get(sessionId);
    return rt && rt.state.hp > 0 && !rt.state.disconnected ? rt.state : undefined;
  }

  *targetablePlayers(): Iterable<[string, PlayerState]> {
    for (const [sid, rt] of this.runtimes) if (rt.state.hp > 0 && !rt.state.disconnected) yield [sid, rt.state];
  }

  sessionOfPlayer(playerId: string): string | undefined {
    return this.runtimeByPlayerId(playerId)?.sessionId;
  }

  newActionId(): string {
    this.actionSeq += 1;
    return `a${this.actionSeq}`;
  }

  broadcastAction(event: ActionEvent) {
    this.broadcast(S2C.action, event);
  }

  /**
   * ท่ามอนถึงเวลาโดน
   * - ทุบ (มีวงเตือน): โดนเฉพาะผู้เล่นที่ยังอยู่ในวงตอนนี้ (เดินออกทันแล้วไม่โดน · เกณฑ์ข้อ 8)
   * - ชน (ล็อกเป้า): โดนเฉพาะผู้เล่นที่มอนล็อกไว้ ถ้ายังอยู่ในระยะชน (ถอยออกทันแล้วไม่โดน)
   */
  resolveMonsterAttack(m: MonsterBrain, attack: PendingAttack) {
    const beat = attack.move.beats[0];
    if (!beat) return;
    if (attack.area) {
      const area = attack.area;
      for (const [sid, rt] of this.runtimes) {
        if (this.isHittablePlayer(rt) && isInArea(area, rt.state.x, rt.state.y, PLAYER.bodyRadius)) this.hitPlayer(sid, rt, attack, beat.damage);
      }
      return;
    }
    const rt = this.runtimes.get(attack.targetSession);
    if (rt && this.isHittablePlayer(rt) && distance(m.state, rt.state) <= beat.reach) this.hitPlayer(attack.targetSession, rt, attack, beat.damage);
  }

  private isHittablePlayer(rt: PlayerRuntime): boolean {
    return rt.state.hp > 0 && !rt.state.disconnected;
  }

  private hitPlayer(sid: string, rt: PlayerRuntime, attack: PendingAttack, damage: number) {
    const p = rt.state;
    // (ลูกทีม ก 13 ธ.ค.) ช่วงหลบของ Dash: ท่าพลาด ดาเมจ 0 ไม่ตัดการฟื้นเลือด ทุกคนเห็นว่าหลบ
    if (rt.dash.dodging(this.now)) {
      const miss: HitEvent = { actionId: attack.actionId, hitIndex: 0, targetId: sid, targetKind: "player", damage: 0, critical: false, hpAfter: p.hp, killed: false, dodged: true };
      this.broadcast(S2C.hit, miss);
      return;
    }
    const dealt = Math.min(damage, p.hp);
    p.hp -= dealt;
    rt.lastDamagedAt = this.now;
    rt.regenCarry = 0;
    const killed = p.hp <= 0;
    const hit: HitEvent = {
      actionId: attack.actionId,
      hitIndex: 0,
      targetId: sid,
      targetKind: "player",
      damage: dealt,
      critical: false,
      hpAfter: p.hp,
      killed,
    };
    this.broadcast(S2C.hit, hit);
    if (killed) this.onPlayerKilled(rt);
  }
}
