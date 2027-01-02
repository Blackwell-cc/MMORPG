import {slow as soulSlow} from "./soul/index.mjs";
import {whitecrownMove,whitecrownAreas,whitecrownRearFactor} from "@upclass/shared/rules/whitecrown.ts";
import { BOSS_CONTROL } from "@upclass/shared/data/boss-control.ts";
// สมองของมอน: เดินเล่น ไล่ผู้เล่น โจมตีตามวงท่า (ชน หรือทุบมีวงเตือน) ตาย และเกิดใหม่ · เจ้าของไฟล์: ลูกทีม ก
// เซิร์ฟเวอร์เป็นผู้ตัดสินทั้งหมด ตัวเลขอยู่ใน @upclass/shared/data/slime.ts (ค่าทดลอง)

import type { ActionEvent, AreaShape, MonsterMode } from "@upclass/shared";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import { PACK_LOOK_EVERY_MS, RUSH_SPEED_CAP, chaseExtraOf, sightOf } from "@upclass/shared/data/monster-pack.ts";
import type { MoveDef } from "@upclass/shared/data/moves.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import type { MonsterAttackStep, MonsterMotion, MonsterTypeDef } from "@upclass/shared/data/slime.ts";
import { compileCollision, moveBody, nearestFree, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { angleTo, clamp, distance, type Point } from "@upclass/shared/rules/geometry.ts";
import { withLevelBreak } from "@upclass/shared/data/slime.ts";
import { BREAK_CAP_PCT, type MonsterShieldDef } from "@upclass/shared/rules/monster-shield.ts";
import { SHIELD_FLOW } from "@upclass/shared/data/group-combat.ts";
import { knockbackProgress } from "@upclass/shared/rules/skill-area.ts";
import { randomBetween, type Rng } from "@upclass/shared/rules/random.ts";
import { currentFieldRoomConfig, type GiveUpReset } from "./config.ts";
import { MonsterState, type PlayerState } from "./state.ts";
import type { Soldier } from "./soul/guard.mjs";
import { compileStreamBanks, type StreamBanks } from "./stream-banks.ts";
import { RESPAWN_RETRY_MS, respawnSpot } from "./respawn-spot.ts";
import { packMayReturn } from "./pack-return.ts";

/** ระยะห่างจากขอบแมพที่มอนเดินได้ */
const EDGE = 40;
/** มอนไล่เข้าไปหยุดที่สัดส่วนนี้ของระยะเริ่มท่าถัดไป แต่ไม่ใกล้กว่าตัวชนตัว จะได้ไม่ซ้อนทับผู้เล่น */
const CHASE_STOP_FACTOR = 0.6;
/** ระยะที่นับว่าเดินถึงจุดหมายแล้ว */
const ARRIVE = 4;
/** เดินเล่นแล้วเข้าใกล้เป้าได้น้อยกว่าสัดส่วนนี้ของก้าว นับว่าติดอยู่ (ชนของแล้วไถลไม่ไปไหน) */
const STUCK_PROGRESS = 0.2;
/** ติดอยู่นานเท่านี้แล้วเลิกเป้าเดินเล่นนั้น (ยังไม่มี pathfinding มีแค่การเลี้ยงหลบด้านล่าง) */
const STUCK_MS = 1200;
/**
 * เลี้ยงหลบแบบเบา: ก้าวตรงไปหาเป้าได้ไม่ถึงสัดส่วนนี้ของก้าว ถือว่าทางตรงตัน แล้วลองหมุนทิศตาม STEER_ANGLES
 * ทิศที่หมุนแล้วขยับได้อย่างน้อยสัดส่วนนี้ของก้าวคือทิศที่ใช้ · ไม่ใช้ตัวสุ่ม ผลเดิมทุกครั้ง · ค่าทดลอง
 */
const STEER_OK = 0.5;
/** มุมที่ลองหมุนเมื่อทางตรงตัน เรียงจากน้อยไปมาก ลองฝั่งเดิมที่เคยได้ผลก่อน (ไม่ส่ายไปมา) */
const STEER_ANGLES = [Math.PI / 6, Math.PI / 3, Math.PI / 2];

/** สิ่งที่สมองมอนต้องใช้จากห้อง */
export interface MonsterHost {
  readonly now: number;
  readonly rng: Rng;
  /** ขอบชนของแมพ มอนเดินทะลุต้นไม้ หิน น้ำ ไม่ได้ */
  readonly collision: CollisionWorld;
  pullToMaw?(session:string,source:Point,step:number,prowAction?:string):void;
  /** ผู้เล่นที่ตีได้: มีชีวิตและไม่ได้หลุด คืน undefined ถ้าไม่ใช่ */
  targetablePlayer(sessionId: string): PlayerState | undefined;
  /** ผู้เล่นที่ตีได้ทั้งหมด [sessionId, state] */
  targetablePlayers(): Iterable<[string, PlayerState]>;
  /** (G18.171) เหมือน targetablePlayers ลำดับเดียวกัน แต่ตัดคนที่ไกลเกิน reach ออกก่อน (เผื่อ 1 พิกเซล ผู้เรียกวัดระยะเองอีกครั้ง) */
  playersNear?(at: Point, reach: number): Iterable<[string, PlayerState]>;
  /** (G6.231) ทหารกระดูกที่มอนตัวนี้ควรตีแทนผู้เล่นคนนี้ · undefined = ตีคน */
  soldierFor?(monster: MonsterBrain, player: PlayerState): Soldier | undefined;
  /** หา sessionId ปัจจุบันของผู้เล่นจากรหัสถาวร */
  sessionOfPlayer(playerId: string): string | undefined;
  newActionId(): string;
  broadcastAction(event: ActionEvent): void;
  /** ถึงเวลาโดนแล้ว ให้ห้องตัดสินว่าผู้เล่นคนไหนโดน (ทุบ: ยังอยู่ในวง · ชน: เป้ายังอยู่ในระยะ) */
  resolveMonsterAttack(monster: MonsterBrain, attack: PendingAttack): void;
}

/** (G6.93) กติกาฝูงของแมพ (./monster-pack.ts) · มอนที่ไม่มีค่านี้ไม่ช่วยกันและไม่ตีก่อน (ห้องทดสอบ) */
export interface PackSense {
  readonly aggroRadius: number;
  /** (G6.157) ไม่เข้าตีก่อน · ระยะเห็นและระยะไล่เพิ่มตามเลเวลมอน (sightOf chaseExtraOf) */
  readonly calm?: true | undefined;
  readonly sightPerLevel?: number | undefined;
  readonly chasePerLevel?: number | undefined;
  /** (G6.102) ตัวที่เข้าตีก่อนวิ่งเข้าหาเร็วขึ้นกี่เท่า จนเริ่มท่าแรกหรือโดนตี */
  readonly rush?: number;
  /** ยืนในเขตพัก (จุดเกิด ประตู จุดที่โผล่จากประตู จุดคุยเควส) */
  inHaven(p: Point): boolean;
  /** (G6.102) มือใหม่ HP เหลือน้อย: มอนที่ยังไม่เคยโดนเขาตีไม่เข้าตีและเลิกไล่ (MonsterPackRule.mercy) */
  spares?(p: Pick<PlayerState, "level" | "hp" | "maxHp">): boolean;
  /** เดินตรงถึงกันได้ ไม่มีกำแพงหรือน้ำคั่น */
  reaches(a: Point, b: Point): boolean;
  /** victim เพิ่งโดน sessionId ตีครั้งแรกของการต่อสู้นี้: ให้ตัวใกล้ๆ มาช่วย */
  callHelp(victim: MonsterBrain, sessionId: string): void;
  /** (G6.92) มีมอนไล่คนนี้อยู่ครบเพดานแล้ว (maxAggro): ไม่เข้าตีก่อนเพิ่ม */
  crowded?(sessionId: string): boolean;
}

/** (G6.96) ผลัดกันตีผู้เล่นเลเวลต่ำ (./monster-pack.ts turnSenseFor) · มอนที่ไม่มีค่านี้ตีได้ทุกเมื่อ */
export interface TurnSense {
  /** ถึงตาตีคนนี้ (ผู้เล่นเลเวล level) แล้วหรือยัง */
  mayStrike(me: MonsterBrain, sessionId: string, level: number, now: number): boolean;
}

export interface PendingAttack {
  /** (G6.231) ท่านี้เล็งทหารกระดูก ไม่ใช่ผู้เล่น */
  soldier?: Soldier;
  cartContact?:string;
  cartTravel?:number;
  pillarHits?:Set<string>;
  ringPass?:number;
  rootStrike?:boolean;
  locked?:Point;
  /** (G6.223) jc-rift: สองแนวกรงเล็บที่ล็อกตอนเริ่มง้าง ฮิตละแนว */
  lanes?:readonly [AreaShape,AreaShape];
  pullDone?:number;
  bossSweep?:{from:number;to:number;hit:Set<string>};
  actionId: string;
  landed?: boolean;
  // Locked direction and distance. Never follow a moving player mid-flight.
  flight?: { angle:number; total:number; start:number; moved:number };
  // Wind Rise projectiles retain the original line and a per-pass contact ledger.
  sweep?: { distance:number; pass:number; hit:Set<string>; turn:number; blocked?:boolean };
  move: MoveDef;
  startedAt: number;
  resolvesAt: number;
  /** ผู้เล่นที่มอนล็อกไว้ตอนเริ่มท่า ท่า "lock" โดนได้เฉพาะคนนี้ */
  targetSession: string;
  /** วงเตือน มีเฉพาะท่าที่ประกาศเตือน (ทุบ) · (G6.3) ท่ากรวยและแนวตรงของมอนทุ่งใบอ่อนก็มี (ล็อกทิศตอนเริ่มง้าง) */
  area?: AreaShape;
  /** (G6.3) จุดที่มอนยืนตอนเริ่มท่า และการขยับตัวระหว่างท่า (กระต่ายถอยแล้วกระโดดกลับ · ด้วงพุ่ง) */
  origin?: Point;
  motion?: MonsterMotion;
  /** (G6.3) ทิศที่ล็อกตอนเริ่มง้าง (เรเดียน) */
  angle?: number;
}

/** (G6.3) ด้วงกำลังพุ่ง: ทิศ (หน่วย) ระยะที่เหลือ ความเร็ว (พิกเซลต่อวินาที) และเวลาหยุดอย่างช้าสุด */
interface ChargeRun {
  ux: number;
  uy: number;
  left: number;
  speed: number;
  until: number;
}

/** (G5.14) ก้าวย่อยตอนกระเด็น (พิกเซล) เท่า V102b control.mjs */
const KNOCK_STEP = 5;
/** (G18.171) มอนว่างที่ไม่มีจอไหนได้รับอยู่ คิดทุกเท่านี้ (เดิมทุกรอบ 50 ms) */
const REST_MS = 500;
let restSlots = 0;

/** ผู้เล่นคนเดิมแต่ยืนตรงที่ทหารอยู่: สมองมอนใช้แค่ตำแหน่ง */
const inPlaceOf = (p: PlayerState, s: Soldier): PlayerState =>
  Object.create(p, { x: { get: () => s.x }, y: { get: () => s.y } }) as PlayerState;

export class MonsterBrain {
  readonly state = new MonsterState();
  /** (G6.76) จุดเกิดตามข้อมูล ทุกชีวิตใหม่เริ่มหาจุดเกิดจากตรงนี้ */
  readonly site: Point;
  /** บ้านของชีวิตนี้ (เดินเล่น เดินกลับ ระยะไล่ นับจากจุดนี้) · เท่ากับ site เสมอ เว้นแต่ spawnClear ให้เกิดข้างจุดเกิด */
  home: Point;
  /**
   * (G6.76) ห้องตอบว่าจุดหนึ่งว่างพอให้เกิด (ไม่ทับผู้เล่น ไม่บังของบนพื้น) · ไม่ตั้ง = เกิดที่ site ทันทีแบบเดิม
   * ตั้งแล้ว: site ไม่ว่างเกิดข้างๆ (respawn-spot.ts) และใช้จุดนั้นเป็นบ้านของชีวิตนี้ · ไม่มีที่ว่างเลยรอ RESPAWN_RETRY_MS
   */
  spawnClear: ((p: Point) => boolean) | undefined = undefined;
  /** (G6.93) ห้องตั้งให้เฉพาะแมพที่มีกติกาฝูง */
  pack: PackSense | undefined = undefined;
  /** (G6.96) ห้องตั้งให้เฉพาะแมพที่มีตารางผลัดกันตี */
  turns: TurnSense | undefined = undefined;
  /** (G6.96) ตาตีที่ถืออยู่: ผู้เล่นและเวลาที่คูลดาวน์ของท่าล่าสุดหมด */
  private turnFor: string | null = null;
  /** (G6.231) ทหารกระดูกที่กำลังสู้ด้วยแทนผู้เล่น (targetSession ยังเป็นเจ้าของเป้าเดิม) */
  soldier: Soldier | null = null;
  private turnUntil = 0;
  /** (G6.96) ยืนรอตาตีคนนี้ตั้งแต่เวลานี้ */
  private waitFor: string | null = null;
  private waitSince = 0;
  /** (G6.93) การต่อสู้นี้เรียกเพื่อนไปแล้ว หรือตัวนี้เองมาเพราะเพื่อนเรียก: ไม่เรียก (ต่อ) อีก */
  private packCalled = false;
  /** (G6.93) มาช่วยรุมคนนี้ */
  private helping: string | null = null;
  /** นับรอบชีวิต เพิ่มทุกครั้งที่เกิดใหม่ ใช้ทำรหัสรางวัลไม่ซ้ำต่อชีวิต */
  spawnSeq = 1;
  /** ดาเมจที่ผู้เล่นแต่ละคนทำในชีวิตนี้ คีย์คือรหัสถาวร เรียงตามลำดับที่ตีก่อน */
  readonly damageBy = new Map<string, number>();
  targetSession: string | null = null;
  attack: PendingAttack | null = null;
  /** จำนวนท่าที่เริ่มแล้วในชีวิตนี้ ใช้เลือกท่าถัดไปจาก def.attackCycle (การทดสอบตั้งค่าเพื่อบังคับท่าได้) */
  attackCount = 0;
  private wanderTo: Point | null = null;
  private idleUntil = 0;
  private recoverUntil = 0;
  private flareCount = 0;
  private emberEnraged = false;
  private whitecrownEnraged = false;
  private offBalanceUntil = 0;
  private shellUsed=false;
  // Counter only on damage. Keep the attacker's coordinates even if aggro changes.
  counterStorm(host:MonsterHost, session:string, from:Point){
    const step=this.def.attackCycle[0];
    if(this.def.codexKey!=="tp-wraith" || !step || this.attack || host.now<this.attackReadyAt ||
       this.state.stunUntil>host.now || this.state.hp<=0 || this.shieldedFrom(from))return;
    this.startAttack(host,step,session,from);
  }
  absorbShell(hit:number) {
    if(hit<=0 || this.def.codexKey!=="bp-pine-snail" || this.shellUsed)return hit;
    this.shellUsed=true;
    return Math.max(1,Math.round(hit/2));
  }
  shieldFactor(now:number, source?:Point) {
    const attack=this.attack;
    if(attack && this.state.shield>0 && now>=attack.startedAt){
      const elapsed=now-attack.startedAt;
      if(this.def.codexKey==="wc-bastion" && source)return whitecrownRearFactor(elapsed,this.state.shield,attack.angle??this.state.facing,this.state,source);
      if((this.def.codexKey==="sw-anchor"||this.def.codexKey==="fg-rift") && elapsed<550 && source &&
        Math.cos(angleTo(this.state,source)-(attack.angle??this.state.facing))>=.5)return .8;
      if(this.def.codexKey==="ec-carapace" && elapsed<600 && source &&
        Math.cos(angleTo(this.state,source)-(attack.angle??this.state.facing))>=Math.cos(50*Math.PI/180)-1e-9)return .8;
      if(this.def.codexKey==="jc-executioner" && elapsed<600 && source &&
        Math.cos(angleTo(this.state,source)-(attack.angle??this.state.facing))>=.5-1e-9)return .8;
      if(this.def.codexKey==="iq-spiral" && elapsed<600)return .8;
      if(this.def.codexKey==="iq-bloom" && elapsed<550 && source &&
        Math.cos(angleTo(this.state,source)-(attack.angle??this.state.facing))>=.5)return .75;
    }
    if(this.def.codexKey==="grove-amber-cleft" || this.def.codexKey==="mill-shale-gecko")return now<this.offBalanceUntil ? 1.25 : 1;
    if(this.def.codexKey==="camp-coal-pot")return now<this.offBalanceUntil ? 1.30 : 1;
    if(this.def.codexKey==="tower-hearth-boar")return now<this.offBalanceUntil ? 1.35 : 1;
    if(this.def.codexKey==="stairs-sunhorn-ram")return now<this.offBalanceUntil ? 1.3 : 1;
    if(this.def.codexKey!=="slate-pangolin")return 1;
    return now<this.offBalanceUntil ? 1.5 : this.attack||this.charge ? .8 : 1;
  }
  private attackReadyAt = 0;
  /** (G3.10) โล่แตกแล้ว: โล่กลับมาเต็มเวลานี้ (หลังสตันจากโล่แตกหาย SHIELD_FLOW.refillAfterStunMs) · 0 = ไม่รอ */
  private shieldRefillAt = 0;
  private controlReadyAt = 0;

  protected resetControl() {
    this.controlReadyAt = 0;
    this.shieldRefillAt = 0;
  }
  private respawnAt = 0;
  /** (G6.106) ตายครั้งล่าสุดเมื่อไร */
  diedAt = 0;
  /** (G6.106) ฝูงเดียวกัน (รวมตัวเอง) กลับมาพร้อมกันหลังตายหมด · ไม่ตั้ง = เกิดใหม่เองตามเดิม */
  packMates: readonly MonsterBrain[] | undefined = undefined;
  /** (G6.106) ฝูงนี้ครบเวลากลับมาแล้ว: ตัวที่เหลือไม่ต้องรอเพื่อนที่เพิ่งเกิด */
  private packBack = false;
  /** กำลังเดินกลับบ้านหลังไล่ไกลเกิน leashRadius */
  private returning = false;
  /** (G6.91) เกิน leash รอบนี้เติมเลือดไปแล้ว: ไม่เติมซ้ำจนกว่าจะกลับถึงเขตบ้าน (โดนตีระหว่างทางเลือดต้องลดจริง) */
  private leashRefilled = false;
  /** (G6.91) โดนตีตอนเลยเขต leash: ยืนตีสวนอยู่กับที่ 1 ท่า ไม่ก้าวตามออกไปอีก */
  private holdGround = false;
  private push = { x: 0, y: 0 };
  /** เวลาที่เดินเล่นแล้วไม่คืบหน้าติดกัน */
  private stuckMs = 0;
  /** มุมเลี้ยงหลบที่ใช้อยู่ (0 = เดินตรง) จำฝั่งไว้ให้เลี้ยงไปทางเดิมต่อ */
  private detour = 0;
  /** เป้าเดินตอนนี้คือบ้าน (เดินกลับ) ใช้เลือกว่าจะเลี้ยงหลบหรือไม่ */
  private veilCycle=0;
  private solarRushReady=0;
  private solarEngaged=false;
  private sidestepReady=0;
  private mirrorTrack?:{session:string; samples:{at:number;point:Point}[]};
  private frostCycle=0;
  private dewReadyAt=0;
  /** (G6.223) jc-eye ถอยตั้งระยะไปแล้วก่อนท่าที่เท่านี้ (attackCount) */
  private eyeBackAt=-1;
  private lampRushUntil:number | undefined;
  private goingHome = false;
  /** ช่วงวัดความคืบหน้าตอนไล่ (ยาว STUCK_MS): เวลาที่ผ่าน ระยะที่เข้าใกล้ได้จริงรวม และระยะที่ควรเข้าใกล้ได้รวม */
  private chaseWindow = { ms: 0, gained: 0, expected: 0 };
  /** เลิกไล่เพราะไปไม่ถึงแล้ว: ไม่หาเป้าจนกว่าจะโดนตีอีกครั้ง (สไลม์ไม่เข้าตีก่อนอยู่แล้ว) */
  private passiveUntilHit = false;
  /** ตัวเลือก ข: ไม่รับดาเมจจากคนที่ยืนอีกฝั่งลำธารถึงเวลานี้ (0 = ไม่มี) · หมดก่อนถ้ากลับเข้าเขตเดินเล่นรอบบ้าน */
  private shieldUntil = 0;
  /** (G6.10) รหัสฮิตที่คิดแล้วในชีวิตนี้ (shieldHitKey) ฮิตรหัสเดิมไม่คิดซ้ำ · ล้างเมื่อเกิดใหม่ */
  private readonly hitKeys = new Set<string>();
  /** (G6.3) ด้วงพุ่งหลังจังหวะโดน · null = ไม่ได้พุ่ง */
  private returnDive=false;
  private charge: ChargeRun | null = null;
  /** (G5.14) กำลังกระเด็นจากกระแทกโล่: ทิศ ระยะทั้งหมด ระยะที่ไปแล้ว เวลาเริ่ม และนานเท่าไร */
  private knock: { dx: number; dy: number; distance: number; done: number; startedAt: number; ms: number } | null = null;

  constructor(
    readonly id: string,
    readonly def: MonsterTypeDef,
    home: Point,
    host: MonsterHost,
    /** ตัวเลือก ข ของช่องโหว่ตีข้ามน้ำ · ค่าเริ่มอ่านจากค่าตั้งห้อง (เปิดตั้งแต่ G6.2) · ห้องส่งค่าเองทุกตัวผ่าน streamRuleFor (แผนที่ไม่มีลำธารได้ null) */
    readonly giveUpReset: GiveUpReset | null = currentFieldRoomConfig().slimeGiveUpReset,
    /** (G6.2) ฝั่งลำธารที่ใช้ตัดสินว่าเป้ายืนคนละฝั่งน้ำ (giveUpAcrossWater) · ห้องส่งให้เฉพาะแผนที่ที่มีลำธาร · ไม่มี = ไม่ตรวจข้ามน้ำ */
    readonly stream: StreamBanks | undefined = undefined,
    /** (G6.10) เปิดโล่ BREAK สตัน · ค่าเริ่มอ่านจากค่าตั้งห้อง (ปิดอยู่) */
    readonly breakOn: boolean = currentFieldRoomConfig().monsterBreak,
  ) {
    this.def = withLevelBreak(def);
    this.site = home;
    this.home = home;
    this.state.id = id;
    this.state.typeId = def.typeId;
    this.state.level=def.level??1;
    this.reset(host);
  }

  get alive(): boolean {
    return this.state.hp > 0 && this.state.mode !== "dead";
  }

  /** ตัวเลือก ข: อยู่ในช่วงกันตีข้ามน้ำหลังเลิกไล่ · กันใครบ้างดู shieldedFrom */
  get shielded(): boolean {
    return this.shieldUntil > 0;
  }

  /** (G6.91) ไม่รับดาเมจจากคนที่ยืนตรง from (ห้องตัดสินดาเมจเป็น 0) · กันเฉพาะคนละฝั่งลำธาร คนที่เดินถึงตัวมอนได้ตีเข้าเสมอ */
  shieldedFrom(from: Point): boolean {
    return this.shielded && this.stream !== undefined && acrossStream(this.stream, this.state, from);
  }

  /** (G6.10) ค่าโล่ที่ใช้จริง: ห้องเปิด BREAK และชนิดนี้มีโล่ · undefined = หัก HP ตรงแบบเดิม */
  get shieldDef(): MonsterShieldDef | undefined {
    return this.breakOn ? this.def.shield : undefined;
  }

  // Roots stop locomotion but do not cancel an attack or prevent melee.
  root(until:number) {
    this.state.rootUntil = Math.max(this.state.rootUntil, until);
    this.charge = null;
    this.knock = null;
    this.push = { x: 0, y: 0 };
    this.chaseWindow = { ms: 0, gained: 0, expected: 0 };
    if (!this.attack && !this.state.stunUntil) this.setMode("idle");
  }

  /** (G6.10) จดรหัสฮิต คืน false ถ้าเคยคิดแล้ว (ห้ามคิดซ้ำ) */
  acceptHit(key: string): boolean {
    if (this.hitKeys.has(key)) return false;
    this.hitKeys.add(key);
    return true;
  }

  /**
   * (G6.10) โล่แตก: สตันถึง until · ยกเลิกท่าที่ค้าง (ชนหรือทุบไม่โดนใคร) หยุดเดิน ล้างแรงดัน ไม่โจมตีจนถึง until
   * ฟื้นแล้วเริ่มง้างใหม่ได้ทันทีถ้าเป้ายังอยู่ในระยะ (ตาม rules.mjs: windup ใหม่ที่เวลาสิ้นสุดสตัน)
   */
  skillStun(at: number, durationMs: number) {
    if (this.def.boss) {
      // Shared across the raid. A blocked hit must never cancel a windup or spend its cooldown.
      if (at < this.controlReadyAt || at < this.state.stunUntil) return;
      const ms = Math.min(BOSS_CONTROL.maxSkillStunMs,
        Math.round(durationMs * (100 - BOSS_CONTROL.skillStunResistancePct) / 100));
      if (ms <= 0) return;
      this.stun(at + ms);
      this.controlReadyAt = at + ms + BOSS_CONTROL.immunityAfterStunMs;
      return;
    }
    this.stun(Math.max(this.state.stunUntil, at + durationMs));
  }

  stun(until: number) {
    this.offBalanceUntil = 0;
    this.attack = null;
    // (G6.96) สตันอยู่ไม่กันที่ในแถวรอตา · ฟื้นแล้วต่อท้ายแถว
    this.waitFor = null;
    this.returnDive=false;
    this.charge = null;
    this.wanderTo = null;
    this.push = { x: 0, y: 0 };
    this.stuckMs = 0;
    this.chaseWindow = { ms: 0, gained: 0, expected: 0 };
    this.recoverUntil = until;
    this.attackReadyAt = until;
    this.state.stunUntil = until;
    this.setMode("stunned");
  }

  /** (G5.14) กระแทกโล่ขัดท่าที่กำลังง้าง: ท่านั้นถูกยกเลิก ไม่มีผลโดน · คืน true ถ้ามีท่าให้ขัด */
  /**
   * (G3.10) โล่แตก: สตันถึง until แล้วนับเวลาให้โล่กลับมาเต็มหลังสตันนั้นหาย SHIELD_FLOW.refillAfterStunMs
   * สตันจากท่าอื่นทีหลังไม่เลื่อนเวลาฟื้น · ถึงเวลาแล้วยังสตันอยู่ โล่ฟื้นตอนสตันหาย
   */
  protected inBreakWindow(at: number) {
    return this.shieldRefillAt - SHIELD_FLOW.refillAfterStunMs > at;
  }

  // The ring follows the original break window, never a separate crowd-control stun.
  shieldForHit(at:number,extraWindow=0) {
    const def=this.shieldDef;
    if (def && this.state.stunUntil > at && !this.inBreakWindow(at)) return {...def,bonusPct:0};
    return def && extraWindow && this.state.shield===0 && this.state.stunUntil>at &&
      this.inBreakWindow(at)
      ? {...def,bonusPct:Math.min(BREAK_CAP_PCT,def.bonusPct+extraWindow)} : def;
  }

  shieldBroke(until: number) {
    this.stun(until);
    if (this.def.codexKey === "jc-fang") this.lampRushUntil = 0;
    if (this.def.boss) this.controlReadyAt = until + BOSS_CONTROL.immunityAfterStunMs;
    this.shieldRefillAt = until + SHIELD_FLOW.refillAfterStunMs;
  }

  interrupt(): boolean {
    if (!this.attack) return false;
    this.attack = null;
    if (this.state.mode === "windup") this.setMode("idle");
    return true;
  }

  /**
   * (G5.14) กระแทกโล่: กระเด็นออกจาก from ไกล distance ภายใน ms (ทีละก้าว 5 พิกเซลด้วย moveBody ชนกำแพงแล้วไถลหรือหยุด)
   * คืนจุดที่จะไปถึง (คำนวณแบบเดียวกับที่ใช้ขยับจริง) ให้ห้องส่งใน HitEvent.knockback
   */
  knockBack(world: CollisionWorld, from: Point, distanceTotal: number, ms: number, now: number): Point {
    if(this.def.codexKey==="pb40-root" && this.attack && !this.attack.landed && now<this.attack.resolvesAt && this.state.shield>0)distanceTotal*=.35;
    if(this.def.codexKey==="sr-column" && this.attack && this.state.shield>0)distanceTotal*=.4;
    if (this.state.rootUntil > now) return {x:this.state.x, y:this.state.y};
    const d = distance(from, this.state);
    const dx = d > 1e-6 ? (this.state.x - from.x) / d : Math.cos(this.state.facing + Math.PI);
    const dy = d > 1e-6 ? (this.state.y - from.y) / d : Math.sin(this.state.facing + Math.PI);
    let x = this.state.x;
    let y = this.state.y;
    for (let done = 0; done < distanceTotal - 1e-6; ) {
      const step = Math.min(KNOCK_STEP, distanceTotal - done);
      const p = moveBody(world, x, y, dx * step, dy * step, this.def.bodyRadius);
      x = p.x;
      y = p.y;
      done += step;
    }
    this.knock = { dx, dy, distance: distanceTotal, done: 0, startedAt: now, ms };
    // (G5.14 × G6.3) กระแทกโล่หยุดด้วงที่กำลังพุ่ง ไม่ให้พุ่งต่อพร้อมกระเด็น
    this.returnDive=false;
    this.charge = null;
    this.push = { x: 0, y: 0 };
    this.wanderTo = null;
    return { x, y };
  }

  /** (G5.14) ขยับตามเส้นโค้งกระเด็นถึงเวลา now (ทำงานแม้สตันอยู่) */
  private applyKnock(world: CollisionWorld, now: number) {
    const k = this.knock;
    if (!k) return;
    const u = k.ms > 0 ? (now - k.startedAt) / k.ms : 1;
    const goal = k.distance * knockbackProgress(u);
    while (goal - k.done > 1e-6) {
      const step = Math.min(KNOCK_STEP, goal - k.done);
      const p = moveBody(world, this.state.x, this.state.y, k.dx * step, k.dy * step, this.def.bodyRadius);
      this.state.x = p.x;
      this.state.y = p.y;
      k.done += step;
    }
    if (u >= 1) this.knock = null;
  }

  /**
   * (G5.16) คำรามท้ารบ: หันมาไล่ sessionId ถึง until (ไม่สนระยะเลิกไล่ ไม่สนว่าเคยเลิกไล่) · ไม่นับเป็นดาเมจ ไม่ได้ EXP
   * ห้องส่ง state.tauntUntil / tauntBy ให้ภาพวาดเครื่องหมาย
   */
  taunt(sessionId: string, until: number, chaseFactor = 1) {
    this.tauntSpeed = chaseFactor;
    this.targetSession = sessionId;
    this.passiveUntilHit = false;
    this.returning = false;
    this.goingHome = false;
    this.state.tauntUntil = until;
    this.state.tauntBy = sessionId;
  }

  private tauntSpeed = 1;
  /** (G6.102) เห็นผู้เล่นก่อนและกำลังวิ่งเข้าหา (ยังไม่ออกท่า ยังไม่โดนตี) */
  private rushing = false;
  /** (G6.102) เวลาที่มองหาผู้เล่นครั้งถัดไป (PACK_LOOK_EVERY_MS) */
  private lookAt: number | undefined;
  private mageChillUntil = 0;
  private lanceChillUntil = 0;
  lanceChill(until:number) { this.lanceChillUntil=Math.max(this.lanceChillUntil,until); }
  private vineUntil=0;
  private vinePct=0;
  vineSlow(until:number,pct:number){this.vineUntil=until;this.vinePct=pct}
  private frostSpeed(now:number) {
    return Math.min(soulSlow(this,now)?.75:1,now<this.vineUntil ? 1-this.vinePct/100 : 1,now<this.mageChillUntil ? .65 : now<this.lanceChillUntil ? .7 : 1);
  }
  mageChill(until:number) { this.mageChillUntil = Math.max(this.mageChillUntil,until); }

  private clearTaunt() {
    this.tauntSpeed = 1;
    this.state.tauntUntil = 0;
    this.state.tauntBy = "";
  }

  /**
   * (G18.171 แชมป์ ทีม E 2 ม.ค. 2027) กี่จอที่ได้รับมอนตัวนี้อยู่ (near-monsters.ts นับให้) · undefined = ห้องส่งมอนครบทุกตัว
   * 0 = ไม่มีใครเห็น ตัวที่ว่างอยู่คิดทุก REST_MS แทนทุกรอบ โดยเดินเท่าเวลาที่ผ่านไปจริง · มีคนเห็นหรือมีเรื่อง = ทุกรอบเหมือนเดิม
   * ระยะที่มอนเห็นผู้เล่น (ไม่เกิน 560) อยู่ในกล่องที่ส่งเสมอ ตัวที่ควรเข้าตีจึงไม่เคยอยู่ในกลุ่มนี้
   */
  watchers: number | undefined = undefined;
  private restUntil = 0;
  private restDt = 0;
  /** ชนิดและแมพนี้มองหาผู้เล่นเองไหม (pickTarget จดไว้) */
  private looks = true;

  /** ไม่มีเรื่องค้าง: ไม่มีเป้า ไม่ได้สู้ทหารกระดูก ไม่มีท่า ไม่กระเด็น ไม่ติดสถานะ ไม่มีใครเคยตีในชีวิตนี้ */
  private calm(): boolean {
    const s = this.state;
    return this.targetSession === null && this.attack === null && this.charge === null && this.knock === null &&
      this.damageBy.size === 0 && !this.solarEngaged && this.soldier === null && !this.returning && this.push.x === 0 && this.push.y === 0 &&
      this.shieldUntil === 0 && this.shieldRefillAt === 0 && this.chaseWindow.ms === 0 &&
      s.rootUntil === 0 && s.stunUntil === 0 && s.tauntUntil === 0 && (s.mode === "idle" || s.mode === "wander");
  }

  private setMode(mode: MonsterMode) {
    if (this.state.mode !== mode) this.state.mode = mode;
  }

  private reset(host: MonsterHost) {
    this.offBalanceUntil = 0;
    this.state.x = this.home.x;
    this.state.y = this.home.y;
    this.state.rootUntil = 0;
    this.state.hp = this.def.maxHp;
    this.state.maxHp = this.def.maxHp;
    this.state.facing = 0;
    this.setMode("idle");
    this.damageBy.clear();
    this.waitFor = null;
    this.turnFor = null;
    this.targetSession = null;
    this.attack = null;
    this.returnDive=false;
    this.charge = null;
    this.attackCount = 0;
    this.emberEnraged = false;
    this.whitecrownEnraged = false;
    this.flareCount = 0;
    this.wanderTo = null;
    this.returning = false;
    this.leashRefilled = false;
    this.holdGround = false;
    this.push = { x: 0, y: 0 };
    this.stuckMs = 0;
    this.detour = 0;
    this.goingHome = false;
    this.lampRushUntil=undefined;
    this.veilCycle=0;
    this.solarRushReady=0;
    this.solarEngaged=false;
    this.sidestepReady=0;
    this.mirrorTrack=undefined;
    this.frostCycle=0;
    this.dewReadyAt=0;
    this.eyeBackAt=-1;
    this.chaseWindow = { ms: 0, gained: 0, expected: 0 };
    this.passiveUntilHit = false;
    this.shieldUntil = 0;
    this.refillShield();
    this.hitKeys.clear();
    this.knock = null;
    this.clearTaunt();
    this.idleUntil = host.now + randomBetween(host.rng, this.def.idleMinMs, this.def.idleMaxMs);
  }

  /** ห้องเรียกหลังหัก HP แล้ว: จำดาเมจ หันไปหาคนตี และถอยตามแรงดัน */
  onDamaged(playerId: string, sessionId: string, dealt: number, from: Point, push: number, hitAt=0) {
    // ตัวเลือก ข: ระหว่างเดินกลับไม่รับดาเมจจากอีกฝั่งน้ำ ไม่จำคนตี ไม่หันไปไล่ ไม่ถอยตามแรงดัน · (G6.91) ฝั่งเดียวกันตีเข้าและหันมาสู้ตามปกติ
    if (this.shieldedFrom(from)) return;
    this.damageBy.set(playerId, (this.damageBy.get(playerId) ?? 0) + dealt);
    if(this.def.codexKey==="wc-crown" && this.state.hp*2<=this.state.maxHp)this.whitecrownEnraged=true;
    if (this.targetSession === null) this.engage(sessionId);
    this.returning = false;
    this.passiveUntilHit = false;
    this.rushing = false;
    // (G6.162 เจ้าของสั่ง 31 ธ.ค.) ตีตัวไหนก็ตาม เพื่อนรอบ ๆ เห็นแล้วเข้ามาช่วย รวมตัวเดี่ยวและคู่
    if (this.pack && !this.packCalled) {
      this.packCalled = true;
      this.pack.callHelp(this, sessionId);
    }
    // (G6.10) สตันอยู่: ไม่ถอยตามแรงดัน (หยุดการเคลื่อนที่จนฟื้น)
    if(this.def.codexKey==="fg-dew" && dealt>0 && this.state.shield>0 && !this.attack &&
      !this.state.rootUntil && !this.state.stunUntil && hitAt>=this.dewReadyAt && distance(from,this.state)<=96){
      this.dewReadyAt=hitAt+6000;
      push+=42;
    }
    if (!this.attack && push > 0 && this.state.stunUntil === 0 && this.state.rootUntil === 0) {
      const d = distance(from, this.state) || 1;
      this.push.x += ((this.state.x - from.x) / d) * push;
      this.push.y += ((this.state.y - from.y) / d) * push;
    }
  }

  /** เริ่มการต่อสู้ใหม่กับคนนี้ (ก่อนหน้านี้ไม่มีเป้า) */
  private engage(sessionId: string) {
    this.targetSession = sessionId;
    this.packCalled = false;
    this.helping = null;
    this.rushing = false;
  }

  /**
   * (G6.93) เพื่อนโดนตี มาช่วยไล่คนตี · false = มาไม่ได้ (ตาย มีเป้าอยู่แล้ว กำลังกลับบ้าน หรือเลิกไล่เพราะไปไม่ถึง)
   * ไม่นับเป็นดาเมจ ไม่เรียกตัวอื่นต่อ · ระยะเลิกไล่และเดินกลับบ้านตามเดิม
   */
  joinFight(sessionId: string): boolean {
    // (G6.162) บอสไม่ออกมาช่วยมอนตัวเล็ก: ตีมอนใกล้บอสไม่ใช่การเรียกบอส
    if (this.def.boss || !this.alive || this.targetSession !== null || this.returning || this.passiveUntilHit) return false;
    this.engage(sessionId);
    this.packCalled = true;
    this.helping = sessionId;
    return true;
  }

  /** (G6.96) กำลังง้างท่าใส่คนนี้ หรือคูลดาวน์ของท่าที่ตีคนนี้ยังไม่หมด */
  holdsTurn(sessionId: string, now: number): boolean {
    return this.attack?.targetSession === sessionId || (this.turnFor === sessionId && now < this.turnUntil);
  }

  /** (G6.96) เวลาที่เริ่มยืนรอตาตีคนนี้ · undefined = ไม่ได้รอ */
  waitingFor(sessionId: string): number | undefined {
    return this.waitFor === sessionId ? this.waitSince : undefined;
  }

  /** (G6.93) ตอนนี้กำลังช่วยรุมคนนี้อยู่ */
  helpingAgainst(sessionId: string): boolean {
    return this.alive && this.helping === sessionId && this.targetSession === sessionId;
  }

  /** ท่าถัดไปในวงท่าโจมตี */
  get nextAttack(): MonsterAttackStep | undefined {
    const cycle = this.def.attackCycle;
    return cycle.length > 0 ? cycle[this.attackCount % cycle.length] : undefined;
  }

  /** มอนตาย: ยกเลิกท่าที่ค้างอยู่ (ทุบหรือชน) รอเกิดใหม่ */
  die(now: number) {
    this.state.hp = 0;
    this.setMode("dead");
    this.attack = null;
    this.returnDive=false;
    this.charge = null;
    this.targetSession = null;
    this.waitFor = null;
    this.turnFor = null;
    this.wanderTo = null;
    this.push = { x: 0, y: 0 };
    this.respawnAt = now + this.def.respawnMs;
    this.diedAt = now;
    this.packBack = false;
    this.state.rootUntil = 0;
    this.state.stunUntil = 0;
    this.knock = null;
    this.clearTaunt();
  }

  /** (G6.106) ทั้งฝูงกลับมาได้แล้วหรือยัง · ตัวแรกที่ผ่านปล่อยทั้งฝูงในรอบเดียวกัน */
  private packReady(now: number): boolean {
    if (!this.packMates || this.packBack) return true;
    if (!packMayReturn(this, this.packMates, now)) return false;
    if (!this.packMates.some((m) => m.alive)) for (const m of this.packMates) m.packBack = true;
    return true;
  }

  /** (G6.10) โล่เต็มและไม่สตัน: เกิดใหม่ หรือรีเซ็ตการต่อสู้เต็มรอบ (ตัวเลือก ข) · โล่ไม่ฟื้นระหว่างสู้ */
  private refillShield() {
    const max = this.shieldDef?.max ?? 0;
    this.state.shield = max;
    this.state.shieldMax = max;
    this.state.stunUntil = 0;
    this.resetControl();
  }

  /** ผู้เล่นหลุดหรือตาย เลิกไล่คนนั้น */
  forget(sessionId: string) {
    if (this.targetSession === sessionId) this.targetSession = null;
    if (this.state.tauntBy === sessionId) this.clearTaunt();
  }

  /** เปลี่ยนรหัสห้องของผู้เล่นที่กลับเข้ามาในตัวใหม่ */
  renameSession(from: string, to: string) {
    if (this.targetSession === from) this.targetSession = to;
    if (this.helping === from) this.helping = to;
    if (this.attack?.targetSession === from) this.attack.targetSession = to;
    if (this.state.tauntBy === from) this.state.tauntBy = to;
  }

  update(host: MonsterHost, dt: number) {
    const now = host.now;
    if (this.state.mode === "dead") {
      if (now >= this.respawnAt && this.packReady(now)) {
        const spot = this.spawnClear ? respawnSpot(host.collision, this.site, this.def.bodyRadius, this.spawnClear) : this.site;
        if (!spot) {
          this.respawnAt = now + RESPAWN_RETRY_MS;
          return;
        }
        this.home = spot;
        this.spawnSeq += 1;
        if(this.def.codexKey==="tp-wraith")this.attackReadyAt=0;
        this.shellUsed=false;
        this.vineUntil = this.mageChillUntil = this.lanceChillUntil = 0;
        this.reset(host);
      }
      return;
    }

    if (this.calm()) {
      if (this.watchers === 0) {
        if (now < this.restUntil) {
          this.restDt += dt;
          return;
        }
        // ครั้งแรกเหลื่อมกันทีละตัว งานของมอนทั้งแมพไม่ตกรอบเดียวกัน
        this.restUntil = now + (this.restUntil === 0 ? (restSlots++ % 10) * (REST_MS / 10) : REST_MS);
      }
      dt += this.restDt;
      this.restDt = 0;
      // ยังไม่ถึงเวลามองหาผู้เล่น: pickTarget ตอบว่าไม่มีเป้าแน่ จึงข้ามไปเดินเล่นเลย
      if (now >= this.recoverUntil && (this.passiveUntilHit || !this.looks || now < (this.lookAt ?? 0))) {
        // ยืนพักอยู่และยังไม่ถึงเวลาเดิน: รอบนี้ไม่มีอะไรเปลี่ยน
        if (this.wanderTo === null && now < this.idleUntil && this.state.mode === "idle") return;
        if (distance(this.home, this.state) <= this.def.wanderRadius) {
          this.holdGround = false;
          this.leashRefilled = false;
          this.wander(host, dt);
          return;
        }
      }
    } else this.restDt = 0;

    // (G5.14) กระเด็นจากกระแทกโล่ ขยับตามเวลา (รวมระหว่างสตัน)
    if (this.knock) this.applyKnock(host.collision, now);
    const rooted = now < this.state.rootUntil;
    if (!rooted && this.state.rootUntil) this.state.rootUntil = 0;

    // (G6.10) สตัน: ไม่เดิน ไม่ถอย ไม่โจมตีจนถึง stunUntil แล้วกลับมาไล่และง้างใหม่
    if (this.state.stunUntil > 0) {
      if (now < this.state.stunUntil) {
        this.setMode("stunned");
        return;
      }
      this.state.stunUntil = 0;
      this.setMode("idle");
    }
    // (G3.10) โล่กลับมาเต็มในทีเดียวเมื่อถึงเวลา (แถบเต็มกลับ อ่านง่ายกว่าค่อยๆ เพิ่ม)
    if (this.shieldRefillAt > 0 && now >= this.shieldRefillAt) {
      this.shieldRefillAt = 0;
      if (this.state.shield < this.state.shieldMax) this.state.shield = this.state.shieldMax;
    }

    if(this.def.codexKey==="sv-echo" && this.targetSession){
      const p=this.foe(host,this.targetSession);
      if(p){
        if(this.mirrorTrack?.session!==this.targetSession)this.mirrorTrack={session:this.targetSession,samples:[]};
        const track=this.mirrorTrack.samples;
        track.push({at:now,point:{x:p.x,y:p.y}});
        while(track.length>1 && track[1]!.at<=now-600)track.shift();
      }
    }
    if (this.attack) {
      const skill=this.def.codexKey;
      if(!rooted && skill==="iq-turn" && this.attack.origin){
        const a=this.attack, angle=(a.angle??0)+Math.PI/3;
        const offset=36*Math.sin(Math.PI*Math.min(1,(now-a.startedAt)/(a.resolvesAt-a.startedAt)));
        this.moveBy(host,this.attack.origin.x+offset*Math.cos(angle)-this.state.x,
          this.attack.origin.y+offset*Math.sin(angle)-this.state.y);
      }
      if(skill==="pb40-lance" && !this.attack.locked){
        const t=this.foe(host,this.attack.targetSession);
        if(t && distance(this.state,t)<=225){
          this.attack.area={shape:"circle",x:t.x,y:t.y,radius:46};
        }
        if(now-this.attack.startedAt>=220 && this.attack.area){
          const {x,y}=this.attack.area;
          this.attack.locked={x,y};
        }
      }
      if(skill==="fg-rift" && !this.attack.locked){
        const t=this.foe(host,this.attack.targetSession);
        if(t){
          const angle=angleTo(this.state,t);
          this.attack.angle=this.state.facing=angle;
          const area=attackArea(this.attack.move,this.state,angle);
          if(area)this.attack.area=area;
          if(now-this.attack.startedAt>=550)this.attack.locked={x:t.x,y:t.y};
        }
      }
      if(skill==="sw-veil" && !rooted && this.attack.origin && this.attack.locked){
        const origin=this.attack.origin, side=(this.attack.angle??0)+Math.PI/2;
        const step=52*Math.min(1,(now-this.attack.startedAt)/360);
        this.moveBy(host,origin.x+step*Math.cos(side)-this.state.x,origin.y+step*Math.sin(side)-this.state.y);
        const area=attackArea(this.attack.move,this.state,angleTo(this.state,this.attack.locked));
        if(area)this.attack.area=area;
      }
      if(skill==="sw-prow"){
        const a=this.attack, target=a.soldier?undefined:host.targetablePlayer(a.targetSession);
        const amount=40*Math.min(1,(now-a.startedAt)/400), step=amount-(a.pullDone??0);
        if(step>0 && target && distance(this.state,target)<=188 &&
           Math.cos(angleTo(this.state,target)-(a.angle??0))>=Math.cos(35*Math.PI/180))
          host.pullToMaw?.(a.targetSession,this.state,step,a.actionId);
        a.pullDone=amount;
      }
      if(skill==="iq-cart" && !rooted)this.rollCart(host,this.attack);
      if(skill==="mm-light-maw"){
        const amount=Math.min(141,141*(now-this.attack.startedAt)/1680);
        if(!this.attack.soldier)host.pullToMaw?.(this.attack.targetSession,this.state,amount-(this.attack.pullDone??0));
        this.attack.pullDone=amount;
      }
      const flight=this.attack.flight;
      if(flight && now>=flight.start && !rooted){
        const progress=Math.min(1,(now-flight.start)/(this.attack.resolvesAt-flight.start));
        const delta=progress*flight.total-flight.moved;
        // Keep flight collision checks valid across long ticks and thin obstacles.
        for(let left=delta;left>0;left-=6){
          const step=Math.min(6,left);
          this.moveBy(host,step*Math.cos(flight.angle),step*Math.sin(flight.angle));
        }
        flight.moved+=delta;
      }
      if (now >= this.attack.resolvesAt) {
        if(this.attack.lanes)this.attack.area=this.attack.lanes[this.attack.ringPass?1:0];
        if(flight || this.def.codexKey==="bp-bell-tortoise"){
          const contact=attackArea(this.attack.move,this.state,flight?.angle??this.state.facing);
          if(contact)this.attack.area=contact;
        }
        const attack = this.attack;
        const nextBeat=attack.move.beats[1];
        if(nextBeat && !attack.ringPass && (skill==="pb40-shears"||skill==="pb40-horn"||skill==="sr-dial"||skill==="sr-codex"||skill==="wc-cascade"||skill==="wc-crown"||skill==="ec-steam"||skill==="ec-troll"||skill==="sv-silk"||skill==="sv-hall"||skill==="fg-salt"||skill==="jc-current"||skill==="jc-rift"||skill?.startsWith("mm-")||skill?.startsWith("tp-"))){
          host.resolveMonsterAttack(this,attack);
          if(this.attack!==attack)return;
          attack.ringPass=1;
          attack.resolvesAt=attack.startedAt+nextBeat.atMs;
          if(skill==="sv-hall" && attack.locked && attack.area?.shape==="circle"){
            attack.area={...attack.area,...attack.locked};
          }
          if(skill==="mm-twin-tide" && attack.area?.shape==="rect"){
            const l=attack.area;
            attack.area={...l,x:l.x+l.length*Math.cos(l.angle),y:l.y+l.length*Math.sin(l.angle),angle:l.angle+Math.PI};
          }
          if(skill==="tp-arch" && attack.locked){
            const a=attack.angle??0;
            attack.area={shape:"circle",x:attack.locked.x+50*Math.cos(a),y:attack.locked.y+50*Math.sin(a),radius:nextBeat.reach};
          }
          return;
        }
        if(attack.sweep && this.windSweep(host,attack,now,rooted)) return;
        this.attack = null;
        // (G6.3) กระต่ายกลับถึงจุดเริ่มท่าตอนเตะ (ตัดสินด้วยพื้นที่ที่ล็อกไว้ตอนเริ่มง้างอยู่แล้ว)
        if (!rooted && attack.motion?.kind === "hop-back" && attack.origin) this.moveTo(host, attack.origin);
        if(!attack.sweep && (skill!=="iq-cart" || attack.cartContact))host.resolveMonsterAttack(this,attack);
        if(skill==="sr-lotus" && !rooted)
          this.startCharge({kind:"charge",distance:62,ms:340},(attack.angle??this.state.facing)+(this.attackCount%2?1:-1)*Math.PI/2,now);
        if(skill==="sv-lamp" && !attack.landed && !rooted && now>=this.sidestepReady){
          const angle=(attack.angle??this.state.facing)+Math.PI/2;
          this.moveBy(host,60*Math.cos(angle),60*Math.sin(angle));
          this.sidestepReady=now+6000;
        }
        const key=this.def.codexKey;
        if(flight && !rooted){
          if((key==="mm-ember-thief"||key==="tp-pennant") && attack.origin){
            this.startCharge({kind:"charge",distance:distance(this.state,attack.origin),ms:key==="mm-ember-thief"?2010:720},angleTo(this.state,attack.origin),now);
          }
          if(key==="bp-crest-pecker")this.startCharge({kind:"charge",distance:145,ms:760},flight.angle+Math.PI,now);
          if(key==="bp-needle-fin"){
            const back=Math.min(390,distance(this.state,this.home));
            if(back>0)this.startCharge({kind:"charge",distance:back,ms:550},Math.atan2(this.home.y-this.state.y,this.home.x-this.state.x),now);
          }
        }
        // (G6.223) ร่างน้ำไหล: คลื่นย้อนจบแล้วลอยเฉียงถอยในช่วงพัก สลับข้างทุกรอบ ชนของแล้วหยุด (runCharge)
        if(key==="jc-current" && !rooted)
          this.startCharge({kind:"charge",distance:45,ms:400},(attack.angle??this.state.facing)+(this.attackCount%2?.75:-.75)*Math.PI,now);
        const first=attack.move!==this.def.followup?.move;
        if(key==="stairs-ringtail-civet" && attack.landed)
          this.startCharge({kind:"charge",distance:55,ms:280},this.state.facing+Math.PI,now);
        const canEcho=key!=="stairs-ember-squirrel" || (first && ++this.flareCount%2===0);
        if(first && canEcho && this.def.followup && attack.landed){
          this.startAttack(host,this.def.followup,attack.targetSession);
          return;
        }
        this.returnDive=key==="tower-pennant-bat" && !!attack.landed;
        const miss=!attack.landed && attack.move!==this.def.followup?.move;
        if(miss && (key==="camp-coal-pot" || key==="mill-shale-gecko"))this.offBalanceUntil=now+1200;
        if(miss && (key==="grove-amber-cleft" || key==="tower-hearth-boar"))this.offBalanceUntil=now+1300;
        if(miss && (key==="slate-pangolin" || key==="stairs-sunhorn-ram"))this.offBalanceUntil=now+1200;
        this.recoverUntil = Math.max(attack.resolvesAt, attack.startedAt + attack.move.durationMs);
        if(key==="iq-cart")this.recoverUntil=now+550;
        if(miss && key==="stairs-hidden-pear")this.recoverUntil=Math.max(this.recoverUntil,now+800);
        if(miss && (key==="stairs-gale-hawk" || key==="maple-fang"))this.recoverUntil=Math.max(this.recoverUntil,now+1000);
        this.recoverUntil=Math.max(this.recoverUntil,this.offBalanceUntil);
        this.attackReadyAt = attack.startedAt + attack.move.cooldownMs + (miss ? (key==="grove-timber-sawyer"?700:key==="grove-cinder-stag"?950:key==="tower-blossom-mantis" || key==="mill-flour-mimic"?650:key==="camp-provision-rat" || key==="mill-wind-kite"?550:key==="camp-gale-wheel"?750:0) : 0);
        this.setMode("idle");
        if (!rooted && attack.motion?.kind === "charge" && attack.angle !== undefined) this.startCharge(attack.motion, attack.angle, now);
      } else if (!rooted && this.attack.motion?.kind === "hop-back") {
        this.hopBack(host, this.attack, now);
      }
      return;
    }
    if (this.charge) {
      const angle=Math.atan2(this.charge.uy,this.charge.ux);
      if(this.def.codexKey?.startsWith("sr-")){
        const p=this.targetSession && this.foe(host,this.targetSession);
        if(rooted || (this.def.codexKey==="sr-seal" && (!p || distance(this.state,p)<=this.nextAttack!.triggerRange))) this.charge=null;
        else { this.runCharge(host,dt,now); return; }
      }
      this.runCharge(host, dt, now);
      if(!this.charge && this.returnDive){
        this.returnDive=false;
        this.startCharge({kind:"charge",distance:65,ms:320},angle+Math.PI,now);
      }
      if(this.charge && (this.def.codexKey==="tower-pennant-bat" || this.def.codexKey==="mm-ember-thief" || this.def.codexKey==="tp-pennant" || this.def.codexKey==="jc-eye" || this.def.codexKey?.startsWith("bp-")))return;
    }

    if (this.shieldUntil > 0 && (now >= this.shieldUntil || distance(this.home, this.state) <= this.def.wanderRadius)) {
      this.shieldUntil = 0;
    }
    this.applyPush(host, dt);
    if (now < this.recoverUntil) {
      this.setMode("idle");
      return;
    }

    const picked = this.pickTarget(host);
    this.soldier = (picked && this.state.tauntUntil <= 0 && host.soldierFor?.(this, picked[1])) || null;
    const target: typeof picked = picked && this.soldier ? [picked[0], inPlaceOf(picked[1], this.soldier)] : picked;
    if(!target)this.solarEngaged=false;
    const next = this.nextAttack;
    if (target && next) {
      const [sessionId, p] = target;
      if (this.stream && !this.def.typeId.startsWith("hollow.") && this.giveUpReset?.giveUpAcrossWater && acrossStream(this.stream, this.state, p)) {
        this.giveUpChase(host, true);
        return;
      }
      const d = distance(this.state, p);
      this.state.facing = angleTo(this.state, p);
      if(this.def.codexKey==="sr-seal" && !this.solarEngaged){
        this.solarEngaged=true;
        if(!rooted && !this.holdGround && d>next.triggerRange && now>=this.solarRushReady){
          const length=Math.min(145,d-next.triggerRange);
          this.startCharge({kind:"charge",distance:length,ms:length*1000/(this.def.chaseSpeed*1.65)},this.state.facing,now);
          this.solarRushReady=now+8000;
          this.setMode("chase");
          return;
        }
      }
      if(this.def.codexKey==="sw-lamp"||this.def.codexKey==="fg-spark"){
        const spark=this.def.codexKey==="fg-spark";
        this.lampRushUntil??=now+(spark?600:650);
        if(d<=(spark?55:60))this.lampRushUntil=0;
      }
      // (G6.223) แรงผลึกสะสม: เร่ง 35% ครั้งแรกที่ไล่ ไม่เกิน 0.75 วิ · เริ่มง้างหรือโล่แตก = จบ
      if(this.def.codexKey==="jc-fang")this.lampRushUntil??=now+750;
      // (G6.223) วงผนึกตั้งระยะ: เป้าชิดตอนใกล้ถึงรอบโจมตี ถอยรอบละครั้งก่อน แล้วค่อยล็อกแนว
      if(this.def.codexKey==="jc-eye" && !rooted && !this.holdGround && d<=JADE_EYE.near &&
        this.eyeBackAt!==this.attackCount && now>=this.attackReadyAt-JADE_EYE.ms){
        this.eyeBackAt=this.attackCount;
        this.wanderTo=null;
        this.startCharge({kind:"charge",distance:JADE_EYE.back,ms:JADE_EYE.ms},this.state.facing+Math.PI,now);
        this.setMode("chase");
        return;
      }
      const ready = this.def.codexKey!=="tp-wraith" && d <= next.triggerRange && now >= this.attackReadyAt;
      // (G6.96) ผู้เล่นเลเวลต่ำ: ตาตีเต็มแล้วยืนรอใกล้ ๆ (ไล่ต่อด้านล่าง ไม่ตี) · ได้ตาแล้วเลิกรอ
      const waiting = ready && !this.soldier && !!this.turns && !this.turns.mayStrike(this, sessionId, p.level, now);
      if (!waiting) this.waitFor = null;
      else if (this.waitFor !== sessionId) { this.waitFor = sessionId; this.waitSince = now; }
      if (ready && !waiting) {
        // (G6.91) ตีสวนนอกเขต leash ได้ 1 ท่าต่อการโดนตี 1 ครั้ง แล้วเดินกลับต่อ (ยืนล่อเฉยๆ ลากต่อไม่ได้)
        if (this.holdGround) this.returning = true;
        this.startAttack(host, next, sessionId);
        return;
      }
      if (rooted || this.holdGround) { this.setMode("idle"); return; }
      const stopAt = Math.max(next.triggerRange * CHASE_STOP_FACTOR, this.def.bodyRadius + PLAYER.bodyRadius);
      this.wanderTo = null;
      if (d > stopAt) {
        // ไล่ตรงเข้าหา ทางตรงตันแล้วเลี้ยงหลบ (ไม่หาเส้นทาง)
        const run = this.def.chaseSpeed;
        const speed = (this.def.codexKey==="sw-lamp"||this.def.codexKey==="fg-spark") ? (now<(this.lampRushUntil??0)?1.6:1)*run : this.def.codexKey==="jc-fang" ? (now<(this.lampRushUntil??0)?1.35:1)*run : this.rushing ? Math.max(run, Math.min(RUSH_SPEED_CAP, run * (this.pack?.rush ?? 1))) : run;
        const step = Math.min(speed * this.tauntSpeed * dt * this.frostSpeed(now), d - stopAt);
        const progress = this.moveToward(host, p, step, d, true);
        // (G6.82) อยู่ในระยะเริ่มท่าแล้ว = ถึงเป้าแล้ว รอคูลดาวน์อยู่: ยังขยับเข้าใกล้ได้ แต่ไม่นับว่าไล่ไม่คืบ
        // เดิมระยะหยุด (0.6 × ระยะท่า) คลาดเศษทศนิยม ก้าวที่คาดไว้ ~1e-14 px เดินได้ 0 → ครบ 1.2 วินาทีนับว่าติด เลิกไล่ เลือดเต็มกลางไฟต์
        if (d <= next.triggerRange) {
          this.chaseWindow = { ms: 0, gained: 0, expected: 0 };
          this.setMode("chase");
          return;
        }
        // กติกาเดิม: ใน 1.2 วินาทีเข้าใกล้ได้รวมไม่ถึง 20% ของที่เดินได้ (เช่นติดลำธาร เลี้ยงไปมาไม่คืบ): เลิกไล่ เดินกลับบ้าน
        // วัดรวมทั้งช่วง ไม่ใช่ทีละก้าว เพราะที่ริมน้ำสไลม์อาจเลี้ยงออกแล้วไถลกลับสลับกันไป
        const w = this.chaseWindow;
        w.ms += dt * 1000;
        w.gained += progress;
        w.expected += step;
        if (w.ms >= STUCK_MS) {
          const stuck = w.gained < w.expected * STUCK_PROGRESS;
          this.chaseWindow = { ms: 0, gained: 0, expected: 0 };
          if (stuck) {
            // (G6.91) ติดของฝั่งเดียวกัน: เลิกไล่เหมือนแผนที่อื่น ไม่เติมเลือด ไม่กันดาเมจ · เติมเฉพาะเมื่อเป้าอยู่อีกฝั่งน้ำ
            this.giveUpChase(host, this.stream !== undefined && acrossStream(this.stream, this.state, p));
            return;
          }
        }
      } else {
        this.chaseWindow = { ms: 0, gained: 0, expected: 0 };
      }
      this.setMode("chase");
      return;
    }
    if (this.chaseWindow.ms > 0) this.chaseWindow = { ms: 0, gained: 0, expected: 0 };

    if (rooted) { this.setMode("idle"); return; }
    this.wander(host, dt);
  }

  /** ตัวที่ท่านี้เล็ง: ทหารกระดูกที่สู้ด้วยอยู่ หรือผู้เล่น */
  private foe(host: MonsterHost, sessionId: string): PlayerState | undefined {
    const p = host.targetablePlayer(sessionId), s = this.attack ? this.attack.soldier : this.soldier;
    return p && s ? inPlaceOf(p, s) : p;
  }

  private pickTarget(host: MonsterHost): [string, PlayerState] | undefined {
    this.holdGround = false;
    // (G5.16) ถูกคำรามท้ารบเรียก: ไล่ผู้เรียกจนหมดเวลา (ไม่สนระยะเลิกไล่) · ผู้เรียกตายหรือหลุด = เลิก
    if (this.state.tauntUntil > 0) {
      const p = host.now < this.state.tauntUntil ? host.targetablePlayer(this.state.tauntBy) : undefined;
      if (p) {
        this.targetSession = this.state.tauntBy;
        return [this.state.tauntBy, p];
      }
      this.clearTaunt();
    }
    const awayFromHome = distance(this.home, this.state);
    // (G6.157) มอนเลเวลสูงไล่ตามไกลขึ้น
    const extra = chaseExtraOf(this.pack, this.def.level), loseAt = this.def.loseInterestDistance + extra;
    if (awayFromHome <= this.def.wanderRadius) this.leashRefilled = false;
    // ไล่ไกลจากบ้านเกินระยะ: เลิกไล่และเดินกลับ ไม่หาเป้าใหม่จนกว่าจะถึงบ้าน (ถูกตีระหว่างทางแล้วไล่ใหม่ได้)
    if (awayFromHome > this.def.leashRadius + extra) {
      if (!this.returning && this.giveUpReset) {
        if (!this.leashRefilled) {
          this.leashRefilled = true;
          this.disengage(host);
        }
        // (G6.91) โดนตีตอนเลยเขต: สู้คนที่อยู่ในระยะท่าอยู่กับที่
        const foe = this.targetSession !== null ? host.targetablePlayer(this.targetSession) : undefined;
        if (foe && distance(this.state, foe) <= (this.nextAttack?.triggerRange ?? 0)) {
          this.holdGround = true;
          return [this.targetSession!, foe];
        }
      }
      this.returning = true;
    }
    if (this.returning) {
      if (awayFromHome > this.def.wanderRadius) {
        this.targetSession = null;
        return undefined;
      }
      this.returning = false;
    }
    // เลิกไล่เพราะไปไม่ถึง: ไม่ไล่คนที่เคยตีซ้ำ (กันวนไล่-ติด-เลิกที่ริมน้ำ) จนกว่าจะโดนตีอีกครั้ง
    if (this.passiveUntilHit) return undefined;
    if (this.targetSession !== null) {
      const p = host.targetablePlayer(this.targetSession);
      // (G6.93) หนีเข้าเขตพักแล้ว: ตัวที่ยังไม่เคยโดนตีเลิกไล่ · ตัวที่โดนตีสู้ต่อตามเดิม (ยืนตีฟรีจากประตูไม่ได้)
      const spared = p && this.pack && !this.damageBy.has(p.id) && (this.pack.inHaven(p) || this.pack.spares?.(p));
      if (p && !spared && distance(this.state, p) <= loseAt) return [this.targetSession, p];
      this.targetSession = null;
    }
    // เป้าหลุดไปแล้ว: เปลี่ยนไปไล่คนที่ทำดาเมจมากที่สุดที่ยังอยู่ใกล้
    let best: [string, PlayerState] | undefined;
    let bestDamage = 0;
    for (const [playerId, dmg] of this.damageBy) {
      const sid = host.sessionOfPlayer(playerId);
      const p = sid ? host.targetablePlayer(sid) : undefined;
      if (sid && p && dmg > bestDamage && distance(this.state, p) <= loseAt) {
        best = [sid, p];
        bestDamage = dmg;
      }
    }
    // (G6.102 เจ้าของสั่ง 26 ธ.ค.) ทุกตัวเข้าตีก่อน รวมตัวเดี่ยวและคู่ (เดิม G6.100 รอให้ถูกตีก่อน) · ตัวที่ไม่มีท่าโจมตี (หุ่นซ้อม) ไม่ไล่ใคร
    // (G6.157 เจ้าของสั่ง 31 ธ.ค.) เลเวลสูงเห็นไกลขึ้น · ทุ่งใบอ่อนรอให้ถูกตีก่อน (0)
    const aggro = this.nextAttack ? sightOf(this.pack, this.def) : 0;
    this.looks = aggro > 0;
    const now = host.now;
    const spotting = !best && aggro > 0 && now >= (this.lookAt ?? 0);
    if (spotting) {
      // ครั้งแรกมองทันที แล้วเหลื่อมตามรหัส: มอนทั้งแมพไม่มองหาในรอบคำนวณเดียวกัน
      this.lookAt = now + (this.lookAt === undefined ? PACK_LOOK_EVERY_MS / 4 * (1 + [...this.id].reduce((n, c) => n + c.charCodeAt(0), 0) % 4) : PACK_LOOK_EVERY_MS);
      let bestD = aggro;
      for (const [sid, p] of host.playersNear?.(this.state, aggro) ?? host.targetablePlayers()) {
        const d = distance(this.state, p);
        if (d <= bestD && !(this.pack && (this.pack.inHaven(p) || this.pack.spares?.(p) || this.pack.crowded?.(sid) || !this.pack.reaches(this.state, p)))) {
          best = [sid, p];
          bestD = d;
        }
      }
    }
    if (best) {
      this.engage(best[0]);
      this.rushing = spotting;
    }
    return best;
  }

  /**
   * เริ่มท่าถัดไปในวงท่า มอนยืนนิ่งจนถึงเวลาโดน
   * - ทุบ (circle): ประกาศวงเตือนรอบตัว
   * - ชน (lock): ไม่มีวงเตือน ระบุเป้าใน targetId เครื่องผู้เล่นแยกภาพจาก moveId
   */
  private startAttack(host: MonsterHost, step: MonsterAttackStep, targetSession: string, counter?:Point) {
    let move = step.move;
    const key=this.def.codexKey;
    if(key==="ec-seed" && (this.attackCount+1)%3===0){
      move={...move,durationMs:move.durationMs+160,beats:move.beats.map(b=>({...b,atMs:700,damage:Math.round(b.damage*1.2)}))};
    }
    if(key==="ec-troll"){
      this.emberEnraged ||= this.state.hp*2<=this.state.maxHp;
      if(this.emberEnraged)move={...move,cooldownMs:4300};
    }
    if(key==="wc-crown")this.whitecrownEnraged ||= this.state.hp*2<=this.state.maxHp;
    move=whitecrownMove(key,move,this.attackCount+1,this.whitecrownEnraged);
    const beat = move.beats[0];
    if (!beat) return;
    const now = host.now;
    const area = attackArea(move, this.state, this.state.facing);
    const attack: PendingAttack = { actionId: host.newActionId(), move, startedAt: now, resolvesAt: now + beat.atMs, targetSession, ...(this.soldier && { soldier: this.soldier }) };
    if (area) attack.area = area;
    const species=this.def.codexKey;
    const target=counter??this.foe(host,targetSession);
    if(species==="pb40-lance" && target)
      attack.area={shape:"circle",x:target.x,y:target.y,radius:46};
    if(species==="pb40-shears" && area?.shape==="cone"){
      const offset=Math.PI/6;
      attack.lanes=[{...area,angle:area.angle-offset},{...area,angle:area.angle+offset}];
      attack.area=attack.lanes[0];
    }
    if(species==="pb40-horn" && area?.shape==="cone")
      attack.lanes=[area,{...area,radius:118,spread:65*Math.PI/180}];
    if(species?.startsWith("sr-")){
      attack.angle=this.state.facing;
      if(species==="sr-dial" && area?.shape==="cone"){
        const offset=(this.attackCount%2?-1:1)*35*Math.PI/180;
        attack.lanes=[{...area,angle:area.angle+offset},{...area,angle:area.angle-offset}];
        attack.area=attack.lanes[0];
      }
      if(species==="sr-codex" && area?.shape==="rect" && move.beats[1])
        attack.lanes=[area,{...area,length:move.beats[1].reach}];
    }
    if(species?.startsWith("wc-")){
      attack.angle=this.state.facing;
      attack.origin={x:this.state.x,y:this.state.y};
      const shapes=whitecrownAreas(species,area,move,this.attackCount+1,this.whitecrownEnraged,target);
      if(shapes.first)attack.area=shapes.first;
      if(shapes.first && shapes.second)attack.lanes=[shapes.first,shapes.second];
    }
    if(target && species?.startsWith("sv-")){
      const a=attack.angle=angleTo(this.state,target);
      this.veilCycle++;
      if(species==="sv-thorn")attack.rootStrike=this.veilCycle%2===0;
      if(species==="sv-echo"){
        const track=this.mirrorTrack;
        const old=track?.session===targetSession?track.samples[0]:undefined;
        const point=this.veilCycle%3===0 && old && old.at<=now-600?old.point:target;
        attack.area={shape:"circle",x:point.x,y:point.y,radius:beat.reach};
      }
      if(species==="sv-hall"){
        // Centres stay locked to the original aim. Players can cross after the first impact.
        const dx=54*Math.sin(a),dy=54*Math.cos(a);
        attack.area={shape:"circle",x:target.x+dx,y:target.y-dy,radius:76};
        attack.locked={x:target.x-dx,y:target.y+dy};
        attack.pillarHits=new Set();
      }
    }
    if(target && species?.startsWith("fg-")){
      attack.angle=angleTo(this.state,target);
      attack.origin={x:this.state.x,y:this.state.y};
      this.frostCycle++;
      if(species==="fg-pine")attack.rootStrike=this.frostCycle%2===0;
      if(species==="fg-chime")attack.area={shape:"circle",...attack.origin,radius:this.frostCycle%2?74:166};
    }
    // (G6.223) หุบเขาศิลาหยก: ทุกท่าล็อกแนวตอนเริ่มง้าง ไม่หมุนตามผู้เล่น
    if(species?.startsWith("jc-")||species?.startsWith("ec-")){
      attack.angle=this.state.facing;
      attack.origin={x:this.state.x,y:this.state.y};
      if(species==="jc-fang")this.lampRushUntil=0;
      if(species==="jc-rift" && area?.shape==="rect")attack.lanes=[riftLane(area,-1),riftLane(area,1)];
    }
    if(target && species?.startsWith("sw-")){
      attack.angle=angleTo(this.state,target);
      attack.origin={x:this.state.x,y:this.state.y};
      if(species==="sw-bell" && distance(this.state,target)<64)
        attack.area={shape:"circle",...attack.origin,radius:64};
      if(species==="sw-veil")attack.locked={x:target.x,y:target.y};
    }
    if(target && species?.startsWith("iq-")){
      attack.angle=angleTo(this.state,target);
      if(species==="iq-turn"){
        attack.origin={x:this.state.x,y:this.state.y};
        attack.area={shape:"circle",x:target.x,y:target.y,radius:beat.reach};
      }
    }
    if(target && (species?.startsWith("mm-") || species?.startsWith("tp-"))){
      const angle=angleTo(this.state,target),dist=distance(this.state,target);
      attack.locked={x:target.x,y:target.y};
      attack.angle=angle;
      if(species==="tp-wraith" || species==="tp-arch"){
        attack.area={shape:"circle",...attack.locked,radius:beat.reach};
      }
      const rush=species==="tp-pennant" || species==="mm-ember-thief";
      const leap=species==="tp-coil" && dist>90;
      if(rush || leap || species==="mm-sewn-smile"){
        attack.origin={x:this.state.x,y:this.state.y};
        attack.flight={angle,total:dist+(rush?48:leap?0:38),moved:0,start:now+(rush?0:leap?410:380)};
      }
    }
    if(species==="bp-root-lynx" || species==="bp-crest-pecker" || species==="bp-needle-fin"){
      const target=this.foe(host,targetSession);
      if(target){
        const lynx=species==="bp-root-lynx";
        const total=Math.max(0,Math.min(step.triggerRange,distance(this.state,target))-(lynx?0:48));
        attack.flight={angle:Math.atan2(target.y-this.state.y,target.x-this.state.x),total,
          start:now+(lynx?600:120),moved:0};
      }
    }
    if(this.def.codexKey==="wr-whale" || this.def.codexKey==="wr-wyrm"){
      const target=this.foe(host,targetSession);
      attack.sweep={distance:0,pass:0,hit:new Set(),turn:182+(target?Math.hypot(target.x-this.state.x,target.y-this.state.y):0)};
    }
    if (step.motion) {
      attack.motion = step.motion;
      attack.origin = { x: this.state.x, y: this.state.y };
      attack.angle = this.state.facing;
    }
    this.attack = attack;
    this.rushing = false;
    this.attackCount += 1;
    this.turnFor = attack.soldier ? null : targetSession;
    this.turnUntil = now + move.cooldownMs;
    this.wanderTo = null;
    this.setMode("windup");
    const event: ActionEvent = {
      actionId: attack.actionId,
      actorId: this.id,
      actorKind: "monster",
      moveId: move.moveId,
      startedAt: now,
      resolvesAt: attack.resolvesAt,
      // ท่าที่เล็งทหารไม่บอกว่าเล็งผู้เล่น: AUTO และภาพท่าชนจะไม่นับว่าเราโดน
      ...(!attack.soldier && { targetId: targetSession }),
    };
    if (attack.area) event.area = attack.area;
    if((species?.startsWith("pb40-")||species?.startsWith("wc-")||species?.startsWith("sr-")) && attack.lanes && move.beats[1])event.followup={area:attack.lanes[1],resolvesAt:now+move.beats[1].atMs};
    if (area && (area.shape === "cone" || area.shape === "rect")) event.angle = area.angle;
    host.broadcastAction(event);
  }

  /**
   * (G6.3) กระต่ายระหว่างง้าง: ครึ่งแรกถอยหลังตามทิศที่ล็อก (ห่างเป้า) ค้างไว้ แล้วช่วง 30% สุดท้ายกระโดดกลับถึงจุดเริ่ม
   * ชนของแล้วหยุดที่ขอบ (ไม่ทะลุ) · ฮิตตัดสินด้วยพื้นที่ที่ล็อกไว้ตอนเริ่มง้าง ไม่ใช่ตำแหน่งระหว่างถอย
   */
  // Advance the two wave fronts or the actual dragon. Sweep the interval between
  // server ticks, so stepping out of the original line always avoids the return.
  private windSweep(host:MonsterHost,a:PendingAttack,now:number,rooted:boolean){
    const sweep=a.sweep!, line=a.area;
    if(line?.shape!=="rect")return false;
    const ms=now-a.resolvesAt, dx=Math.cos(line.angle),dy=Math.sin(line.angle);
    const contact=(from:number,to:number,index:number,width:number,pad:number)=>{
      const beat=a.move.beats[index]!;
      const strike:PendingAttack={...a,move:{...a.move,beats:[beat]},area:{
        ...line,x:line.x+dx*(from-pad),y:line.y+dy*(from-pad),length:to-from+2*pad,width
      }};
      sweep.pass=index;
      host.resolveMonsterAttack(this,strike);
      if(strike.landed)a.landed=true;
    };
    if(this.def.codexKey==="wr-whale"){
      const distance=ms*.67;
      for(const index of [0,1]){
        const delay=index*550*.67;
        if(distance>=delay && sweep.distance-delay<495)
          contact(Math.max(0,sweep.distance-delay),Math.min(495,distance-delay),index,148,16);
      }
      sweep.distance=distance;
      return distance<495+550*.67;
    }
    if(rooted)return false;
    const speed=.56, turn=sweep.turn;
    const travel=Math.min(ms*speed,2*turn);
    const advance=(to:number,index:number)=>{
      const from=sweep.distance;
      while(Math.abs(to-sweep.distance)>.001){
        const step=clamp(to-sweep.distance,-5,5);
        const x=this.state.x,y=this.state.y;
        this.moveBy(host,dx*step,dy*step);
        if(Math.hypot(this.state.x-x-step*dx,this.state.y-y-step*dy)>.2){
          sweep.blocked=true;break;
        }
        sweep.distance+=step;
      }
      this.state.facing=line.angle+(index?Math.PI:0);
      contact(Math.min(from,sweep.distance),Math.max(from,sweep.distance),index,108,20);
    };
    if(!sweep.pass)advance(Math.min(turn,travel),0);
    if(!sweep.blocked && travel>turn)advance(2*turn-travel,1);
    return !sweep.blocked && travel<2*turn;
  }

  private hopBack(host: MonsterHost, attack: PendingAttack, now: number) {
    if (!attack.origin || attack.angle === undefined || attack.motion?.kind !== "hop-back") return;
    const span = Math.max(1, attack.resolvesAt - attack.startedAt);
    const t = clamp((now - attack.startedAt) / span, 0, 1);
    const f = t < 0.5 ? t / 0.5 : t < 0.7 ? 1 : (1 - t) / 0.3;
    const back = attack.motion.distance * f;
    this.moveTo(host, { x: attack.origin.x - Math.cos(attack.angle) * back, y: attack.origin.y - Math.sin(attack.angle) * back });
  }

  /** (G6.3) ด้วงเริ่มพุ่งตรงตามทิศที่ล็อกตอนง้าง ไม่เลี้ยวตามเป้า */
  // Check each short step, including the start. A blocked cart never slides along a wall.
  private rollCart(host:MonsterHost,a:PendingAttack){
    const elapsed=host.now-a.startedAt-400;
    if(elapsed<0)return;
    const angle=a.angle??this.state.facing;
    const end=180*Math.min(1,elapsed/250);
    let moved=a.cartTravel??0;
    while(true){
      let nearest=49;
      for(const [sid,p] of host.targetablePlayers()){
        const d=distance(this.state,p);
        if(d<=nearest && Math.cos(angleTo(this.state,p)-angle)>=0 && (!this.pack||this.pack.reaches(this.state,p))){
          nearest=d;a.cartContact=sid;
        }
      }
      if(a.cartContact){a.resolvesAt=host.now;break;}
      if(moved>=end)break;
      const step=Math.min(6,end-moved), dx=step*Math.cos(angle),dy=step*Math.sin(angle);
      const next=this.tryMove(host,dx,dy);
      if(Math.hypot(next.x-this.state.x-dx,next.y-this.state.y-dy)>.2){a.resolvesAt=host.now;break;}
      this.state.x=next.x;this.state.y=next.y;
      moved+=step;
    }
    a.cartTravel=moved;
  }

  private startCharge(motion: Extract<MonsterMotion, { kind: "charge" }>, angle: number, now: number) {
    if (motion.distance <= 0 || motion.ms <= 0) return;
    // แรงดันที่ค้างจากการโดนตีก่อนง้าง ไม่ดึงด้วงถอยระหว่างพุ่ง (พุ่งครบระยะเท่ากันทุกครั้ง)
    this.push.x = 0;
    this.push.y = 0;
    this.charge = {
      ux: Math.cos(angle),
      uy: Math.sin(angle),
      left: motion.distance,
      speed: (motion.distance * 1000) / motion.ms,
      until: now + motion.ms * 2,
    };
  }

  /** (G6.3) พุ่งทีละก้าว หยุดเมื่อครบระยะ ชนของกีดขวาง หรือเกินเวลา */
  private runCharge(host: MonsterHost, dt: number, now: number) {
    const c = this.charge;
    if (!c) return;
    const step = Math.min(c.left, c.speed * dt);
    const before = { x: this.state.x, y: this.state.y };
    if(this.def.codexKey?.startsWith("sr-")){
      for(let left=step;left>0;left-=4){
        const s=Math.min(4,left),x=this.state.x,y=this.state.y;
        this.moveBy(host,c.ux*s,c.uy*s);
        if(Math.hypot(this.state.x-x-c.ux*s,this.state.y-y-c.uy*s)>.01){this.charge=null;return}
      }
    }else this.moveBy(host, c.ux * step, c.uy * step);
    const moved = distance(before, this.state);
    c.left -= step;
    if (c.left <= 0.01 || moved < step * 0.5 || now >= c.until) this.charge = null;
  }

  /** ขยับไปจุด p ตรง ๆ (ชนของแล้วไถลตามขอบ) */
  private moveTo(host: MonsterHost, p: Point) {
    this.moveBy(host, p.x - this.state.x, p.y - this.state.y);
  }

  private wander(host: MonsterHost, dt: number) {
    const now = host.now;
    // ไกลบ้านเกินระยะเดินเล่น: เดินกลับ (ถ้าเพิ่งติดของกลางทาง รอให้หยุดพักครบก่อนลองใหม่)
    if (!this.wanderTo && now >= this.idleUntil && distance(this.home, this.state) > this.def.wanderRadius) {
      this.wanderTo = { ...this.home };
      this.goingHome = true;
      this.stuckMs = 0;
    }
    if (this.wanderTo) {
      const d = distance(this.state, this.wanderTo);
      if (d <= ARRIVE) {
        if(this.goingHome)this.lampRushUntil=undefined;
        this.stopWandering(host);
        return;
      }
      this.state.facing = angleTo(this.state, this.wanderTo);
      const step = Math.min(this.def.wanderSpeed * dt * this.frostSpeed(now), d);
      // เลี้ยงหลบเฉพาะตอนเดินกลับบ้าน · จุดเดินเล่นสุ่มที่ไปไม่ถึงก็แค่เลิก (ประหยัดการคำนวณ)
      const progress = this.moveToward(host, this.wanderTo, step, d, this.goingHome);
      // ชนของแล้วไถลไม่ไปไหน (ติดมุม): เลิกเป้านี้ พักแล้วสุ่มใหม่ ไม่หาทางอ้อม
      this.stuckMs = progress < step * STUCK_PROGRESS ? this.stuckMs + dt * 1000 : 0;
      if (this.stuckMs >= STUCK_MS) {
        this.stopWandering(host);
        return;
      }
      this.setMode("wander");
      return;
    }
    if (now >= this.idleUntil) {
      const angle = randomBetween(host.rng, -Math.PI, Math.PI);
      const r = randomBetween(host.rng, 0.3, 1) * this.def.wanderRadius;
      const w = host.collision;
      const x = clamp(this.home.x + Math.cos(angle) * r, EDGE, w.width - EDGE);
      const y = clamp(this.home.y + Math.sin(angle) * r, EDGE, w.height - EDGE);
      // จุดที่สุ่มได้ตกในต้นไม้ หิน หรือน้ำ: เลื่อนไปที่ว่างที่ใกล้ที่สุด
      this.wanderTo = nearestFree(w, x, y, this.def.bodyRadius);
      this.goingHome = false;
      this.stuckMs = 0;
    }
    this.setMode("idle");
  }

  private stopWandering(host: MonsterHost) {
    this.wanderTo = null;
    this.stuckMs = 0;
    this.idleUntil = host.now + randomBetween(host.rng, this.def.idleMinMs, this.def.idleMaxMs);
    this.setMode("idle");
  }

  /**
   * ไล่แล้วไปไม่ถึง: เลิกไล่ เดินกลับบ้าน ไม่ไล่จนกว่าจะโดนตีอีกครั้ง
   * acrossWater = เป้าอยู่อีกฝั่งลำธาร: ทิ้งรอบนี้ (ดู disengage) · ไม่ใช่ หรือสวิตช์ ข ปิด: เลือดและดาเมจที่จำไว้ยังอยู่ ใช้แบ่ง EXP ตามเดิม
   */
  private giveUpChase(host: MonsterHost, acrossWater: boolean) {
    if (acrossWater) this.disengage(host);
    this.targetSession = null;
    this.passiveUntilHit = true;
    this.detour = 0;
    this.wanderTo = { ...this.home };
    this.goingHome = true;
    this.stuckMs = 0;
    this.setMode("wander");
  }

  /**
   * เลิกไล่ (เป้าอยู่อีกฝั่งน้ำ หรือไกลบ้านเกิน leashRadius ครั้งแรกของรอบ): ถ้าเปิดตัวเลือก ข เลือดเต็ม ล้างรายชื่อคนตี (ไม่มี EXP จากรอบนี้)
   * และเริ่มช่วงไม่รับดาเมจจากอีกฝั่งน้ำระหว่างเดินกลับ (shieldedFrom) · ปิดอยู่ไม่ทำอะไร (พฤติกรรมเดิม)
   */
  private disengage(host: MonsterHost) {
    const rule = this.giveUpReset;
    if (!rule) return;
    this.state.hp = this.def.maxHp;
    this.refillShield();
    this.damageBy.clear();
    this.targetSession = null;
    this.shieldUntil = rule.shieldMaxMs > 0 ? host.now + rule.shieldMaxMs : 0;
  }

  /**
   * เดินไปทาง to ไม่เกิน step คืนระยะที่เข้าใกล้ to ได้จริง (ชนของแล้วอาจได้น้อยหรือติดลบ)
   * steer และทางตรงตัน (เข้าใกล้ได้ไม่ถึง STEER_OK ของก้าว): ลองหมุนทิศ ±30° ±60° ±90° ฝั่งเดิมก่อน ใช้ทิศแรกที่ขยับได้
   * ไม่มีทิศไหนขยับได้: ใช้ผลทางตรง (ไถลตามขอบ) · ที่โล่งผลเท่าเดิมทุกประการ (ก้าวตรงคำนวณแบบเดิม)
   */
  private moveToward(host: MonsterHost, to: Point, step: number, d: number, steer: boolean): number {
    if (d <= 0) return 0;
    const k = Math.min(1, step / d);
    const dx = (to.x - this.state.x) * k;
    const dy = (to.y - this.state.y) * k;
    const direct = this.tryMove(host, dx, dy);
    if (!steer || d - distance(direct, to) >= step * STEER_OK) {
      if (steer) this.detour = 0;
      return this.commit(direct, to, d);
    }
    const len = Math.hypot(dx, dy);
    const side = this.detour < 0 ? -1 : 1;
    for (const s of [side, -side]) {
      for (const a of STEER_ANGLES) {
        const c = Math.cos(s * a);
        const n = Math.sin(s * a);
        const p = this.tryMove(host, dx * c - dy * n, dx * n + dy * c);
        if (Math.hypot(p.x - this.state.x, p.y - this.state.y) >= len * STEER_OK) {
          this.detour = s * a;
          return this.commit(p, to, d);
        }
      }
    }
    this.detour = 0;
    return this.commit(direct, to, d);
  }

  private commit(p: Point, to: Point, d: number): number {
    this.state.x = p.x;
    this.state.y = p.y;
    return d - distance(this.state, to);
  }

  /** ผลการขยับ (ยังไม่ขยับจริง): ชนของกีดขวางแล้วไถลตามขอบ และไม่เข้าใกล้ขอบแมพเกิน EDGE */
  private tryMove(host: MonsterHost, dx: number, dy: number): Point {
    const w = host.collision;
    const tx = clamp(this.state.x + dx, EDGE, w.width - EDGE);
    const ty = clamp(this.state.y + dy, EDGE, w.height - EDGE);
    return moveBodyNoSink(w, this.state.x, this.state.y, tx - this.state.x, ty - this.state.y, this.def.bodyRadius);
  }

  /** ขยับตัวจริง (แรงดันจากการโดนตี ไม่เลี้ยงหลบ) */
  private moveBy(host: MonsterHost, dx: number, dy: number) {
    const p = this.tryMove(host, dx, dy);
    this.state.x = p.x;
    this.state.y = p.y;
  }

  /** แรงดันจากการโดนตี ค่อย ๆ ถอยแบบตัวอย่างของ Codex (ลดลงแบบ exp(-18t)) ถอยชนของแล้วหยุดที่ขอบ */
  private applyPush(host: MonsterHost, dt: number) {
    if (Math.abs(this.push.x) < 0.05 && Math.abs(this.push.y) < 0.05) {
      this.push.x = 0;
      this.push.y = 0;
      return;
    }
    const k = 1 - Math.exp(-18 * dt);
    const sx = this.push.x * k;
    const sy = this.push.y * k;
    this.moveBy(host, sx, sy);
    this.push.x -= sx;
    this.push.y -= sy;
  }
}

/** (G6.223) jc-eye: ชิดกว่า near ถอย back หน่วยใน ms ก่อนเริ่มรอบโจมตี */
const JADE_EYE = { near: 96, back: 60, ms: 300 } as const;

/** (G6.223) jc-rift: แนวเตือนกว้าง 68 แบ่งเป็นสองแนวกรงเล็บกว้าง 40 ซ้อนกันกลาง 12 (ยืนกลางโดนทั้งสอง เบี่ยงข้างโดนแนวเดียว) */
function riftLane(area: Extract<AreaShape, { shape: "rect" }>, side: -1 | 1): AreaShape {
  const width = 40, off = side * (area.width - width) / 2;
  return { ...area, width, x: area.x - off * Math.sin(area.angle), y: area.y + off * Math.cos(area.angle) };
}

/**
 * (G6.3 แชมป์ 15 ธ.ค.) พื้นที่โดนของท่ามอน ล็อกที่ตำแหน่งและทิศตอนเริ่มง้าง · ท่าล็อกเป้า (ชน) ไม่มีพื้นที่
 * - circle: วงรอบตัว รัศมี radius (ทุบ) · cone: พัดรัศมี reach กว้าง spread · rect: แนวตรงยาว reach กว้าง width
 */
export function attackArea(move: MoveDef, at: Point, facing: number): AreaShape | undefined {
  const beat = move.beats[0];
  if (!beat) return undefined;
  switch (move.targeting) {
    case "circle":
      return { shape: "circle", x: at.x, y: at.y, radius: move.radius ?? beat.reach };
    case "cone":
      return { shape: "cone", x: at.x, y: at.y, radius: beat.reach, angle: facing, spread: move.spread ?? Math.PI / 2 };
    case "rect":
      return { shape: "rect", x: at.x, y: at.y, angle: facing, length: beat.reach, width: move.width ?? 48 };
    default:
      return undefined;
  }
}

/**
 * (เดิมลูกทีม ก ทำไว้ในไฟล์นี้) ตอนนี้ moveBody ของ shared ไม่ยอมจบในของกีดขวางแล้ว เครื่องผู้เล่นทายผลตรงกัน
 * ชื่อนี้คงไว้ให้โค้ดเดิมเรียกได้
 */
export const moveBodyNoSink = moveBody;

export interface HuntZone {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * เขตล่าแรกของทุ่งใบอ่อน: ขนาดเท่าแมพเก่า 2400 × 1600 อยู่ฝั่งตะวันตกของลำธาร (ฝั่งเดียวกับจุดเกิด)
 * บนผัง v64 คือ x 1840–4240, y 1360–2960 · จุดเกิด (3840, 2160) อยู่ค่อนไปทางขอบตะวันออกของเขต
 * 13 ธ.ค. 2026 เลื่อนไปตะวันตก 800 จากเดิม x 2640–5040 ให้บ้านสไลม์ทุกหลังห่างลำธารอย่างน้อย HOME_WATER_CLEARANCE
 * โดยตาราง 4 × 3 ช่องยังขนาดเท่าเดิม (สไลม์ห่างกันเท่าเดิม) · ความหนาแน่นมอนทั่วแมพยังรอเจ้าของตัดสิน
 */
export const HUNT_ZONE: HuntZone = {
  x0: MEADOW_01.spawn.x - 2000,
  y0: MEADOW_01.spawn.y - 800,
  x1: MEADOW_01.spawn.x + 400,
  y1: MEADOW_01.spawn.y + 800,
};

/**
 * บ้านมอนห่างขอบชนของลำธารอย่างน้อยเท่านี้ (วัดจากกลางตัวถึงขอบกล่องชนน้ำที่ใกล้สุด)
 * สไลม์ที่เดินเล่นแถวบ้าน (ไม่เกิน wanderRadius) จึงอยู่นอกระยะตีจากอีกฝั่งน้ำ · ถ้าล่อมาริมน้ำยังตีข้ามได้ (leashRadius 600 > 500)
 */
export const HOME_WATER_CLEARANCE = 500;

/** ชิ้นชนของลำธารบนทุ่งใบอ่อน (ของในผังที่ชื่อขึ้นต้นด้วย stream-) ใช้วัดระยะบ้านมอนถึงน้ำ */
export const MEADOW_WATER: CollisionWorld = compileCollision({
  ...MEADOW_01,
  props: MEADOW_01.props.filter((p) => p.id.startsWith("stream-")),
});

/** (G6.2) ฝั่งของลำธารทุ่งใบอ่อน (stream-banks.ts) · สร้างไม่ได้ถ้าลำธารไหลย้อนในแนวเดียว */
export const MEADOW_STREAM: StreamBanks = compileStreamBanks(MEADOW_WATER);

/**
 * (G6.2) ตัวเลือก ข และฝั่งลำธารที่มอนของแผนที่นี้ใช้: เฉพาะแผนที่ที่มีลำธาร (ทุ่งใบอ่อน)
 * แผนที่อื่นไม่มีลำธาร: ปิดทั้งคู่ มอนจึงทำเหมือนก่อนเปิดตัวเลือก ข ทุกอย่าง (ไม่เติมเลือดตอนเลิกไล่ ไม่มีช่วงไม่รับดาเมจ)
 */
export function streamRuleFor(mapId: string, reset: GiveUpReset | null): { giveUp: GiveUpReset | null; stream: StreamBanks | undefined } {
  return mapId === MEADOW_01.id ? { giveUp: reset, stream: MEADOW_STREAM } : { giveUp: null, stream: undefined };
}

/**
 * (G6.2 เจ้าของรับ "ถ้าเรายืนอยู่อีกฝั่งของน้ำ") a กับ b ยืนคนละฝั่งลำธารจริง: ฝั่งต่างกัน ไม่มีใครอยู่บนสะพานหรือพ้นปลายน้ำ
 * และเส้นตรงระหว่างกันผ่านน้ำ · ยืนฝั่งเดียวกันที่โค้งน้ำ หรือคนหนึ่งอยู่บนสะพาน = ไม่นับ (เดินถึงกันได้)
 * ยืนคนละฝั่งที่ปลายสะพานโดยเส้นตรงผ่านแต่สะพาน = ไม่นับ (สไลม์เดินตรงข้ามสะพานไปถึงได้)
 */
export function acrossStream(stream: StreamBanks, a: Point, b: Point): boolean {
  const from = stream.bankOf(a), to = stream.bankOf(b);
  return from !== "both" && to !== "both" && from !== to && segmentHitsRects(stream.water, a, b);
}

/** เส้นตรง a→b ผ่านกล่องใดกล่องหนึ่งของโลกไหม (ตรวจกล่องเท่านั้น ลำธารเป็นกล่องทั้งหมด) */
export function segmentHitsRects(world: CollisionWorld, a: Point, b: Point): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minX = Math.min(a.x, b.x);
  const maxX = Math.max(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxY = Math.max(a.y, b.y);
  for (const r of world.rects) {
    if (r.x1 < minX || r.x0 > maxX || r.y1 < minY || r.y0 > maxY) continue;
    // ตัดด้วยแผ่นแกน x แล้วแกน y (slab) หาช่วง t ใน [0, 1] ที่อยู่ในกล่อง
    let t0 = 0;
    let t1 = 1;
    if (dx === 0) {
      if (a.x < r.x0 || a.x > r.x1) continue;
    } else {
      const u = (r.x0 - a.x) / dx;
      const v = (r.x1 - a.x) / dx;
      t0 = Math.max(t0, Math.min(u, v));
      t1 = Math.min(t1, Math.max(u, v));
    }
    if (dy === 0) {
      if (a.y < r.y0 || a.y > r.y1) continue;
    } else {
      const u = (r.y0 - a.y) / dy;
      const v = (r.y1 - a.y) / dy;
      t0 = Math.max(t0, Math.min(u, v));
      t1 = Math.min(t1, Math.max(u, v));
    }
    if (t0 <= t1) return true;
  }
  return false;
}

/** ระยะจากจุดถึงขอบของกีดขวางที่ใกล้สุดในโลก (วงกลมหรือกล่อง) · อยู่ข้างในได้ 0 · ไม่มีของได้ Infinity */
export function distanceToObstacles(world: CollisionWorld, x: number, y: number): number {
  let best = Infinity;
  for (const c of world.circles) best = Math.min(best, Math.max(0, Math.hypot(x - c.x, y - c.y) - c.r));
  for (const b of world.rects) {
    const dx = x - clamp(x, b.x0, b.x1);
    const dy = y - clamp(y, b.y0, b.y1);
    best = Math.min(best, Math.hypot(dx, dy));
  }
  return best;
}

/** บ้านมอนห่างจุดเกิดผู้เล่นอย่างน้อยเท่านี้: ลานจุดเกิด + ระยะเดินเล่น + ตัว (เดินเล่นสุดทางแล้วไม่เข้าลานจุดเกิด) */
export function minHomeDistance(def: MonsterTypeDef, clearRadius = MEADOW_01.spawn.clearRadius): number {
  return clearRadius + def.wanderRadius + def.bodyRadius;
}

/** สุ่มเลื่อนบ้านจากกลางช่องได้ไม่เกินนี้ (แกน x / แกน y) */
const HOME_JITTER_X = 100;
const HOME_JITTER_Y = 80;

/**
 * วางบ้านมอนในเขตล่า: ตาราง 4 × 3 ช่อง ใช้เฉพาะช่องที่กลางช่องห่างจุดเกิดและห่างน้ำพอแม้สุ่มเลื่อนสุดทาง
 * (บนผังจริงเหลือ 9 ช่องพอดี) เรียงแถวบนลงล่าง ซ้ายไปขวา สุ่มเลื่อนในช่องด้วยตัวสุ่มของห้อง (ใช้ตัวสุ่ม 2 ครั้งต่อตัว)
 * ทุกจุดผ่าน nearestFree (ไม่ทับต้นไม้ หิน น้ำ) · ถ้าที่ว่างที่ใกล้สุดเลื่อนจนใกล้จุดเกิดหรือน้ำเกิน ใช้กลางช่องแทน
 */
export function layoutSpawns(
  count: number,
  rng: Rng,
  world: CollisionWorld,
  def: MonsterTypeDef,
  zone: HuntZone = HUNT_ZONE,
  spawn: Point & { clearRadius: number } = MEADOW_01.spawn,
  water: CollisionWorld = MEADOW_WATER,
  waterClearance = HOME_WATER_CLEARANCE,
): Point[] {
  const cols = 4;
  const rows = 3;
  const cw = (zone.x1 - zone.x0) / cols;
  const ch = (zone.y1 - zone.y0) / rows;
  const minD = minHomeDistance(def, spawn.clearRadius);
  const homeOk = (p: Point, slack: number) =>
    distance(p, spawn) >= minD + slack && distanceToObstacles(water, p.x, p.y) >= waterClearance + slack;
  const jitter = Math.hypot(HOME_JITTER_X, HOME_JITTER_Y);
  const cells: Point[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = { x: zone.x0 + (c + 0.5) * cw, y: zone.y0 + (r + 0.5) * ch };
      if (homeOk(cell, jitter)) cells.push(cell);
    }
  }
  if (cells.length === 0) throw new Error("เขตล่าไม่มีช่องที่ห่างจุดเกิดและห่างน้ำพอ");
  const pad = def.bodyRadius;
  const out: Point[] = [];
  for (let i = 0; i < count; i++) {
    const cell = cells[i % cells.length]!;
    const x = clamp(cell.x + randomBetween(rng, -HOME_JITTER_X, HOME_JITTER_X), zone.x0 + pad, zone.x1 - pad);
    const y = clamp(cell.y + randomBetween(rng, -HOME_JITTER_Y, HOME_JITTER_Y), zone.y0 + pad, zone.y1 - pad);
    let home = nearestFree(world, x, y, def.bodyRadius);
    if (!homeOk(home, 0)) home = nearestFree(world, cell.x, cell.y, def.bodyRadius);
    out.push(home);
  }
  return out;
}
