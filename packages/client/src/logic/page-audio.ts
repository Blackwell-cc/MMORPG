// (G16.51) ระบบเสียงตัวเดียวของหน้าเว็บ · เจ้าของไฟล์: แชมป์
// เดิม world.ts ปลุกเสียงครั้งเดียวจากการกดที่ลอยขึ้นมาถึง window: กดปุ่มบนหน้าเกมจึงไม่ปลุก และปลุกพลาดครั้งแรกแล้วไม่ลองอีก
// ตอนนี้ฟังตั้งแต่ขาลง (capture) ทุกการกด ปลุกซ้ำจนเสียงเดินจริง และเปลี่ยนตัวใหม่เมื่อตัวเดิมปิดหรือค้าง
// ไม่มีงานต่อเฟรม · ไม่แตะ DOM ตอนโหลดไฟล์: เทสต์ด้วย node ได้ (test/page-audio.test.ts)
import type { SoundSettings } from "./sound-settings.ts";

/** pointerdown ของนิ้วและปากกาไม่นับเป็นการอนุญาตเสียง ต้องฟังตอนปล่อยด้วย */
export const GESTURES = ["pointerdown", "pointerup", "touchend", "click", "keydown"] as const;
/** เสียงที่อยากดังตอนเสียงยังไม่เดิน ขอปลุกได้ไม่ถี่กว่านี้ (การกดของผู้เล่นไม่จำกัด) */
export const NUDGE_MS = 1000;
/** กดแล้วยังไม่เดินนานเท่านี้ หรือบอกว่าเดินแต่นาฬิกาเสียงหยุดนานเท่านี้ = สร้างใหม่ (ครั้งต่อไปรอนานขึ้นเท่าตัว) */
export const STUCK_MS = 3000;
const STUCK_MAX_MS = 60_000;
/** อยู่ในเกมแล้วเสียงยังถูกบล็อกนานเท่านี้ จึงบอกผู้เล่นหนึ่งครั้ง */
export const HINT_MS = 5000;
export const BLOCKED_TEXT = "แตะหรือคลิกหนึ่งครั้งเพื่อเปิดเสียง";

type Target = Pick<EventTarget, "addEventListener" | "removeEventListener">;
export interface PageAudioDeps {
  /** สร้างระบบเสียง · undefined = เบราว์เซอร์ไม่มี */
  create: () => AudioContext | undefined;
  now: () => number;
  hidden: () => boolean;
  later: (f: () => void, ms: number) => void;
}

const BROWSER: PageAudioDeps = {
  create: () => (typeof AudioContext === "undefined" ? undefined : new AudioContext()),
  now: () => performance.now(),
  hidden: () => typeof document !== "undefined" && document.visibilityState === "hidden",
  later: (f, ms) => void setTimeout(f, ms),
};

export class PageAudio {
  private audio: AudioContext | undefined;
  private readonly users = new Set<(audio: AudioContext) => void>();
  private listening = false;
  private nudgedAt = Number.NEGATIVE_INFINITY;
  /** การกดครั้งแรกที่เสียงยังไม่เดิน (เดินแล้ว = ล้าง) */
  private blockedAt: number | undefined;
  /** นาฬิกาเสียงที่อ่านไว้ล่าสุดตอนกด: เดินอยู่แต่เลขไม่ขยับ = อุปกรณ์เสียงค้าง */
  private clock: { at: number; time: number } | undefined;
  private stuckMs = STUCK_MS;
  private hintDone = false;

  constructor(private readonly deps: PageAudioDeps = BROWSER) {}

  get running(): boolean {
    return this.audio?.state === "running";
  }

  get state(): string {
    return this.audio?.state ?? "none";
  }

  /** เริ่มฟังการกดทั้งหน้า และสร้างระบบเสียงไว้ก่อน (การสร้างใช้ 50–200 ms จึงทำตอนโหลดเกม) · เรียกซ้ำได้ */
  start(win: Target | undefined = globalThis.window, doc: Target | undefined = globalThis.document): void {
    if (!this.listening && win) {
      this.listening = true;
      const quiet = { capture: true, passive: true };
      for (const type of GESTURES) win.addEventListener(type, () => this.wake(), quiet);
      win.addEventListener("pageshow", () => this.back());
      doc?.addEventListener("visibilitychange", () => this.back());
    }
    if (!this.audio) this.replace();
  }

  /** ผู้ใช้เสียงได้ตัวปัจจุบันทันที และได้ตัวใหม่ทุกครั้งที่เปลี่ยน · คืนฟังก์ชันเลิกฟัง */
  subscribe(use: (audio: AudioContext) => void): () => void {
    this.users.add(use);
    if (this.audio) use(this.audio);
    return () => void this.users.delete(use);
  }

  /** ผู้เล่นกดหรือแตะ: เสียงเดินอยู่ = แค่เทียบนาฬิกา · ยังไม่เดิน = ปลุกทุกครั้ง */
  wake(): void {
    const now = this.deps.now();
    const audio = this.audio;
    if (!audio || audio.state === "closed") {
      this.replace();
      this.resume();
      return;
    }
    if (audio.state === "running") {
      this.blockedAt = undefined;
      if (!this.clock) this.clock = { at: now, time: audio.currentTime };
      else if (audio.currentTime !== this.clock.time) {
        this.clock = { at: now, time: audio.currentTime };
        this.stuckMs = STUCK_MS;
      } else if (now - this.clock.at >= this.stuckMs) this.renew();
      return;
    }
    this.blockedAt ??= now;
    if (now - this.blockedAt >= this.stuckMs) this.renew();
    else this.resume();
  }

  /** ปลุกโดยไม่มีการกด (มีเสียงจะเล่น หรือกลับเข้าหน้า): บางเบราว์เซอร์ยอม ไม่ยอมก็รอการกดครั้งต่อไป */
  nudge(): void {
    if (this.running) return;
    const now = this.deps.now();
    if (now - this.nudgedAt < NUDGE_MS) return;
    this.nudgedAt = now;
    if (!this.audio || this.audio.state === "closed") this.replace();
    this.resume();
  }

  /**
   * ผู้เล่นอยู่ในเกมแล้ว: เสียงยังถูกบล็อกหลัง HINT_MS = บอกครั้งเดียวต่อการเปิดหน้า
   * ปิดเสียงเองหรือ ?mute=1 (audible เป็น false) = ไม่บอก · หน้าซ่อนอยู่ = รอจนกลับมา
   */
  watchBlocked(audible: () => boolean, show: (text: string) => void): void {
    if (this.hintDone) return;
    this.deps.later(() => {
      if (this.hintDone) return;
      if (this.running || !this.audio || !audible()) this.hintDone = true;
      else if (this.deps.hidden()) this.watchBlocked(audible, show);
      else {
        this.hintDone = true;
        show(BLOCKED_TEXT);
      }
    }, HINT_MS);
  }

  private back(): void {
    if (this.deps.hidden()) return;
    this.nudgedAt = Number.NEGATIVE_INFINITY;
    this.nudge();
  }

  private resume(): void {
    if (!this.audio || this.running) return;
    try {
      // ถูกปฏิเสธหรือค้างไม่ตอบได้ · ไม่รอผล การกดครั้งต่อไปลองใหม่เอง
      void this.audio.resume()?.catch(() => undefined);
    } catch {
      // ลองใหม่ครั้งหน้า
    }
  }

  /** ตัวเดิมค้าง: ใช้ตัวใหม่ แล้วรอนานขึ้นก่อนสร้างครั้งต่อไป (เครื่องไม่มีลำโพงต้องไม่สร้างรัว ๆ) */
  private renew(): void {
    const old = this.audio;
    if (!this.replace()) return;
    this.stuckMs = Math.min(STUCK_MAX_MS, this.stuckMs * 2);
    this.resume();
    try {
      void old?.close().catch(() => undefined);
    } catch {
      // ปิดไปแล้ว
    }
  }

  private replace(): boolean {
    let audio: AudioContext | undefined;
    try {
      audio = this.deps.create();
    } catch {
      // ไม่มีเสียงก็เล่นได้ · การกดครั้งต่อไปลองสร้างอีก
    }
    if (!audio) return false;
    const made = audio;
    this.audio = made;
    this.blockedAt = undefined;
    this.clock = undefined;
    made.addEventListener("statechange", () => {
      if (this.audio !== made) return;
      this.clock = undefined;
      // หยุดเองกลางคัน (สายเข้า เปลี่ยนหูฟัง ระบบปิดเสียง): ลองปลุกทันที ไม่ได้ก็รอการกด
      if (made.state === "running") this.blockedAt = undefined;
      else this.nudge();
    });
    for (const use of this.users) use(made);
    return true;
  }
}

/** เสียงเงียบเพราะค่าที่บันทึกไว้ (F7 หรือแถบเสียง 0) ไม่ใช่เสีย: ข้อความบอกตอนเข้าเกม · undefined = เสียงเปิดอยู่ */
export function silentByChoice(s: SoundSettings): string | undefined {
  if (!s.on) return "เสียงเกมปิดอยู่ · กด F7 เพื่อเปิด";
  if (s.master <= 0 || (s.combat <= 0 && s.steps <= 0 && s.pickup <= 0)) return "ระดับเสียงเกมเป็น 0 · ปรับได้ในหน้าตั้งค่า";
  return undefined;
}

/** ระบบเสียงเดียวของหน้านี้ */
export const PAGE_AUDIO = new PageAudio();
