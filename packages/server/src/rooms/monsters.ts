// สมองของมอน: เดินเล่น ไล่ผู้เล่น โจมตีตามวงท่า (ชน หรือทุบมีวงเตือน) ตาย และเกิดใหม่ · เจ้าของไฟล์: ลูกทีม ก
// เซิร์ฟเวอร์เป็นผู้ตัดสินทั้งหมด ตัวเลขอยู่ใน @upclass/shared/data/slime.ts (ค่าทดลอง)

import type { ActionEvent, AreaShape, MonsterMode } from "@upclass/shared";
import { MEADOW_01 } from "@upclass/shared/data/maps.ts";
import type { MoveDef } from "@upclass/shared/data/moves.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import type { MonsterAttackStep, MonsterTypeDef } from "@upclass/shared/data/slime.ts";
import { isBlocked, nearestFree, pushOut, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { angleTo, clamp, distance, type Point } from "@upclass/shared/rules/geometry.ts";
import { randomBetween, type Rng } from "@upclass/shared/rules/random.ts";
import { MonsterState, type PlayerState } from "./state.ts";

/** ระยะห่างจากขอบแมพที่มอนเดินได้ */
const EDGE = 40;
/** มอนไล่เข้าไปหยุดที่สัดส่วนนี้ของระยะเริ่มท่าถัดไป แต่ไม่ใกล้กว่าตัวชนตัว จะได้ไม่ซ้อนทับผู้เล่น */
const CHASE_STOP_FACTOR = 0.6;
/** ระยะที่นับว่าเดินถึงจุดหมายแล้ว */
const ARRIVE = 4;
/** เดินเล่นแล้วเข้าใกล้เป้าได้น้อยกว่าสัดส่วนนี้ของก้าว นับว่าติดอยู่ (ชนของแล้วไถลไม่ไปไหน) */
const STUCK_PROGRESS = 0.2;
/** ติดอยู่นานเท่านี้แล้วเลิกเป้าเดินเล่นนั้น ไม่หาทางอ้อม (ยังไม่มี pathfinding) */
const STUCK_MS = 1200;

/** สิ่งที่สมองมอนต้องใช้จากห้อง */
export interface MonsterHost {
  readonly now: number;
  readonly rng: Rng;
  /** ขอบชนของแมพ มอนเดินทะลุต้นไม้ หิน น้ำ ไม่ได้ */
  readonly collision: CollisionWorld;
  /** ผู้เล่นที่ตีได้: มีชีวิตและไม่ได้หลุด คืน undefined ถ้าไม่ใช่ */
  targetablePlayer(sessionId: string): PlayerState | undefined;
  /** ผู้เล่นที่ตีได้ทั้งหมด [sessionId, state] */
  targetablePlayers(): Iterable<[string, PlayerState]>;
  /** หา sessionId ปัจจุบันของผู้เล่นจากรหัสถาวร */
  sessionOfPlayer(playerId: string): string | undefined;
  newActionId(): string;
  broadcastAction(event: ActionEvent): void;
  /** ถึงเวลาโดนแล้ว ให้ห้องตัดสินว่าผู้เล่นคนไหนโดน (ทุบ: ยังอยู่ในวง · ชน: เป้ายังอยู่ในระยะ) */
  resolveMonsterAttack(monster: MonsterBrain, attack: PendingAttack): void;
}

export interface PendingAttack {
  actionId: string;
  move: MoveDef;
  startedAt: number;
  resolvesAt: number;
  /** ผู้เล่นที่มอนล็อกไว้ตอนเริ่มท่า ท่า "lock" โดนได้เฉพาะคนนี้ */
  targetSession: string;
  /** วงเตือน มีเฉพาะท่าที่ประกาศเตือน (ทุบ) */
  area?: AreaShape;
}

export class MonsterBrain {
  readonly state = new MonsterState();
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
  private attackReadyAt = 0;
  private respawnAt = 0;
  /** กำลังเดินกลับบ้านหลังไล่ไกลเกิน leashRadius */
  private returning = false;
  private push = { x: 0, y: 0 };
  /** เวลาที่เดินเล่นแล้วไม่คืบหน้าติดกัน */
  private stuckMs = 0;

  constructor(
    readonly id: string,
    readonly def: MonsterTypeDef,
    readonly home: Point,
    host: MonsterHost,
  ) {
    this.state.id = id;
    this.state.typeId = def.typeId;
    this.reset(host);
  }

  get alive(): boolean {
    return this.state.hp > 0 && this.state.mode !== "dead";
  }

  private setMode(mode: MonsterMode) {
    if (this.state.mode !== mode) this.state.mode = mode;
  }

  private reset(host: MonsterHost) {
    this.state.x = this.home.x;
    this.state.y = this.home.y;
    this.state.hp = this.def.maxHp;
    this.state.maxHp = this.def.maxHp;
    this.state.facing = 0;
    this.setMode("idle");
    this.damageBy.clear();
    this.targetSession = null;
    this.attack = null;
    this.attackCount = 0;
    this.wanderTo = null;
    this.returning = false;
    this.push = { x: 0, y: 0 };
    this.stuckMs = 0;
    this.idleUntil = host.now + randomBetween(host.rng, this.def.idleMinMs, this.def.idleMaxMs);
  }

  /** ห้องเรียกหลังหัก HP แล้ว: จำดาเมจ หันไปหาคนตี และถอยตามแรงดัน */
  onDamaged(playerId: string, sessionId: string, dealt: number, from: Point, push: number) {
    this.damageBy.set(playerId, (this.damageBy.get(playerId) ?? 0) + dealt);
    if (this.targetSession === null) this.targetSession = sessionId;
    this.returning = false;
    if (!this.attack && push > 0) {
      const d = distance(from, this.state) || 1;
      this.push.x += ((this.state.x - from.x) / d) * push;
      this.push.y += ((this.state.y - from.y) / d) * push;
    }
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
    this.targetSession = null;
    this.wanderTo = null;
    this.push = { x: 0, y: 0 };
    this.respawnAt = now + this.def.respawnMs;
  }

  /** ผู้เล่นหลุดหรือตาย เลิกไล่คนนั้น */
  forget(sessionId: string) {
    if (this.targetSession === sessionId) this.targetSession = null;
  }

  /** เปลี่ยนรหัสห้องของผู้เล่นที่กลับเข้ามาในตัวใหม่ */
  renameSession(from: string, to: string) {
    if (this.targetSession === from) this.targetSession = to;
    if (this.attack?.targetSession === from) this.attack.targetSession = to;
  }

  update(host: MonsterHost, dt: number) {
    const now = host.now;
    if (this.state.mode === "dead") {
      if (now >= this.respawnAt) {
        this.spawnSeq += 1;
        this.reset(host);
      }
      return;
    }

    if (this.attack) {
      if (now >= this.attack.resolvesAt) {
        const attack = this.attack;
        this.attack = null;
        host.resolveMonsterAttack(this, attack);
        this.recoverUntil = Math.max(attack.resolvesAt, attack.startedAt + attack.move.durationMs);
        this.attackReadyAt = attack.startedAt + attack.move.cooldownMs;
        this.setMode("idle");
      }
      return;
    }

    this.applyPush(host, dt);
    if (now < this.recoverUntil) {
      this.setMode("idle");
      return;
    }

    const target = this.pickTarget(host);
    const next = this.nextAttack;
    if (target && next) {
      const [sessionId, p] = target;
      const d = distance(this.state, p);
      this.state.facing = angleTo(this.state, p);
      if (d <= next.triggerRange && now >= this.attackReadyAt) {
        this.startAttack(host, next.move, sessionId);
        return;
      }
      const stopAt = Math.max(next.triggerRange * CHASE_STOP_FACTOR, this.def.bodyRadius + PLAYER.bodyRadius);
      // ไล่ตรงเข้าหา ชนของแล้วไถลตามขอบ (ไม่มีการหาทางอ้อม)
      if (d > stopAt) this.moveToward(host, p, Math.min(this.def.chaseSpeed * dt, d - stopAt), d);
      this.wanderTo = null;
      this.setMode("chase");
      return;
    }

    this.wander(host, dt);
  }

  private pickTarget(host: MonsterHost): [string, PlayerState] | undefined {
    const awayFromHome = distance(this.home, this.state);
    // ไล่ไกลจากบ้านเกินระยะ: เลิกไล่และเดินกลับ ไม่หาเป้าใหม่จนกว่าจะถึงบ้าน (ถูกตีระหว่างทางแล้วไล่ใหม่ได้)
    if (awayFromHome > this.def.leashRadius) this.returning = true;
    if (this.returning) {
      if (awayFromHome > this.def.wanderRadius) {
        this.targetSession = null;
        return undefined;
      }
      this.returning = false;
    }
    if (this.targetSession !== null) {
      const p = host.targetablePlayer(this.targetSession);
      if (p && distance(this.state, p) <= this.def.loseInterestDistance) return [this.targetSession, p];
      this.targetSession = null;
    }
    // เป้าหลุดไปแล้ว: เปลี่ยนไปไล่คนที่ทำดาเมจมากที่สุดที่ยังอยู่ใกล้
    let best: [string, PlayerState] | undefined;
    let bestDamage = 0;
    for (const [playerId, dmg] of this.damageBy) {
      const sid = host.sessionOfPlayer(playerId);
      const p = sid ? host.targetablePlayer(sid) : undefined;
      if (sid && p && dmg > bestDamage && distance(this.state, p) <= this.def.loseInterestDistance) {
        best = [sid, p];
        bestDamage = dmg;
      }
    }
    if (!best && this.def.aggroRadius > 0) {
      let bestD = this.def.aggroRadius;
      for (const [sid, p] of host.targetablePlayers()) {
        const d = distance(this.state, p);
        if (d <= bestD) {
          best = [sid, p];
          bestD = d;
        }
      }
    }
    if (best) this.targetSession = best[0];
    return best;
  }

  /**
   * เริ่มท่าถัดไปในวงท่า มอนยืนนิ่งจนถึงเวลาโดน
   * - ทุบ (circle): ประกาศวงเตือนรอบตัว
   * - ชน (lock): ไม่มีวงเตือน ระบุเป้าใน targetId เครื่องผู้เล่นแยกภาพจาก moveId
   */
  private startAttack(host: MonsterHost, move: MoveDef, targetSession: string) {
    const beat = move.beats[0];
    if (!beat) return;
    const now = host.now;
    const area: AreaShape | undefined =
      move.targeting === "circle" ? { shape: "circle", x: this.state.x, y: this.state.y, radius: move.radius ?? beat.reach } : undefined;
    const attack: PendingAttack = { actionId: host.newActionId(), move, startedAt: now, resolvesAt: now + beat.atMs, targetSession };
    if (area) attack.area = area;
    this.attack = attack;
    this.attackCount += 1;
    this.wanderTo = null;
    this.setMode("windup");
    const event: ActionEvent = {
      actionId: attack.actionId,
      actorId: this.id,
      actorKind: "monster",
      moveId: move.moveId,
      startedAt: now,
      resolvesAt: attack.resolvesAt,
      targetId: targetSession,
    };
    if (area) event.area = area;
    host.broadcastAction(event);
  }

  private wander(host: MonsterHost, dt: number) {
    const now = host.now;
    // ไกลบ้านเกินระยะเดินเล่น: เดินกลับ (ถ้าเพิ่งติดของกลางทาง รอให้หยุดพักครบก่อนลองใหม่)
    if (!this.wanderTo && now >= this.idleUntil && distance(this.home, this.state) > this.def.wanderRadius) {
      this.wanderTo = { ...this.home };
      this.stuckMs = 0;
    }
    if (this.wanderTo) {
      const d = distance(this.state, this.wanderTo);
      if (d <= ARRIVE) {
        this.stopWandering(host);
        return;
      }
      this.state.facing = angleTo(this.state, this.wanderTo);
      const step = Math.min(this.def.wanderSpeed * dt, d);
      const progress = this.moveToward(host, this.wanderTo, step, d);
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

  /** เดินไปทาง to ไม่เกิน step คืนระยะที่เข้าใกล้ to ได้จริง (ชนของแล้วอาจได้น้อยหรือติดลบ) */
  private moveToward(host: MonsterHost, to: Point, step: number, d: number): number {
    if (d <= 0) return 0;
    const k = Math.min(1, step / d);
    this.moveBy(host, (to.x - this.state.x) * k, (to.y - this.state.y) * k);
    return d - distance(this.state, to);
  }

  /** ขยับตัวแบบชนของกีดขวางแล้วไถลตามขอบ และไม่เข้าใกล้ขอบแมพเกิน EDGE */
  private moveBy(host: MonsterHost, dx: number, dy: number) {
    const w = host.collision;
    const tx = clamp(this.state.x + dx, EDGE, w.width - EDGE);
    const ty = clamp(this.state.y + dy, EDGE, w.height - EDGE);
    const p = moveBodyNoSink(w, this.state.x, this.state.y, tx - this.state.x, ty - this.state.y, this.def.bodyRadius);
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

/**
 * เหมือน moveBody ของ shared/rules/collision.ts (ก้าวย่อยไม่เกินครึ่งรัศมี ชนแล้วไถล) แต่ไม่ยอมจบในของกีดขวาง
 *
 * ช่องแคบกว่าตัว (เช่นป้ายทาง r21 กับดอกไม้ r9 ห่างกัน 70 แต่สไลม์ต้องการ 74) pushOut 4 รอบดันออกจากวงหนึ่ง
 * ไปเข้าอีกวงสลับกัน แล้วจบโดยยังซ้อนอยู่ 0.3–1 พิกเซล · ก้าวย่อยไหนดันออกไม่หมด ให้หยุดที่ก้าวก่อนหน้าแทน
 * ก้าวที่ไม่ชนอะไร pushOut คืนจุดเดิม จึงไม่ต้องตรวจซ้ำ (ไม่เพิ่มภาระตอนเดินในที่โล่ง)
 * ควรย้ายเข้า moveBody ของ shared ให้เครื่องผู้เล่นทายผลตรงกัน แล้วลบตัวนี้ (เสนอหัวหน้าแล้ว)
 */
export function moveBodyNoSink(world: CollisionWorld, x: number, y: number, dx: number, dy: number, r: number): Point {
  const len = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(len / Math.max(1, r / 2)));
  let p: Point = { x, y };
  for (let i = 0; i < steps; i++) {
    const tx = p.x + dx / steps;
    const ty = p.y + dy / steps;
    const q = pushOut(world, tx, ty, r);
    // ถ้าจุดเดิมก็ซ้อนอยู่แล้ว (ไม่ควรเกิด) ยอมรับผลที่ดันออก เพื่อให้หลุดออกมาได้
    if ((q.x !== tx || q.y !== ty) && isBlocked(world, q.x, q.y, r) && !isBlocked(world, p.x, p.y, r)) break;
    p = q;
  }
  return p;
}

export interface HuntZone {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * เขตล่าแรกของทุ่งใบอ่อน: ขนาดเท่าแมพเก่า 2400 × 1600 วางให้กลางตรงจุดเกิด
 * บนผัง v64 คือ x 2640–5040, y 1360–2960 (ลำธารผ่านฝั่งตะวันออก มีสะพานกลาง 4500,2304)
 * ความหนาแน่นมอนทั่วแมพยังรอเจ้าของตัดสิน ตอนนี้สไลม์ทุกตัวอยู่ในเขตนี้
 */
export const HUNT_ZONE: HuntZone = {
  x0: MEADOW_01.spawn.x - 1200,
  y0: MEADOW_01.spawn.y - 800,
  x1: MEADOW_01.spawn.x + 1200,
  y1: MEADOW_01.spawn.y + 800,
};

/** บ้านมอนห่างจุดเกิดผู้เล่นอย่างน้อยเท่านี้: ลานจุดเกิด + ระยะเดินเล่น + ตัว (เดินเล่นสุดทางแล้วไม่เข้าลานจุดเกิด) */
export function minHomeDistance(def: MonsterTypeDef, clearRadius = MEADOW_01.spawn.clearRadius): number {
  return clearRadius + def.wanderRadius + def.bodyRadius;
}

/**
 * วางบ้านมอนในเขตล่า: ตาราง 4 × 3 ช่อง เว้นสองช่องกลาง (รอบจุดเกิด) สุ่มเลื่อนในช่องด้วยตัวสุ่มของห้อง
 * ทุกจุดผ่าน nearestFree (ไม่ทับต้นไม้ หิน น้ำ) และห่างจุดเกิดอย่างน้อย minHomeDistance
 */
export function layoutSpawns(
  count: number,
  rng: Rng,
  world: CollisionWorld,
  def: MonsterTypeDef,
  zone: HuntZone = HUNT_ZONE,
  spawn: Point & { clearRadius: number } = MEADOW_01.spawn,
): Point[] {
  const cols = 4;
  const rows = 3;
  const cw = (zone.x1 - zone.x0) / cols;
  const ch = (zone.y1 - zone.y0) / rows;
  const cells: Point[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === 1 && (c === 1 || c === 2)) continue;
      cells.push({ x: zone.x0 + (c + 0.5) * cw, y: zone.y0 + (r + 0.5) * ch });
    }
  }
  const minD = minHomeDistance(def, spawn.clearRadius);
  const pad = def.bodyRadius;
  const out: Point[] = [];
  for (let i = 0; i < count; i++) {
    const cell = cells[i % cells.length]!;
    let x = clamp(cell.x + randomBetween(rng, -100, 100), zone.x0 + pad, zone.x1 - pad);
    let y = clamp(cell.y + randomBetween(rng, -80, 80), zone.y0 + pad, zone.y1 - pad);
    let home = nearestFree(world, x, y, def.bodyRadius);
    // ที่ว่างที่ใกล้สุดอาจเลื่อนเข้าใกล้จุดเกิด: ดันออกตามแนวรัศมีแล้วหาที่ว่างใหม่
    const d = distance(home, spawn);
    if (d < minD) {
      const a = d > 1e-6 ? Math.atan2(home.y - spawn.y, home.x - spawn.x) : 0;
      x = spawn.x + Math.cos(a) * (minD + 16);
      y = spawn.y + Math.sin(a) * (minD + 16);
      home = nearestFree(world, x, y, def.bodyRadius);
    }
    out.push(home);
  }
  return out;
}
