/**
 * (G5.91 แชมป์ 25 ธ.ค. 2026 · เจ้าของสั่งหลังลองเล่นรอบ 4) เปลี่ยนอาชีพสดในฉากเดิม ไม่โหลดหน้าใหม่
 * ตรรกะล้วน (ไม่มี DOM ไม่มี Phaser): จับการเปลี่ยนอาชีพจากสถานะผู้เล่น (novice → archerTrial / mageTrial / นักดาบ)
 * แล้วคุมจังหวะ: ลำแสงลง → ภาพของอาชีพครบ (หรือรอนานสุด) → สว่างสุด = สลับชุดและอาวุธ → ข้อความใหญ่ → จาง
 *
 * - ไม่ต้องมีข้อความเซิร์ฟเวอร์ใหม่: ทุกเครื่องเห็นสถานะเดียวกัน คนรอบข้างจึงเห็นแสงที่ตัวเราด้วย
 * - เห็นผู้เล่นครั้งแรก (เพิ่งเข้าแมพ ต่อใหม่ หรือเพิ่งเดินเข้ามา) ไม่ขึ้นแสง: ต้องเห็นเป็น Novice ก่อนในฉากนี้
 * - ระหว่างแสงก่อนสลับ ตัวละครวาดด้วย "หน้าตาเดิม" (look ที่เก็บไว้ก่อนเปลี่ยน) จึงไม่เห็นชุดครึ่งเดียวหรือตัวว่าง
 * - คำตอบซ้ำ (repeated) และต่อใหม่ไม่ทำให้สถานะเปลี่ยนจาก Novice อีก จึงไม่เล่นซ้ำ
 */

export type JobKey = "novice" | "warrior" | "archer" | "mage";

/** อาชีพที่เห็นจากสถานะผู้เล่น (PlayerState: novice archerTrial mageTrial) */
export function jobKeyOf(p: { novice?: boolean; archerTrial?: boolean; mageTrial?: boolean }): JobKey {
  if (p.novice) return "novice";
  return p.archerTrial ? "archer" : p.mageTrial ? "mage" : "warrior";
}

/** จังหวะ (วินาที) */
export const CLASS_FX = {
  /** ลำแสงลงจากฟ้าถึงหัว (สว่างสุดเร็วสุดที่นี่) */
  peakS: 0.62,
  /** ภาพของอาชีพยังไม่ครบ: แสงค้างรอได้นานสุดเท่านี้นับจากเริ่ม แล้วสลับเลย */
  maxWaitS: 6,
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
  /** เวลาสลับชุด (สว่างสุด) · ยังไม่มี = แสงกำลังลงหรือค้างรอภาพ */
  swapAt?: number;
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

  /**
   * job = อาชีพจากสถานะตอนนี้ · look = หน้าตาจากสถานะตอนนี้ · ready = ภาพของอาชีพปลายทางครบแล้วไหม
   * onSwap = เรียกครั้งเดียวตอนสลับ (เสียง ข้อความ ตั้งชุดของตัวเรา)
   */
  observe(key: string, job: JobKey, look: L, now: number, ready: (to: JobKey) => boolean, onSwap?: (run: ClassRun<L>) => void): L {
    const prev = this.last.get(key);
    let run = this.runs.get(key);
    if (!run && prev && prev.job === "novice" && job !== "novice") {
      run = { from: prev.job, to: job, held: prev.look, startAt: now };
      this.runs.set(key, run);
    }
    // ระหว่างแสงไม่จำหน้าตาใหม่เป็น "ก่อนเปลี่ยน"
    if (!run || run.swapAt !== undefined) this.last.set(key, { job, look });
    else this.last.set(key, { job, look: run.held });
    if (!run) return look;
    if (run.swapAt === undefined) {
      const t = now - run.startAt;
      if (t >= CLASS_FX.peakS && (ready(run.to) || t >= CLASS_FX.maxWaitS)) {
        run.swapAt = now;
        this.last.set(key, { job, look });
        onSwap?.(run);
      } else return run.held;
    }
    if (now - run.swapAt > Math.max(CLASS_FX.afterS, CLASS_FX.titleS)) this.runs.delete(key);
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
