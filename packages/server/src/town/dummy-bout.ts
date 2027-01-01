// (G3.12 แชมป์ ทีม E 26 ธ.ค. 2026) ตีหุ่นวัดดาเมจในเมือง · เจ้าของสั่ง: "ควรมีหุ่น Dummy วัดดาเมจในเมือง"
// ผู้เล่นที่ตีหุ่นได้ "สนาม" ของตัวเอง 1 สนาม: FieldRoom ตัวเดียวกับทุ่งล่า แต่มีผู้เล่น 1 คนกับหุ่น 1 ตัว
//   - คูลดาวน์ คอมโบ คิวกด มานา ลูกศร เวท ค่าพลัง คริติคอล จึงเป็นโค้ดชุดเดียวกับทุ่งทุกอาชีพ ไม่มีสูตรซ้ำ
//   - ผลที่ติดบนหุ่น (หมายหัว เมล็ด ไฟไหม้ ร้าว) และตัวเลขเป็นของใครของมัน หลายคนตีพร้อมกันไม่ปนกัน
// ไม่ใช่ห้องจริง: ไม่ผ่าน matchmaking ไม่มี onCreate ไม่มีนาฬิกาของตัวเอง ห้องเมืองเรียก tick() แทนการเดินของเมือง
// หุ่นไม่ตาย ไม่ขยับ ไม่ตี ไม่มีธาตุ ไม่มีโล่ เลเวลเท่าคนตี · ไม่มี EXP ของ เควส การบันทึก (โค้ดฆ่ามอนไม่ถูกเรียก)
import {classPowerCombatSkill} from "@upclass/shared/data/class-power-quest.ts";
import type { Client } from "colyseus";
import { C2S, S2C, type HitEvent } from "@upclass/shared";
import { DUMMY_ROUND_GAP_MS, TOWN_DUMMY, countDummyHit, nearDummy, type DummyRound } from "@upclass/shared/data/town-dummy.ts";
import { SLIME_LEAF, type MonsterTypeDef } from "@upclass/shared/data/slime.ts";
import type { CollisionWorld } from "@upclass/shared/rules/collision.ts";
import type { Point } from "@upclass/shared/rules/geometry.ts";
import type { MapLayout } from "@upclass/shared/data/maps.ts";
import type { Rng } from "@upclass/shared/rules/random.ts";
import type { GrowthSeat } from "../growth/room-growth.ts";
import { currentFieldRoomConfig, type ManualClock } from "../rooms/config.ts";
import type { DashMotor } from "../rooms/dash.ts";
import { DeathSeat } from "../rooms/death.ts";
import { FieldRoom, type PlayerRuntime } from "../rooms/FieldRoom.ts";
import { GearReads } from "../rooms/gear.ts";
import { MonsterBrain, type MonsterHost } from "../rooms/monsters.ts";
import { MonsterState, type PlayerState } from "../rooms/state.ts";
import { RequestMemory } from "../rooms/validate.ts";
import type { LinkWatcher } from "../world/links.ts";

/** เลือดจริงของหุ่นในสนาม: เติมเต็มทุกฮิต จึงไม่มีทางหมด */
const ENDLESS_HP = 1_000_000_000;
/** จำรหัสฮิตล่าสุดกี่อัน (กันฮิตเดิมคิดซ้ำ) · มอนปกติล้างตอนเกิดใหม่ แต่หุ่นไม่ตาย */
const HIT_MEMORY = 256;

/** หุ่นที่ทุกคนในเมืองเห็น (state.monsters ของห้องเมือง) ค่าคงที่ตลอด */
export function dummyState(at: Point = TOWN_DUMMY): MonsterState {
  const s = new MonsterState();
  s.id = TOWN_DUMMY.id;
  s.typeId = TOWN_DUMMY.typeId;
  s.x = at.x;
  s.y = at.y;
  s.hp = s.maxHp = TOWN_DUMMY.shownHp;
  // 0 = ป้ายชื่อไม่มีเลเวล (เลเวลจริงเท่าคนตีแต่ละคน)
  s.level = 0;
  s.mode = "idle";
  return s;
}

/** ค่ามอนของหุ่น: เลเวลอ่านจากคนตีทุกครั้ง (เกราะมอนตามเลเวล ไม่มีส่วนลดมอนเลเวลสูงกว่า) */
function dummyDef(level: () => number): MonsterTypeDef {
  return {
    typeId: TOWN_DUMMY.typeId,
    name: TOWN_DUMMY.name,
    get level() {
      return level();
    },
    element: "normal",
    maxHp: ENDLESS_HP,
    bodyRadius: TOWN_DUMMY.bodyRadius,
    exp: 0,
    wanderSpeed: 0,
    wanderRadius: 0,
    idleMinMs: SLIME_LEAF.idleMinMs,
    idleMaxMs: SLIME_LEAF.idleMaxMs,
    chaseSpeed: 0,
    aggroRadius: 0,
    loseInterestDistance: 0,
    leashRadius: 0,
    attackCycle: [],
    respawnMs: 0,
    drops: [],
  };
}

/** สมองมอนที่ไม่ทำอะไรเลย: ผลที่ทำให้มอนขยับ หยุด หรือหันมาไล่ ไม่มีผลกับหุ่น */
class DummyBrain extends MonsterBrain {
  private readonly hits = new Set<string>();

  override acceptHit(key: string): boolean {
    if (this.hits.has(key)) return false;
    this.hits.add(key);
    if (this.hits.size > HIT_MEMORY) this.hits.delete(this.hits.values().next().value!);
    return true;
  }
  override onDamaged(): void {
    this.state.hp = ENDLESS_HP;
  }
  override knockBack(): Point {
    return { x: this.state.x, y: this.state.y };
  }
  override interrupt(): boolean {
    return false;
  }
  override joinFight(): boolean {
    return false;
  }
  override update(): void {}
  override stun(): void {}
  override root(): void {}
  override taunt(): void {}
  override mageChill(): void {}
}

/** ผู้เล่นของห้องเมือง (TownRuntime) เท่าที่สนามใช้ · อ่านสดทุกครั้ง ไม่ก๊อปปี้ */
export interface DummyFighter {
  readonly sessionId: string;
  readonly playerId: string;
  readonly state: PlayerState;
  readonly dash: DashMotor;
  growth: GrowthSeat;
  move: Point;
  saves: Promise<unknown>;
}

/** ของห้องเมืองที่สนามยืมใช้ */
export interface DummyGround {
  duelOf?(sid:string):import("../social/sparring.ts").DuelSeat|undefined;
  opponent?(sid:string): DummyBout|undefined;
  readonly dummy: Point;
  readonly layout: MapLayout;
  readonly collision: CollisionWorld;
  readonly random: Rng;
  readonly manualClock?: ManualClock;
  readonly exits: LinkWatcher;
  readonly clients: FieldRoom["clients"];
  /** ส่งท่าและดาเมจให้คนที่อยู่ใกล้หุ่น */
  show(type: string, msg: unknown, by: string): void;
  /** Authoritative damage from a learned offensive skill on the training dummy. */
  skillHit?(moveId: string, actionId: string): void;
}

export class DummyBout extends FieldRoom {
  protected override readonly fieldLayout: MapLayout;
  private readonly rt: PlayerRuntime;
  /** ผลของรอบล่าสุด (ทดสอบอ่านได้) */
  round: DummyRound | undefined;

  constructor(
    fighter: DummyFighter,
    private readonly ground: DummyGround,
    now: number,
  ) {
    super();
    this.now = now;
    this.rng = ground.random;
    this.clients = ground.clients;
    this.fieldLayout = ground.layout;
    this.exits = ground.exits;
    const { manualClock: _field, ...rules } = currentFieldRoomConfig();
    this.cfg = {
      ...rules,
      ...(ground.manualClock ? { manualClock: ground.manualClock } : {}),
      random: ground.random,
      collision: ground.collision,
      sight: ground.collision,
      // ใครเห็นท่าและดาเมจบ้าง ห้องเมืองเลือกเอง (ground.show)
      areaEvents: false,
      nearMonsters: false,
    };
    this.rt = fighterRuntime(fighter, now);
    this.runtimes.set(this.rt.sessionId, this.rt);
    const host: MonsterHost = this;
    this.monsterBrains.set(TOWN_DUMMY.id, new DummyBrain(TOWN_DUMMY.id, dummyDef(() => fighter.state.level), { x: ground.dummy.x, y: ground.dummy.y }, host, null, undefined, false));
  }

  /** ตีหุ่น (กติกาของ C2S.attack ในทุ่งทั้งหมด) */
  protected override duelOf(sid:string){return this.ground.duelOf?.(sid)}
  protected override duelist(sid:string){return this.ground.opponent?.(sid)?.rt}
  protected override keeperOf(sid:string){return this.ground.opponent?.(sid) ?? this}

  attack(client: Client, msg: unknown): void {
    this.messages[C2S.attack](client, msg);
  }

  /** พุ่งตัดท่าที่ง้างอยู่เหมือนในทุ่ง */
  dash(client: Client, msg: unknown): void {
    this.messages[C2S.dash](client, msg);
  }

  /** นักเวท/นักธนูยกเลิกการร่าย */
  cancelCast(client: Client): void {
    this.messages[C2S.mageCancel](client);
  }

  /** ได้ตั๋วย้ายแมพ: ทิ้งท่าที่รอคิว */
  hold(): void {
    this.rt.buffered = null;
  }

  /** แทน updatePlayer ของเมือง 1 รอบ: เดินช้าตอนตี บัฟ มานาฟื้น และดาเมจ เหมือนในทุ่ง */
  tick(now: number, dt: number): void {
    this.now = now;
    this.flushBuffered(this.rt);
    this.updatePlayer(this.rt, dt);
    this.resolveDueHits();
    // เดินออกนอกระยะ: ท่าที่รอคิวไม่เริ่มกลางเมือง
    if (this.rt.buffered && !this.duelOf(this.rt.sessionId) && !nearDummy(this.rt.state, now, this.ground.dummy)) this.rt.buffered = null;
  }

  override broadcast(type: any, msg?: any): void {
    this.ground.show(String(type), msg, this.rt.sessionId);
  }

  protected override sendMonsterHit(rt: PlayerRuntime, m: MonsterBrain, hit: HitEvent, moveId?: string): void {
    // หุ่นยืนที่เดิมเสมอ: ไม่ส่งการกระเด็นและสตันที่ไม่เกิดขึ้นจริง · เลือดที่เห็นเต็มตลอด
    delete hit.knockback;
    delete hit.stunUntil;
    hit.hpAfter = TOWN_DUMMY.shownHp;
    super.sendMonsterHit(rt, m, hit);
    if (hit.damage <= 0) return;
    this.round = countDummyHit(this.round, hit.damage, this.now, rt.lastAttack);
    this.clients.getById(rt.sessionId)?.send(S2C.dummyMeter, this.round);
    if (m.id !== TOWN_DUMMY.id || !moveId || !classPowerCombatSkill(rt.growth.jobId,moveId,rt.growth.record.skillsLearned)) return;
    this.ground.skillHit?.(moveId, hit.actionId);
  }
}

/** ช่องของผู้เล่นในทุ่ง ชี้กลับไปที่ผู้เล่นคนเดิมของเมือง (ตัว มานา ทิศเดิน คูลดาวน์พุ่ง ตัวเดียวกัน) */
function fighterRuntime(f: DummyFighter, now: number): PlayerRuntime {
  return {
    sessionId: f.sessionId,
    playerId: f.playerId,
    state: f.state,
    dash: f.dash,
    get growth() {
      return f.growth;
    },
    set growth(g) {
      f.growth = g;
    },
    get move() {
      return f.move;
    },
    set move(p) {
      f.move = p;
    },
    get saves() {
      return f.saves;
    },
    set saves(p) {
      f.saves = p;
    },
    actionEndsAt: 0,
    comboIndex: null,
    comboEndsAt: 0,
    skillReadyAt: new Map(),
    buffered: null,
    requests: new RequestMemory(),
    lastDamagedAt: 0,
    death: new DeathSeat(),
    regenCarry: 0,
    swordHits: 0,
    sweeps: 0,
    counters: 0,
    guardEndedAt: -Infinity,
    rallyUntil: 0,
    counterUntil: 0,
    lastBreath: now,
    lastAttack: now - DUMMY_ROUND_GAP_MS,
    fightAt: -Infinity, // (G8.42) หุ่นซ้อมไม่นับว่าสู้
    dewShots: 0,
    banners: new Map(),
    brands: new Map(),
    seeds: new Map(),
    reconnection: null,
    itemReadyAt: new Map(),
    itemUses: new Map(),
    equips: new Map(),
    gearReads: new GearReads(),
    mpCarry: 0,
    thrust: null,
  };
}
