// (G18.99 แชมป์ ทีม H 31 ธ.ค. 2026) ตัววัดจังหวะสะดุดในโปรเซสเซิร์ฟเวอร์ทดสอบ · โหลดด้วย --import ก่อน load-server.mts (spikes.mts ทำให้)
// จับเวลาคำสั่ง SQLite ทุกคำสั่งบนเธรดเกม การเก็บกวาดหน่วยความจำ และ (ถ้าสั่ง) ถ่ายโปรไฟล์ CPU ไว้หาช่วงที่ลูปค้าง
// ใช้กับเซิร์ฟเวอร์ทดสอบในเครื่องเท่านั้น เกมจริงไม่โหลดไฟล์นี้ · คุยกับ spikes.mts ผ่าน IPC: start แล้ว stop
import { Session } from "node:inspector";
import { PerformanceObserver, constants, performance } from "node:perf_hooks";
import { DatabaseSync, StatementSync } from "node:sqlite";

export type Span = { at: number; ms: number; what: string; stack?: string };
type Agg = { n: number; total: number; max: number };

const SLOW_SQL_MS = 3;
const KEEP = 4000;
let on = false;
let slow: Span[] = [];
let traces: Error[] = [];
let gc: Span[] = [];
let sql = new Map<string, Agg>();
const text = new WeakMap<object, string>();
/** ตารางที่รายการนี้เขียน: ใช้ตั้งชื่อ COMMIT */
let wrote: string[] = [];

const short = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 110);
const table = (s: string) => /^\s*(?:INSERT(?:\s+OR\s+\w+)?\s+INTO|UPDATE|DELETE\s+FROM)\s+"?(\w+)/i.exec(s)?.[1];
function note(what: string, at: number): void {
  const ms = performance.now() - at;
  const a = sql.get(what) ?? { n: 0, total: 0, max: 0 };
  a.n++;
  a.total += ms;
  if (ms > a.max) a.max = ms;
  sql.set(what, a);
  if (ms < SLOW_SQL_MS || slow.length >= KEEP) return;
  slow.push({ at, ms, what });
  traces.push(new Error());
}
/** อ่าน .stack ตอนจบเท่านั้น: การแปลง source map ครั้งแรกใช้สิบกว่ามิลลิวินาที จะกลายเป็นช่วงสะดุดของตัววัดเอง */
const stackOf = (e: Error) => (e.stack ?? "").split("\n").filter((l) => /packages[\\/]server/.test(l)).slice(0, 7)
  .map((l) => l.trim().replace(/^at (?:async )?/, "").replace(/\(?(?:file:\/\/\/)?\S*packages[\\/]server[\\/]src[\\/]/, "(")).join(" < ");

const prepare = DatabaseSync.prototype.prepare;
DatabaseSync.prototype.prepare = function (this: DatabaseSync, s: string, ...rest: never[]) {
  const t = performance.now();
  const st = prepare.call(this, s, ...rest);
  text.set(st, s);
  if (on) note("PREPARE " + short(s), t);
  return st;
} as typeof prepare;
const exec = DatabaseSync.prototype.exec;
DatabaseSync.prototype.exec = function (this: DatabaseSync, s: string) {
  if (!on) return exec.call(this, s);
  if (/^BEGIN/i.test(s)) wrote = [];
  const what = /^COMMIT/i.test(s) ? `COMMIT (${[...new Set(wrote)].join(" ") || "ไม่เขียน"})` : short(s);
  const t = performance.now();
  try {
    return exec.call(this, s);
  } finally {
    note(what, t);
  }
};
for (const name of ["run", "get", "all"] as const) {
  const real = StatementSync.prototype[name] as (...a: unknown[]) => unknown;
  (StatementSync.prototype as unknown as Record<string, unknown>)[name] = function (this: StatementSync, ...a: unknown[]) {
    if (!on) return real.apply(this, a);
    const s = text.get(this) ?? "?";
    const w = table(s);
    if (w) wrote.push(w);
    const t = performance.now();
    try {
      return real.apply(this, a);
    } finally {
      note(short(s), t);
    }
  };
}

const KINDS: Record<number, string> = {
  [constants.NODE_PERFORMANCE_GC_MAJOR]: "major",
  [constants.NODE_PERFORMANCE_GC_MINOR]: "minor",
  [constants.NODE_PERFORMANCE_GC_INCREMENTAL]: "incremental",
  [constants.NODE_PERFORMANCE_GC_WEAKCB]: "weakcb",
};
const watcher = new PerformanceObserver((list) => {
  if (!on) return;
  for (const e of list.getEntries()) gc.push({ at: e.startTime, ms: e.duration, what: KINDS[(e as unknown as { detail: { kind: number } }).detail.kind] ?? "?" });
});
watcher.observe({ entryTypes: ["gc"] });

type Node = { id: number; callFrame: { functionName: string; url: string; lineNumber: number }; children?: number[] };
type Profile = { nodes: Node[]; startTime: number; endTime: number; samples: number[]; timeDeltas: number[] };
const session = new Session();
const post = <T,>(m: string, p?: object) => new Promise<T>((ok, no) => session.post(m, p as never, (e: Error | null, r: unknown) => (e ? no(e) : ok(r as T))));
let profiling = false;
let mark = 0;
/** ช่วงทำงานยาวที่รู้เวลาแน่: ใช้จูนนาฬิกาของโปรไฟล์กับ performance.now */
function spikeProbeCalibrate(): void {
  const until = performance.now() + 40;
  while (performance.now() < until);
}

const where = (n: Node) => `${n.callFrame.functionName || "(anonymous)"}${n.callFrame.url ? " " + n.callFrame.url.replace(/^.*?(packages|node_modules|tools)\//, "$1/") + ":" + (n.callFrame.lineNumber + 1) : ""}`;
/** ช่วงที่ลูปไม่ว่างติดกันตั้งแต่ minMs พร้อมฟังก์ชันที่กินเวลา (ตัวเอง และรวมลูกเฉพาะโค้ดเซิร์ฟเวอร์) */
function stalls(p: Profile, minMs: number): { at: number; ms: number; self: string[]; server: string[] }[] {
  const byId = new Map(p.nodes.map((n) => [n.id, n]));
  const parent = new Map<number, number>();
  for (const n of p.nodes) for (const c of n.children ?? []) parent.set(c, n.id);
  const idle = new Set(p.nodes.filter((n) => n.callFrame.functionName === "(idle)").map((n) => n.id));
  const calib = new Set(p.nodes.filter((n) => n.callFrame.functionName === "spikeProbeCalibrate").map((n) => n.id));
  let t = p.startTime;
  let shift: number | undefined;
  const times = p.samples.map((_, i) => (t += p.timeDeltas[i]!) / 1000);
  for (let i = 0; i < times.length && shift === undefined; i++) if (calib.has(p.samples[i]!)) shift = mark - times[i]!;
  const out: { at: number; ms: number; self: string[]; server: string[] }[] = [];
  const close = (from: number, to: number) => {
    const ms = times[to]! - times[from]!;
    if (ms < minMs) return;
    const self = new Map<string, number>();
    const server = new Map<string, number>();
    for (let i = from; i < to; i++) {
      const d = times[i + 1]! - times[i]!;
      const n = byId.get(p.samples[i]!)!;
      if (calib.has(n.id)) return;
      self.set(where(n), (self.get(where(n)) ?? 0) + d);
      const seen = new Set<string>();
      for (let id: number | undefined = n.id; id !== undefined; id = parent.get(id)) {
        const w = where(byId.get(id)!);
        if (!/ (packages|tools)\//.test(w) || seen.has(w)) continue;
        seen.add(w);
        server.set(w, (server.get(w) ?? 0) + d);
      }
    }
    const top = (m: Map<string, number>, k: number) => [...m].sort((a, b) => b[1] - a[1]).slice(0, k).map(([w, x]) => `${x.toFixed(1)} ${w}`);
    out.push({ at: times[from]! + (shift ?? 0), ms, self: top(self, 6), server: top(server, 14) });
  };
  let from = -1;
  for (let i = 0; i < p.samples.length; i++) {
    if (idle.has(p.samples[i]!)) {
      if (from >= 0) close(from, i);
      from = -1;
    } else if (from < 0) from = i;
  }
  return out;
}

process.on("message", async (m: { type?: string; profile?: boolean; minMs?: number }) => {
  if (m?.type === "start") {
    slow = [];
    traces = [];
    gc = [];
    sql = new Map();
    if (m.profile) {
      session.connect();
      await post("Profiler.enable");
      await post("Profiler.setSamplingInterval", { interval: 1000 });
      await post("Profiler.start");
      profiling = true;
      mark = performance.now();
      spikeProbeCalibrate();
    }
    on = true;
    process.send?.({ type: "started", at: performance.now() });
  } else if (m?.type === "stop") {
    on = false;
    const to = performance.now();
    const blocks = profiling ? stalls((await post<{ profile: Profile }>("Profiler.stop")).profile, m.minMs ?? 15) : [];
    profiling = false;
    slow.forEach((s, i) => (s.stack = stackOf(traces[i]!)));
    process.send?.({ type: "result", to, slow, gc, sql: [...sql].map(([what, a]) => ({ what, ...a })), blocks, heap: process.memoryUsage() });
  }
});
process.channel?.unref();
