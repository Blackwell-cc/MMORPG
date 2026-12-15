// ตัวกลางระหว่างสถานะมอนจากเซิร์ฟเวอร์กับตัววาดท่ามอนทุ่งใบอ่อนของ Codex (แชมป์ · G6.23 · 15 ธ.ค. 2026 · ทดลองเล่น)
// ไม่มี DOM ไม่มี canvas: เทสต์ด้วย node ได้ · ตัวเลขทั้งหมดมาจาก previews/youngleaf-hunt/paint.mjs (glue ของ Codex)
// เครื่องเล่นไม่ตัดสินอะไรเอง: ท่าง้าง/ตี มาจาก ActionEvent · โดน/แตก/สตัน มาจาก HitEvent · ตาย/สตันต่อ มาจากสถานะห้อง
import type { MonsterMode } from "@upclass/shared";
import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";

export type RigFamily = "glade" | "forest" | "shell";
export type RigState = "idle" | "move" | "windup" | "attack" | "recover" | "hurt" | "death";

/** รหัส Codex ของมอนทุ่งใบอ่อน 6 ชนิด (data/Monster/<key>.json) เรียงตามช่องในแผ่นภาพ concepts.png */
export const YOUNGLEAF_KEYS = ["leaf-slime", "puffcap", "sprout-bun", "pebble-crab", "acorn-beetle", "rookie-goblin"] as const;
export type YoungleafKey = (typeof YOUNGLEAF_KEYS)[number];

export interface YoungleafLook {
  key: YoungleafKey;
  /** ช่องในแผ่นภาพ 3 × 2 ช่องละ 512 (0–5) */
  cell: number;
  family: RigFamily;
  /** จุดเท้า (x, y) และความสูงตัว h ในช่อง 512 (พิกัดช่อง) */
  anchor: readonly [number, number, number];
  /** ความสูงเทียบ Warrior (data/Monster/<key>.json design.visual.heightVsWarrior · V2 เจ้าของยืนยัน) */
  heightVsWarrior: number;
  /** ยอดตัวสำหรับวางหลอด HP เทียบ Warrior (กระต่ายรวมหู 0.77 ตาม paint.mjs · ตัวอื่น = heightVsWarrior) */
  topVsWarrior: number;
  /** ภาพในช่องหันซ้ายอยู่แล้ว (สไลม์ เห็ด กระต่าย) */
  facesLeft: boolean;
}

const ANCHORS: readonly (readonly [number, number, number])[] = [
  [262, 423, 349],
  [233, 434, 338],
  [256, 440, 229],
  [276, 401, 334],
  [257, 442, 359],
  [252, 461, 437],
];
const FAMILIES: readonly RigFamily[] = ["glade", "glade", "forest", "shell", "shell", "forest"];
/** heightVsWarrior จาก data/Monster/*.json ที่ c2d4bbc (test/youngleaf-look.test.ts ตรวจซ้ำกับไฟล์) */
const HEIGHTS = [0.44, 0.55, 0.425, 0.46, 0.55, 0.75];

export const YOUNGLEAF_LOOKS: Readonly<Record<YoungleafKey, YoungleafLook>> = Object.fromEntries(
  YOUNGLEAF_KEYS.map((key, i) => [
    key,
    {
      key,
      cell: i,
      family: FAMILIES[i]!,
      anchor: ANCHORS[i]!,
      heightVsWarrior: HEIGHTS[i]!,
      topVsWarrior: key === "sprout-bun" ? 0.77 : HEIGHTS[i]!,
      facesLeft: i < 3,
    },
  ]),
) as Record<YoungleafKey, YoungleafLook>;

const isKey = (k: string | undefined): k is YoungleafKey => k !== undefined && (YOUNGLEAF_KEYS as readonly string[]).includes(k);

/**
 * รหัสชนิดในเกม → รหัส Codex · ใช้ MonsterTypeDef.codexKey ของข้อมูลกลาง (ทีม ข · "puffcap.sleepy" → "puffcap")
 * ชนิดที่ไม่มีในข้อมูล: รับรหัส Codex ตรง ๆ หรือแบบมีคำนำหน้า ("monster.puffcap") ไว้สำหรับเทสต์และโหมดจำลอง
 */
export function youngleafKey(typeId: string): YoungleafKey | undefined {
  const def = Object.hasOwn(MONSTER_TYPES, typeId) ? MONSTER_TYPES[typeId] : undefined;
  if (def) return isKey(def.codexKey) ? def.codexKey : undefined;
  const tail = typeId.slice(typeId.lastIndexOf(".") + 1);
  return isKey(tail) ? tail : undefined;
}

/** สตันกี่ ms ต่อครั้งของชนิดนี้ (โล่ในข้อมูลกลาง · ไม่มีโล่ = 1150 เท่าสตันของ Bash ตามสัญญาทดลองเล่น) */
export function stunMsOf(typeId: string): number {
  const def = Object.hasOwn(MONSTER_TYPES, typeId) ? MONSTER_TYPES[typeId] : undefined;
  return def?.shield?.stunMs ?? 1150;
}

/** ตัวคูณจากพิกัดช่อง 512 → พิกัดโลก ให้ตัวสูง heightVsWarrior × warriorHeight */
export function lookScale(look: YoungleafLook, warriorHeight: number): number {
  return (warriorHeight * look.heightVsWarrior) / look.anchor[2];
}

/** กลับภาพหรือไม่ เมื่อหันไปทาง facing (เรเดียน) */
export function lookFlip(look: YoungleafLook, facing: number): boolean {
  return look.facesLeft === Math.cos(facing) > 0;
}

/** จังหวะท่า (มิลลิวินาที) ตาม paint.mjs */
export const RIG_MS = {
  /** ช่วงพุ่งก่อนจังหวะโดน (ท่า attack 0 → 0.55) */
  strike: 116,
  /** หลังจังหวะโดน: attack 0.55 → 1 */
  follow: 115,
  /** แล้วพักหลังโจมตี */
  recover: 180,
  hurt: 205,
  death: 760,
  move: 590,
  idle: 2220,
} as const;

/** ภาพโล่แตกส่วนระเบิด (คริสตัล ประกาย ชื่อ BREAK) จบที่ราว 1.08 วินาทีใน break-fx.mjs · กลับเข้าฉากกลางสตันข้ามส่วนนี้ */
export const BURST_DONE_S = 1.1;

export interface StunLook {
  /** ความคืบหน้าของสตัน 0–1 (ส่งให้ drawStun) */
  u: number;
  /** วินาทีหลังแตก (ส่งให้ breakFX) · กลับเข้าฉากกลางสตัน = อย่างน้อย BURST_DONE_S ไม่ระเบิดซ้ำ */
  age: number;
  /** วินาทีของสตันทั้งหมด */
  duration: number;
  /** มิลลิวินาทีที่เหลือ (ป้ายบนหัว) */
  leftMs: number;
}

/**
 * นาฬิกาท่าของมอน 1 ตัว · เวลาทั้งหมดเป็นเวลาเซิร์ฟเวอร์ (ms) เดียวกับ ActionEvent.startedAt/resolvesAt และ stunUntil
 * ไม่เดาผล: ท่าง้างเริ่มเมื่อได้ ActionEvent · ท่าถูกยกเลิกเมื่อโล่แตก (HitEvent.broke) หรือห้องบอก "stunned"
 */
export class RigClock {
  private windupAt: number | undefined;
  private attackAt: number | undefined;
  private recoverAt = Number.NEGATIVE_INFINITY;
  private hitAt = Number.NEGATIVE_INFINITY;
  private deadAt: number | undefined;
  private breakAt: number | undefined;
  private stunUntil = 0;
  /** เห็นจังหวะแตกเอง (HitEvent.broke) = เล่นส่วนระเบิด · กลับเข้าฉากกลางสตัน = ไม่เล่น */
  private sawBreak = false;
  private moveUntil = Number.NEGATIVE_INFINITY;
  /** ท่าที่ถูกยกเลิกล่าสุด (รหัส ActionEvent) · ภาพใช้ซ่อนวงเตือนของท่านี้ */
  cancelledAction: string | undefined;
  private actionId: string | undefined;

  constructor(
    /** สตันกี่ ms ต่อการแตก 1 ครั้ง (ข้อมูลโล่ของชนิดนั้น) ใช้หาเวลาแตกตอนกลับเข้าฉากกลางสตัน */
    private readonly stunMs: number,
    /** เลื่อนจังหวะท่าพักของแต่ละตัวไม่ให้ขยับพร้อมกัน (0–1) */
    private readonly idleOffset = 0,
  ) {}

  /** ActionEvent ของมอนตัวนี้ (ท่าตี) */
  onAction(actionId: string, startedAt: number, resolvesAt: number): void {
    if (this.deadAt !== undefined) return;
    this.actionId = actionId;
    this.windupAt = startedAt;
    this.attackAt = resolvesAt;
  }

  /**
   * HitEvent ที่มอนตัวนี้โดน · now = เวลาเซิร์ฟเวอร์ตอนได้ข้อความ
   * interrupted (Bash ของทีม ก) = ท่าง้างถูกยกเลิก ไม่มีฮิตตามมา · stunUntil ที่ไม่มี broke (สตันจาก Bash) = ท่าสตันไม่มีภาพโล่แตก
   */
  onHit(now: number, hit: { killed?: boolean; broke?: boolean; stunUntil?: number; interrupted?: boolean }): void {
    this.hitAt = now;
    if (hit.interrupted) this.cancelAttack();
    if (hit.killed) this.die(now);
    else if (hit.broke && hit.stunUntil && hit.stunUntil > now) {
      this.cancelAttack();
      this.breakAt = now;
      this.stunUntil = hit.stunUntil;
      this.sawBreak = true;
    }
  }

  /** สถานะจากห้องทุกรอบ · moved = ตำแหน่งเปลี่ยนรอบนี้ */
  onState(now: number, s: { mode: MonsterMode; stunUntil?: number; hp: number }, moved: boolean): void {
    if (moved) this.moveUntil = now + 150;
    if (s.mode === "dead" || s.hp <= 0) {
      this.die(now);
      return;
    }
    if (this.deadAt !== undefined) {
      // เกิดใหม่: ล้างทุกอย่าง
      this.deadAt = undefined;
      this.breakAt = undefined;
      this.stunUntil = 0;
      this.sawBreak = false;
      this.cancelAttack();
    }
    const until = s.stunUntil ?? 0;
    if (s.mode === "stunned" && until > now) {
      this.cancelAttack();
      if (this.stunUntil !== until) {
        // กลับเข้าฉาก (หรือห้องต่อเวลาสตัน) โดยไม่เห็นจังหวะแตก: นับเวลาแตกจาก stunUntil ไม่เล่นส่วนระเบิดซ้ำ
        if (this.breakAt === undefined || !this.sawBreak) this.breakAt = until - this.stunMs;
        this.stunUntil = until;
      }
    } else if (s.mode !== "stunned" && this.stunUntil > 0 && now >= this.stunUntil) {
      this.breakAt = undefined;
      this.stunUntil = 0;
      this.sawBreak = false;
    }
  }

  private die(now: number): void {
    if (this.deadAt === undefined) this.deadAt = now;
    this.cancelAttack();
  }

  private cancelAttack(): void {
    if (this.attackAt !== undefined && this.actionId) this.cancelledAction = this.actionId;
    this.windupAt = undefined;
    this.attackAt = undefined;
    this.recoverAt = Number.NEGATIVE_INFINITY;
  }

  /** กำลังสตันหรือไม่ (มีชีวิต และยังไม่ถึง stunUntil) */
  stunned(now: number): boolean {
    return this.deadAt === undefined && this.breakAt !== undefined && this.stunUntil > now;
  }

  stun(now: number): StunLook | undefined {
    if (!this.stunned(now) || this.breakAt === undefined) return undefined;
    const duration = Math.max(1, this.stunUntil - this.breakAt);
    const raw = (now - this.breakAt) / 1000;
    // กลับเข้าฉากกลางสตัน: ข้ามช่วงระเบิดโดยเลื่อนทั้งอายุและความยาวไป BURST_DONE_S ดาวจึงหมุนต่อและจางตรงตอนหมดสตันจริง
    const shift = this.sawBreak ? 0 : BURST_DONE_S;
    return {
      u: Math.min(1, Math.max(0, (now - this.breakAt) / duration)),
      age: raw + shift,
      duration: duration / 1000 + shift,
      leftMs: this.stunUntil - now,
    };
  }

  /** ท่าและความคืบหน้า 0–1 ณ เวลา now (ตามลำดับใน paint.mjs: ตาย → ตี → พัก → โดน → เดิน → ยืน) */
  pose(now: number): [RigState, number] {
    if (this.deadAt !== undefined) return ["death", Math.min(1, Math.max(0, (now - this.deadAt) / RIG_MS.death))];
    if (this.attackAt !== undefined && this.windupAt !== undefined) {
      const left = this.attackAt - now;
      if (left <= 0) {
        this.recoverAt = this.attackAt;
        this.windupAt = undefined;
        this.attackAt = undefined;
        this.actionId = undefined;
      } else if (left <= RIG_MS.strike) return ["attack", 0.55 * (1 - left / RIG_MS.strike)];
      else {
        const wind = Math.max(1, this.attackAt - this.windupAt - RIG_MS.strike);
        return ["windup", Math.min(1, Math.max(0, (now - this.windupAt) / wind))];
      }
    }
    const e = now - this.recoverAt;
    if (e >= 0 && e < RIG_MS.follow) return ["attack", 0.55 + (0.45 * e) / RIG_MS.follow];
    if (e >= 0 && e < RIG_MS.follow + RIG_MS.recover) return ["recover", (e - RIG_MS.follow) / RIG_MS.recover];
    const h = now - this.hitAt;
    if (h >= 0 && h < RIG_MS.hurt) return ["hurt", h / RIG_MS.hurt];
    if (now < this.moveUntil) return ["move", (now / RIG_MS.move) % 1];
    return ["idle", (now / RIG_MS.idle + this.idleOffset) % 1];
  }
}

/** ตัวเลขดาเมจของฮิตที่โดนโล่: แยกส่วนโล่ ส่วน HP และป้ายโบนัส (ไม่มีช่องโล่ = ตัวเลขเดียวเหมือนเดิม) */
export function splitDamage(hit: { damage: number; absorbed?: number; bonusPct?: number }): { shield: number; hp: number; bonusPct: number } {
  const shield = Math.max(0, Math.min(hit.damage, hit.absorbed ?? 0));
  return { shield, hp: hit.damage - shield, bonusPct: Math.max(0, hit.bonusPct ?? 0) };
}
