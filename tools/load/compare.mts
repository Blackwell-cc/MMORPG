// (G18.23 G18.28 แชมป์ ทีม H 23 ธ.ค. 2026) วัดโหลดหลายแบบต่อกันในคำสั่งเดียว แล้วพิมพ์ตารางเทียบ
// แต่ละรอบ: เปิด load-server.mts ใหม่ (ไฟล์บันทึกทิ้งได้ใหม่ ในโฟลเดอร์ของไดรฟ์ที่เลือก · FULL เหมือนเกมจริง · --commit-timing)
// โดยเปิดหรือปิด checkpoint ในเธรดแยก (UPCLASS_CHECKPOINT_WORKER) → บอทจาก bots.mts → อ่าน /health → ปิดเซิร์ฟเวอร์ → ลบไฟล์บันทึก
//
// (G6.76 23 ธ.ค.) ตัวที่ 4 ของแผน (ไม่ใส่ = new): new = ชุดมอนทุ่งใบอ่อนปัจจุบัน · old = 32 จุดเดิม 8 วินาที (load-server --meadow-crowd off)
//   เช่น --plan 10:C:on:old,10:C:on:new --town 0 · ตารางมี tick p95 (เวลาคำนวณหนึ่งรอบของห้อง) และ KB/s ต่อบอท (ข้อมูลที่ผู้เล่นหนึ่งคนได้รับ)
//   node --import tsx tools/load/compare.mts --plan 12:C:on,30:C:on,30:C:off --dir-C <โฟลเดอร์บนไดรฟ์ C> [--dir-D <โฟลเดอร์บนไดรฟ์ D>]
//        [--minutes 1] [--warmup 15] [--tail 5] [--repeat 1] [--port 2913] [--town 0.3] [--out ผล.json] [--stop-if-online http://127.0.0.1:8097]
//
// --stop-if-online: ก่อนแต่ละรอบอ่าน /health ของเกมจริง (อ่านอย่างเดียว) มีผู้เล่นออนไลน์ = หยุดก่อนรอบถัดไป (รอบที่วัดอยู่วัดจนจบ)
// --plan: จำนวนบอท:ไดรฟ์:worker คั่นด้วยจุลภาค (worker on = ค่าตั้งต้นของเกมจริง · off = UPCLASS_CHECKPOINT_WORKER=0)
// ตัวเลขในตาราง (เฉพาะขั้นวัด ช่วงละ 5 วินาที): loop p50 = มัธยฐานของ p50 รายช่วง · p99 = มัธยฐาน/แย่สุดของ p99 รายช่วง
//   · max = สูงสุดของทุกช่วง · สะดุด = ช่วงที่ max ถึง 100 ms · ckpt เกม = checkpoint ในเธรดเกมตลอดรอบ · ckpt worker = ของเธรดแยก
// Windows จับเวลา event loop ทีละราว 15 ms: เครื่องว่าง p50 ราว 15 ms (ไม่ใช่การสะดุด)
//
// (G18.70 23 ธ.ค. แชมป์ ทีม H) ผู้เล่นหลายสิบคน: ตัวที่ 5 ของแผน = แบบ (ไม่ใส่ = meadow แบบเดิม) · ตัวที่ 6 = ส่งเฉพาะมอนใกล้ (ไม่ใส่ = off)
//   meadow = บอทในทุ่งเริ่มทุ่งใบอ่อน (แบบ G18.23 สวิตช์แมพปิด) · camp = ทุกตัวในค่ายกระโจม (110 ตัว) ไม่มีบอทเมือง
//   spread = บอท 1/8 อยู่เมือง ที่เหลือวน 7 แมพที่มีมอน · camp และ spread เปิดสวิตช์แมพชุดเดียวกับเกมออนไลน์ (tools/test-live-maps.mts)
//     บอทเลเวลเหมาะกับแมพ (load-server --bot-level auto) และเดินกระจายจากจุดเกิดก่อนล่า (bots --scatter 8)
//   on = UPCLASS_NEAR_MONSTERS=1 (G18.69 ทีม E) · โค้ดที่ยังไม่มีสวิตช์นี้ = ไม่รัน (ไม่ให้ได้ผลซ้ำกับ off โดยไม่รู้ตัว)
//   old ตัวที่ 4 = ปิดจุดเพิ่มทั้งทุ่งใบอ่อนและแมพฟาร์ม (ก่อน G6.76 และ G6.78)
//   node --import tsx tools/load/compare.mts --matrix 12,30,60 --setups camp,spread --near off,on --drive C --dir-C <โฟลเดอร์ทิ้งได้บน C>
//        [--dry] [--minutes 1] [--extend 3] [--warmup 20] [--min-free-gb 10] [--upload-mbps <อัปโหลดบ้าน>] [--stop-if-online http://127.0.0.1:8097] [--out ผล.json]
//   --dry = พิมพ์รอบ สวิตช์ คำสั่ง และเวลาที่คาด ไม่เปิดเซิร์ฟเวอร์ · --extend = รอบที่ตัวเลขครึ่งแรกกับครึ่งหลังต่างกันเกิน 20% วัดซ้ำนานขึ้นเป็นนาทีนี้
//     (ค่าตั้งต้น 3 กับ --matrix · 0 = ไม่วัดซ้ำ) · ทุกรอบเทียบเกณฑ์ LIMITS แล้วพิมพ์ตารางที่สอง 🟢 ผ่าน 🟡 ต้องดู 🔴 เกิน
//   ไดรฟ์ที่ว่างน้อยกว่า --min-free-gb ไม่รัน
// ใช้กับเครื่องตัวเองเท่านั้น: ห้ามพอร์ตเกมจริงและพอร์ตของเจ้าของ ห้ามโฟลเดอร์ของเกมจริง ลบเฉพาะไฟล์ที่สคริปต์สร้าง
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statfsSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { STALL_MS, type BotWindow, type ServerWindowLike } from "./samples.mts";
import { LIVE_MAPS, switchesFor } from "../test-live-maps.mts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1]! : fallback;
};
const root = fileURLToPath(new URL("../../", import.meta.url));
const FORBIDDEN_PORTS = [2567, 5173, 8080, 8096, 8097, 20249];
const FORBIDDEN_DIRS = ["c:/upclass-beta", "d:/upclass-wt/beta"];
const INVITE = "UPC-LOAD-TEST";

/** (G18.70) บอทในทุ่งเริ่มที่ไหน */
export type Setup = "meadow" | "camp" | "spread";
const SETUPS: readonly Setup[] = ["meadow", "camp", "spread"];

export interface PlanStep {
  bots: number;
  drive: string;
  worker: boolean;
  /** (G6.76) ชุดมอนปัจจุบัน (new) หรือจุดเดิม 8 วินาที (old) · (G18.70) old ปิดจุดเพิ่มของแมพฟาร์มด้วย */
  crowd: boolean;
  /** (G18.70) meadow แบบเดิม · camp ค่ายกระโจมทุกตัว · spread วน 7 แมพที่มีมอน */
  setup: Setup;
  /** (G18.70) UPCLASS_NEAR_MONSTERS=1 ส่งเฉพาะมอนใกล้ (G18.69 ทีม E) */
  near: boolean;
}

/** "12:C:on,30:C:off:old,60:C:on:new:camp:on" → ขั้นตอน · ผิดรูปแบบ = โยนข้อผิดพลาด */
export function parsePlan(text: string): PlanStep[] {
  return text.split(",").filter(Boolean).map((part) => {
    const [n, drive, w, c, setup, near, ...rest] = part.trim().split(":");
    const bots = Number(n);
    if (
      !Number.isInteger(bots) || bots < 1 || !drive || !/^[A-Za-z]$/.test(drive) || (w !== "on" && w !== "off") || (c !== undefined && c !== "new" && c !== "old") ||
      (setup !== undefined && !SETUPS.includes(setup as Setup)) || (near !== undefined && near !== "on" && near !== "off") || rest.length
    )
      throw new Error(`--plan ผิดรูปแบบ: ${part} (ต้องเป็น จำนวน:ไดรฟ์:on|off[:new|old[:meadow|camp|spread[:off|on]]])`);
    return { bots, drive: drive.toUpperCase(), worker: w === "on", crowd: c !== "old", setup: (setup ?? "meadow") as Setup, near: near === "on" };
  });
}

/** (G18.70) ทุกแบบ × ใกล้ปิด/เปิด × ทุกจำนวนบอท บนไดรฟ์เดียว worker เปิด ชุดมอนปัจจุบัน · รอบเล็กก่อนในแต่ละชุด */
export function matrixPlan(bots: readonly number[], drive: string, setups: readonly Setup[], nears: readonly boolean[]): PlanStep[] {
  for (const s of setups) if (!SETUPS.includes(s)) throw new Error(`--setups ไม่รู้จัก ${s}`);
  for (const n of bots) if (!Number.isInteger(n) || n < 1) throw new Error(`--matrix ผิด: ${n}`);
  if (!/^[A-Za-z]$/.test(drive)) throw new Error(`--drive ผิด: ${drive}`);
  return setups.flatMap((setup) => nears.flatMap((near) => bots.map((n) => ({ bots: n, drive: drive.toUpperCase(), worker: true, crowd: true, setup, near }))));
}

/** ชื่อรอบ: แบบเดิมไม่เปลี่ยน (C30-on, C10-on-old) · เพิ่ม -camp -spread -near */
export function planTag(step: PlanStep, rep = 1, repeat = 1): string {
  return `${step.drive}${step.bots}-${step.worker ? "on" : "off"}${step.crowd ? "" : "-old"}${step.setup === "meadow" ? "" : `-${step.setup}`}${step.near ? "-near" : ""}${repeat > 1 ? `-r${rep}` : ""}`;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const r2 = (n: number) => Math.round(n * 100) / 100;
function median(v: number[]): number {
  if (!v.length) return 0;
  const s = [...v].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}
const worst = (v: number[]) => (v.length ? Math.max(...v) : 0);

export interface MeasureRow {
  windows: number;
  stallWindows: number;
  loopP50Ms: number;
  loopP99Ms: { median: number; worst: number };
  loopMaxMs: number;
  pingP95Ms: number;
  pingMaxMs: number;
  /** (G6.76) เวลาคำนวณหนึ่งรอบของห้อง p95 รายช่วง: มัธยฐานและแย่สุด */
  tickP95Ms: { median: number; worst: number };
  /** (G6.76) ข้อมูลที่บอทหนึ่งตัวได้รับ KB/s (มัธยฐานของช่วงวัด) */
  recvKBpsPerBot: number;
  killRewards: number;
  killRewardAvgMs: number;
  gameCheckpointsMeasure: number;
  gameCheckpointMaxMs: number;
}

/** ตัวเลขของขั้นวัดจากช่วง 5 วินาทีของ bots.mts (ช่องที่ไม่มีใน ServerWindowLike: loopP50Ms) */
export function measureRow(server: readonly (ServerWindowLike & { loopP50Ms?: number })[], bots: readonly BotWindow[]): MeasureRow {
  const s = server.filter((w) => w.phase === "measure");
  const b = bots.filter((w) => w.phase === "measure" && w.pings > 0);
  const kills = s.map((w) => w.commits?.byOperation.applyKillReward).filter((k) => k !== undefined);
  const killCount = kills.reduce((a, k) => a + k!.count, 0);
  return {
    windows: s.length,
    stallWindows: s.filter((w) => w.loopMaxMs >= STALL_MS).length,
    loopP50Ms: r1(median(s.map((w) => w.loopP50Ms ?? 0))),
    loopP99Ms: { median: r1(median(s.map((w) => w.loopP99Ms))), worst: r1(worst(s.map((w) => w.loopP99Ms))) },
    loopMaxMs: r1(worst(s.map((w) => w.loopMaxMs))),
    pingP95Ms: r1(median(b.map((w) => w.pingP95Ms))),
    pingMaxMs: r1(worst(bots.filter((w) => w.phase === "measure").map((w) => w.pingMaxMs))),
    tickP95Ms: { median: r2(median(s.map((w) => w.tickP95Ms))), worst: r2(worst(s.map((w) => w.tickP95Ms))) },
    recvKBpsPerBot: r2(median(bots.filter((w) => w.phase === "measure" && w.online > 0).map((w) => w.recvKBps / w.online))),
    killRewards: killCount,
    killRewardAvgMs: killCount ? Math.round((kills.reduce((a, k) => a + k!.totalMs, 0) / killCount) * 100) / 100 : 0,
    gameCheckpointsMeasure: s.reduce((a, w) => a + (w.commits?.all.checkpoints ?? 0), 0),
    gameCheckpointMaxMs: r1(worst(s.map((w) => w.commits?.all.checkpointMaxMs ?? 0))),
  };
}

/** (G18.70) ตัวเลขของรอบหนึ่งรอบที่เทียบเกณฑ์ (ขั้นวัดเท่านั้น) */
export interface PointNumbers {
  bots: number;
  minutes: number;
  tickAvgMs: number;
  /** แย่สุดของ p95 รายช่วง 5 วินาที */
  tickP95Ms: number;
  tickMaxMs: number;
  /** เวลาคำนวณรอบของทุกห้องรวมกันต่อวินาที เป็น % ของเธรดเกม (ทุกห้องใช้เธรดเดียว) */
  threadSharePct: number;
  loopP99Ms: number;
  loopMaxMs: number;
  stallWindows: number;
  pingP95Ms: number;
  serverCpuPct: number;
  rssMB: number;
  /** heap ตอนจบขั้นวัดเทียบตอนเริ่ม (%) */
  heapGrowthPct: number;
  kbpsPerBot: number;
  kbpsTotal: number;
  botCpuPct: number;
  botLoopMaxMs: number;
  deathsPerMinPerBot: number;
}

/** จากผลของ bots.mts และแถวขั้นวัด */
export function pointNumbers(result: any, m: MeasureRow, minutes: number): PointNumbers {
  const sw = (result.windows?.server ?? []).filter((w: ServerWindowLike) => w.phase === "measure") as ServerWindowLike[];
  const bw = (result.windows?.bots ?? []).filter((w: BotWindow) => w.phase === "measure") as BotWindow[];
  const heap = result.server?.heapMB ?? {};
  return {
    bots: result.bots,
    minutes,
    tickAvgMs: result.server.tickAvgMs,
    tickP95Ms: m.tickP95Ms.worst,
    tickMaxMs: r2(worst(sw.map((w) => w.tickMaxMs))),
    threadSharePct: r1((result.server.ticksPerSec * result.server.tickAvgMs) / 10),
    loopP99Ms: m.loopP99Ms.worst,
    loopMaxMs: m.loopMaxMs,
    stallWindows: m.stallWindows,
    pingP95Ms: m.pingP95Ms,
    serverCpuPct: result.server.cpuPct,
    rssMB: result.server.rssMB.max,
    heapGrowthPct: heap.measureStart ? r1(((heap.measureEnd - heap.measureStart) / heap.measureStart) * 100) : 0,
    kbpsPerBot: m.recvKBpsPerBot,
    kbpsTotal: result.bots_side.recvKBpsTotal,
    botCpuPct: result.bots_side.botProcessCpuPct,
    botLoopMaxMs: r1(worst(bw.map((w) => w.botLoopMaxMs))),
    deathsPerMinPerBot: result.bots_side.deathsPerMinPerBot ?? 0,
  };
}

/**
 * (G18.70) เกณฑ์ต่อรอบ (เสนอ ยังไม่ล็อก) · เหตุผลเต็มอยู่ใน coord/load-test-plan-g1870.md
 * ทุกห้องใช้เธรด Node เดียวกัน รอบห้องทุก 50 ms (SERVER_TICK_MS) · Windows จับเวลา event loop หยาบราว 15 ms
 */
export const LIMITS: readonly { key: keyof PointNumbers; max: number; label: string }[] = [
  { key: "tickP95Ms", max: 16, label: "tick p95 ≤ 16 ms (หนึ่งเฟรมจอ)" },
  { key: "tickMaxMs", max: 50, label: "tick max ≤ 50 ms (หนึ่งรอบ)" },
  { key: "threadSharePct", max: 35, label: "ห้องใช้เธรด ≤ 35%" },
  { key: "loopP99Ms", max: 50, label: "loop p99 ≤ 50 ms" },
  { key: "pingP95Ms", max: 30, label: "ping p95 ≤ 30 ms" },
  { key: "serverCpuPct", max: 70, label: "CPU เซิร์ฟเวอร์ ≤ 70% ของหนึ่งคอร์" },
  { key: "rssMB", max: 400, label: "RSS ≤ 400 MB" },
  { key: "kbpsPerBot", max: 20, label: "≤ 20 KB/s ต่อผู้เล่น" },
];

/** ยังไม่รู้ความเร็วอัปโหลดบ้าน: รวมเกินค่านี้ = ต้องดู (ราว 5 Mbit/s) · รู้แล้ว (--upload-mbps) = เกินครึ่งของอัปโหลด = เกินเกณฑ์ */
export const TOTAL_KBPS_WATCH = 600;
export const uploadKBps = (mbps: number): number => r1((mbps * 1e6) / 8 / 1024);

/** ช่วงสะดุด (loop max ≥ 100 ms) ที่ยอมได้: 0 ที่ 30 คนลงไป · 60 คนขึ้นไป 1 ต่อนาทีที่วัด */
export function allowedStalls(bots: number, minutes: number): number {
  return bots >= 60 ? Math.max(1, Math.round(minutes)) : 0;
}

/** เกินเกณฑ์ = fails · ต้องดูแต่ไม่ตัดสิน (heap โตในนาทีเดียวมีผล GC ปน · บอทหนักเองทำ ping/KB/s เพี้ยน) = warns */
export function checkLimits(p: PointNumbers, uploadMbps = 0): { fails: string[]; warns: string[] } {
  const fails = LIMITS.filter((l) => (p[l.key] as number) > l.max).map((l) => `${l.label}: ${p[l.key]}`);
  const stalls = allowedStalls(p.bots, p.minutes);
  if (p.stallWindows > stalls) fails.push(`ช่วงสะดุด ≤ ${stalls}: ${p.stallWindows}`);
  const warns: string[] = [];
  if (uploadMbps > 0) {
    const cap = r1(uploadKBps(uploadMbps) / 2);
    if (p.kbpsTotal > cap) fails.push(`รวม ≤ ${cap} KB/s (ครึ่งของอัปโหลด ${uploadMbps} Mbit/s): ${p.kbpsTotal}`);
  } else if (p.kbpsTotal > TOTAL_KBPS_WATCH) warns.push(`รวม ${p.kbpsTotal} KB/s เกิน ${TOTAL_KBPS_WATCH}: เทียบกับความเร็วอัปโหลดบ้าน (--upload-mbps)`);
  if (p.heapGrowthPct > 10) warns.push(`heap โต ${p.heapGrowthPct}% ในขั้นวัด`);
  if (p.botCpuPct > 50 || p.botLoopMaxMs > 100) warns.push(`บอทหนักเอง (CPU ${p.botCpuPct}% loop ${p.botLoopMaxMs} ms): ping และ KB/s อาจเพี้ยน`);
  return { fails, warns };
}

/** (G18.70) ครึ่งแรกกับครึ่งหลังของขั้นวัดต่างกันเกิน 20% (และเกินค่าขั้นต่ำ) = ยังไม่นิ่ง ควรวัดนานขึ้น */
export function stability(server: readonly ServerWindowLike[], bots: readonly BotWindow[]): { stable: boolean; notes: string[] } {
  const s = server.filter((w) => w.phase === "measure");
  const b = bots.filter((w) => w.phase === "measure" && w.online > 0);
  if (s.length < 6) return { stable: false, notes: [`ช่วงวัด ${s.length} ช่วง น้อยกว่า 30 วินาที`] };
  const halves = <T,>(v: readonly T[]): [T[], T[]] => [v.slice(0, Math.floor(v.length / 2)), v.slice(Math.ceil(v.length / 2))];
  const notes: string[] = [];
  const cmp = (name: string, v: readonly number[], floor: number) => {
    const [a, c] = halves(v);
    const x = median(a);
    const y = median(c);
    if (Math.abs(x - y) > floor && Math.abs(x - y) > 0.2 * Math.max(x, y)) notes.push(`${name} ${r2(x)} → ${r2(y)}`);
  };
  cmp("tick p95 ms", s.map((w) => w.tickP95Ms), 0.5);
  cmp("CPU %", s.map((w) => w.cpuPct), 3);
  cmp("loop p99 ms", s.map((w) => w.loopP99Ms), 10);
  cmp("KB/s ต่อบอท", b.map((w) => w.recvKBps / w.online), 1);
  return { stable: notes.length === 0, notes };
}

function cleanEnv(worker: boolean): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith("UPCLASS_") || k === "PORT") delete env[k];
  env.UPCLASS_CHECKPOINT_WORKER = worker ? "1" : "0";
  return env;
}

/** (G18.70) camp และ spread เปิดสวิตช์แมพชุดเดียวกับเกมออนไลน์ · meadow สวิตช์ปิดแบบ G18.23 · near = UPCLASS_NEAR_MONSTERS=1 */
function stepEnv(step: PlanStep): NodeJS.ProcessEnv {
  const env = cleanEnv(step.worker);
  if (step.setup !== "meadow") Object.assign(env, switchesFor(LIVE_MAPS));
  if (step.near) env.UPCLASS_NEAR_MONSTERS = "1";
  return env;
}

/** โค้ดนี้มีสวิตช์ส่งเฉพาะมอนใกล้หรือยัง (ทีม E G18.69) */
function nearSupported(): boolean {
  const dir = path.join(root, "packages/server/src");
  return readdirSync(dir, { recursive: true, encoding: "utf8" }).some((f) => f.endsWith(".ts") && readFileSync(path.join(dir, f), "utf8").includes("UPCLASS_NEAR_MONSTERS"));
}

function freeGB(dir: string): number {
  const st = statfsSync(dir);
  return r1((st.bavail * st.bsize) / 2 ** 30);
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function health(url: string): Promise<Record<string, any> | undefined> {
  try {
    const res = await fetch(`${url}/health`, { signal: AbortSignal.timeout(3000) });
    return (await res.json()) as Record<string, any>;
  } catch {
    return undefined;
  }
}

/** เวลาที่ทุกคอร์ไม่ว่าง (%) ระหว่างสองครั้งที่อ่าน os.cpus() */
function cpuBusy(a: os.CpuInfo[], b: os.CpuInfo[]): number {
  let busy = 0;
  let all = 0;
  for (let i = 0; i < a.length; i++) {
    const t0 = a[i]!.times;
    const t1 = b[i]!.times;
    const total = t1.user + t1.nice + t1.sys + t1.irq + t1.idle - (t0.user + t0.nice + t0.sys + t0.irq + t0.idle);
    busy += total - (t1.idle - t0.idle);
    all += total;
  }
  return all ? r1((busy / all) * 100) : 0;
}

function waitExit(child: ChildProcess, ms: number): Promise<boolean> {
  if (child.exitCode !== null) return Promise.resolve(true);
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve(false), ms);
    child.once("exit", () => {
      clearTimeout(t);
      resolve(true);
    });
  });
}

function serverArgs(port: number, save: string, step: PlanStep): string[] {
  return [
    "--import", "tsx", "tools/load/load-server.mts", "--port", String(port), "--invite", INVITE, "--save", save, "--max", "0", "--commit-timing",
    "--meadow-crowd", step.crowd ? "on" : "off", "--farm-crowd", step.crowd ? "on" : "off",
    ...(step.setup === "meadow" ? [] : ["--start", step.setup, "--bot-level", "auto"]),
  ];
}

async function startServer(port: number, save: string, step: PlanStep): Promise<ChildProcess> {
  const child = spawn(process.execPath, serverArgs(port, save, step), {
    cwd: root,
    env: stepEnv(step),
    stdio: ["ignore", "pipe", "pipe"],
  });
  let err = "";
  child.stderr!.on("data", (d) => (err = (err + String(d)).slice(-2000)));
  const ready = await new Promise<boolean>((resolve) => {
    const t = setTimeout(() => resolve(false), 60_000);
    let out = "";
    child.stdout!.on("data", (d) => {
      out += String(d);
      if (out.includes('"ev":"load-server"')) {
        clearTimeout(t);
        resolve(true);
      }
    });
    child.once("exit", () => resolve(false));
  });
  if (!ready) {
    child.kill();
    throw new Error(`load-server ไม่ขึ้น: ${err.slice(-600)}`);
  }
  return child;
}

function botArgs(url: string, step: PlanStep, label: string, out: string, minutes: number): string[] {
  const town = step.setup === "camp" ? "0" : step.setup === "spread" ? opt("spread-town", "0.125") : opt("town", "0.3");
  return [
    "--import", "tsx", "tools/load/bots.mts", "--url", url, "--invite", INVITE, "--bots", String(step.bots), "--town", town,
    "--minutes", String(minutes), "--warmup", opt("warmup", step.setup === "meadow" ? "15" : "20"), "--tail", opt("tail", "5"),
    "--scatter", step.setup === "meadow" ? "0" : opt("scatter", "8"), "--label", label, "--out", out,
  ];
}

function runBots(url: string, step: PlanStep, label: string, out: string, minutes: number): Promise<{ code: number | null; tail: string }> {
  const child = spawn(process.execPath, botArgs(url, step, label, out, minutes), { cwd: root, env: stepEnv(step), stdio: ["ignore", "pipe", "pipe"] });
  let tail = "";
  const keep = (d: unknown) => (tail = (tail + String(d)).slice(-1500));
  child.stdout!.on("data", keep);
  child.stderr!.on("data", keep);
  return new Promise((resolve) => child.once("exit", (code) => resolve({ code, tail })));
}

function removeSave(file: string): string[] {
  const left: string[] = [];
  for (const f of [file, `${file}-wal`, `${file}-shm`, `${file}-journal`]) {
    if (!existsSync(f)) continue;
    rmSync(f, { force: true, maxRetries: 20, retryDelay: 250 });
    if (existsSync(f)) left.push(f);
  }
  return left;
}

/** เวลาที่คาดต่อรอบ (วินาที): เปิดเซิร์ฟเวอร์ บอทเข้าทีละ 150 ms อุ่นเครื่อง วัด หลังออก พัก */
function estimateSec(step: PlanStep, minutes: number): number {
  return Math.round(8 + step.bots * 0.15 + Number(opt("warmup", step.setup === "meadow" ? "15" : "20")) + minutes * 60 + Number(opt("tail", "5")) + 2);
}

interface PointResult {
  row: Record<string, any>;
  series?: number[][];
  stable?: { stable: boolean; notes: string[] };
}

async function runPoint(port: number, dir: string, step: PlanStep, tag: string, minutes: number): Promise<PointResult> {
  const url = `http://127.0.0.1:${port}`;
  if (await health(url)) throw new Error(`มีเซิร์ฟเวอร์อยู่ที่ ${url} แล้ว: ไม่ยิงเซิร์ฟเวอร์ที่ไม่ได้เปิดเอง`);
  const save = path.join(dir, `load-${tag}-${process.pid}.sqlite`);
  const out = path.join(dir, `load-${tag}-${process.pid}.json`);
  const cpu0 = os.cpus();
  const t0 = Date.now();
  const server = await startServer(port, save, step);
  let bots: { code: number | null; tail: string } = { code: null, tail: "" };
  let end: Record<string, any> | undefined;
  try {
    bots = await runBots(url, step, tag, out, minutes);
    end = await health(url);
  } finally {
    server.kill();
    await waitExit(server, 15_000);
  }
  const cpuPct = cpuBusy(cpu0, os.cpus());
  let result: any;
  try {
    result = JSON.parse(readFileSync(out, "utf8"));
  } catch {
    result = undefined;
  }
  const left = removeSave(save);
  rmSync(out, { force: true });
  if (!result) return { row: { tag, error: `bots.mts จบด้วย ${bots.code} ไม่มีผล: ${bots.tail.slice(-400)}` } };
  const m = measureRow(result.windows.server, result.windows.bots);
  const c = end?.commits as Record<string, any> | undefined;
  const w = c?.checkpointWorker as { runs: number; maxMs: number; fallbacks: number; busy: number; errors: number } | undefined;
  const numbers = pointNumbers(result, m, minutes);
  const stable = stability(result.windows.server, result.windows.bots);
  const row = {
    tag,
    bots: step.bots,
    drive: step.drive,
    worker: step.worker,
    meadow: step.crowd ? "new" : "old",
    setup: step.setup,
    near: step.near,
    minutes,
    seconds: Math.round((Date.now() - t0) / 1000),
    joined: result.bots_side.joined,
    joinFailed: result.bots_side.joinFailed,
    botErrors: result.bots_side.errors.length,
    msgErrors: result.server.msgErrors,
    serverCpuPct: result.server.cpuPct,
    systemCpuPct: cpuPct,
    rssMBMax: result.server.rssMB.max,
    rooms: result.rooms,
    measure: m,
    numbers,
    limits: checkLimits(numbers, Number(opt("upload-mbps", "0"))),
    stable,
    // ตลอดรอบ (เข้า อุ่นเครื่อง วัด ออก): checkpoint ในเธรดเกมจาก COMMIT ที่วัด · ของ worker จากตัวมันเอง
    gameCheckpoints: c?.all?.checkpoints ?? null,
    gameCheckpointMaxMs: c?.all ? r1(c.all.checkpointMaxMs) : null,
    workerCheckpointsDuringCommit: c?.workerCheckpointsDuringCommit ?? null,
    workerCheckpoints: w ? w.runs : null,
    workerCheckpointMaxMs: w ? r1(w.maxMs) : null,
    workerFallbacks: w ? w.fallbacks : null,
    workerBusy: w ? w.busy : null,
    workerErrors: w ? w.errors : null,
    leftFiles: left,
  };
  const series = (result.windows.server as Array<ServerWindowLike & { loopP50Ms?: number }>)
    .filter((x) => x.phase === "measure")
    .map((x) => [x.loopP50Ms ?? 0, x.loopP99Ms, x.loopMaxMs, x.commits?.all.checkpoints ?? 0, x.commits?.byOperation.applyKillReward?.count ?? 0]);
  console.log(
    `[compare ${tag}] เข้า ${row.joined}/${step.bots} · loop p50 ${m.loopP50Ms} p99 ${m.loopP99Ms.median}/${m.loopP99Ms.worst} max ${m.loopMaxMs} ms · สะดุด ${m.stallWindows}/${m.windows}` +
      ` · tick p95 ${m.tickP95Ms.median}/${m.tickP95Ms.worst} ms · ${m.recvKBpsPerBot} KB/s ต่อบอท · ckpt เกม ${row.gameCheckpoints} worker ${row.workerCheckpoints ?? "-"} · CPU เครื่อง ${cpuPct}%` +
      (stable.stable ? "" : ` · ยังไม่นิ่ง: ${stable.notes.join(", ")}`),
  );
  return { row, series, stable };
}

async function main(): Promise<void> {
  const matrix = opt("matrix", "");
  const plan = matrix
    ? matrixPlan(matrix.split(",").map(Number), opt("drive", "C"), opt("setups", "camp,spread").split(",") as Setup[], opt("near", "off,on").split(",").map((v) => {
        if (v !== "on" && v !== "off") throw new Error(`--near ต้องเป็น off,on: ${v}`);
        return v === "on";
      }))
    : parsePlan(opt("plan", "12:C:on,30:C:on,30:C:off"));
  const dry = args.includes("--dry");
  const port = Number(opt("port", "2913"));
  if (FORBIDDEN_PORTS.includes(port)) throw new Error(`พอร์ต ${port} ห้ามใช้ (เกมจริง เครื่องเจ้าของ หรือ tunnel)`);
  const repeat = Math.max(1, Number(opt("repeat", "1")));
  const minutes = Number(opt("minutes", "1"));
  const extend = Number(opt("extend", matrix ? "3" : "0"));
  const minFree = Number(opt("min-free-gb", "10"));
  const near = plan.some((p) => p.near);
  if (near && !nearSupported()) {
    const msg = "โค้ดนี้ยังไม่มีสวิตช์ UPCLASS_NEAR_MONSTERS (สาขาของทีม E ยังไม่รวม): รอบ near ไม่รัน";
    if (!dry) throw new Error(msg);
    console.log(`[dry] ⚠ ${msg}`);
  }
  const dirs = new Map<string, string>();
  for (const drive of new Set(plan.map((p) => p.drive))) {
    const dir = path.resolve(opt(`dir-${drive}`, ""));
    if (!opt(`dir-${drive}`, "")) throw new Error(`ต้องบอก --dir-${drive} (โฟลเดอร์ทิ้งได้บนไดรฟ์ ${drive})`);
    if (dir[0]!.toUpperCase() !== drive) throw new Error(`--dir-${drive} ต้องอยู่บนไดรฟ์ ${drive}: ${dir}`);
    const low = dir.replace(/\\/g, "/").toLowerCase();
    if (FORBIDDEN_DIRS.some((f) => low.startsWith(f))) throw new Error(`โฟลเดอร์ของเกมจริง ห้ามใช้: ${dir}`);
    const free = freeGB(`${drive}:/`);
    if (free < minFree) throw new Error(`ไดรฟ์ ${drive}: ว่าง ${free} GB น้อยกว่า ${minFree} GB: ไม่รัน`);
    if (dry) console.log(`[dry] ไดรฟ์ ${drive}: ว่าง ${free} GB · ไฟล์บันทึกทิ้งได้ใน ${dir} (ลบหลังแต่ละรอบ)`);
    else mkdirSync(dir, { recursive: true });
    dirs.set(drive, dir);
  }
  if (dry) {
    const url = `http://127.0.0.1:${port}`;
    let total = 0;
    const live = switchesFor(LIVE_MAPS);
    const off = Object.entries(live).filter(([, v]) => v === "0").map(([k]) => k.replace("UPCLASS_", ""));
    console.log(`[dry] สวิตช์แมพของ camp/spread: ชุดเกมออนไลน์ ${LIVE_MAPS.length} แมพ · ปิด ${off.join(" ")}`);
    for (const step of plan) {
      const tag = planTag(step);
      const sec = estimateSec(step, minutes);
      total += sec;
      const file = path.join(dirs.get(step.drive)!, `load-${tag}.sqlite`);
      console.log(`[dry] ${tag} · ~${Math.round(sec / 6) / 10} นาที · near ${step.near ? "on" : "off"}`);
      console.log(`      server: node ${serverArgs(port, file, step).join(" ")}`);
      console.log(`      bots:   node ${botArgs(url, step, tag, file.replace(/\.sqlite$/, ".json"), minutes).join(" ")}`);
    }
    console.log(`[dry] ${plan.length} รอบ · ราว ${Math.round(total / 60)} นาที (ไม่รวมรอบวัดซ้ำ ${extend > minutes ? `${extend} นาที เมื่อไม่นิ่ง` : "ปิด"})`);
    return;
  }
  let code = "unknown";
  try {
    code = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  } catch {}
  const rows: Array<Record<string, any>> = [];
  const series: Record<string, number[][]> = {};
  const watch = opt("stop-if-online", "").replace(/\/$/, "");
  let stopped = "";
  const liveCheck = async (): Promise<boolean> => {
    if (!watch) return true;
    const live = await health(watch);
    if (!live) stopped = `อ่าน ${watch}/health ไม่ได้: หยุดก่อนรอบนี้`;
    else if (Number(live.players) > 0) stopped = `เกมจริงมีผู้เล่น ${live.players} คน: หยุดก่อนรอบนี้`;
    return !stopped;
  };
  plan: for (let rep = 1; rep <= repeat; rep++) {
    for (const step of plan) {
      if (!(await liveCheck())) break plan;
      const tag = planTag(step, rep, repeat);
      let point = await runPoint(port, dirs.get(step.drive)!, step, tag, minutes);
      if (point.stable && !point.stable.stable && extend > minutes) {
        await sleep(2000);
        if (!(await liveCheck())) {
          rows.push(point.row);
          break plan;
        }
        console.log(`[compare ${tag}] ไม่นิ่งใน ${minutes} นาที: วัดซ้ำ ${extend} นาที`);
        const first = point.row;
        point = await runPoint(port, dirs.get(step.drive)!, step, `${tag}-long`, extend);
        point.row.shortRun = { tag: first.tag, stable: first.stable, numbers: first.numbers };
      }
      rows.push(point.row);
      if (point.series) series[point.row.tag] = point.series;
      if (point.row.error) console.log(`[compare ${tag}] ไม่มีผล`);
      await sleep(2000);
    }
  }
  if (stopped) console.log(`[compare] ${stopped} (วัดแล้ว ${rows.length} รอบ)`);
  console.log("\n| รอบ | บอท | ไดรฟ์ | worker | เข้า | loop p50 | p99 (มัธยฐาน/แย่สุด) | max | ช่วงสะดุด | ping p95 | tick p95 (มัธยฐาน/แย่สุด) | KB/s ต่อบอท | ckpt เกม (max ms) | ckpt worker (max ms) | CPU เครื่อง |");
  console.log("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const r of rows) {
    if (r.error) {
      console.log(`| ${r.tag} | ผิดพลาด: ${String(r.error).slice(0, 80)} |`);
      continue;
    }
    const m = r.measure as MeasureRow;
    console.log(
      `| ${r.tag} | ${r.bots} | ${r.drive}: | ${r.worker ? "เปิด" : "ปิด"} | ${r.joined}/${r.bots} | ${m.loopP50Ms} | ${m.loopP99Ms.median} / ${m.loopP99Ms.worst} | ${m.loopMaxMs} | ${m.stallWindows}/${m.windows} | ${m.pingP95Ms} | ${m.tickP95Ms.median} / ${m.tickP95Ms.worst} | ${m.recvKBpsPerBot} |` +
        ` ${r.gameCheckpoints} (${r.gameCheckpointMaxMs}) | ${r.workerCheckpoints ?? "-"} (${r.workerCheckpointMaxMs ?? "-"}) | ${r.systemCpuPct}% |`,
    );
  }
  // (G18.70) ตารางที่สอง: ตัวเลขตามเกณฑ์ LIMITS
  const up = Number(opt("upload-mbps", "0"));
  console.log(`\nเกณฑ์ (เสนอ): ${LIMITS.map((l) => l.label).join(" · ")} · ช่วงสะดุด 0 ที่ 30 คนลงไป 1 ต่อนาทีที่ 60 คน · ${up ? `รวม ≤ ${r1(uploadKBps(up) / 2)} KB/s` : `รวมเกิน ${TOTAL_KBPS_WATCH} KB/s = ต้องดู`}`);
  console.log("| รอบ | แบบ | ใกล้ | นาที | tick เฉลี่ย / p95 / max ms | ห้องใช้เธรด | loop p99 / max ms | สะดุด | ping p95 | CPU เซิร์ฟเวอร์ | RSS MB | heap | KB/s ต่อบอท / รวม | ล้มต่อนาทีต่อบอท | นิ่ง | ผล |");
  console.log("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const r of rows) {
    if (r.error) continue;
    const p = r.numbers as PointNumbers;
    const l = r.limits as { fails: string[]; warns: string[] };
    const verdict = l.fails.length ? `🔴 ${l.fails.join("; ")}` : l.warns.length ? `🟡 ${l.warns.join("; ")}` : "🟢";
    console.log(
      `| ${r.tag} | ${r.setup} | ${r.near ? "on" : "off"} | ${r.minutes} | ${p.tickAvgMs} / ${p.tickP95Ms} / ${p.tickMaxMs} | ${p.threadSharePct}% | ${p.loopP99Ms} / ${p.loopMaxMs} | ${p.stallWindows} | ${p.pingP95Ms} |` +
        ` ${p.serverCpuPct}% | ${p.rssMB} | ${p.heapGrowthPct > 0 ? "+" : ""}${p.heapGrowthPct}% | ${p.kbpsPerBot} / ${p.kbpsTotal} | ${p.deathsPerMinPerBot} | ${r.stable?.stable ? "นิ่ง" : `ไม่: ${(r.stable?.notes ?? []).join(", ")}`} | ${verdict} |`,
    );
  }
  const file = opt("out", "");
  if (file) {
    writeFileSync(
      file,
      `${JSON.stringify(
        {
          code,
          date: new Date().toISOString(),
          machine: { cpu: os.cpus()[0]?.model, cores: os.cpus().length, ramGB: r1(os.totalmem() / 2 ** 30), node: process.version },
          method:
            `per run: fresh load-server.mts (FULL, --commit-timing, --max 0, UPCLASS_CHECKPOINT_WORKER as listed) with a throwaway save in --dir-<drive>, deleted after; ` +
            `bots.mts warmup ${opt("warmup", "15/20")} s, measure ${minutes} min (rerun ${extend} min when the halves differ > 20%), tail ${opt("tail", "5")} s; ` +
            `meadow: map switches off, town ${opt("town", "0.3")}; camp/spread (G18.70): live map switches, bot level by map, scatter ${opt("scatter", "8")} s; ` +
            `camp: all bots in caravan-camp-01; spread: ${opt("spread-town", "0.125")} town, rest round-robin over 7 monster maps; near = UPCLASS_NEAR_MONSTERS=1`,
          limits: LIMITS,
          columns: { series: "[loopP50Ms, loopP99Ms, loopMaxMs, gameThreadCheckpoints, killRewardCommits] per 5 s measure window" },
          stopped: stopped || null,
          rows,
          series,
        },
        null,
        1,
      )}\n`,
    );
    console.log(`\n[compare] ผลเต็ม → ${file}`);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((e) => {
    console.error(String((e as Error)?.stack ?? e));
    process.exit(1);
  });
}
