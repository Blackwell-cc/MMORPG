/**
 * (G5.91 แชมป์ 25 ธ.ค. 2026 · เจ้าของสั่งหลังลองเล่นรอบ 4) เปลี่ยนอาชีพสดในฉากเดิม ไม่โหลดหน้าใหม่
 * ตรรกะล้วน (ไม่มี DOM ไม่มี Phaser): จับการเปลี่ยนอาชีพจากสถานะผู้เล่น (novice → archerTrial / mageTrial / นักดาบ)
 * แล้วคุมจังหวะ: ลำแสงลง → ภาพของอาชีพครบ (หรือรอนานสุด) → สว่างสุด = สลับชุดและอาวุธ → ข้อความใหญ่ → จาง
 *
 * - ไม่ต้องมีข้อความเซิร์ฟเวอร์ใหม่: ทุกเครื่องเห็นสถานะเดียวกัน คนรอบข้างจึงเห็นแสงที่ตัวเราด้วย
 * - เห็นผู้เล่นครั้งแรก (เพิ่งเข้าแมพ ต่อใหม่ หรือเพิ่งเดินเข้ามา) ไม่ขึ้นแสง: ต้องเห็นเป็น Novice ก่อนในฉากนี้
 * - ระหว่างแสงก่อนสลับ ตัวละครวาดด้วย "หน้าตาเดิม" (look ที่เก็บไว้ก่อนเปลี่ยน) จึงไม่เห็นชุดครึ่งเดียวหรือตัวว่าง
 * - ของที่สวมของตัวเรามากับกระเป๋า (S2C.inventory) ซึ่งถึงก่อนสถานะอาชีพ: ตั้งแต่กดยืนยัน (ask) ชุดบนตัวค้างไว้จนสลับ (holding)
 * - ภาพยังไม่ครบเมื่อรอนานสุด: แสงและข้อความไปต่อ แต่หน้าตาเดิมค้างไว้จนภาพครบ (lookMaxS = ตัวสำรองของเกม)
 * - คำตอบซ้ำ (repeated) และต่อใหม่ไม่ทำให้สถานะเปลี่ยนจาก Novice อีก จึงไม่เล่นซ้ำ
 */
import * as ITEM_DATA from "@upclass/shared/data/items.ts";
import type { WornGear } from "./warrior-look.ts";

export type JobKey = "novice" | "warrior" | "archer" | "mage" | "assassin" | "cleric" | "soul-binder";

/** อาชีพที่เห็นจากสถานะผู้เล่น (PlayerState: novice clericTrial assassinTrial archerTrial mageTrial) */
export function jobKeyOf(p: { soulBinder?: boolean; clericTrial?: boolean; assassinTrial?: boolean; novice?: boolean; archerTrial?: boolean; mageTrial?: boolean }): JobKey {
  if (p.novice) return "novice";
  return p.soulBinder ? "soul-binder" : p.clericTrial ? "cleric" : p.assassinTrial ? "assassin" : p.archerTrial ? "archer" : p.mageTrial ? "mage" : "warrior";
}

/** จังหวะ (วินาที) */
export const CLASS_FX = {
  /** ลำแสงลงจากฟ้าถึงหัว (สว่างสุดเร็วสุดที่นี่) */
  peakS: 0.62,
  /** ภาพของอาชีพยังไม่ครบ: แสงค้างรอได้นานสุดเท่านี้นับจากเริ่ม แล้วแสงและข้อความไปต่อ (หน้าตาเดิมค้างจนภาพครบ) */
  maxWaitS: 6,
  /** ภาพยังไม่ครบนานเท่านี้นับจากเริ่ม (ไฟล์เสีย): ใช้หน้าตาใหม่กับภาพสำรองของเกม */
  lookMaxS: 30,
  /** กดยืนยันแล้วสถานะไม่เปลี่ยน (คำตอบหาย เน็ตหลุด): เลิกค้างชุดเดิมของตัวเรา */
  askMaxS: 8,
  /** หลังสลับ: แสงจางหมด */
  afterS: 1.6,
  /** ข้อความกลางจอ (ตัวเราเท่านั้น): ขึ้นตอนสลับ อยู่จนจางหมด */
  titleS: 2.5,
} as const;

export interface ClassRun<L> {
  from: JobKey;
  to: JobKey;
  /** หน้าตาก่อนเปลี่ยน (วาดจนถึงจังหวะสลับ) */
  held: L;
  /** เวลาเริ่มแสง */
  startAt: number;
  /** เวลาแสงสว่างสุด · ยังไม่มี = แสงกำลังลงหรือค้างรอภาพ */
  swapAt?: number;
  /** ใช้หน้าตาใหม่แล้ว (พร้อม swapAt · ช้ากว่าเฉพาะเมื่อภาพไม่ครบใน maxWaitS) */
  dressed: boolean;
}

/**
 * ชุดที่อาชีพแรกได้ตอนเปลี่ยน ใช้โหลดภาพไว้ก่อนอย่างเดียว (ของบนตัวอ่านจากห้องและกระเป๋าเสมอ)
 * CLASS_KITS = ตารางของ G7.120 (ทั้งชุด) · ยังไม่มีตารางนั้น = อาวุธใน CLASS_ARMS
 */
export function classKitGears(data: Readonly<Record<string, unknown>> = ITEM_DATA): WornGear[] {
  const kits = Reflect.get(data, "CLASS_KITS") as Readonly<Record<string, readonly (readonly [string, string])[]>> | undefined;
  if (kits) return Object.values(kits).map((kit) => Object.fromEntries(kit) as WornGear);
  return Object.values(ITEM_DATA.CLASS_ARMS).map((id) => ({ "right-hand": id }));
}

/**
 * ของที่จะอยู่บนตัวหลังเปลี่ยนเป็นอาชีพนี้ (ใช้วาดตัวเตรียมไว้ก่อนอย่างเดียว): ชุดอาชีพทับของที่สวมอยู่
 * ยังไม่มี CLASS_KITS = อาวุธใน CLASS_ARMS มือรองว่าง (เซิร์ฟเวอร์ย้ายดาบและโล่เริ่มต้นเข้ากระเป๋า) · ไม่มีแถว = ของเดิม
 */
export function classGear(job: JobKey, worn: WornGear, data: Readonly<Record<string, unknown>> = ITEM_DATA): WornGear {
  const kits = Reflect.get(data, "CLASS_KITS") as Readonly<Record<string, readonly (readonly [string, string])[]>> | undefined;
  if (kits) return { ...worn, ...Object.fromEntries(kits[job] ?? []) };
  const arm = ITEM_DATA.CLASS_ARMS[job];
  if (!arm) return worn;
  const { "left-hand": _off, ...rest } = worn;
  return { ...rest, "right-hand": arm };
}

/** สถานะแสงสำหรับตัววาด: rise 0–1 ลำแสงลง · hold = ค้างรอภาพ · after = วินาทีหลังสลับ (ยังไม่สลับ = undefined) */
export interface ClassFxView {
  to: JobKey;
  t: number;
  rise: number;
  holding: boolean;
  after?: number;
}

/**
 * ตัวจับการเปลี่ยนอาชีพต่อผู้เล่น · L = ข้อมูลหน้าตาที่ฉากส่งให้ตัววาด (ชุด อาชีพ อาวุธ แสงอาวุธ)
 * observe() ทุกเฟรมของผู้เล่นที่เห็น: คืน look ที่ควรวาดตอนนี้ (เดิมระหว่างแสงก่อนสลับ · ปัจจุบันนอกนั้น)
 */
export class ClassChangeWatch<L> {
  private readonly last = new Map<string, { job: JobKey; look: L }>();
  private readonly runs = new Map<string, ClassRun<L>>();
  private askedAt: number | undefined;

  /** ตัวเราส่งคำขอเปลี่ยนอาชีพแล้ว: ชุดบนตัวค้างไว้จนสลับ */
  ask(now: number): void {
    this.askedAt = now;
  }

  /** คำขอจบแล้ว (ไม่สำเร็จ ซ้ำ หรือสลับแล้ว) */
  settle(): void {
    this.askedAt = undefined;
  }

  /** ชุดบนตัวเรายังต้องเป็นชุดเดิมไหม (รอคำตอบ รอสถานะ หรือแสงยังไม่ถึงจังหวะสลับ) */
  holding(key: string, now: number): boolean {
    const run = this.runs.get(key);
    if (run) return !run.dressed;
    return this.askedAt !== undefined && now - this.askedAt < CLASS_FX.askMaxS;
  }

  /**
   * job = อาชีพจากสถานะตอนนี้ · look = หน้าตาจากสถานะตอนนี้ · ready = ภาพของอาชีพปลายทางและของที่สวมครบแล้วไหม
   * onSwap = เรียกครั้งเดียวตอนแสงสว่างสุด (เสียง ข้อความ)
   */
  observe(key: string, job: JobKey, look: L, now: number, ready: (to: JobKey, look: L) => boolean, onSwap?: (run: ClassRun<L>) => void): L {
    const prev = this.last.get(key);
    let run = this.runs.get(key);
    if (!run && prev && prev.job === "novice" && job !== "novice") {
      run = { from: prev.job, to: job, held: prev.look, startAt: now, dressed: false };
      this.runs.set(key, run);
    }
    this.last.set(key, { job, look });
    if (!run) return look;
    if (!run.dressed) {
      const t = now - run.startAt;
      // ถามทุกเฟรมตั้งแต่แสงเริ่ม: คำถามแรกคือตัวเริ่มโหลดภาพที่ยังขาด
      const art = ready(run.to, look);
      if (run.swapAt === undefined && t >= CLASS_FX.peakS && (art || t >= CLASS_FX.maxWaitS)) {
        run.swapAt = now;
        onSwap?.(run);
      }
      if (run.swapAt === undefined || !(art || t >= CLASS_FX.lookMaxS)) return run.held;
      run.dressed = true;
    }
    if (now - run.swapAt! > Math.max(CLASS_FX.afterS, CLASS_FX.titleS)) this.runs.delete(key);
    return look;
  }

  /** ผู้เล่นหายจากฉาก (ออกแมพ เดินพ้น หลุด): ครั้งหน้าที่เห็น = เห็นครั้งแรก ไม่ขึ้นแสง */
  forget(key: string): void {
    this.last.delete(key);
    this.runs.delete(key);
  }

  /** ล้างทั้งหมด (ย้ายแมพ ต่อใหม่) */
  clear(): void {
    this.last.clear();
    this.runs.clear();
    this.askedAt = undefined;
  }

  run(key: string): ClassRun<L> | undefined {
    return this.runs.get(key);
  }

  /** สถานะแสงสำหรับวาด · ไม่มีแสงหรือจางหมดแล้ว = undefined */
  view(key: string, now: number): ClassFxView | undefined {
    const run = this.runs.get(key);
    if (!run) return undefined;
    const t = now - run.startAt;
    const after = run.swapAt === undefined ? undefined : now - run.swapAt;
    if (after !== undefined && after > CLASS_FX.afterS) return undefined;
    return { to: run.to, t, rise: Math.min(1, t / CLASS_FX.peakS), holding: run.swapAt === undefined && t >= CLASS_FX.peakS, ...(after !== undefined ? { after } : {}) };
  }
}

/** ข้อความใหญ่กลางจอ: ความทึบตามเวลาหลังสลับ (ขึ้นเร็ว ค้าง จางท้าย) · พ้นช่วง = 0 */
export function titleAlpha(after: number): number {
  if (after < 0 || after >= CLASS_FX.titleS) return 0;
  const fadeIn = 0.22, fadeOut = 0.8;
  if (after < fadeIn) return after / fadeIn;
  if (after > CLASS_FX.titleS - fadeOut) return (CLASS_FX.titleS - after) / fadeOut;
  return 1;
}
