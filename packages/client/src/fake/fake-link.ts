// โหมดจำลองสำหรับพัฒนาเท่านั้น เปิดด้วย ?fake=1 (เพิ่ม &lag=150 เพื่อลองเน็ตช้า)
// จำลองเซิร์ฟเวอร์ในหน้าเว็บตามภาษากลางฉบับ 0 ให้เห็นวงเตือน เลขดาเมจ ของดรอป และกระเป๋า
// ก่อนห้องจริงของลูกทีม ก มีมอน · ไม่ใช่กติกาเกมจริง ตัวเลขทุกตัวในนี้เป็นค่าสมมติ
// มีของที่ตั้งใจทำให้ยาก: นาฬิกาเซิร์ฟเวอร์เร็วกว่าเครื่อง 7.8 วินาที, ส่งผลการโดนซ้ำบางครั้ง,
// และกด F9 เพื่อจำลองเน็ตหลุด
import { dropLifetimeMs } from "@upclass/shared/rules/drop-lifetime.ts";
import {
  FIRST_MAP,
  LOOT_PRIORITY_MS,
  PICKUP_RANGE,
  SERVER_TICK_MS,
  type ActionEvent,
  type AllocateStatsMessage,
  type AllocateStatsResult,
  type AreaShape,
  type AttackMessage,
  type DashMessage,
  type DropView,
  type HitEvent,
  type InputMessage,
  type ItemStack,
  type MonsterView,
  type PickupMessage,
  type InteractMessage,
  type LearnSkillsMessage,
  type LearnSkillsResult,
  type PickupResult,
  type PlayerView,
  type RewardEvent,
  type ReviveMessage,
  type ReviveResult,
  type GrowthRecord,
  type GrowthSnapshot,
  type UseItemFailReason,
  type UseItemMessage,
  type UseItemResult,
} from "@upclass/shared";
import { consumableOf, restoresMp } from "@upclass/shared/data/consumables.ts";
import { ITEM } from "@upclass/shared/data/items.ts";
import { GROWTH } from "@upclass/shared/data/growth.ts";
import {
  applyJobExpGain,
  classStartPoints,
  decideAllocate,
  decideLearn,
  effectiveStats,
  freshGrowth,
  growthSnapshot,
  jobExpFromBaseExp,
  jobMaxLevelOf,
  playerMaxMp,
  skillRanksOf,
} from "@upclass/shared/rules/growth.ts";
import { canPayMp, huntRefund, mpAfterRespawn, regenMp, REJECT_NO_MP, skillMpCost } from "@upclass/shared/rules/mana.ts";
import { DASH } from "@upclass/shared/data/dash.ts";
import { DEATH } from "@upclass/shared/data/death.ts";
import { getMove } from "@upclass/shared/data/moves.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { MONSTER_TYPES, SLIME_LEAF } from "@upclass/shared/data/slime.ts";
import { YOUNGLEAF_TYPES } from "@upclass/shared/data/youngleaf.ts";
import { isInArea } from "@upclass/shared/rules/geometry.ts";
import { applyShieldHit } from "@upclass/shared/rules/monster-shield.ts";
import { moveBody, nearestFree } from "@upclass/shared/rules/collision.ts";
import { pickNearestInReach, rollDrops, skillReach } from "@upclass/shared/rules/combat.ts";
import { skillArea, thrustTravelLimit } from "@upclass/shared/rules/skill-area.ts";
import { guardedDamage, WARRIOR_GUARD, WARRIOR_RALLY, WARRIOR_THRUST, warriorGuardBuff, warriorTauntMs } from "@upclass/shared/data/warrior.ts";
import { facesNearest, isSkillMove } from "../logic/warrior-skills.ts";
import { GAME_RULES } from "../config/tuning.ts";
import { collisionFor, layoutFor } from "../logic/map-collision.ts";

const SKILL_COOLDOWN_MS = getMove(GAME_RULES.skillMoveId)?.cooldownMs ?? 1280;
/** ของกีดขวางของแมพแรก กติกาเดียวกับเซิร์ฟเวอร์จริงและการทายตำแหน่ง */
const WORLD = collisionFor(FIRST_MAP.id, FIRST_MAP);
const SPAWN = layoutFor(FIRST_MAP.id)?.spawn ?? { x: FIRST_MAP.width / 2, y: FIRST_MAP.height / 2 };
import type { LinkStatus } from "../logic/text-th.ts";
import { LinkEmitter, type FieldStateLike, type GameLink, type LinkEvents } from "../net/link.ts";
import type { SellMessage, StorageDepositMessage, StorageWithdrawMessage } from "../net/shop-protocol.ts";
import { STORAGE_NPC_ID } from "@upclass/shared/data/storage.ts";
import { FakeStorage } from "./fake-storage.ts";
import type { ChooseNameMessage, NameResult } from "../net/name-protocol.ts";
import { NAME_MAX_DEFAULT, normalizePlayerName, playerNameProblem } from "../logic/player-name.ts";
import type { TutorialConfirmMessage, TutorialEvent, TutorialResult, TutorialStepId, TutorialTarget } from "../net/tutorial-protocol.ts";
import { TUTORIAL_ORDER } from "../logic/tutorial.ts";

/** (แชมป์ G10.19) ?tutorial=1 จำลองข้อความบทสอนไว้ตรวจหน้าจอเท่านั้น · โหมดนี้ไม่มีเมือง ขั้นอื่นเลื่อนด้วย fakeTutorialStep */
const FAKE_TUTORIAL = new URLSearchParams(globalThis.location?.search ?? "").get("tutorial") === "1";
// (G10.19) ล่า 3 ตัวเท่าเซิร์ฟเวอร์ (9 ของ V109c ยังไม่อนุมัติ) · ซื้อยา/ขายของชี้ NPC ตามทีม ก ให้เห็น ! เหนือหัว
const FAKE_TUTORIAL_GOAL: Partial<Record<TutorialStepId, number>> = { "hunt-slime": 3 };
const FAKE_TUTORIAL_TARGET: Partial<Record<TutorialStepId, TutorialTarget>> = {
  "join-guild": { kind: "npc", mapId: "town-01", npcId: "guild-clerk" },
  "hunt-slime": { kind: "monster", mapId: "meadow-01", typeId: "slime.leaf" },
  "sell-loot": { kind: "npc", mapId: "town-01", npcId: "town-buyer" },
  "report-guild": { kind: "npc", mapId: "town-01", npcId: "guild-clerk" },
};
/** รูปเดียวกับเซิร์ฟเวอร์ G10.2 (claude/tutorial-chain) */
function fakeTutorialEvent(step: TutorialStepId | "done", progress = 0, justFinished = false): TutorialEvent {
  const total = TUTORIAL_ORDER.length;
  if (step === "done") return { step, stepIndex: total, totalSteps: total, progress: 0, goal: 0, target: null, ...(justFinished ? { justFinished: true as const } : {}) };
  return { step, stepIndex: TUTORIAL_ORDER.indexOf(step), totalSteps: total, progress, goal: FAKE_TUTORIAL_GOAL[step] ?? 1, target: FAKE_TUTORIAL_TARGET[step] ?? null };
}

const SELF = "fake-self";
const SELF_ID = "player-self";
const BUDDY = "fake-buddy";
const BUDDY_ID = "player-buddy";
const CLOCK_SKEW_MS = 7_777;
const MONSTER_COUNT = 10;
/** (G6.23) มอนทุ่งใบอ่อนในโหมดจำลอง: ชนิดละ 2 ตัว ข้อมูลจริงของทีม ข (HP ท่า ดรอป โล่) · ไม่เคลื่อนแบบพิเศษ (กระต่ายถอย ด้วงพุ่ง มีแต่ห้องจริง) */
const YOUNGLEAF_PER_TYPE = 2;
const WALK_SPEED = GAME_RULES.walkSpeed;
const DROP_SIM_MS = 2500;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
const randInt = (lo: number, hi: number) => Math.floor(rand(lo, hi + 1));

interface MonsterBrain {
  home: { x: number; y: number };
  wander: { x: number; y: number };
  nextThinkAt: number;
  slamReadyAt: number;
  slam?: { actionId: string; area: Extract<AreaShape, { shape: "circle" }>; resolvesAt: number };
  /** (G6.23) ชนิดมอน (MONSTER_TYPES) · สไลม์ใช้ slam เดิม ชนิดอื่นใช้ strike */
  typeId: string;
  /** (G6.23) ท่าของมอนทุ่งใบอ่อนที่กำลังง้าง: พื้นที่ล็อกตอนเริ่มง้าง · โล่แตกระหว่างง้าง = ยกเลิก ไม่มีฮิต */
  strike?: { actionId: string; area: AreaShape; resolvesAt: number; damage: number };
  strikeReadyAt: number;
  damageBy: Map<string, number>;
  removeAt?: number;
}

interface Scheduled {
  at: number;
  run: () => void;
}

/** เซิร์ฟเวอร์จำลอง ทำงานด้วยนาฬิกาของตัวเอง (เร็วกว่าเครื่องจริง CLOCK_SKEW_MS) */
class FakeServer {
  readonly players = new Map<string, PlayerView>();
  readonly monsters = new Map<string, MonsterView>();
  readonly drops = new Map<string, DropView>();
  private readonly brains = new Map<string, MonsterBrain>();
  private readonly dropExpiry = new Map<string, number>();
  private readonly respawns: Array<{ at: number; id: string }> = [];
  private readonly scheduled: Scheduled[] = [];
  private readonly attackSeen = new Set<string>();
  private readonly pickupResults = new Map<string, PickupResult>();
  private readonly bag = new Map<string, ItemStack>();
  /** (will N10) คลังจำลอง กติกาเดียวกับเซิร์ฟเวอร์ ดู fake-storage.ts */
  private readonly storage = new FakeStorage();
  /**
   * (ลูกทีม ข 14 ธ.ค.) ระบบเติบโตจำลอง: กติกาและตารางเดียวกับเซิร์ฟเวอร์ (rules/growth.ts · data/growth.ts)
   * ล่ามอนได้ Job EXP ตามอัตราในตาราง · มานายังคงที่ (ใช้/ฟื้นมานาเป็นงานทีม ก ขั้น 2) · requestId เดิมได้ผลเดิม
   */
  private growth: GrowthRecord = freshGrowth();
  private jobLevel = 1;
  private jobExp = 0;
  /**
   * (ลูกทีม ก 14 ธ.ค. ขั้น 2) มานาจำลอง กติกาเดียวกับห้องจริง (rules/mana.ts): สกิลหักตอนเริ่ม · ไม่พอ = "no-mp"
   * ฟื้นตามเวลาตอนยืนอยู่ · ล้มแล้วฟื้นตามตาราง · ส่ง growth เฉพาะเมื่อเลขเปลี่ยน
   */
  private mp: number = GROWTH.mp.max;
  private mpCarry = 0;
  private readonly growthAnswers = new Map<string, { type: "allocateStatsResult" | "learnSkillsResult"; payload: AllocateStatsResult | LearnSkillsResult }>();
  /** (ยา MP · ลูกทีม ข 14 ธ.ค.) ใช้ยาจำลอง: ผลที่สำเร็จต่อ requestId · ใช้ได้อีกเมื่อต่อกลุ่มคูลดาวน์ (นาฬิกาเซิร์ฟเวอร์จำลอง) */
  private readonly useAnswers = new Map<string, Omit<UseItemResult, "inventory">>();
  private readonly itemReadyAt = new Map<string, number>();
  /** (G3.7) ผลที่สำเร็จต่อ requestId · ลุกด้วยหยาดรุ่งอรุณแล้วมอนทำอะไรไม่ได้ถึงเวลานี้ */
  private readonly reviveAnswers = new Map<string, Omit<ReviveResult, "inventory">>();
  private safeUntil = 0;
  private intent = { x: 0, y: 0 };
  /** (ลูกทีม ง 13 ธ.ค.) การพุ่งที่กำลังเล่น เวลาเซิร์ฟเวอร์จำลอง */
  private dashing: { dir: { x: number; y: number }; from: number; to: number } | undefined;
  private lastTickAt: number | undefined;
  private lastBasicAt = -Infinity;
  private lastSkillAt = -Infinity;
  /** (G5.19) คูลดาวน์แยกท่าของสกิล R T G B Y (เวลาเริ่มท่าล่าสุด) */
  private readonly skillStartedAt = new Map<string, number>();
  private buddyAngle = 0;
  private buddyNextSwing = 0;
  private seq = 0;
  serverTime = 0;

  constructor(
    selfName: string,
    private readonly out: (fn: () => void) => void,
    private readonly emit: LinkEmitter,
  ) {
    const now = this.now();
    this.serverTime = now;
    const me = nearestFree(WORLD, SPAWN.x, SPAWN.y + 60, PLAYER.bodyRadius);
    const buddy = nearestFree(WORLD, SPAWN.x + 250, SPAWN.y, PLAYER.bodyRadius);
    this.players.set(SELF, this.newPlayer(SELF_ID, selfName, me.x, me.y));
    this.players.set(BUDDY, this.newPlayer(BUDDY_ID, "เพื่อนจำลอง", buddy.x, buddy.y));
    for (let i = 1; i <= MONSTER_COUNT; i++) this.spawnMonster(`m${i}`, now);
    for (const t of YOUNGLEAF_TYPES) for (let i = 1; i <= YOUNGLEAF_PER_TYPE; i++) this.spawnMonster(`${t.typeId}-${i}`, now, t.typeId);
    // (ยา MP · ลูกทีม ข 14 ธ.ค.) โหมดจำลองไม่มีร้าน: เริ่มด้วยยา HP และ MP ไว้ลองลากลงช่องลัดและกดใช้ (ค่าสมมติ)
    for (const [itemTypeId, qty] of [[ITEM.hpPotionS, 5], [ITEM.mpPotionM, 5], [ITEM.dawnDrop, 2]] as const) this.bag.set(`s-${itemTypeId}`, { stackId: `s-${itemTypeId}`, itemTypeId, qty });
  }

  /** ยืนอยู่และลุกเสร็จแล้ว (เดินและตีได้) */
  private canAct(p: PlayerView, now: number): boolean {
    return p.hp > 0 && p.downAt === 0 && now - p.upAt >= PLAYER.getUpMs;
  }

  /** (G3.7) HP หมด: ล้ม (downAt) รอเลือก ไม่เลือกใน DEATH.autoTownMs = กลับเมืองเอง · โหมดนี้ไม่มีเมือง จึงลุกที่จุดเกิดของทุ่ง */
  private knockDown(key: string, now: number): void {
    const p = this.players.get(key);
    if (!p || p.downAt > 0) return;
    p.hp = 0;
    p.downAt = now;
    p.townAt = now + DEATH.autoTownMs;
    // ไม่ล้างทิศเดินที่กดค้าง: ฝั่งเกมส่งทิศใหม่เฉพาะตอนปุ่มเปลี่ยน กดค้างไว้ตลอดจึงต้องเดินต่อได้หลังลุก
    this.later(p.townAt, () => {
      if (p.downAt !== now) return;
      if (key === SELF) this.send(() => this.emit.emit("reviveResult", { requestId: "", ok: true, mode: "town", expLost: 0, auto: true }));
      this.standUp(key, SPAWN);
    });
  }

  private standUp(key: string, spot: { x: number; y: number }): void {
    const p = this.players.get(key)!;
    const at = nearestFree(WORLD, spot.x, spot.y, PLAYER.bodyRadius);
    p.x = at.x;
    p.y = at.y;
    p.hp = p.maxHp;
    p.downAt = 0;
    p.townAt = 0;
    p.upAt = this.now();
    // (ลูกทีม ก) มานาหลังฟื้นตามตาราง (ตอนนี้เต็มเหมือน HP)
    if (key === SELF) {
      this.mpCarry = 0;
      this.setMp(mpAfterRespawn(this.mp, this.maxMp()));
    }
  }

  /** (G3.7) C2S.revive จำลอง: ลุกตรงนั้นหักหยาดรุ่งอรุณ 1 ชิ้น · กลับเมือง = ลุกที่จุดเกิดของทุ่ง ไม่เสีย EXP (โหมดนี้เลเวลต่ำกว่า 50) */
  revive(msg: ReviveMessage): void {
    const me = this.players.get(SELF)!;
    const { requestId, mode } = msg;
    const seen = this.reviveAnswers.get(requestId);
    const stack = [...this.bag.values()].find((s) => s.itemTypeId === DEATH.item && s.qty > 0);
    let answer: Omit<ReviveResult, "inventory">;
    if (seen) answer = { ...seen, repeated: true };
    else if (!(me.downAt > 0)) answer = { requestId, ok: false, reason: "not-down", mode, expLost: 0 };
    else if (mode === "here" && !stack) answer = { requestId, ok: false, reason: "no-item", mode, expLost: 0 };
    else {
      answer = { requestId, ok: true, mode, expLost: 0 };
      if (mode === "here") {
        if (--stack!.qty <= 0) this.bag.delete(stack!.stackId);
        answer.safeUntil = this.safeUntil = this.now() + DEATH.safeMs;
      }
      this.standUp(SELF, mode === "here" ? me : SPAWN);
      this.reviveAnswers.set(requestId, answer);
    }
    const reply: ReviveResult = mode === "here" ? { ...answer, inventory: { stacks: this.inventory() } } : answer;
    this.send(() => this.emit.emit("reviveResult", reply));
  }

  /** มอนตีหรือไล่ไม่ได้: ล้มอยู่ หรือเพิ่งลุกด้วยหยาดรุ่งอรุณ */
  private untouchable(p: PlayerView, now: number): boolean {
    return p.hp <= 0 || (p.id === SELF_ID && now < this.safeUntil);
  }

  /** ปุ่มทดสอบ F8: ล้มทั้งตัวเราและเพื่อนจำลอง */
  debugKnockDown(): void {
    const now = this.now();
    this.knockDown(SELF, now);
    this.knockDown(BUDDY, now);
  }

  now(): number {
    return Date.now() + CLOCK_SKEW_MS;
  }

  setIntent(msg: InputMessage): void {
    this.intent = { x: clamp(Number(msg.moveX) || 0, -1, 1), y: clamp(Number(msg.moveY) || 0, -1, 1) };
  }

  /**
   * (ลูกทีม ง 13 ธ.ค.) พุ่ง: ทำตามสัญญากับลูกทีม ก (DASH ใน data/dash.ts) เพื่อให้โหมดจำลองเล่นได้
   * ปฏิเสธด้วย requestId = String(seq): ทิศผิด "dash-bad-direction" · ล้ม/กำลังลุก/กำลังพุ่ง "dash-busy" · ติดคูลดาวน์ "dash-cooldown"
   * จังหวะที่มีการพุ่งไม่เดินตามปุ่มเลยทั้งจังหวะ (เหมือนห้องจริง)
   */
  dash(msg: DashMessage): void {
    const me = this.players.get(SELF);
    if (!me) return;
    const now = this.now();
    const reject = (reason: string) => this.send(() => this.emit.emit("rejected", { requestId: String(msg.seq), reason }));
    const x = clamp(Number(msg.dirX) || 0, -1, 1);
    const y = clamp(Number(msg.dirY) || 0, -1, 1);
    const len = Math.hypot(x, y);
    if (len === 0) return reject("dash-bad-direction");
    if (!this.canAct(me, now) || this.dashing) return reject("dash-busy");
    if (now < me.dashReadyAt) return reject("dash-cooldown");
    this.dashing = { dir: { x: x / len, y: y / len }, from: now, to: now + DASH.durationMs };
    me.dashUntil = now + DASH.durationMs;
    me.dashReadyAt = now + DASH.cooldownMs;
    me.facing = Math.atan2(y, x);
  }

  /** หลุด: เซิร์ฟเวอร์หยุดเดินให้ (ห้องจริงควรทำแบบเดียวกัน) */
  dropped(flag: boolean): void {
    this.intent = { x: 0, y: 0 };
    const me = this.players.get(SELF);
    if (me) me.disconnected = flag;
  }

  /** (ลูกทีม ข 14 ธ.ค.) S2C.growth จำลอง */
  growthView(): GrowthSnapshot {
    const me = this.players.get(SELF)!;
    const maxMp = this.maxMp();
    return growthSnapshot({ level: me.level, jobId: GROWTH.job.startJobId, jobLevel: this.jobLevel, jobExp: this.jobExp, mp: Math.min(this.mp, maxMp), maxMp, record: this.growth });
  }

  private maxMp(): number {
    return playerMaxMp(this.players.get(SELF)!.level, effectiveStats(this.growth.statsAdded));
  }

  /** (ลูกทีม ก) มานาเปลี่ยน: ส่ง growth ทั้งก้อนเหมือนห้องจริง */
  private setMp(mp: number): void {
    const next = Math.max(0, Math.min(this.maxMp(), mp));
    if (next === this.mp) return;
    this.mp = next;
    const growth = this.growthView();
    this.send(() => this.emit.emit("growth", growth));
  }

  /** (ลูกทีม ข 14 ธ.ค.) C2S.allocateStats / C2S.learnSkills จำลอง */
  growthRequest(kind: "stats" | "skills", msg: AllocateStatsMessage | LearnSkillsMessage): void {
    const requestId = (msg as { requestId?: unknown })?.requestId;
    if (typeof requestId !== "string" || requestId.length < 1 || requestId.length > 64) {
      this.send(() => this.emit.emit("rejected", { reason: "bad-request" }));
      return;
    }
    const key = `${kind}:${requestId}`;
    let answer = this.growthAnswers.get(key);
    const first = !answer;
    if (!answer) {
      const me = this.players.get(SELF)!;
      if (kind === "stats") {
        const d = decideAllocate(me.level, this.growth.statsAdded, (msg as AllocateStatsMessage).add);
        if (d.ok) this.growth = { ...this.growth, statsAdded: d.statsAdded };
        const base = { requestId, growth: this.growthView() };
        answer = {
          type: "allocateStatsResult",
          payload: d.ok ? { ...base, ok: true, added: d.added, spent: d.spent } : { ...base, ok: false, reason: d.reason, ...(d.stat ? { stat: d.stat } : {}), spent: 0 },
        };
      } else {
        // (G5.92) ผัง Warrior ได้แต้มตั้งต้นเหมือนเซิร์ฟเวอร์
        const d = decideLearn(this.jobLevel, this.growth.skillsLearned, (msg as LearnSkillsMessage).ranks, undefined, classStartPoints(false));
        if (d.ok) this.growth = { ...this.growth, skillsLearned: d.skillsLearned };
        const base = { requestId, growth: this.growthView() };
        answer = {
          type: "learnSkillsResult",
          payload: d.ok ? { ...base, ok: true, ranks: d.ranks, spent: d.spent } : { ...base, ok: false, reason: d.reason, ...(d.skillId ? { skillId: d.skillId } : {}), spent: 0 },
        };
      }
      // ไม่สำเร็จไม่จำ (เหมือนเซิร์ฟเวอร์: ส่งซ้ำแล้วตัดสินใหม่) · สำเร็จแล้วส่งซ้ำได้ผลเดิม repeated: true
      if (answer.payload.ok) this.growthAnswers.set(key, answer);
    }
    const reply = first ? answer.payload : { ...answer.payload, repeated: true, growth: this.growthView() };
    const growth = this.growthView();
    this.send(() => {
      if (answer.type === "allocateStatsResult") this.emit.emit("allocateStatsResult", reply as AllocateStatsResult);
      else this.emit.emit("learnSkillsResult", reply as LearnSkillsResult);
      if (first && answer.payload.ok) this.emit.emit("growth", growth);
    });
  }

  inventory(): ItemStack[] {
    return [...this.bag.values()].map((s) => ({ ...s }));
  }

  /**
   * (ยา MP · ลูกทีม ข 14 ธ.ค.) C2S.useItem จำลอง ลำดับเดียวกับห้องทุ่ง: requestId เดิมที่สำเร็จ = ผลเดิม (ไม่หักซ้ำ ไม่ฟื้นซ้ำ)
   * → ของใช้ได้ไหม → ล้มอยู่ → ยา MP มานาเต็ม / ยา HP HP เต็ม → คูลดาวน์ตามกลุ่ม → มีของไหม · หัก 1 ชิ้นจากกองเล็กสุด
   */
  useItem(msg: UseItemMessage): void {
    const requestId = (msg as { requestId?: unknown })?.requestId;
    if (typeof requestId !== "string" || requestId.length < 1 || requestId.length > 64) {
      this.send(() => this.emit.emit("rejected", { reason: "bad-request" }));
      return;
    }
    const me = this.players.get(SELF)!;
    let answer = this.useAnswers.get(requestId);
    if (!answer) {
      const itemTypeId = typeof msg.itemTypeId === "string" ? msg.itemTypeId.slice(0, 64) : "";
      const def = consumableOf(itemTypeId);
      const forMp = restoresMp(def);
      const now = this.now();
      const ready = def ? (this.itemReadyAt.get(def.cooldownGroup) ?? 0) : 0;
      const stack = [...this.bag.values()].filter((s) => s.itemTypeId === itemTypeId && s.qty > 0).sort((a, b) => a.qty - b.qty)[0];
      const fail = (reason: UseItemFailReason, readyAt = 0) => ({ requestId, ok: false, reason, itemTypeId, healed: 0, hpAfter: me.hp, readyAt });
      if (!def) answer = fail("not-usable");
      else if (me.hp <= 0) answer = fail("dead");
      else if (forMp && this.mp >= this.maxMp()) answer = fail("full-mp");
      else if (!forMp && me.hp >= me.maxHp) answer = fail("full-hp");
      else if (now < ready) answer = fail("cooldown", ready);
      else if (!stack) answer = fail("none-left");
      else {
        stack.qty -= 1;
        if (stack.qty <= 0) this.bag.delete(stack.stackId);
        const readyAt = now + def.cooldownMs;
        this.itemReadyAt.set(def.cooldownGroup, readyAt);
        if (forMp) {
          const gained = Math.min(def.mp!, this.maxMp() - this.mp);
          this.setMp(this.mp + gained);
          answer = { requestId, ok: true, itemTypeId, healed: 0, hpAfter: me.hp, readyAt, mpRestored: gained, mpAfter: this.mp };
        } else {
          const healed = Math.min(def.heal, me.maxHp - me.hp);
          me.hp += healed;
          answer = { requestId, ok: true, itemTypeId, healed, hpAfter: me.hp, readyAt };
        }
        this.useAnswers.set(requestId, answer);
      }
    }
    const reply = answer;
    const inventory = { stacks: this.inventory() };
    this.send(() => {
      this.emit.emit("useItemResult", { ...reply, inventory });
      if (reply.ok) this.emit.emit("inventory", inventory);
    });
  }

  /** (will N10) คุยกับเจ้าหน้าที่คลัง: ได้ของในคลังเหมือนเซิร์ฟเวอร์จริง (โหมดจำลองไม่มีเมือง จึงไม่ตรวจระยะ) */
  openStorage(requestId: string): void {
    this.send(() => this.emit.emit("interaction", { requestId, targetId: STORAGE_NPC_ID, kind: "talk", lines: [], storage: this.storage.snapshot() }));
  }

  /** (will N10) ฝาก/ถอนจำลอง · ตอบด้วยกระเป๋าและคลังทั้งใบ แล้วส่ง S2C.inventory เมื่อสำเร็จ */
  storageRequest(kind: "deposit" | "withdraw", msg: StorageDepositMessage | StorageWithdrawMessage): void {
    const requestId = (msg as { requestId?: unknown })?.requestId;
    if (typeof requestId !== "string" || requestId.length < 1 || requestId.length > 64) {
      this.send(() => this.emit.emit("rejected", { reason: "bad-request" }));
      return;
    }
    const answer = this.storage.handle(kind, msg as unknown as Record<string, unknown>, this.bag);
    const inventory = { stacks: this.inventory() };
    const storage = this.storage.snapshot();
    this.send(() => {
      this.emit.emit("storageResult", { ...answer, inventory, storage });
      if (answer.ok) this.emit.emit("inventory", inventory);
    });
  }

  attack(msg: AttackMessage): void {
    if (!msg || typeof msg.requestId !== "string" || this.attackSeen.has(msg.requestId)) return; // ส่งซ้ำ: ไม่ทำซ้ำ
    this.attackSeen.add(msg.requestId);
    const now = this.now();
    const me = this.players.get(SELF)!;
    const kind = msg.kind === "skill" ? "skill" : "basic";
    if (!this.canAct(me, now)) {
      this.send(() => this.emit.emit("rejected", { requestId: msg.requestId, reason: "dead" }));
      return;
    }
    // (G5.19) สกิล R T G B Y: ห้องทดลองแบบง่าย (ดาเมจและผลจริงอยู่ที่ห้องจริงเท่านั้น)
    const skillId = kind === "skill" && typeof msg.skillId === "string" && isSkillMove(msg.skillId) ? msg.skillId : GAME_RULES.skillMoveId;
    if (kind === "skill" && skillId !== GAME_RULES.skillMoveId) {
      this.newSkill(msg, me, skillId, now);
      return;
    }
    // (ลูกทีม ก 14 ธ.ค.) มานาไม่พอ: ตอบก่อนคูลดาวน์ เหมือนห้องจริง
    if (kind === "skill" && !canPayMp(this.mp, GAME_RULES.skillMoveId, this.rankOf(GAME_RULES.skillMoveId))) {
      this.send(() => this.emit.emit("rejected", { requestId: msg.requestId, reason: REJECT_NO_MP }));
      return;
    }
    if (kind === "basic" ? now - this.lastBasicAt < 200 : now - this.lastSkillAt < SKILL_COOLDOWN_MS - 200) {
      this.send(() => this.emit.emit("rejected", { requestId: msg.requestId, reason: "cooldown" }));
      return;
    }
    this.safeUntil = 0; // (G3.7) ออกท่าแล้วจบช่วงกันโดน
    const facing = Math.atan2(msg.aimY - me.y, msg.aimX - me.x);
    me.facing = facing;
    const actionId = `a${++this.seq}`;
    if (kind === "basic") {
      this.lastBasicAt = now;
      const target = this.pickBasicTarget(me, msg.targetId);
      const action: ActionEvent = {
        actionId,
        actorId: SELF,
        actorKind: "player",
        moveId: "warrior.basic",
        startedAt: now,
        resolvesAt: now + 105,
        requestId: msg.requestId,
        ...(target ? { targetId: target } : {}),
      };
      this.send(() => this.emit.emit("action", action));
      this.later(action.resolvesAt, () => {
        const m = target ? this.monsters.get(target) : undefined;
        if (!m || m.mode === "dead" || dist(m, me) > 175) return;
        const crit = Math.random() < 0.12;
        this.damageMonster(m, Math.round(randInt(10, 16) * (crit ? 1.6 : 1)), crit, SELF_ID, actionId, 0);
      });
    } else {
      this.lastSkillAt = now;
      // สกิลหันหามอนที่ใกล้ตัวที่สุดในระยะสกิล (กติกาเดียวกับห้องจริง) ไม่มี = ทางเมาส์
      const move = getMove(GAME_RULES.skillMoveId);
      const lock = move ? pickNearestInReach(me, this.monsters.values(), skillReach(move), msg.targetId) : undefined;
      if (lock) me.facing = Math.atan2(lock.y - me.y, lock.x - me.x);
      const area: AreaShape = { shape: "cone", x: me.x, y: me.y, radius: 170, angle: me.facing, spread: Math.PI * 1.15 };
      const action: ActionEvent = {
        actionId,
        actorId: SELF,
        actorKind: "player",
        moveId: "warrior.skill1",
        startedAt: now,
        resolvesAt: now + 250,
        requestId: msg.requestId,
        area,
      };
      this.send(() => this.emit.emit("action", action));
      // (ลูกทีม ก) หักมานาตอนท่าเริ่ม ส่ง growth หลังท่า เหมือนห้องจริง (requestId ซ้ำถูกกรองไปแล้วด้านบน)
      this.setMp(this.mp - skillMpCost(GAME_RULES.skillMoveId, this.rankOf(GAME_RULES.skillMoveId)));
      for (const hitIndex of [0, 1]) {
        this.later(action.resolvesAt + hitIndex * 160, () => {
          for (const m of this.monsters.values()) {
            if (m.mode !== "dead" && this.inCone(m, area)) this.damageMonster(m, randInt(14, 20), false, SELF_ID, actionId, hitIndex);
          }
        });
      }
    }
  }

  /** (G4.50) ระดับสกิลของตัวละครจำลอง (มานาขึ้นตามระดับเหมือนห้องจริง) */
  private rankOf(skillId: string): number {
    return skillRanksOf(this.growth.skillsLearned)[skillId] ?? 1;
  }

  /** (V108 · ทีม A) ผู้เล่นโดนตี: บัฟตั้งโล่ลดดาเมจ (guardedDamage) · ล้มแล้วล้างบัฟ */
  private hurt(p: PlayerView, raw: number): { damage: number; guarded: boolean } {
    const guarded = (p.guardUntil ?? 0) > this.now() && (p.guardDefPct ?? 0) > 0;
    const damage = guarded ? guardedDamage(raw, p.guardDefPct ?? 0) : raw;
    p.hp = Math.max(0, p.hp - damage);
    if (p.hp === 0) {
      p.guardUntil = 0;
      p.guardDefPct = 0;
    }
    return { damage, guarded };
  }

  /**
   * (G5.19) สกิลใหม่ในห้องทดลอง: คูลดาวน์และมานาแยกท่า · พื้นที่จาก skillArea ของกลาง · ตั้งโล่ = บัฟ DEF (V108) เปิดที่จังหวะร่าย ไม่สะสม
   * ดาเมจจากตารางท่า ไม่มีคริ ไม่มีสตัน/กระเด็น (ห้องจริงตัดสิน) · แทงเปิดทางพาตัวไปตามทางที่หยุดก่อนกำแพง
   */
  private newSkill(msg: AttackMessage, me: PlayerView, skillId: string, now: number): void {
    const move = getMove(skillId)!;
    if (!canPayMp(this.mp, skillId, this.rankOf(skillId))) {
      this.send(() => this.emit.emit("rejected", { requestId: msg.requestId, reason: REJECT_NO_MP }));
      return;
    }
    if (now - (this.skillStartedAt.get(skillId) ?? -Infinity) < (move.cooldownMs ?? 0) - 200) {
      this.send(() => this.emit.emit("rejected", { requestId: msg.requestId, reason: "cooldown" }));
      return;
    }
    this.skillStartedAt.set(skillId, now);
    this.safeUntil = 0; // (G3.7)
    let angle = Math.atan2(msg.aimY - me.y, msg.aimX - me.x);
    if (facesNearest(move)) {
      const lock = pickNearestInReach(me, this.monsters.values(), skillReach(move), msg.targetId);
      if (lock) angle = Math.atan2(lock.y - me.y, lock.x - me.x);
    }
    me.facing = angle;
    const beat = move.beats[0];
    const actionId = `a${++this.seq}`;
    const action: ActionEvent = {
      actionId,
      actorId: SELF,
      actorKind: "player",
      moveId: skillId,
      startedAt: now,
      resolvesAt: now + (beat?.atMs ?? 0),
      requestId: msg.requestId,
      angle,
    };
    const area = skillArea(move, me, angle);
    if (area) action.area = area;
    if (skillId === WARRIOR_THRUST.moveId && WARRIOR_THRUST.travel) {
      const limit = thrustTravelLimit(WORLD, me, angle, beat?.reach ?? 0, PLAYER.bodyRadius);
      const path = { x: me.x, y: me.y, toX: me.x + Math.cos(angle) * limit, toY: me.y + Math.sin(angle) * limit, fromAt: now + WARRIOR_THRUST.travel.fromMs, toAt: now + WARRIOR_THRUST.travel.toMs };
      action.path = path;
      this.later(path.toAt, () => {
        me.x = path.toX;
        me.y = path.toY;
      });
    }
    this.send(() => this.emit.emit("action", action));
    this.setMp(this.mp - skillMpCost(skillId, this.rankOf(skillId)));
    if (skillId === WARRIOR_GUARD.moveId) {
      // (V108 · ทีม A) บัฟ DEF ตามระดับ (warriorGuardBuff) เปิดที่จังหวะท่า · ไม่สะสม (กดซ้ำติดคูลดาวน์)
      const buff = warriorGuardBuff(Math.max(1, skillRanksOf(this.growth.skillsLearned)[WARRIOR_GUARD.moveId] ?? 1));
      const opensAt = action.resolvesAt;
      this.later(opensAt, () => {
        if (me.hp <= 0) return;
        me.guardUntil = opensAt + buff.durationMs;
        me.guardDefPct = buff.defPct;
      });
    }
    this.later(action.resolvesAt, () => {
      for (const m of this.monsters.values()) {
        if (m.mode === "dead") continue;
        if (skillId === WARRIOR_RALLY.moveId) {
          if (area && isInArea(area, m.x, m.y, SLIME_LEAF.bodyRadius)) {
            m.tauntUntil = this.now() + warriorTauntMs(1);
            m.tauntBy = SELF;
          }
          continue;
        }
        const hit = action.path ? dist(m, { x: action.path.toX, y: action.path.toY }) < 60 : area ? isInArea(area, m.x, m.y, SLIME_LEAF.bodyRadius) : false;
        if (hit && (beat?.damage ?? 0) > 0) this.damageMonster(m, beat!.damage, false, SELF_ID, actionId, 0);
      }
    });
  }

  pickup(msg: PickupMessage): void {
    if (!msg || typeof msg.requestId !== "string") return;
    const prior = this.pickupResults.get(msg.requestId);
    if (prior) {
      this.send(() => this.emit.emit("pickupResult", prior)); // คำขอเดิม: ตอบผลเดิม ไม่ได้ของเพิ่ม
      return;
    }
    const now = this.now();
    const me = this.players.get(SELF)!;
    const d = this.drops.get(msg.dropId);
    let result: PickupResult;
    if (!d) result = { requestId: msg.requestId, dropId: msg.dropId, ok: false, reason: "not-found" };
    else if (d.priorityOwnerId && d.priorityOwnerId !== SELF_ID && now < d.priorityUntil)
      result = { requestId: msg.requestId, dropId: msg.dropId, ok: false, reason: "not-yet-yours" };
    else if (dist(d, me) > PICKUP_RANGE) result = { requestId: msg.requestId, dropId: msg.dropId, ok: false, reason: "too-far" };
    else {
      const stackId = `s-${d.itemTypeId}`;
      const stack = this.bag.get(stackId) ?? { stackId, itemTypeId: d.itemTypeId, qty: 0 };
      stack.qty += d.qty;
      this.bag.set(stackId, stack);
      this.drops.delete(d.id);
      this.dropExpiry.delete(d.id);
      result = { requestId: msg.requestId, dropId: msg.dropId, ok: true, stack: { ...stack } };
    }
    this.pickupResults.set(msg.requestId, result);
    const snapshot = { stacks: this.inventory() };
    this.send(() => {
      this.emit.emit("pickupResult", result);
      if (result.ok) this.emit.emit("inventory", snapshot);
    });
  }

  tick(dtMs: number): void {
    const now = this.now();
    this.serverTime = now;
    const dt = dtMs / 1000;
    const me = this.players.get(SELF)!;

    // (ลูกทีม ง) จังหวะที่มีการพุ่ง (รวมจังหวะที่พุ่งจบ): เลื่อนเร็วตามทิศพุ่ง ไม่เดินตามปุ่มเลย เหมือนห้องจริงของลูกทีม ก
    let walkDt = dt;
    const from = this.lastTickAt ?? now - dtMs;
    this.lastTickAt = now;
    const d = this.dashing;
    if (d) {
      const ms = Math.max(0, Math.min(d.to, now) - Math.max(d.from, from));
      if (ms > 0) {
        const step = (DASH.distance / DASH.durationMs) * ms;
        const p = moveBody(WORLD, me.x, me.y, d.dir.x * step, d.dir.y * step, PLAYER.bodyRadius);
        me.x = p.x;
        me.y = p.y;
      }
      walkDt = 0;
      if (now >= d.to) this.dashing = undefined;
    }

    const len = Math.hypot(this.intent.x, this.intent.y);
    if (len > 0 && this.canAct(me, now) && walkDt > 0) {
      const p = moveBody(WORLD, me.x, me.y, (this.intent.x / len) * WALK_SPEED * walkDt, (this.intent.y / len) * WALK_SPEED * walkDt, PLAYER.bodyRadius);
      me.x = p.x;
      me.y = p.y;
      me.facing = Math.atan2(this.intent.y, this.intent.x);
    }
    // (ลูกทีม ก 14 ธ.ค.) มานาฟื้นตอนยืนอยู่ (ล้มหรือหลุด = ไม่ฟื้น) กติกาเดียวกับห้องจริง
    if (me.hp > 0 && me.downAt === 0 && !me.disconnected) {
      const r = regenMp(this.mp, this.maxMp(), this.mpCarry, dtMs);
      this.mpCarry = r.carry;
      this.setMp(r.mp);
    }
    this.tickBuddy(now, dt);
    for (const [id, m] of this.monsters) this.tickMonster(id, m, now, dt);

    for (let i = this.scheduled.length - 1; i >= 0; i--) {
      const s = this.scheduled[i]!;
      if (now >= s.at) {
        this.scheduled.splice(i, 1);
        s.run();
      }
    }
    for (let i = this.respawns.length - 1; i >= 0; i--) {
      if (now >= this.respawns[i]!.at) this.spawnMonster(this.respawns.splice(i, 1)[0]!.id, now);
    }
    for (const [id, at] of this.dropExpiry) {
      const d = this.drops.get(id);
      // ของของเพื่อนจำลอง: เพื่อนเก็บไปเองหลัง 3 วินาที
      if (now >= at || (d && d.priorityOwnerId === BUDDY_ID && now > d.priorityUntil - LOOT_PRIORITY_MS + 3000)) {
        this.drops.delete(id);
        this.dropExpiry.delete(id);
      }
    }
  }

  private newPlayer(id: string, name: string, x: number, y: number): PlayerView {
    return { id, name, x, y, facing: 0, hp: 100, maxHp: 100, level: 1, exp: 0, expToNext: 30, disconnected: false, downAt: 0, townAt: 0, upAt: 0, dashUntil: 0, dashReadyAt: 0, jobLevel: 1 };
  }

  private spawnMonster(id: string, now: number, typeId = this.brains.get(id)?.typeId ?? SLIME_LEAF.typeId): void {
    // เกิดเป็นวงรอบกลางแมพ ไม่ทับจุดเกิดผู้เล่น
    const angle = rand(0, Math.PI * 2);
    const at = nearestFree(WORLD, SPAWN.x + Math.cos(angle) * rand(300, 750), SPAWN.y + Math.sin(angle) * rand(260, 520), SLIME_LEAF.bodyRadius);
    const { x, y } = at;
    const def = typeId === SLIME_LEAF.typeId ? undefined : MONSTER_TYPES[typeId];
    // สไลม์คงค่าจำลองเดิม (HP 60 ไม่มีโล่) · มอนทุ่งใบอ่อนใช้ HP และโล่จริง
    const shield = def?.shield ? { shield: def.shield.max, shieldMax: def.shield.max, stunUntil: 0 } : {};
    this.monsters.set(id, { id, typeId, x, y, facing: 0, hp: def?.maxHp ?? 60, maxHp: def?.maxHp ?? 60, mode: "wander", ...shield });
    this.brains.set(id, { typeId, home: { x, y }, wander: { x, y }, nextThinkAt: now + rand(0, 1500), slamReadyAt: now + rand(2500, 4500), strikeReadyAt: now, damageBy: new Map() });
  }

  private windingUp(): number {
    let n = 0;
    for (const b of this.brains.values()) if (b.slam) n++;
    return n;
  }

  private tickBuddy(now: number, dt: number): void {
    const b = this.players.get(BUDDY)!;
    if (!this.canAct(b, now)) return;
    this.buddyAngle += dt * 0.35;
    const tx = SPAWN.x + Math.cos(this.buddyAngle) * 320;
    const ty = SPAWN.y + Math.sin(this.buddyAngle) * 220;
    const dx = tx - b.x;
    const dy = ty - b.y;
    const d = Math.hypot(dx, dy);
    if (d > 1) {
      const step = Math.min(d, 140 * dt);
      const p = moveBody(WORLD, b.x, b.y, (dx / d) * step, (dy / d) * step, PLAYER.bodyRadius);
      b.x = p.x;
      b.y = p.y;
      b.facing = Math.atan2(dy, dx);
    }
    if (now < this.buddyNextSwing) return;
    const target = [...this.monsters.values()].find((m) => m.mode !== "dead" && dist(m, b) < 130);
    if (!target) return;
    this.buddyNextSwing = now + 1100;
    const actionId = `a${++this.seq}`;
    const action: ActionEvent = { actionId, actorId: BUDDY, actorKind: "player", moveId: "warrior.basic", startedAt: now, resolvesAt: now + 105, targetId: target.id };
    this.send(() => this.emit.emit("action", action));
    this.later(action.resolvesAt, () => {
      if (target.mode !== "dead" && this.monsters.get(target.id) === target) this.damageMonster(target, randInt(6, 10), false, BUDDY_ID, actionId, 0);
    });
  }

  private tickMonster(id: string, m: MonsterView, now: number, dt: number): void {
    const brain = this.brains.get(id)!;
    if (m.mode === "dead") {
      if (brain.removeAt !== undefined && now >= brain.removeAt) this.killAndDrop(id, m, brain, now);
      return;
    }
    if (brain.typeId !== SLIME_LEAF.typeId) {
      this.tickYoungleaf(id, m, brain, now, dt);
      return;
    }
    if (brain.slam) {
      if (now < brain.slam.resolvesAt) return;
      const { area, actionId } = brain.slam;
      brain.slam = undefined;
      m.mode = "chase";
      brain.slamReadyAt = now + rand(3200, 4800);
      for (const [key, p] of this.players) {
        if (this.untouchable(p, now) || dist(p, area) > area.radius) continue; // ล้มอยู่ หรือเดินออกจากวงทัน = ไม่โดน
        const { damage, guarded } = this.hurt(p, randInt(6, 9));
        const hit: HitEvent = { actionId, hitIndex: 0, targetId: key, targetKind: "player", damage, critical: false, hpAfter: p.hp, killed: p.hp === 0, ...(guarded ? { guarded } : {}) };
        this.send(() => this.emit.emit("hit", hit));
        if (p.hp === 0) this.knockDown(key, now);
      }
      return;
    }

    // สไลม์ช่วงต้นรอให้ถูกตีก่อนตามแนวทาง 3.3 · โหมดจำลองให้ไล่เฉพาะตัวที่ถูกตีแล้ว หรือเดินมาชนใกล้ ๆ
    const provoked = brain.damageBy.size > 0;
    const nearest = this.nearestPlayer(m, provoked ? 320 : 110);
    if (nearest && now >= brain.slamReadyAt && dist(nearest, m) < 130 && this.windingUp() < 2) {
      const actionId = `a${++this.seq}`;
      const area = { shape: "circle" as const, x: nearest.x, y: nearest.y, radius: 85 };
      brain.slam = { actionId, area, resolvesAt: now + 1000 };
      m.mode = "windup";
      m.facing = Math.atan2(nearest.y - m.y, nearest.x - m.x);
      const action: ActionEvent = { actionId, actorId: id, actorKind: "monster", moveId: "slime.slam", startedAt: now, resolvesAt: now + 1000, area };
      this.send(() => this.emit.emit("action", action));
      return;
    }
    let goal = brain.wander;
    let speed = 40;
    if (nearest) {
      goal = nearest;
      speed = 70;
      m.mode = "chase";
    } else {
      m.mode = "wander";
      if (now >= brain.nextThinkAt) {
        brain.nextThinkAt = now + rand(1500, 3500);
        brain.wander = { x: brain.home.x + rand(-140, 140), y: brain.home.y + rand(-140, 140) };
      }
    }
    const dx = goal.x - m.x;
    const dy = goal.y - m.y;
    const d = Math.hypot(dx, dy);
    const stopAt = nearest ? 60 : 4;
    if (d > stopAt) {
      const step = Math.min(d - stopAt, speed * dt);
      const p = moveBody(WORLD, m.x, m.y, (dx / d) * step, (dy / d) * step, SLIME_LEAF.bodyRadius);
      m.x = p.x;
      m.y = p.y;
      m.facing = Math.atan2(dy, dx);
    }
  }

  /**
   * (G6.23) มอนทุ่งใบอ่อนจำลอง: รอให้ถูกตีก่อน (aggro 0) · สตันจากโล่แตก = ยืนนิ่งจนถึง stunUntil
   * ท่าตี: ข้อมูลท่าจริง (cone/rect ยาว 22 + reach หันล็อกตอนเริ่มง้าง) · โดนผู้เล่นที่อยู่ในพื้นที่ตอนจบง้าง
   */
  private tickYoungleaf(id: string, m: MonsterView, brain: MonsterBrain, now: number, dt: number): void {
    const def = MONSTER_TYPES[brain.typeId]!;
    if ((m.stunUntil ?? 0) > now) {
      m.mode = "stunned";
      return;
    }
    if (m.mode === "stunned") {
      m.mode = "chase";
      m.stunUntil = 0;
    }
    if (brain.strike) {
      if (now < brain.strike.resolvesAt) return;
      const { area, actionId, damage: raw } = brain.strike;
      brain.strike = undefined;
      m.mode = "chase";
      for (const [key, p] of this.players) {
        if (this.untouchable(p, now) || !isInArea(area, p.x, p.y, PLAYER.bodyRadius)) continue;
        const { damage, guarded } = this.hurt(p, raw);
        const hit: HitEvent = { actionId, hitIndex: 0, targetId: key, targetKind: "player", damage, critical: false, hpAfter: p.hp, killed: p.hp === 0, ...(guarded ? { guarded } : {}) };
        this.send(() => this.emit.emit("hit", hit));
        if (p.hp === 0) this.knockDown(key, now);
      }
      return;
    }
    const step = def.attackCycle[0]!;
    const nearest = brain.damageBy.size > 0 ? this.nearestPlayer(m, 320) : undefined;
    if (nearest && now >= brain.strikeReadyAt && dist(nearest, m) <= step.triggerRange) {
      const move = step.move;
      const beat = move.beats[0]!;
      const angle = Math.atan2(nearest.y - m.y, nearest.x - m.x);
      const length = def.bodyRadius + beat.reach;
      const area: AreaShape =
        move.targeting === "cone"
          ? { shape: "cone", x: m.x, y: m.y, radius: length, angle, spread: move.spread ?? Math.PI / 2 }
          : { shape: "rect", x: m.x, y: m.y, angle, length, width: move.width ?? 48 };
      const actionId = `a${++this.seq}`;
      brain.strike = { actionId, area, resolvesAt: now + beat.atMs, damage: beat.damage };
      brain.strikeReadyAt = now + move.cooldownMs;
      m.mode = "windup";
      m.facing = angle;
      const action: ActionEvent = { actionId, actorId: id, actorKind: "monster", moveId: move.moveId, startedAt: now, resolvesAt: now + beat.atMs, area, angle };
      this.send(() => this.emit.emit("action", action));
      return;
    }
    const goal = nearest ?? brain.wander;
    m.mode = nearest ? "chase" : "wander";
    if (!nearest && now >= brain.nextThinkAt) {
      brain.nextThinkAt = now + rand(1500, 3500);
      brain.wander = { x: brain.home.x + rand(-def.wanderRadius, def.wanderRadius), y: brain.home.y + rand(-def.wanderRadius, def.wanderRadius) };
    }
    const dx = goal.x - m.x;
    const dy = goal.y - m.y;
    const d = Math.hypot(dx, dy);
    const stopAt = nearest ? step.triggerRange * 0.8 : 4;
    if (d > stopAt) {
      const go = Math.min(d - stopAt, (nearest ? def.chaseSpeed : def.wanderSpeed) * dt);
      const p = moveBody(WORLD, m.x, m.y, (dx / d) * go, (dy / d) * go, def.bodyRadius);
      m.x = p.x;
      m.y = p.y;
      m.facing = Math.atan2(dy, dx);
    }
  }

  private damageMonster(m: MonsterView, damage: number, critical: boolean, byPlayerId: string, actionId: string, hitIndex: number): void {
    if (m.mode === "dead") return;
    const brain = this.brains.get(m.id)!;
    const now = this.now();
    // (G6.23) มอนมีโล่: กติกาเดียวกับห้องจริง (rules/monster-shield.ts) · สไลม์จำลองไม่มีโล่ หัก HP ตรงแบบเดิม
    const shieldDef = m.shieldMax ? MONSTER_TYPES[brain.typeId]?.shield : undefined;
    const r = applyShieldHit({ hp: m.hp, shield: m.shield ?? 0, stunUntil: m.stunUntil ?? 0 }, shieldDef, damage, now);
    m.hp = r.hpAfter;
    brain.damageBy.set(byPlayerId, (brain.damageBy.get(byPlayerId) ?? 0) + r.credit);
    const killed = r.killed;
    const shieldPart: Partial<HitEvent> = {};
    if (shieldDef) {
      m.shield = r.shieldAfter;
      m.stunUntil = r.stunUntil;
      Object.assign(shieldPart, { absorbed: r.absorbed, shieldAfter: r.shieldAfter, broke: r.broke, bonusPct: r.bonusPct, stunUntil: r.stunUntil });
      if (r.broke && !killed) {
        // โล่แตกระหว่างง้าง = ยกเลิกท่า ไม่มีฮิตตามมา (สัญญาทีม ข)
        brain.strike = undefined;
        m.mode = "stunned";
      }
    }
    if (killed) {
      m.mode = "dead";
      brain.slam = undefined;
      brain.strike = undefined;
      brain.removeAt = now + 700;
    }
    const hit: HitEvent = { actionId, hitIndex, targetId: m.id, targetKind: "monster", damage: shieldDef ? r.absorbed + r.dealt : damage, critical, hpAfter: m.hp, killed, ...shieldPart };
    this.send(() => this.emit.emit("hit", hit));
    // บางครั้งส่งซ้ำ เพื่อพิสูจน์ว่าเลขดาเมจขึ้นครั้งเดียว
    if (Math.random() < 0.2) this.send(() => this.emit.emit("hit", { ...hit }));
  }

  private killAndDrop(id: string, m: MonsterView, brain: MonsterBrain, now: number): void {
    this.monsters.delete(id);
    let top: string | null = null;
    let best = 0;
    for (const [pid, dmg] of brain.damageBy) {
      if (dmg > best) {
        best = dmg;
        top = pid;
      }
    }
    // ตารางดรอปเดียวกับเซิร์ฟเวอร์ (SLIME_LEAF.drops): ไม่มีเหรียญตกแล้วตามเจ้าของ 13 ธ.ค. · ลูกทีม ก รอบ 9
    const def = MONSTER_TYPES[brain.typeId] ?? SLIME_LEAF;
    for (const drop of rollDrops(def.drops, Math.random, def.level)) {
      const dropId = `d${++this.seq}`;
      this.drops.set(dropId, {
        id: dropId,
        itemTypeId: drop.itemTypeId,
        qty: drop.qty,
        x: m.x + rand(-24, 24),
        y: m.y + rand(-18, 18),
        priorityOwnerId: top ?? "",
        priorityUntil: top ? now + LOOT_PRIORITY_MS : 0,
        expiresAt: now + dropLifetimeMs(drop.itemTypeId),
      });
      this.dropExpiry.set(dropId, now + dropLifetimeMs(drop.itemTypeId));
    }
    if (brain.damageBy.has(SELF_ID)) this.giveExp(id, 15);
    this.respawns.push({ at: now + 6000, id });
  }

  private giveExp(monsterId: string, gained: number): void {
    const me = this.players.get(SELF)!;
    me.exp += gained;
    let leveled = false;
    while (me.exp >= me.expToNext) {
      me.exp -= me.expToNext;
      me.level++;
      me.expToNext = 30 * me.level;
      me.maxHp += 10;
      me.hp = me.maxHp;
      leveled = true;
    }
    const reward: RewardEvent = { playerId: SELF_ID, monsterId, expGained: gained, level: me.level, exp: me.exp, expToNext: me.expToNext, leveledUp: leveled };
    // (ลูกทีม ข 14 ธ.ค.) Job EXP จำลองตามอัตราในตาราง · เลเวลขึ้นได้แต้มสเตตัส · Job ขึ้นได้แต้มสกิล
    // (ลูกทีม ก 14 ธ.ค.) เหมือนห้องจริง: รางวัลบอก Job EXP ด้วย · Job เต็มแล้วไม่ได้เพิ่มและไม่บอก
    const jobGained = jobExpFromBaseExp(gained);
    if (jobGained > 0 && this.jobLevel < jobMaxLevelOf(GROWTH.job.startJobId)) {
      const job = applyJobExpGain(this.jobLevel, this.jobExp, jobGained, GROWTH.job.startJobId);
      this.jobLevel = job.jobLevel;
      this.jobExp = job.jobExp;
      me.jobLevel = job.jobLevel;
      reward.jobExpGained = jobGained;
      reward.jobLevel = job.jobLevel;
      reward.jobLeveledUp = job.leveledUp;
    }
    // (ลูกทีม ก) สกิลติดตัวนักล่าคืนมานา (ปิดในตาราง = 0)
    this.mp = Math.min(this.maxMp(), this.mp + huntRefund(skillRanksOf(this.growth.skillsLearned)));
    const growth = this.growthView();
    this.send(() => {
      this.emit.emit("reward", reward);
      this.emit.emit("growth", growth);
    });
  }

  private pickBasicTarget(me: PlayerView, wanted: string | undefined): string | undefined {
    const ok = (m: MonsterView | undefined) => m && m.mode !== "dead" && dist(m, me) <= 175;
    const w = wanted ? this.monsters.get(wanted) : undefined;
    if (ok(w)) return w!.id;
    let best: MonsterView | undefined;
    for (const m of this.monsters.values()) if (ok(m) && (!best || dist(m, me) < dist(best, me))) best = m;
    return best?.id;
  }

  private inCone(p: { x: number; y: number }, a: Extract<AreaShape, { shape: "cone" }>): boolean {
    if (dist(p, a) > a.radius + 20) return false;
    let diff = Math.atan2(p.y - a.y, p.x - a.x) - a.angle;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    return Math.abs(diff) <= a.spread / 2;
  }

  private nearestPlayer(m: MonsterView, range: number): PlayerView | undefined {
    let best: PlayerView | undefined;
    for (const p of this.players.values()) {
      if (p.disconnected || this.untouchable(p, this.now())) continue;
      const d = dist(p, m);
      if (d <= range && (!best || d < dist(best, m))) best = p;
    }
    return best;
  }

  private later(at: number, run: () => void): void {
    this.scheduled.push({ at, run });
  }

  private send(fn: () => void): void {
    this.out(fn);
  }
}

/** สำเนาสถานะที่ "มาถึงเครื่องผู้เล่นแล้ว" (ช้ากว่าเซิร์ฟเวอร์ครึ่งรอบไปกลับ) */
class VisibleState implements FieldStateLike {
  mapId: string = FIRST_MAP.id;
  serverTime = 0;
  players = new Map<string, PlayerView>();
  monsters = new Map<string, MonsterView>();
  drops = new Map<string, DropView>();
}

function copyMap<V extends object>(from: Map<string, V>): Map<string, V> {
  const out = new Map<string, V>();
  for (const [k, v] of from) out.set(k, { ...v });
  return out;
}

export class FakeLink implements GameLink {
  readonly isFake = true;
  readonly sessionId = SELF;
  private _status: LinkStatus = "connecting";
  private readonly emitter = new LinkEmitter();
  private readonly visible = new VisibleState();
  private readonly server: FakeServer;
  private timer: ReturnType<typeof setInterval> | undefined;
  private lastTickAt = 0;
  private droppedUntil = 0;

  constructor(private readonly opts: { name: string; lagMs: number }) {
    this.server = new FakeServer(opts.name, (fn) => this.deliver(fn), this.emitter);
  }

  get status(): LinkStatus {
    return this._status;
  }

  get state(): FieldStateLike | undefined {
    return this._status === "connecting" ? undefined : this.visible;
  }

  start(): void {
    this.emitter.emit("status", "connecting");
    setTimeout(() => {
      this.setStatus("connected");
      this.publish();
      this.deliver(() => this.emitter.emit("inventory", { stacks: this.server.inventory() }));
      this.deliver(() => this.emitter.emit("growth", this.server.growthView()));
      this.sendNameRequired();
      if (FAKE_TUTORIAL) this.deliver(() => this.emitter.emit("tutorial", { ...this.tutorialState }));
    }, this.opts.lagMs + 150);
    this.lastTickAt = performance.now();
    this.timer = setInterval(() => {
      const t = performance.now();
      this.server.tick(t - this.lastTickAt);
      this.lastTickAt = t;
      if (this._status === "connected") this.publish();
      if (this._status === "reconnecting" && t >= this.droppedUntil) {
        this.server.dropped(false);
        this.setStatus("connected");
        this.publish();
        this.emitter.emit("reconnected");
        // (ลูกทีม ข 14 ธ.ค.) เซิร์ฟเวอร์จริงส่ง S2C.growth ซ้ำตอนต่อใหม่
        this.deliver(() => this.emitter.emit("growth", this.server.growthView()));
        this.sendNameRequired();
        if (FAKE_TUTORIAL) this.deliver(() => this.emitter.emit("tutorial", { ...this.tutorialState }));
      }
    }, SERVER_TICK_MS);
  }

  // (แชมป์ G1.2) ตั้งชื่อจำลอง: ?fake=1&newname=1 ส่ง nameRequired ตอนเข้าและทุกครั้งที่ต่อใหม่จนกว่าจะตั้ง
  // ชื่อ "taken" หรือ "ชื่อซ้ำ" = มีคนใช้แล้ว · &namefail=1 คำขอแรก = rejected save-error · requestId เดิมได้คำตอบเดิม
  private readonly nameParams = new URLSearchParams(globalThis.location?.search ?? "");
  private nameChosen = this.nameParams.get("newname") !== "1";
  private nameFailOnce = this.nameParams.get("namefail") === "1";
  private readonly nameAnswers = new Map<string, NameResult>();
  /** จำนวนครั้งที่บันทึกชื่อจริง (e2e ตรวจว่าไม่บันทึกซ้ำ) */
  nameSaves = 0;

  private sendNameRequired(): void {
    if (this.nameChosen) return;
    const current = this.server.players.get(SELF)?.name ?? this.opts.name;
    this.deliver(() => this.emitter.emit("nameRequired", { current, maxLength: NAME_MAX_DEFAULT }));
  }

  sendChooseName(msg: ChooseNameMessage): boolean {
    return this.toServer(() => {
      const me = this.server.players.get(SELF);
      let answer = this.nameAnswers.get(msg.requestId);
      if (!answer) {
        if (this.nameFailOnce) {
          this.nameFailOnce = false;
          this.deliver(() => this.emitter.emit("rejected", { requestId: msg.requestId, reason: "save-error" }));
          return;
        }
        const name = normalizePlayerName(msg.name);
        const now = me?.name ?? "";
        const problem = playerNameProblem(msg.name);
        if (this.nameChosen) answer = name === now ? { requestId: msg.requestId, ok: true, name: now } : { requestId: msg.requestId, ok: false, reason: "already-named", name: now };
        else if (problem) answer = { requestId: msg.requestId, ok: false, reason: problem, name: now };
        else if (["taken", "ชื่อซ้ำ"].includes(name.toLowerCase())) answer = { requestId: msg.requestId, ok: false, reason: "taken", name: now };
        else {
          this.nameChosen = true;
          this.nameSaves += 1;
          if (me) me.name = name;
          answer = { requestId: msg.requestId, ok: true, name };
        }
        this.nameAnswers.set(msg.requestId, answer);
      }
      const reply = answer;
      this.deliver(() => this.emitter.emit("nameResult", reply));
    });
  }

  on<K extends keyof LinkEvents>(event: K, cb: LinkEvents[K]): () => void {
    return this.emitter.on(event, cb);
  }

  rttMs(): number {
    return this.opts.lagMs;
  }

  sendInput(msg: InputMessage): boolean {
    return this.toServer(() => this.server.setIntent(msg));
  }

  sendAttack(msg: AttackMessage): boolean {
    return this.toServer(() => this.server.attack(msg));
  }

  sendPickup(msg: PickupMessage): boolean {
    return this.toServer(() => this.server.pickup(msg));
  }

  sendDash(msg: DashMessage): boolean {
    return this.toServer(() => this.server.dash(msg));
  }

  /** โหมดจำลองเป็นทุ่งอย่างเดียว ไม่มี NPC: ตอบปฏิเสธแบบเดียวกับเซิร์ฟเวอร์จริงเมื่อไม่พบเป้า */
  sendInteract(msg: InteractMessage): boolean {
    // (will N10) คนเดียวที่คุยได้ในโหมดจำลองคือเจ้าหน้าที่คลัง
    if (msg.targetId === STORAGE_NPC_ID) return this.toServer(() => this.server.openStorage(msg.requestId));
    return this.toServer(() => this.deliver(() => this.emitter.emit("rejected", { requestId: msg.requestId, reason: "unknown-target" })));
  }

  /** (will N10) ฝาก/ถอน (จำลอง กติกาเดียวกับเซิร์ฟเวอร์ ดู fake-storage.ts) */
  sendStorageDeposit(msg: StorageDepositMessage): boolean {
    return this.toServer(() => this.server.storageRequest("deposit", msg));
  }

  sendStorageWithdraw(msg: StorageWithdrawMessage): boolean {
    return this.toServer(() => this.server.storageRequest("withdraw", msg));
  }

  /** (ลูกทีม ข 14 ธ.ค.) ยืนยันแต้มสเตตัส / สกิล (จำลอง กติกาเดียวกับเซิร์ฟเวอร์) */
  sendAllocateStats(msg: AllocateStatsMessage): boolean {
    return this.toServer(() => this.server.growthRequest("stats", msg));
  }

  sendLearnSkills(msg: LearnSkillsMessage): boolean {
    return this.toServer(() => this.server.growthRequest("skills", msg));
  }

  // ---------- (แชมป์ G10.19) บทสอนจำลอง ----------
  private tutorialState: TutorialEvent = fakeTutorialEvent("join-guild");
  private readonly tutorialAnswers = new Map<string, TutorialResult>();
  /** จำนวนครั้งที่ยืนยันสำเร็จจริง (ส่งซ้ำ requestId เดิมไม่นับ) */
  tutorialGrants = 0;

  sendTutorialConfirm(msg: TutorialConfirmMessage): boolean {
    if (!FAKE_TUTORIAL || this._status !== "connected") return false;
    this.deliver(() => {
      let r = this.tutorialAnswers.get(msg.requestId);
      if (!r) {
        let finished = false;
        if (msg.step === this.tutorialState.step) {
          r = { requestId: msg.requestId, step: msg.step, ok: true };
          this.tutorialGrants += 1;
          finished = msg.step === "report-guild";
          this.tutorialState = fakeTutorialEvent(finished ? "done" : "go-field");
        } else r = { requestId: msg.requestId, step: msg.step, ok: false, reason: "wrong-step" };
        this.tutorialAnswers.set(msg.requestId, r);
        this.emitter.emit("tutorialResult", { ...r });
        // ข้อความสดหลังผ่านขั้นมี passed (ทีม ก G10.19) · ส่งซ้ำ/ต่อใหม่ไม่มี
        const live = finished ? fakeTutorialEvent("done", 0, true) : { ...this.tutorialState };
        this.emitter.emit("tutorial", r.ok ? { ...live, passed: [{ step: msg.step, progress: 1, goal: 1 }] } : live);
        return;
      }
      // requestId เดิม: ผลเดิม ไม่ให้ซ้ำ
      this.emitter.emit("tutorialResult", { ...r });
      this.emitter.emit("tutorial", { ...this.tutorialState });
    });
    return true;
  }

  /** ตรวจหน้าจอ: เลื่อนบทสอนไปขั้นที่ต้องการ (เหมือนเซิร์ฟเวอร์ยืนยันการกระทำของขั้นก่อน) */
  fakeTutorialStep(step: TutorialStepId | "done", progress = 0, passed?: TutorialEvent["passed"]): void {
    this.tutorialState = fakeTutorialEvent(step, progress);
    const live = step === "done" ? fakeTutorialEvent("done", 0, true) : { ...this.tutorialState };
    this.emitter.emit("tutorial", passed ? { ...live, passed } : live);
  }

  /** (ยา MP · ลูกทีม ข 14 ธ.ค.) ใช้ยา HP/MP จำลอง (กติกาเดียวกับห้องทุ่ง) · เริ่มมียาในกระเป๋าเพราะโหมดนี้ไม่มีร้าน */
  sendUseItem(msg: UseItemMessage): boolean {
    return this.toServer(() => this.server.useItem(msg));
  }

  sendRevive(msg: ReviveMessage): boolean {
    return this.toServer(() => this.server.revive(msg));
  }

  /** โหมดจำลองไม่มีร้าน: ตอบปฏิเสธแบบเดียวกับเมื่อไม่พบ NPC */
  sendSell(msg: SellMessage): boolean {
    return this.toServer(() => this.deliver(() => this.emitter.emit("rejected", { requestId: msg.requestId, reason: "unknown-target" })));
  }

    debugKnockDown(): void {
    if (this._status !== "connected") return;
    this.toServer(() => this.server.debugKnockDown());
  }

  debugDrop(): void {
    if (this._status !== "connected") return;
    this.droppedUntil = performance.now() + DROP_SIM_MS;
    this.server.dropped(true);
    this.setStatus("reconnecting");
  }

  private setStatus(s: LinkStatus): void {
    this._status = s;
    this.emitter.emit("status", s);
  }

  private toServer(fn: () => void): boolean {
    if (this._status !== "connected") return false;
    setTimeout(fn, this.opts.lagMs / 2);
    return true;
  }

  /** ส่งจากเซิร์ฟเวอร์มาเครื่องผู้เล่น ระหว่างหลุดข้อความหายไปเหมือนของจริง */
  private deliver(fn: () => void): void {
    if (this._status === "reconnecting") return;
    setTimeout(() => {
      if (this._status !== "reconnecting") fn();
    }, this.opts.lagMs / 2);
  }

  private publish(): void {
    const snap = {
      serverTime: this.server.serverTime,
      players: copyMap(this.server.players),
      monsters: copyMap(this.server.monsters),
      drops: copyMap(this.server.drops),
    };
    this.deliver(() => {
      this.visible.serverTime = snap.serverTime;
      this.visible.players = snap.players;
      this.visible.monsters = snap.monsters;
      this.visible.drops = snap.drops;
    });
  }
}
