// (G18.23 แชมป์ ทีม F 18 ธ.ค. 2026) ค่าทดสอบโหลดเป็นช่วงละ 5 วินาที แทนค่าแย่สุดค่าเดียว
// แยกช่วง: ก่อนเริ่ม (idle) · บอทกำลังเข้า (join) · อุ่นเครื่อง (warmup) · วัด (measure) · บอทออก (leave)
// ส่วนนี้ไม่ต่อเซิร์ฟเวอร์ (bots.mts เรียกใช้) จึงเทสต์ได้: packages/server/test/beta/load-samples.test.ts

export type Phase = "idle" | "join" | "warmup" | "measure" | "leave";
export const PHASES: readonly Phase[] = ["idle", "join", "warmup", "measure", "leave"];

/** ช่วงไหนที่ event loop หน่วงสูงสุดถึงค่านี้ หรือ ping ถึงค่านี้ นับว่า "สะดุด" (เครื่องว่างหน่วยราว 10–16 ms) */
export const STALL_MS = 100;
export const WINDOW_MS = 5000;

/** เวลาจริง (Date.now) ที่การทดสอบเข้าแต่ละขั้น · ยังไม่ถึง = undefined */
export interface Marks {
  joinStart?: number;
  /** บอทตัวสุดท้ายเข้าเสร็จหรือเข้าไม่ได้แล้ว */
  joinEnd?: number;
  measureStart?: number;
  leaveStart?: number;
}

/** ช่วง (from, to] อยู่ขั้นไหน: แตะช่วงบอทเข้าหรือออกแม้นิดเดียวก็นับเป็นช่วงนั้น ที่เหลือดูจุดกึ่งกลาง */
export function phaseOf(from: number, to: number, m: Marks): Phase {
  if (m.leaveStart !== undefined && to > m.leaveStart) return "leave";
  if (m.joinStart !== undefined && to > m.joinStart && (m.joinEnd === undefined || from < m.joinEnd)) return "join";
  const mid = (from + to) / 2;
  if (m.joinStart === undefined || mid < m.joinStart) return "idle";
  if (m.measureStart === undefined || mid < m.measureStart) return "warmup";
  return "measure";
}

/** เก็บตัวเลขชุดหนึ่งแล้วสรุป p50 p95 สูงสุด (นับตำแหน่งแบบ nearest-rank) */
export class Spread {
  private values: number[] = [];
  add(v: number): void {
    if (Number.isFinite(v)) this.values.push(v);
  }
  get count(): number {
    return this.values.length;
  }
  stats(): { n: number; p50: number; p95: number; max: number } {
    const v = [...this.values].sort((a, b) => a - b);
    if (!v.length) return { n: 0, p50: 0, p95: 0, max: 0 };
    return { n: v.length, p50: pick(v, 0.5), p95: pick(v, 0.95), max: v[v.length - 1]! };
  }
  clear(): void {
    this.values = [];
  }
}

function pick(sorted: number[], q: number): number {
  return sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(sorted.length * q) - 1))]!;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;

/** ตัวนับสะสมฝั่งบอท (bots.mts ถือไว้) */
export interface BotCounters {
  sent: number;
  attacks: number;
  recvBytes: number;
  patches: number;
  errors: number;
}

export interface BotWindow {
  end: number;
  sec: number;
  phase?: Phase;
  /** บอทที่อยู่ในห้องตอนจบช่วง */
  online: number;
  sentPerSec: number;
  attacksPerSec: number;
  recvKBps: number;
  patchesPerSec: number;
  /** ping ที่ได้คำตอบในช่วงนี้ (ทุกบอทรวมกัน) */
  pings: number;
  pingP50Ms: number;
  pingP95Ms: number;
  pingMaxMs: number;
  /** ping ที่นานถึง STALL_MS */
  slowPings: number;
  /** event loop ของโปรเซสบอทเอง: สูงแปลว่า ping ช้าอาจเป็นที่ฝั่งบอท ไม่ใช่เซิร์ฟเวอร์ */
  botLoopMaxMs: number;
  errors: number;
}

/** ตัดค่าฝั่งบอทเป็นช่วง: เรียก ping() ทุกครั้งที่ได้คำตอบ ping แล้ว cut() ทุก 5 วินาที */
export class BotWindows {
  readonly list: BotWindow[] = [];
  private readonly pingSpread = new Spread();
  private slow = 0;
  private from: number;
  private last: BotCounters;

  constructor(now: number, counters: BotCounters) {
    this.from = now;
    this.last = { ...counters };
  }

  ping(ms: number): void {
    this.pingSpread.add(ms);
    if (ms >= STALL_MS) this.slow++;
  }

  cut(now: number, counters: BotCounters, online: number, botLoopMaxMs: number): BotWindow {
    const sec = Math.max(0.001, (now - this.from) / 1000);
    const d = (k: keyof BotCounters) => counters[k] - this.last[k];
    const p = this.pingSpread.stats();
    const w: BotWindow = {
      end: now,
      sec: r2(sec),
      online,
      sentPerSec: r1(d("sent") / sec),
      attacksPerSec: r1(d("attacks") / sec),
      recvKBps: r1(d("recvBytes") / 1024 / sec),
      patchesPerSec: r1(d("patches") / sec),
      pings: p.n,
      pingP50Ms: r1(p.p50),
      pingP95Ms: r1(p.p95),
      pingMaxMs: r1(p.max),
      slowPings: this.slow,
      botLoopMaxMs: r1(botLoopMaxMs),
      errors: d("errors"),
    };
    this.list.push(w);
    this.from = now;
    this.last = { ...counters };
    this.pingSpread.clear();
    this.slow = 0;
    return w;
  }
}

/** ช่วงจากเซิร์ฟเวอร์ (/health?windows=) เฉพาะช่องที่ใช้สรุป · ช่องอื่นเก็บไว้ตามที่ได้ */
export interface ServerWindowLike {
  end: number;
  sec: number;
  joins: number;
  leaves: number;
  loopP99Ms: number;
  loopMaxMs: number;
  tickP95Ms: number;
  tickMaxMs: number;
  cpuPct: number;
  phase?: Phase;
}

/** ต่อช่วงใหม่ท้ายรายการ ข้ามที่มีแล้ว (end ไม่เกินช่วงล่าสุด) · คืนเวลาจบของช่วงล่าสุดไว้ถามรอบถัดไป */
export function appendWindows<T extends { end: number }>(list: T[], incoming: readonly T[]): number {
  let last = list.length ? list[list.length - 1]!.end : -Infinity;
  for (const w of [...incoming].sort((a, b) => a.end - b.end)) {
    if (w.end <= last) continue;
    list.push(w);
    last = w.end;
  }
  return list.length ? list[list.length - 1]!.end : 0;
}

/** ใส่ขั้นให้ทุกช่วงตามเวลา (ช่วงครอบ end - sec ถึง end) */
export function tagPhases<T extends { end: number; sec: number; phase?: Phase }>(list: T[], m: Marks): T[] {
  for (const w of list) w.phase = phaseOf(w.end - w.sec * 1000, w.end, m);
  return list;
}

function median(v: number[]): number {
  if (!v.length) return 0;
  const s = [...v].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid]! : (s[mid - 1]! + s[mid]!) / 2;
}
const worst = (v: number[]) => (v.length ? Math.max(...v) : 0);

export interface PhaseSummary {
  serverWindows: number;
  /** ช่วงที่ event loop หน่วงสูงสุดถึง STALL_MS */
  stallWindows: number;
  joins: number;
  leaves: number;
  loopP99Ms: { median: number; worst: number };
  loopMaxMs: { median: number; worst: number };
  tickP95MsWorst: number;
  tickMaxMs: number;
  cpuPctAvg: number;
  botWindows: number;
  pingP95Ms: { median: number; worst: number };
  pingMaxMs: number;
  slowPings: number;
  pings: number;
  botLoopMaxMs: number;
}

/** สรุปแยกตามขั้น (ขั้นที่ไม่มีช่วงเลยไม่ใส่) · ต้อง tagPhases ก่อน */
export function summarizePhases(server: readonly ServerWindowLike[], bots: readonly BotWindow[]): Partial<Record<Phase, PhaseSummary>> {
  const out: Partial<Record<Phase, PhaseSummary>> = {};
  for (const phase of PHASES) {
    const s = server.filter((w) => w.phase === phase);
    const b = bots.filter((w) => w.phase === phase);
    if (!s.length && !b.length) continue;
    const pinged = b.filter((w) => w.pings > 0);
    out[phase] = {
      serverWindows: s.length,
      stallWindows: s.filter((w) => w.loopMaxMs >= STALL_MS).length,
      joins: s.reduce((a, w) => a + w.joins, 0),
      leaves: s.reduce((a, w) => a + w.leaves, 0),
      loopP99Ms: { median: r1(median(s.map((w) => w.loopP99Ms))), worst: r1(worst(s.map((w) => w.loopP99Ms))) },
      loopMaxMs: { median: r1(median(s.map((w) => w.loopMaxMs))), worst: r1(worst(s.map((w) => w.loopMaxMs))) },
      tickP95MsWorst: r2(worst(s.map((w) => w.tickP95Ms))),
      tickMaxMs: r2(worst(s.map((w) => w.tickMaxMs))),
      cpuPctAvg: r1(s.length ? s.reduce((a, w) => a + w.cpuPct, 0) / s.length : 0),
      botWindows: b.length,
      pingP95Ms: { median: r1(median(pinged.map((w) => w.pingP95Ms))), worst: r1(worst(pinged.map((w) => w.pingP95Ms))) },
      pingMaxMs: r1(worst(b.map((w) => w.pingMaxMs))),
      slowPings: b.reduce((a, w) => a + w.slowPings, 0),
      pings: b.reduce((a, w) => a + w.pings, 0),
      botLoopMaxMs: r1(worst(b.map((w) => w.botLoopMaxMs))),
    };
  }
  return out;
}
