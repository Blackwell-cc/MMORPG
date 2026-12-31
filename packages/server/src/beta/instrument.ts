// (G17.2 G17.9 แชมป์ ทีม F 16 ธ.ค. 2026) ห่อคลาสห้องตอนเปิดจริง ไม่แก้ไฟล์ห้องของทีม ก
// - ตรวจรหัสเชิญและจำนวนผู้เล่นสูงสุดก่อน onAuth ของห้อง
// - จับเวลาแต่ละรอบ setFixedTimestep นับข้อความเข้า และบันทึก เข้า ออก หลุด ต่อใหม่ ผิดพลาด
// ห่อเฉพาะเมธอดที่ห้องมีจริง (onDrop ที่ไม่มีแล้วเพิ่มเข้าไปจะเปลี่ยนพฤติกรรมของ Colyseus)
// โหมดพัฒนาและเทสต์ไม่ห่อ (createServer ไม่ได้รับ wrapRoom) จึงเหมือนเดิมทุกอย่าง
import { monitorEventLoopDelay, performance } from "node:perf_hooks";
import { ServerError, type Client, type Room } from "colyseus";
import { JOIN_REDIRECT_CODE } from "@upclass/shared";
import { INVITE_REJECT_CODE, SERVER_FULL_CODE, SERVER_FULL_TEXT } from "@upclass/shared/beta.ts";
import { MAP_ROOMS } from "@upclass/shared/data/world.ts";
import { seatPlayerId } from "../auth/seat-gate.ts";
import { getPresence } from "../world/presence.ts";
import { getTransferDesk } from "../world/transfer-desk.ts";
import { inviteGate } from "./invite.ts";
import { attachClientErrors, type ErrorHostRoom } from "./client-errors.ts";
import { attachLastVisit, cutOf, deviceOf } from "./connections.ts";
import { betaLog, maskIp } from "./log.ts";
import { updateNotice } from "./update-notice.ts";
import { activeCommitTiming, type CommitOpStats, type CommitTimingSnapshot } from "../persistence/commit-timing.ts";

// ---------- สถิติรวมของโปรเซส (อ่านที่ /health) ----------

/** เวลาต่อรอบล่าสุดที่เก็บไว้คำนวณ p95 (ทุกห้องรวมกัน) */
const TICK_RING = 2400;
const ticks = new Float64Array(TICK_RING);
let tickWrite = 0;
let tickFilled = 0;

const totals = { ticks: 0, tickMs: 0, messages: 0, messageMs: 0, messageErrors: 0, joins: 0, leaves: 0, rejected: 0 };

/** ห้องที่เปิดอยู่ (ห่อแล้ว) */
const live = new Set<Room>();

let loopDelay: ReturnType<typeof monitorEventLoopDelay> | null = null;
let lastMinute = { p50Ms: 0, p99Ms: 0, maxMs: 0 };

/** เริ่มวัดความหน่วงของ event loop (เรียกครั้งเดียวตอนเปิดเซิร์ฟเวอร์) · ตัดรอบทุก 60 วินาที และเก็บช่วงละ 5 วินาที */
export function startLoopMonitor(): () => void {
  if (loopDelay) return () => {};
  const h = monitorEventLoopDelay({ resolution: 10 });
  h.enable();
  loopDelay = h;
  const timer = setInterval(() => {
    lastMinute = { p50Ms: h.percentile(50) / 1e6, p99Ms: h.percentile(99) / 1e6, maxMs: h.max / 1e6 };
    h.reset();
  }, 60_000);
  timer.unref();
  const w = monitorEventLoopDelay({ resolution: 10 });
  w.enable();
  windowLoop = w;
  windowFrom = windowBaseline(Date.now());
  const windowTimer = setInterval(() => closeWindow(), WINDOW_MS);
  windowTimer.unref();
  return () => {
    clearInterval(timer);
    clearInterval(windowTimer);
    h.disable();
    w.disable();
    loopDelay = null;
    windowLoop = null;
  };
}

function recordTick(ms: number): void {
  ticks[tickWrite] = ms;
  tickWrite = (tickWrite + 1) % TICK_RING;
  tickFilled = Math.min(TICK_RING, tickFilled + 1);
  totals.ticks++;
  totals.tickMs += ms;
}

function round(n: number, digits = 3): number {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

export interface ServerStats {
  rooms: number;
  players: number;
  byRoom: Record<string, { rooms: number; players: number }>;
  tick: { recent: number; avgMs: number; p95Ms: number; maxMs: number; total: number; totalMs: number };
  messages: { total: number; totalMs: number; errors: number };
  joins: number;
  leaves: number;
  rejected: number;
  eventLoop: { p50Ms: number; p99Ms: number; maxMs: number; lastMinute: { p50Ms: number; p99Ms: number; maxMs: number } };
}

export function playerCount(): number {
  let n = 0;
  for (const r of live) n += r.clients.length;
  return n;
}

export function serverStats(): ServerStats {
  const byRoom: ServerStats["byRoom"] = {};
  for (const r of live) {
    const e = (byRoom[r.roomName] ??= { rooms: 0, players: 0 });
    e.rooms++;
    e.players += r.clients.length;
  }
  const recent = Array.from(ticks.subarray(0, tickFilled)).sort((a, b) => a - b);
  const sum = recent.reduce((a, b) => a + b, 0);
  const h = loopDelay;
  return {
    rooms: live.size,
    players: playerCount(),
    byRoom,
    tick: {
      recent: recent.length,
      avgMs: recent.length ? round(sum / recent.length) : 0,
      p95Ms: recent.length ? round(recent[Math.min(recent.length - 1, Math.floor(recent.length * 0.95))]!) : 0,
      maxMs: recent.length ? round(recent[recent.length - 1]!) : 0,
      total: totals.ticks,
      totalMs: round(totals.tickMs),
    },
    messages: { total: totals.messages, totalMs: round(totals.messageMs), errors: totals.messageErrors },
    joins: totals.joins,
    leaves: totals.leaves,
    rejected: totals.rejected,
    eventLoop: {
      p50Ms: h ? round(h.percentile(50) / 1e6) : 0,
      p99Ms: h ? round(h.percentile(99) / 1e6) : 0,
      maxMs: h ? round(h.max / 1e6) : 0,
      lastMinute: { p50Ms: round(lastMinute.p50Ms), p99Ms: round(lastMinute.p99Ms), maxMs: round(lastMinute.maxMs) },
    },
  };
}

/** เทสต์เท่านั้น: ล้างตัวนับ */
export function resetServerStats(): void {
  ticks.fill(0);
  tickWrite = 0;
  tickFilled = 0;
  for (const k of Object.keys(totals) as Array<keyof typeof totals>) totals[k] = 0;
  windows.length = 0;
  windowLoop?.reset();
  windowFrom = windowBaseline(Date.now());
}

// ---------- ช่วงละ 5 วินาที (G18.23 แชมป์ ทีม F 18 ธ.ค. 2026) ----------
// ค่าเฉลี่ยทั้งนาทีบอกไม่ได้ว่าสะดุดตอนคนเข้าเกม ตอนเล่น หรือตอนออก จึงเก็บแยกทีละช่วงไว้ 30 นาทีล่าสุด
// อ่านที่ /health?windows=<เวลาสิ้นสุดช่วงล่าสุดที่มีแล้ว> (0 = ทั้งหมด) · /health เฉย ๆ ไม่ส่งช่วง
// ความหน่วง event loop รวมช่วงจับเวลาของมันเอง: เครื่องว่างได้ราว 10–16 ms (Windows ราว 15) = ไม่สะดุด
// ตัดช่วงด้วย reset() ซึ่งล้างเวลาครั้งก่อนของฮิสโทแกรมด้วย: ค้างที่เริ่มภายใน ~10 ms หลังตัดช่วงจะไม่ถูกนับ (ราว 0.2% ของเวลา)
// เปิด UPCLASS_COMMIT_TIMING=1 (G18.24) แล้วแต่ละช่วงมี commits: COMMIT และ checkpoint ที่เกิดในช่วงนั้น ดูคู่กับความหน่วงของช่วงเดียวกันได้

export const WINDOW_MS = 5000;
const WINDOW_RING = 360;

export interface ServerWindow {
  /** เวลาสิ้นสุดช่วง (Date.now) */
  end: number;
  /** ความยาวช่วงจริง (วินาที) */
  sec: number;
  players: number;
  rooms: number;
  joins: number;
  leaves: number;
  rejected: number;
  ticks: number;
  tickAvgMs: number;
  /** (G18.70 แชมป์ ทีม H 25 ธ.ค.) มัธยฐานของเวลารอบในช่วงนี้ */
  tickP50Ms: number;
  tickP95Ms: number;
  tickMaxMs: number;
  messages: number;
  messageAvgMs: number;
  messageErrors: number;
  loopP50Ms: number;
  loopP99Ms: number;
  loopMaxMs: number;
  /** CPU ของโปรเซสเทียบหนึ่งคอร์ */
  cpuPct: number;
  rssMB: number;
  heapMB: number;
  /** (G18.24) เฉพาะเมื่อเปิด UPCLASS_COMMIT_TIMING: COMMIT ที่เกิดในช่วงนี้ (ทั้งหมด และแยกรายการที่มีในช่วงนี้) */
  commits?: { all: CommitWindow; byOperation: Record<string, CommitWindow> };
}

/** COMMIT ในช่วงเดียว (ส่วนต่างของตัวนับสะสมใน commit-timing.ts) */
export interface CommitWindow {
  count: number;
  totalMs: number;
  /** ขอบบนของช่องฮิสโทแกรมที่ถึง 95% ของช่วงนี้ */
  p95Ms: number;
  /** สูงสุดในช่วงนี้ · maxExact = false แปลว่าเป็นค่าไม่เกิน (ขอบบนของช่องสูงสุดที่มีค่า) */
  maxMs: number;
  maxExact: boolean;
  /** COMMIT ที่ไม่รอดิสก์ (synchronous NORMAL) */
  relaxed: number;
  /** COMMIT ที่ SQLite ย้าย WAL เข้าไฟล์หลักระหว่างนั้น */
  checkpoints: number;
  checkpointTotalMs: number;
  checkpointMaxMs: number;
  checkpointMaxExact: boolean;
}

const windows: ServerWindow[] = [];
let windowLoop: ReturnType<typeof monitorEventLoopDelay> | null = null;
let windowFrom = windowBaseline(Date.now());

function windowBaseline(at: number): { at: number; totals: typeof totals; cpu: NodeJS.CpuUsage; commits: CommitTimingSnapshot | undefined } {
  return { at, totals: { ...totals }, cpu: process.cpuUsage(), commits: activeCommitTiming()?.snapshot() };
}

/**
 * ส่วนต่างของตัวนับ COMMIT สองครั้ง = COMMIT ที่เกิดระหว่างนั้น · ตัวนับเก็บแต่ค่าสูงสุดตลอดกาล จึงรู้ค่าสูงสุดของช่วงแน่นอนเมื่อ
 * ค่าสูงสุดตลอดกาลขยับในช่วงนี้ (หรือ checkpoint ครั้งเดียว) ไม่งั้นบอกได้แค่ไม่เกินขอบบนของช่องฮิสโทแกรม · bucketsMs ใช้ -1 แทนไม่จำกัด
 */
export function commitDelta(prev: CommitOpStats | undefined, cur: CommitOpStats, bucketsMs: readonly number[]): CommitWindow {
  const count = cur.count - (prev?.count ?? 0);
  const buckets = cur.buckets.map((n, i) => n - (prev?.buckets[i] ?? 0));
  const edge = (i: number) => (bucketsMs[i] === undefined || bucketsMs[i]! < 0 ? cur.maxMs : Math.min(bucketsMs[i]!, cur.maxMs));
  let p95Ms = 0;
  let seen = 0;
  const want = Math.ceil(count * 0.95);
  for (let i = 0; i < buckets.length && count > 0; i++) {
    seen += buckets[i]!;
    if (seen >= want) {
      p95Ms = edge(i);
      break;
    }
  }
  let top = -1;
  for (let i = buckets.length - 1; i >= 0; i--) if (buckets[i]! > 0) {
    top = i;
    break;
  }
  const newMax = cur.maxMs > (prev?.maxMs ?? 0);
  const checkpoints = cur.checkpoints - (prev?.checkpoints ?? 0);
  const checkpointTotalMs = cur.checkpointTotalMs - (prev?.checkpointTotalMs ?? 0);
  const newCheckpointMax = cur.checkpointMaxMs > (prev?.checkpointMaxMs ?? 0);
  const checkpointMaxExact = checkpoints <= 1 || newCheckpointMax;
  return {
    count,
    totalMs: round(cur.totalMs - (prev?.totalMs ?? 0)),
    p95Ms: round(p95Ms),
    maxMs: count === 0 ? 0 : round(newMax ? cur.maxMs : edge(top)),
    maxExact: count === 0 || newMax,
    relaxed: cur.relaxed - (prev?.relaxed ?? 0),
    checkpoints,
    checkpointTotalMs: round(checkpointTotalMs),
    checkpointMaxMs: round(checkpoints === 0 ? 0 : newCheckpointMax ? cur.checkpointMaxMs : checkpoints === 1 ? checkpointTotalMs : Math.min(checkpointTotalMs, cur.checkpointMaxMs)),
    checkpointMaxExact,
  };
}

/** COMMIT ของช่วง: ทั้งหมด + รายการที่มีในช่วงนี้ · ตัววัดคนละตัว (เริ่มใหม่) = นับจากศูนย์ */
function commitsOfWindow(prev: CommitTimingSnapshot | undefined, cur: CommitTimingSnapshot): NonNullable<ServerWindow["commits"]> {
  const base = prev && prev.sinceMs === cur.sinceMs && cur.all.count >= prev.all.count ? prev : undefined;
  const byOperation: Record<string, CommitWindow> = {};
  for (const [op, s] of Object.entries(cur.byOperation)) {
    const d = commitDelta(base?.byOperation[op], s, cur.bucketsMs);
    if (d.count > 0) byOperation[op] = d;
  }
  return { all: commitDelta(base?.all, cur.all, cur.bucketsMs), byOperation };
}

/** เวลาต่อรอบ k รอบล่าสุดจากวงแหวน (ไม่เกินที่มี) */
function lastTicks(k: number): number[] {
  const n = Math.min(k, tickFilled);
  const out: number[] = [];
  for (let i = 1; i <= n; i++) out.push(ticks[(tickWrite - i + TICK_RING) % TICK_RING]!);
  return out;
}

/** ปิดช่วงปัจจุบัน เก็บลงวงแหวน แล้วเริ่มช่วงใหม่ (ตัวจับเวลาเรียกทุก 5 วินาที เทสต์เรียกเองได้) */
export function closeWindow(now = Date.now()): ServerWindow {
  const from = windowFrom;
  const cpu = process.cpuUsage(from.cpu);
  const ms = Math.max(1, now - from.at);
  const tickCount = totals.ticks - from.totals.ticks;
  const tickMs = totals.tickMs - from.totals.tickMs;
  const recent = lastTicks(tickCount).sort((a, b) => a - b);
  const messages = totals.messages - from.totals.messages;
  const messageMs = totals.messageMs - from.totals.messageMs;
  const h = windowLoop;
  const loop = h && h.count > 0;
  const mem = process.memoryUsage();
  const w: ServerWindow = {
    end: now,
    sec: round(ms / 1000, 2),
    players: playerCount(),
    rooms: live.size,
    joins: totals.joins - from.totals.joins,
    leaves: totals.leaves - from.totals.leaves,
    rejected: totals.rejected - from.totals.rejected,
    ticks: tickCount,
    tickAvgMs: tickCount ? round(tickMs / tickCount) : 0,
    tickP50Ms: recent.length ? round(recent[Math.floor((recent.length - 1) / 2)]!) : 0,
    tickP95Ms: recent.length ? round(recent[Math.min(recent.length - 1, Math.floor(recent.length * 0.95))]!) : 0,
    tickMaxMs: recent.length ? round(recent[recent.length - 1]!) : 0,
    messages,
    messageAvgMs: messages ? round(messageMs / messages) : 0,
    messageErrors: totals.messageErrors - from.totals.messageErrors,
    loopP50Ms: loop ? round(h.percentile(50) / 1e6, 1) : 0,
    loopP99Ms: loop ? round(h.percentile(99) / 1e6, 1) : 0,
    loopMaxMs: loop ? round(h.max / 1e6, 1) : 0,
    cpuPct: round(((cpu.user + cpu.system) / 1000 / ms) * 100, 1),
    rssMB: Math.round(mem.rss / 1048576),
    heapMB: Math.round(mem.heapUsed / 1048576),
  };
  const timing = activeCommitTiming();
  if (timing) w.commits = commitsOfWindow(from.commits, timing.snapshot());
  windows.push(w);
  if (windows.length > WINDOW_RING) windows.splice(0, windows.length - WINDOW_RING);
  h?.reset();
  windowFrom = windowBaseline(now);
  return w;
}

/** ช่วงที่จบหลังเวลา since (ms) เรียงจากเก่าไปใหม่ */
export function serverWindows(since = 0): ServerWindow[] {
  return windows.filter((w) => w.end > since);
}

// ---------- ห่อห้อง ----------

export interface InstrumentOptions {
  /** ผู้เล่นพร้อมกันสูงสุดทั้งเซิร์ฟเวอร์ · 0 = ไม่จำกัด */
  maxPlayers?: number;
}

/** เครื่องหมายบนคลาสที่ห่อแล้ว (เทสต์ตรวจว่าทุกห้องถูกห่อ) */
export const INSTRUMENTED = Symbol.for("upclass.beta.instrumented");

type AnyFn = (...args: any[]) => any;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RoomClass = new (...args: any[]) => Room;

/** ชื่อตัวละครจาก client.auth ของห้องทุ่ง ({...progress}) หรือเมือง ({progress}) */
function characterName(auth: unknown): string | undefined {
  if (typeof auth !== "object" || auth === null) return undefined;
  const a = auth as { name?: unknown; progress?: { name?: unknown } };
  if (typeof a.name === "string") return a.name;
  if (typeof a.progress?.name === "string") return a.progress.name;
  return undefined;
}

/**
 * (G17.47) คนที่นับอยู่ในเซิร์ฟเวอร์แล้ว: ตัวละครนี้มีที่นั่งอยู่ (เปิดเครื่องที่สองรับช่วงต่อ หรือที่นั่งรอต่อใหม่)
 * หรือกำลังย้ายแมพด้วยตั๋วจริงของตัวเองไปห้องนี้ · ตั๋วแต่งเอง หมดอายุ หรือของคนอื่น = คนใหม่
 * ไม่มีบัญชี = ยังไม่รู้ว่าเป็นตัวละครไหน: ดูแค่ว่าตั๋วมีจริงและยังไม่หมดอายุ
 */
function alreadyInside(roomName: string, options: unknown): boolean {
  const playerId = seatPlayerId(options);
  if (playerId !== undefined && getPresence().where(playerId)) return true;
  const ticketId = (options as { transferTicket?: unknown } | null | undefined)?.transferTicket;
  if (typeof ticketId !== "string") return false;
  const mapId = Object.keys(MAP_ROOMS).find((id) => MAP_ROOMS[id] === roomName) ?? "";
  const found = getTransferDesk().check({ ticketId, playerId: playerId ?? "", mapId, now: Date.now() });
  return found.ok || (playerId === undefined && found.reason === "not-yours");
}

function errorCode(err: unknown): number | undefined {
  const c = (err as { code?: unknown })?.code;
  return typeof c === "number" ? c : undefined;
}

/**
 * ด่านรหัสเชิญและจำนวนผู้เล่น: ผ่านเงียบ ๆ หรือโยน ServerError (4320 รหัสเชิญ, 4321 เต็ม) พร้อมเหตุผลภาษาไทย
 * การเดินทางข้ามแผนที่และตัวละครที่ยังมีที่นั่ง ไม่ถูกนับว่าเต็ม เพราะผู้เล่นคนนั้นอยู่ในเซิร์ฟเวอร์แล้ว (alreadyInside)
 */
export function admitJoin(roomName: string, options: unknown, ip: string | undefined, maxPlayers: number): void {
  const invite = inviteGate().check((options as { inviteCode?: unknown } | null)?.inviteCode, ip);
  if (!invite.ok) {
    totals.rejected++;
    betaLog("join-rejected", { room: roomName, reason: invite.reason, net: maskIp(ip) });
    throw new ServerError(INVITE_REJECT_CODE, invite.message);
  }
  if (maxPlayers > 0 && playerCount() >= maxPlayers && !alreadyInside(roomName, options)) {
    totals.rejected++;
    betaLog("join-rejected", { room: roomName, reason: "server-full", players: playerCount(), max: maxPlayers, net: maskIp(ip) });
    throw new ServerError(SERVER_FULL_CODE, SERVER_FULL_TEXT);
  }
}

/** คลาสห้องที่ห่อแล้ว: ทุกอย่างเหมือนเดิม เพิ่มด่านรหัสเชิญ การจับเวลา และบันทึก */
export function instrumentRoom<T extends RoomClass>(Base: T, roomName: string, opts: InstrumentOptions = {}): T {
  const Wrapped = class extends (Base as RoomClass) {
    constructor(...args: any[]) {
      super(...args);
      patch(this, roomName, opts);
    }
  };
  Object.defineProperty(Wrapped, "name", { value: Base.name });
  Object.defineProperty(Wrapped, INSTRUMENTED, { value: true });
  return Wrapped as unknown as T;
}

export function isInstrumented(klass: unknown): boolean {
  return typeof klass === "function" && (klass as unknown as Record<symbol, unknown>)[INSTRUMENTED] === true;
}

function patch(room: Room, roomName: string, opts: InstrumentOptions): void {
  const r = room as unknown as Record<string, unknown>;
  const own = <K extends string>(k: K): AnyFn | undefined => (typeof r[k] === "function" ? (r[k] as AnyFn) : undefined);

  /** (G18.117) ชนิดเครื่องแบบหยาบ: อ่านตอนตรวจสิทธิ์ แล้วจำต่อที่นั่งตั้งแต่เข้าจนออก (ต่อใหม่ = การเชื่อมต่อใหม่ ที่นั่งเดิม) */
  const asked = new WeakMap<object, string>();
  const devices = new Map<string, string>();

  // ด่านรหัสเชิญและจำนวนผู้เล่นชั้นที่สอง (ชั้นแรกอยู่ที่คำขอจับคู่ใน guardMatchmaking ก่อนสร้างห้อง)
  const onAuth = own("onAuth")!;
  r.onAuth = async function (this: Room, client: object, options: unknown, context?: { ip?: string; headers?: Headers }) {
    const net = maskIp(context?.ip);
    admitJoin(roomName, options, context?.ip, opts.maxPlayers ?? 0);
    const device = deviceOf(context?.headers?.get("user-agent"));
    if (device) asked.set(client, device);
    try {
      return await onAuth.call(this, client, options, context);
    } catch (err) {
      const code = errorCode(err);
      // พาไปห้องที่ถูก (4310) เป็นทางปกติ ไม่นับว่าถูกปฏิเสธ
      if (code !== JOIN_REDIRECT_CODE) {
        totals.rejected++;
        betaLog("join-rejected", { room: roomName, reason: (err as Error)?.message, errorCode: code, net });
      }
      throw err;
    }
  };

  const onCreate = own("onCreate");
  r.onCreate = function (this: Room, ...args: unknown[]) {
    live.add(this);
    betaLog("room-create", { room: roomName, roomId: this.roomId });
    if (own("onMessage")) attachClientErrors(this as unknown as ErrorHostRoom); // (G9.124) คู่กับ errors: true ใน update-notice.ts
    // (G18.117) คู่กับ visits: true ใน update-notice.ts
    if (own("onMessage")) attachLastVisit<Client>(this, (client, visit) => betaLog("last-visit", { room: roomName, name: characterName(client.auth), device: devices.get(client.sessionId), ...visit }));
    return onCreate?.apply(this, args);
  };

  const onDispose = own("onDispose");
  r.onDispose = async function (this: Room, ...args: unknown[]) {
    try {
      return await onDispose?.apply(this, args);
    } finally {
      live.delete(this);
      updateNotice()?.disposed(this);
      betaLog("room-dispose", { room: roomName, roomId: this.roomId });
    }
  };

  const onJoin = own("onJoin");
  if (onJoin) {
    r.onJoin = async function (this: Room, client: { auth?: unknown; sessionId: string }, ...rest: unknown[]) {
      const device = asked.get(client);
      if (device) devices.set(client.sessionId, device);
      try {
        await onJoin.call(this, client, ...rest);
      } catch (err) {
        devices.delete(client.sessionId);
        totals.rejected++;
        betaLog("join-rejected", { room: roomName, name: characterName(client.auth), reason: (err as Error)?.message, errorCode: errorCode(err) });
        throw err;
      }
      totals.joins++;
      betaLog("join", { room: roomName, name: characterName(client.auth), device, players: playerCount() });
      // (G17.42) รุ่นและประกาศอัปเดต หลังห้องส่งข้อมูลของตัวเองครบ
      updateNotice()?.joined(this, client as Client, rest[0], characterName(client.auth));
    };
  }

  // (G17.20 แชมป์ 18 ธ.ค.) รหัสปิดและรหัสผิดพลาดใช้ชื่อ closeCode / errorCode: ช่องชื่อ `code` ถูก betaLog ตัดทิ้งเพราะกันรหัสเชิญ
  const onLeave = own("onLeave");
  if (onLeave) {
    r.onLeave = function (this: Room, client: { auth?: unknown; sessionId: string }, code?: number) {
      totals.leaves++;
      updateNotice()?.left(this, client);
      const device = devices.get(client.sessionId);
      devices.delete(client.sessionId);
      betaLog("leave", { room: roomName, name: characterName(client.auth), device, closeCode: code, players: Math.max(0, playerCount()) });
      return onLeave.call(this, client, code);
    };
  }

  const onDrop = own("onDrop");
  if (onDrop) {
    r.onDrop = function (this: Room, client: { auth?: unknown; sessionId: string }, code?: number) {
      betaLog("drop", { room: roomName, name: characterName(client.auth), device: devices.get(client.sessionId), closeCode: code, cut: cutOf(client, code) });
      return onDrop.call(this, client, code);
    };
  }

  const onReconnect = own("onReconnect");
  if (onReconnect) {
    r.onReconnect = async function (this: Room, client: { auth?: unknown; sessionId: string }, ...rest: unknown[]) {
      betaLog("reconnect", { room: roomName, name: characterName(client.auth), device: devices.get(client.sessionId) });
      const out: unknown = await onReconnect.call(this, client, ...rest);
      updateNotice()?.back(this, client as Client);
      return out;
    };
  }

  // จับเวลาทุกรอบของห้อง (ห้องเรียกใน onCreate)
  const setFixedTimestep = own("setFixedTimestep");
  if (setFixedTimestep) {
    r.setFixedTimestep = function (this: Room, step: AnyFn, ...rest: unknown[]) {
      const timed = function (this: unknown, ...a: unknown[]) {
        const t0 = performance.now();
        try {
          return step.apply(this, a);
        } finally {
          recordTick(performance.now() - t0);
        }
      };
      return setFixedTimestep.call(this, timed, ...rest);
    };
  }

  // ข้อความชนิดที่ห้องไม่รู้จัก: Colyseus ตัดการเชื่อมต่อคนส่งเหมือนเดิม เราแค่บันทึกไว้ (ห้องที่มีตัวรับเองไม่แตะ)
  if (r.onUnhandledMessage === undefined) {
    r.onUnhandledMessage = function (client: { auth?: unknown }, type: unknown) {
      totals.rejected++;
      betaLog("message-rejected", { room: roomName, type: String(type).slice(0, 40), name: characterName(client?.auth), reason: "unknown-type" });
    };
  }

  // นับและจับเวลาข้อความเข้า · ตัวรับที่ล้มบันทึกไว้แล้วโยนต่อตามเดิม
  const messages = r.messages as Record<string, AnyFn | { format: unknown; handler: AnyFn }> | undefined;
  if (messages) {
    for (const [type, entry] of Object.entries(messages)) {
      const handler = typeof entry === "function" ? entry : entry?.handler;
      if (typeof handler !== "function") continue;
      const wrapped = function (this: unknown, client: { auth?: unknown }, ...a: unknown[]) {
        const t0 = performance.now();
        totals.messages++;
        try {
          const out = handler.call(this, client, ...a);
          if (out && typeof (out as Promise<unknown>).catch === "function") {
            (out as Promise<unknown>).catch((err: unknown) => {
              totals.messageErrors++;
              betaLog("message-error", { room: roomName, type, name: characterName(client?.auth), error: err as Error });
            });
          }
          return out;
        } catch (err) {
          totals.messageErrors++;
          betaLog("message-error", { room: roomName, type, name: characterName(client?.auth), error: err as Error });
          throw err;
        } finally {
          totals.messageMs += performance.now() - t0;
        }
      };
      messages[type] = typeof entry === "function" ? wrapped : { ...entry, handler: wrapped };
    }
  }
}
