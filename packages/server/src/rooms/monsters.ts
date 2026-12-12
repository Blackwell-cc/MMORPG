// สมองของมอน: เดินเล่น ไล่ผู้เล่น โจมตีตามวงท่า (ชน หรือทุบมีวงเตือน) ตาย และเกิดใหม่ · เจ้าของไฟล์: ลูกทีม ก
// เซิร์ฟเวอร์เป็นผู้ตัดสินทั้งหมด ตัวเลขอยู่ใน @upclass/shared/data/slime.ts (ค่าทดลอง)

import { FIRST_MAP, type ActionEvent, type AreaShape, type MonsterMode } from "@upclass/shared";
import type { MoveDef } from "@upclass/shared/data/moves.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import type { MonsterAttackStep, MonsterTypeDef } from "@upclass/shared/data/slime.ts";
import { angleTo, clamp, distance, type Point } from "@upclass/shared/rules/geometry.ts";
import { randomBetween, type Rng } from "@upclass/shared/rules/random.ts";
import { MonsterState, type PlayerState } from "./state.ts";

/** ระยะห่างจากขอบแมพที่มอนเดินได้ */
const EDGE = 40;
/** มอนไล่เข้าไปหยุดที่สัดส่วนนี้ของระยะเริ่มท่าถัดไป แต่ไม่ใกล้กว่าตัวชนตัว จะได้ไม่ซ้อนทับผู้เล่น */
const CHASE_STOP_FACTOR = 0.6;
/** ระยะที่นับว่าเดินถึงจุดหมายแล้ว */
const ARRIVE = 4;

/** สิ่งที่สมองมอนต้องใช้จากห้อง */
export interface MonsterHost {
  readonly now: number;
  readonly rng: Rng;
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

    this.applyPush(dt);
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
      if (d > stopAt) this.moveToward(p, Math.min(this.def.chaseSpeed * dt, d - stopAt), d);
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
    if (!this.wanderTo && distance(this.home, this.state) > this.def.wanderRadius) this.wanderTo = { ...this.home };
    if (this.wanderTo) {
      const d = distance(this.state, this.wanderTo);
      if (d <= ARRIVE) {
        this.wanderTo = null;
        this.idleUntil = now + randomBetween(host.rng, this.def.idleMinMs, this.def.idleMaxMs);
        this.setMode("idle");
        return;
      }
      this.state.facing = angleTo(this.state, this.wanderTo);
      this.moveToward(this.wanderTo, this.def.wanderSpeed * dt, d);
      this.setMode("wander");
      return;
    }
    if (now >= this.idleUntil) {
      const angle = randomBetween(host.rng, -Math.PI, Math.PI);
      const r = randomBetween(host.rng, 0.3, 1) * this.def.wanderRadius;
      this.wanderTo = {
        x: clamp(this.home.x + Math.cos(angle) * r, EDGE, FIRST_MAP.width - EDGE),
        y: clamp(this.home.y + Math.sin(angle) * r, EDGE, FIRST_MAP.height - EDGE),
      };
    }
    this.setMode("idle");
  }

  private moveToward(to: Point, step: number, d: number) {
    if (d <= 0) return;
    const k = Math.min(1, step / d);
    this.state.x = clamp(this.state.x + (to.x - this.state.x) * k, EDGE, FIRST_MAP.width - EDGE);
    this.state.y = clamp(this.state.y + (to.y - this.state.y) * k, EDGE, FIRST_MAP.height - EDGE);
  }

  /** แรงดันจากการโดนตี ค่อย ๆ ถอยแบบตัวอย่างของ Codex (ลดลงแบบ exp(-18t)) */
  private applyPush(dt: number) {
    if (Math.abs(this.push.x) < 0.05 && Math.abs(this.push.y) < 0.05) {
      this.push.x = 0;
      this.push.y = 0;
      return;
    }
    const k = 1 - Math.exp(-18 * dt);
    const sx = this.push.x * k;
    const sy = this.push.y * k;
    this.state.x = clamp(this.state.x + sx, EDGE, FIRST_MAP.width - EDGE);
    this.state.y = clamp(this.state.y + sy, EDGE, FIRST_MAP.height - EDGE);
    this.push.x -= sx;
    this.push.y -= sy;
  }
}

/** วางจุดเกิดมอนทั่วแมพ ไม่ใกล้จุดเกิดผู้เล่นเกินไป ตาราง 4×3 ช่อง เว้นสองช่องกลางแมพ */
export function layoutSpawns(count: number, rng: Rng): Point[] {
  const cols = 4;
  const rows = 3;
  const cw = FIRST_MAP.width / cols;
  const ch = FIRST_MAP.height / rows;
  const cells: Point[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (r === 1 && (c === 1 || c === 2)) continue;
      cells.push({ x: (c + 0.5) * cw, y: (r + 0.5) * ch });
    }
  }
  const out: Point[] = [];
  for (let i = 0; i < count; i++) {
    const cell = cells[i % cells.length]!;
    out.push({
      x: clamp(cell.x + randomBetween(rng, -100, 100), 120, FIRST_MAP.width - 120),
      y: clamp(cell.y + randomBetween(rng, -80, 80), 120, FIRST_MAP.height - 120),
    });
  }
  return out;
}
