// (G18.12 แชมป์ · 25 ธ.ค. 2026) งานที่ผู้เล่นจ่ายแค่ครั้งแรก ทำใต้จอโหลดแทน
// เจ้าของขอให้เกมลื่นที่สุด: ภาพที่วาดครั้งแรกของหน้า (สกิลครั้งแรก ภาพโดน สตัน ตาย เลขดาเมจ เลเวลอัป แสงของตก)
// ทำให้การ์ดจอสร้างงานวาดใหม่และส่งภาพขึ้นการ์ดจอ เฟรมนั้นค้าง 150–250 ms ครั้งที่สองปกติ
// ที่นี่: คิวงานเตรียม (ไม่แตะ DOM เทสต์ได้) · ตัวงานจริงอยู่ที่ art/first-use-warm.ts
//   - งานละชิ้นเล็ก ทำไม่เกิน WARM_FRAME_JOBS ชิ้นและ WARM_FRAME_MS ต่อเฟรม แถบโหลดยังขยับ
//   - งานที่ของยังไม่พร้อม (ภาพมอนยังไม่มา) ไม่นับและไม่รอ: จอโหลดไม่ช้าลงเพราะงานนี้ ไว้ทำใต้จอโหลดครั้งหน้า
//   - งานพังนับว่าจบ (ไม่ค้างคิว) · ชื่องานซ้ำไม่เพิ่ม (ทำครั้งเดียวต่อหน้าเว็บ)
// จอโหลดนับความคืบหน้าเป็นอีกกลุ่มของ restShare() (logic/entry-rest.ts) จึงอยู่ใต้เพดาน 20 วินาทีเดิม
// ไม่ import จาก @upclass/shared: ใช้ในจอโหลดแรก
import type { RestItems } from "./entry-rest.ts";

/** เวลาบนเธรดหลักต่อเฟรมที่งานเตรียมใช้ได้ (หยุดเมื่อเกิน แม้ยังไม่ครบจำนวน) */
export const WARM_FRAME_MS = 4;
/** งานต่อเฟรมสูงสุด: งานวาดแบบใหม่ทำให้การ์ดจอช้าเป็นช่วง ทีละชิ้นจะได้ไม่กองเป็นเฟรมยาว */
export const WARM_FRAME_JOBS = 1;

export interface WarmJob<T> {
  /** ชื่อไม่ซ้ำ เช่น "skill:rig-bash" "mob:youngleaf.sprout:stun" */
  key: string;
  /** ของที่งานต้องใช้พร้อมแล้วหรือยัง · ไม่มี = พร้อมเสมอ */
  ready?: () => boolean;
  /**
   * (G18.80 รอบ 3) แบบรอบวาด: งานที่ทำในเฟรมเดียวกันต้องเป็นแบบเดียวกัน (ไม่ใส่ = "normal")
   * "plain" ล้างแคนวาสก่อน (รอบวาดแรก) ถ้ามีงานแบบอื่นก่อนหน้าในเฟรม การล้างจะทิ้งงานนั้นไป · "alone" = เฟรมละชิ้นเสมอ
   */
  pass?: "plain" | "normal" | "alone";
  /** (G18.80 รอบ 4) คู่ :plain ยังใช้ filter สีล้วน (brightness invert grayscale …: ไม่ตัดรอบวาด) · ปิดเฉพาะ blur/เงา */
  colorFilters?: boolean;
  run: (stage: T) => void;
}

export interface WarmStat {
  /** งานที่ทำแล้ว (รวมที่พัง) */
  done: number;
  errors: number;
  /** เวลาบนเธรดหลักรวมและชิ้นที่นานสุด (ms) */
  mainMs: number;
  worstMs: number;
  worstKey: string;
  /** ชื่องานที่พัง (ไว้ดูตอนพัฒนา) */
  failed: string[];
}

interface Row<T> {
  job: WarmJob<T>;
  done: boolean;
}

export class WarmQueue<T> {
  private readonly rows: Row<T>[] = [];
  private readonly keys = new Set<string>();
  readonly stat: WarmStat = { done: 0, errors: 0, mainMs: 0, worstMs: 0, worstKey: "", failed: [] };
  /** (G18.80 รอบ 3) งานที่ทำตามลำดับ: ชื่อ เวลาบนเธรดหลัก (ms) · frameMs = เฟรมถัดไปยาวเท่าไร (การ์ดจอสร้างงานวาดใหม่ = ยาว) ตัวขับใส่ให้ */
  readonly runs: { key: string; ms: number; frameMs?: number }[] = [];

  /** เพิ่มงาน (ชื่อที่เคยเพิ่มแล้วข้าม) · คืนจำนวนที่เพิ่มจริง */
  add(jobs: Iterable<WarmJob<T>>): number {
    let added = 0;
    for (const job of jobs) {
      if (this.keys.has(job.key)) continue;
      this.keys.add(job.key);
      this.rows.push({ job, done: false });
      added++;
    }
    return added;
  }

  has(key: string): boolean {
    return this.keys.has(key);
  }

  /** (G5.91) งานชื่อนี้ทำแล้ว (รวมที่พัง) */
  isDone(key: string): boolean {
    return this.rows.some((r) => r.done && r.job.key === key);
  }

  /** (G5.91) มีงานที่พร้อมทำในกลุ่มที่เลือกไหม */
  hasReady(pick: (key: string) => boolean): boolean {
    return this.rows.some((r) => !r.done && pick(r.job.key) && this.isReady(r));
  }

  /** งานที่ยังไม่ได้ทำ (รวมที่ของยังไม่พร้อม) */
  pending(): number {
    return this.rows.length - this.stat.done;
  }

  /**
   * ความคืบหน้าให้จอโหลด: งานที่ทำแล้ว + งานที่พร้อมรอทำ
   * งานที่ของยังไม่พร้อมไม่นับ: จอโหลดไม่รอภาพที่ยังไม่มีใครใช้ (ทำใต้จอโหลดครั้งหน้า)
   */
  items(): RestItems {
    let total = 0;
    for (const row of this.rows) if (row.done || this.isReady(row)) total++;
    return { done: this.stat.done, total };
  }

  /**
   * (G18.80 รอบ 3) ชิ้นที่สองขึ้นไปในเฟรมต้องเป็นแบบรอบวาดเดียวกับชิ้นแรก (ข้ามชิ้นอื่นไว้เฟรมหน้า ลำดับเดิม)
   * ทำงานที่พร้อมตามลำดับ ไม่เกิน maxJobs ชิ้นและไม่เกิน budgetMs (ทำอย่างน้อย 1 ชิ้นถ้ามีที่พร้อม)
   * clock = เวลา ms (performance.now) · คืนจำนวนชิ้นที่ทำ
   * (G5.91) pick = ทำเฉพาะงานที่เลือก (เตรียมหลังจอเปิด: quiet-warm.ts) · ไม่ใส่ = ทุกงาน
   */
  step(stage: T, clock: () => number, budgetMs = WARM_FRAME_MS, maxJobs = WARM_FRAME_JOBS, pick?: (key: string) => boolean): number {
    const t0 = clock();
    let ran = 0;
    let pass: string | undefined;
    for (const row of this.rows) {
      if (ran >= maxJobs || (ran > 0 && clock() - t0 >= budgetMs)) break;
      if (row.done || (pick && !pick(row.job.key)) || (ran > 0 && (pass === "alone" || (row.job.pass ?? "normal") !== pass)) || !this.isReady(row)) continue;
      pass = row.job.pass ?? "normal";
      const s0 = clock();
      try {
        row.job.run(stage);
      } catch {
        this.fail(row.job.key);
      }
      const ms = clock() - s0;
      if (this.runs.length < 600) this.runs.push({ key: row.job.key, ms: Math.round(ms * 10) / 10 });
      row.done = true;
      this.stat.done++;
      this.stat.mainMs = Math.round((this.stat.mainMs + ms) * 10) / 10;
      if (ms > this.stat.worstMs) {
        this.stat.worstMs = Math.round(ms * 10) / 10;
        this.stat.worstKey = row.job.key;
      }
      ran++;
    }
    return ran;
  }

  private isReady(row: Row<T>): boolean {
    if (row.done) return false;
    try {
      return row.job.ready?.() ?? true;
    } catch {
      // ตัวตรวจพังเอง: นับว่าจบ ไม่ค้างจอโหลด
      row.done = true;
      this.stat.done++;
      this.fail(row.job.key);
      return false;
    }
  }

  private fail(key: string): void {
    this.stat.errors++;
    if (this.stat.failed.length < 12) this.stat.failed.push(key);
  }
}

/** อาชีพที่มีชุดเตรียมภาพสกิล (ตามรหัส jobId ของ growth) · อาชีพอื่น/ไม่รู้ = ไม่มีงานสกิล */
export type WarmClass = "novice" | "warrior" | "archer" | "mage" | "assassin" | "cleric" | "soul-binder";
export function warmClassOf(jobId: string | undefined): WarmClass | undefined {
  // hunter-trainee (TRAINEE_JOB_ID) = อาชีพเริ่มเดิมก่อนมี Novice ใช้ท่าและสกิล Warrior ทั้งชุด
  if (jobId === "hunter-trainee") return "warrior";
  return jobId === "novice" || jobId === "warrior" || jobId === "archer" || jobId === "mage" || jobId === "assassin" || jobId === "cleric" ? jobId : undefined;
}

/** ชนิดมอนที่ต้องเตรียม: ไม่ซ้ำ เรียงตามที่เจอก่อน ตัดค่าว่าง */
export function warmMonsterTypes(typeIds: Iterable<string | undefined>): string[] {
  const out: string[] = [];
  for (const id of typeIds) if (id && !out.includes(id)) out.push(id);
  return out;
}

/** ?firstwarm=0 = ไม่เตรียม (ไว้วัดเทียบ) */
export function firstWarmOff(search: string): boolean {
  return new URLSearchParams(search).get("firstwarm") === "0";
}

/**
 * (G18.80) วิธีวาดงานเตรียมแต่ละชิ้น (ไว้วัดเวลาจอโหลดเทียบกันในโค้ดชุดเดียว)
 * - pairs (ค่าเริ่ม): สองเฟรมต่องาน (งานเดิม แล้วคู่ :plain) แบบ 08c85015 · ครบที่สุด
 * - joined (?firstwarm=joined): เฟรมเดียวต่องาน วาดแบบรอบวาดแรก ตัดรอบวาด แล้ววาดแบบเดิม · จอโหลดสั้นกว่าราว 0.5 วินาที
 *   แต่ (วัด 25 ธ.ค.) Archer ขาด 18 แบบที่การ์ดจอใช้ในเกม: Chrome เลือก MSAA ต่อรอบวาดตามของในรอบนั้น
 *   เฟรมที่ตัดรอบด้วยจุด blur จึงได้แบบไม่มี MSAA (D16 x1) แทนแบบ x4 ที่เกมใช้
 * - single (?firstwarm=single): แบบเดิมก่อน G18.80 (งานเดิมอย่างเดียว)
 */
/** (G18.80 รอบ 3) ?warmjobs=2 = งานต่อเฟรมสูงสุด 2 (1–3 · อื่น = ค่าเริ่ม WARM_FRAME_JOBS) */
export function warmFrameJobs(search: string): number {
  const n = Number(new URLSearchParams(search).get("warmjobs"));
  return Number.isInteger(n) && n >= 1 && n <= 3 ? n : WARM_FRAME_JOBS;
}
export type WarmMode = "joined" | "pairs" | "single";
export function firstWarmMode(search: string): WarmMode {
  const v = new URLSearchParams(search).get("firstwarm");
  return v === "joined" || v === "single" ? v : "pairs";
}
