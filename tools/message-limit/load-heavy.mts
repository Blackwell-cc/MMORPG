// (G18.74 แชมป์ ทีม H 23 ธ.ค. 2026) ตัวจำกัดข้อความต่อผู้เล่นตอนคนเต็ม 30/30: ไม่มีใครโดนตัด และ event loop ไม่ช้าลง
// สองรอบ เซิร์ฟเวอร์ใหม่ทุกรอบ: A = ตัวจำกัดเปิด (ค่าตั้งต้น 200/s burst 1000) · B = UPCLASS_MESSAGE_LIMIT=off · เทียบความหน่วง loop
// แต่ละรอบ: tools/load/load-server.mts --max 30 (สวิตช์แบบออนไลน์: แมพที่เปิด + ส่งเฉพาะของใกล้ตัวทั้งสี่ + UPCLASS_COMBAT_STATS=0)
//   + tools/load/bots.mts 25 ตัว (ราว 4 ข้อความต่อวินาที) + บอทหนัก 5 ตัวในไฟล์นี้ (ราว 56 ข้อความต่อวินาที: input 40 attack 4 pickup 10 ping 2)
//   pickup ของบอทหนัก (--pickup real ค่าตั้งต้น) ขอของจริงชิ้นแรกบนพื้นซ้ำ = ผลล้มบันทึกลงเซฟทุกครั้ง (FULL commit)
//   รอบแรก 23 ธ.ค. เซฟอยู่ D (จานหมุน ~14 commit/s): เซิร์ฟเวอร์ค้าง 50 วินาที · เซิร์ฟเวอร์จริงอยู่ C (SSD) จึงใช้ --save-dir บน C
// รอบ A ช่วงอุ่นเครื่องลองผู้เล่นปกติเน็ตหลุดตอนเต็ม: บอทหนักหลุด (ไม่ได้ตั้งใจออก) → คนใหม่เข้าแทน (เต็มอีกครั้ง)
//   → บอทหนักต่อกลับด้วยรหัสต่อใหม่ = ต้องเข้าได้ · คนใหม่อีกคนเข้า = ต้องได้ "เซิร์ฟเวอร์เต็ม" (4321)
// ผ่านเมื่อ: รอบ A ไม่มีบรรทัด "[message-limit] cut" · บอทหนักไม่โดนปิด 4002 · ต่อกลับตอนเต็มได้ · loop p99 ของ A ไม่เกิน B + 5 ms
// ใช้ (ราว 3 นาที · ห้ามรันตอนเครื่องไม่ว่าง):
//   node --import tsx tools/message-limit/load-heavy.mts [--out <โฟลเดอร์>] [--save-dir <โฟลเดอร์ไฟล์บันทึก>] [--pickup real|gone] [--rounds A,B] [--measure 50] [--warmup 20]
//   --pickup-sweep-ms N (G18.76 ทดสอบเท่านั้น): ตัวกวาดผลเก็บของที่ล้มเก็บ N ms กวาดทุก N ms · ผลใน rounds.<รอบ>.sweeps
//   --save-dir: ไฟล์บันทึกทิ้งได้อยู่ที่นี่ (ไม่ใส่ = --out) · ลบตอนจบ · พื้นที่ว่างของไดรฟ์นั้นต่ำกว่า 15 GB = หยุดเอง
// ผล: <out>/load-heavy.json · server-A.log server-B.log · bots-A.json bots-B.json · ไฟล์บันทึกทิ้งได้ลบตอนจบ (--keep = เก็บไว้)
import { randomBytes } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Client, type Room } from "@colyseus/sdk";
import { C2S, ROOM_FIELD, readJoinRedirect } from "@upclass/shared";
import { SERVER_FULL_CODE } from "@upclass/shared/beta.ts";
import { cutLines, freePort, liveEnv, makeChecks, makeLog, opts, sleep, startProcess, stopProcess, waitPort } from "./common.mjs";

const args = process.argv.slice(2);
const opt = opts(args) as (name: string, fallback: string) => string;
const RUN = randomBytes(3).toString("hex");
const OUT = path.resolve(opt("out", path.join(os.tmpdir(), `upclass-ml-load-${RUN}`)));
const ROUNDS = opt("rounds", "A,B").split(",").filter(Boolean);
if (!ROUNDS.length || ROUNDS.some((r) => r !== "A" && r !== "B")) {
  console.error("--rounds ต้องเป็น A, B หรือ A,B");
  process.exit(2);
}
const MEASURE_SEC = Number(opt("measure", "50"));
const WARMUP_SEC = Number(opt("warmup", "20"));
if (!(MEASURE_SEC >= 10) || !(WARMUP_SEC >= 15)) {
  console.error("--measure อย่างน้อย 10 · --warmup อย่างน้อย 15 (การลองต่อกลับตอนเต็มอยู่ในช่วงนี้)");
  process.exit(2);
}
const KEEP = args.includes("--keep");
const SAVE_DIR = path.resolve(opt("save-dir", OUT));
const PICKUP = opt("pickup", "real");
// (G18.76) --pickup-sweep-ms N: ทดสอบเท่านั้น ส่งให้ load-server (เก็บผลล้ม N ms กวาดทุก N ms) · ไม่ใส่ = 10 นาทีเหมือนของจริง
const SWEEP_MS = opt("pickup-sweep-ms", "");
if (SWEEP_MS !== "" && !(Number.isInteger(Number(SWEEP_MS)) && Number(SWEEP_MS) >= 1000)) {
  console.error("--pickup-sweep-ms ต้องเป็นจำนวนเต็มตั้งแต่ 1000");
  process.exit(2);
}
const FREEZE_MS = 1000;
if (PICKUP !== "real" && PICKUP !== "gone") {
  console.error("--pickup ต้องเป็น real หรือ gone");
  process.exit(2);
}
/** พื้นที่ว่างต่ำสุดของไดรฟ์ไฟล์บันทึก (GB) */
const MIN_FREE_GB = 15;
const INVITE = "UPC-LOAD-TEST";
const MAX_PLAYERS = 30;
const NORMAL_BOTS = 25;
const HEAVY_BOTS = 5;
/** ข้อความต่อวินาทีของบอทหนักหนึ่งตัว (รวม 56) */
const HEAVY_RATE = { input: 40, attack: 4, pickup: 10, ping: 2 } as const;
const LOOP_MARGIN_MS = 5;
const HARD_LIMIT_MS = 8 * 60_000;

const log = makeLog();
const { results, check } = makeChecks(log);

type Mon = { id: string; x: number; y: number; hp: number; mode?: string };
type Me = { x: number; y: number };
type FieldState = { players?: { get(id: string): Me | undefined }; monsters?: { forEach(fn: (m: Mon) => void): void }; drops?: { forEach(fn: (d: { id?: string }, key: string) => void): void } };

/** บอทหนัก: ส่งแบบผู้เล่นที่ส่งมากที่สุดที่ยังซื่อสัตย์ (เดินสลับหยุดทุก 25 ms ตีและเก็บของถี่) */
class HeavyBot {
  room: Room | null = null;
  readonly key: string;
  readonly name: string;
  sent = 0;
  sentAt0 = 0;
  closes: number[] = [];
  joinedAt = 0;
  private timer: NodeJS.Timeout | null = null;
  private last = 0;
  private budget = { input: 0, attack: 0, pickup: 0, ping: 0 };
  private seq = 0;
  private reqSeq = 0;
  private moving = false;
  private angle = Math.random() * Math.PI * 2;
  /** หยุดส่งชั่วคราว (ตอนลองหลุดและต่อกลับ) */
  paused = false;

  constructor(private readonly client: Client, index: number) {
    // รูปแบบเดียวกับ bots.mts (load-<รอบ>-<ลำดับ>-<สุ่ม>) ให้ load-server ส่งเข้าทุ่ง · ลำดับ 900+ ไม่ชนกับ bots.mts
    this.key = `load-${RUN}-${900 + index}-${randomBytes(8).toString("hex")}`;
    this.name = `botH${RUN.slice(0, 3)}${index}`;
  }

  async join(): Promise<void> {
    let roomName = ROOM_FIELD;
    for (let i = 0; i < 4; i++) {
      try {
        this.attach(await this.client.joinOrCreate(roomName, { playerKey: this.key, name: this.name, inviteCode: INVITE }));
        return;
      } catch (err) {
        const redirect = readJoinRedirect(err);
        if (!redirect) throw err;
        roomName = redirect.roomName;
      }
    }
    throw new Error("พาไปห้องอื่นเกิน 4 ครั้ง");
  }

  attach(room: Room): void {
    this.room = room;
    this.joinedAt = Date.now();
    room.onLeave((code) => {
      this.closes.push(code);
      if (this.room === room) this.room = null;
    });
    this.last = performance.now();
    this.timer ??= setInterval(() => this.tick(), 20);
  }

  private send(type: string, msg: unknown): void {
    this.room?.send(type, msg);
    this.sent++;
  }

  private tick(): void {
    const now = performance.now();
    const dt = Math.min(200, now - this.last);
    this.last = now;
    const room = this.room;
    if (!room || this.paused) return;
    for (const k of Object.keys(HEAVY_RATE) as Array<keyof typeof HEAVY_RATE>) this.budget[k] += (HEAVY_RATE[k] * dt) / 1000;
    const state = room.state as FieldState;
    const me = state.players?.get(room.sessionId);
    while (this.budget.input >= 1) {
      this.budget.input--;
      this.moving = !this.moving;
      if (this.moving) this.angle += 0.7;
      const x = this.moving ? Math.round(Math.cos(this.angle) * 100) / 100 : 0;
      const y = this.moving ? Math.round(Math.sin(this.angle) * 100) / 100 : 0;
      this.send(C2S.input, { seq: ++this.seq, moveX: x, moveY: y });
    }
    while (this.budget.attack >= 1) {
      this.budget.attack--;
      let best: Mon | null = null;
      let bestD = Infinity;
      if (me) state.monsters?.forEach((m) => {
        const d = Math.hypot(m.x - me.x, m.y - me.y);
        if (m.hp > 0 && m.mode !== "dead" && d < bestD) (best = m), (bestD = d);
      });
      const t = best as Mon | null;
      this.send(C2S.attack, { requestId: `${this.name}-a${++this.reqSeq}`, kind: "basic", aimX: t?.x ?? (me?.x ?? 0) + 60, aimY: t?.y ?? me?.y ?? 0, ...(t ? { targetId: t.id } : {}) });
    }
    // --pickup real (ค่าตั้งต้น): ขอของจริงชิ้นแรกบนพื้นซ้ำ ๆ · ไกลหรือยังไม่ใช่ของเรา = ผลล้มที่บันทึกลงเซฟทุกครั้ง (กรณีหนัก)
    // --pickup gone: ขอของที่ไม่อยู่บนพื้นแล้ว เซิร์ฟเวอร์ตอบ not-found ทันที ไม่เขียนเซฟ
    while (this.budget.pickup >= 1) {
      this.budget.pickup--;
      let dropId = "";
      if (PICKUP === "real") state.drops?.forEach((d, k) => (dropId ||= d.id ?? k));
      this.send(C2S.pickup, { requestId: `${this.name}-p${++this.reqSeq}`, dropId: dropId || `gone-${this.name}-${this.reqSeq}` });
    }
    while (this.budget.ping >= 1) {
      this.budget.ping--;
      room.ping(() => {});
      this.sent++;
    }
  }

  async stop(): Promise<void> {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    const room = this.room;
    this.room = null;
    // เซิร์ฟเวอร์ค้างอยู่ไม่ตอบการออก: ไม่รอเกิน 3 วินาที
    await Promise.race([room?.leave().catch(() => {}), sleep(3000)]);
  }
}

const players = async (base: string): Promise<number> => ((await (await fetch(`${base}/health`)).json()) as { players: number }).players;
async function until(what: string, fn: () => Promise<boolean>, ms: number): Promise<void> {
  const end = Date.now() + ms;
  while (!(await fn().catch(() => false))) {
    if (Date.now() > end) throw new Error(`รอ "${what}" เกิน ${ms / 1000} วินาที`);
    await sleep(100);
  }
}

/** ผู้เล่นปกติเน็ตหลุดตอนเต็ม 30/30 แล้วต่อกลับ (ช่วงอุ่นเครื่องของรอบ A) */
async function capProbe(client: Client, base: string, bot: HeavyBot): Promise<Record<string, unknown>> {
  const r: Record<string, unknown> = {};
  await until("เต็ม 30/30", async () => (await players(base)) >= MAX_PLAYERS, 30_000);
  r.before = await players(base);
  bot.paused = true;
  const room = bot.room!;
  const token = room.reconnectionToken;
  const sid = room.sessionId;
  // ไม่ใช่การกดออก: ปิด SDK ต่อกลับเอง แล้วออกแบบไม่ยินยอม (เซิร์ฟเวอร์เก็บที่นั่งไว้ตามช่วงต่อกลับ)
  (room as unknown as { reconnection: { enabled: boolean } }).reconnection.enabled = false;
  await room.leave(false).catch(() => {});
  await until("หลุดแล้วนับเหลือ 29", async () => (await players(base)) === MAX_PLAYERS - 1, 10_000);
  // คนใหม่เข้าที่ว่าง (เต็มอีกครั้ง)
  const filler = await client.joinOrCreate(ROOM_FIELD, { playerKey: `load-${RUN}-950-${randomBytes(8).toString("hex")}`, name: `botX${RUN.slice(0, 3)}1`, inviteCode: INVITE });
  r.afterFiller = await players(base);
  // ต่อกลับด้วยรหัสตอนเต็ม
  try {
    const back = await client.reconnect(token);
    r.reconnected = true;
    r.sameSession = back.sessionId === sid;
    bot.attach(back);
  } catch (err) {
    r.reconnected = false;
    r.reconnectError = String((err as { code?: number; message?: string })?.code ?? (err as Error)?.message ?? err);
  }
  r.afterReconnect = await players(base);
  // คนใหม่อีกคนตอนเต็ม = เต็ม
  try {
    const extra = await client.joinOrCreate(ROOM_FIELD, { playerKey: `load-${RUN}-951-${randomBytes(8).toString("hex")}`, name: `botX${RUN.slice(0, 3)}2`, inviteCode: INVITE });
    r.freshJoinAtCap = "เข้าได้";
    await extra.leave();
  } catch (err) {
    r.freshJoinAtCap = (err as { code?: number }).code === SERVER_FULL_CODE ? "เต็ม 4321" : String((err as Error)?.message ?? err);
  }
  await filler.leave();
  bot.paused = false;
  return r;
}

/** (G18.76) รอบกวาดผลล้มจากบันทึกเซิร์ฟเวอร์ · ช่วงวัด 5 วินาทีที่ทับเวลากวาด เทียบกับช่วงอื่น (เฉพาะช่วงผู้เล่นครบ) */
function sweepsOf(serverLog: string, ws: Window[]) {
  const passes = fs.readFileSync(serverLog, "utf8").split(/\r?\n/).filter((l) => l.includes('"ev":"pickup-sweep"')).map((l) => JSON.parse(l) as { at: number; endAt: number; before: number; after: number; deleted: number; batches: number; batchMsMax: number; countMs: number });
  const full = ws.filter((w) => w.players >= MAX_PLAYERS - 1);
  const during = (w: Window) => passes.some((p) => p.deleted > 0 && p.at <= w.end && p.endAt >= w.end - 5000);
  const med = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)]! : null; };
  const inSweep = full.filter(during), other = full.filter((w) => !during(w));
  return {
    passes: passes.map(({ at, endAt, before, deleted, after, batches, batchMsMax, countMs }) => ({ at, ms: endAt - at, before, deleted, after, batches, batchMsMax, countMs })),
    windowsWithSweep: inSweep.length,
    loopP99MedianWithSweepMs: med(inSweep.map((w) => w.loopP99Ms)),
    loopP99MaxWithSweepMs: inSweep.length ? Math.max(...inSweep.map((w) => w.loopP99Ms)) : null,
    loopP99MedianOtherMs: med(other.map((w) => w.loopP99Ms)),
  };
}

type Window = { end: number; players: number; loopP99Ms: number; loopMaxMs: number; tickP95Ms: number; messages: number; messageAvgMs: number; cpuPct: number };
function summarize(ws: Window[]) {
  const full = ws.filter((w) => w.players >= MAX_PLAYERS - 1);
  const pick = (f: (w: Window) => number) => full.map(f).sort((a, b) => a - b);
  const med = (xs: number[]) => (xs.length ? xs[Math.floor(xs.length / 2)]! : 0);
  const max = (xs: number[]) => (xs.length ? xs[xs.length - 1]! : 0);
  const p99 = pick((w) => w.loopP99Ms);
  return {
    windows: full.length,
    loopP99MedianMs: med(p99),
    loopP99MaxMs: max(p99),
    loopMaxMs: max(pick((w) => w.loopMaxMs)),
    tickP95MedianMs: med(pick((w) => w.tickP95Ms)),
    messagesPerSec: Math.round(med(pick((w) => w.messages)) / 5),
    messageAvgMs: med(pick((w) => w.messageAvgMs)),
    cpuPctMedian: med(pick((w) => w.cpuPct)),
  };
}

const procs: Array<ReturnType<typeof startProcess>> = [];
let heavy: HeavyBot[] = [];
const report: Record<string, unknown> = { run: RUN, startedAt: new Date().toISOString(), heavyRate: HEAVY_RATE, pickup: PICKUP, saveDir: SAVE_DIR, rounds: {} };
const freeGB = (): number => {
  const s = fs.statfsSync(SAVE_DIR);
  return (s.bavail * s.bsize) / 1024 ** 3;
};

async function round(name: "A" | "B"): Promise<Record<string, unknown> | undefined> {
  const out: Record<string, unknown> = { limit: name === "A" ? "ค่าตั้งต้น" : "off" };
  (report.rounds as Record<string, unknown>)[name] = out;
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const serverLog = path.join(OUT, `server-${name}.log`);
  const env = liveEnv(name === "B" ? { UPCLASS_MESSAGE_LIMIT: "off" } : {});
  const server = startProcess(`server-${name}`, process.execPath, ["--import", "tsx", "tools/load/load-server.mts", "--port", String(port), "--invite", INVITE, "--save", path.join(SAVE_DIR, `load-${name}.sqlite`), "--max", String(MAX_PLAYERS), ...(SWEEP_MS ? ["--pickup-sweep-ms", SWEEP_MS] : [])], { env, logFile: serverLog });
  procs.push(server);
  await waitPort(port, 90_000, `เซิร์ฟเวอร์รอบ ${name}`);
  log(`รอบ ${name}: เซิร์ฟเวอร์ ${port} · บอทปกติ ${NORMAL_BOTS} + บอทหนัก ${HEAVY_BOTS}`);
  const bots = startProcess(`bots-${name}`, process.execPath, ["--import", "tsx", "tools/load/bots.mts", "--url", base, "--invite", INVITE, "--bots", String(NORMAL_BOTS), "--minutes", String(MEASURE_SEC / 60), "--warmup", String(WARMUP_SEC), "--tail", "3", "--label", `ml-${name}`, "--out", path.join(OUT, `bots-${name}.json`)], { env: process.env, logFile: path.join(OUT, `bots-${name}.log`) });
  procs.push(bots);
  const client = new Client(base);
  heavy = Array.from({ length: HEAVY_BOTS }, (_, i) => new HeavyBot(client, i + 1));
  for (const h of heavy) {
    await h.join().catch((e) => check(`${name}.join`, `${h.name} เข้า`, false, String(e?.message ?? e)));
    await sleep(150);
  }
  const t0 = Date.now();
  for (const h of heavy) h.sentAt0 = h.sent;
  if (name === "A") {
    const probe = await capProbe(client, base, heavy[0]!).catch((e) => ({ error: String(e?.message ?? e) }));
    out.capProbe = probe;
    check("A.cap", "ผู้เล่นปกติหลุดตอนเต็ม 30/30 แล้วต่อกลับได้ · คนใหม่ตอนเต็มได้ 4321", (probe as { reconnected?: boolean }).reconnected === true && (probe as { freshJoinAtCap?: string }).freshJoinAtCap === "เต็ม 4321", probe);
  }
  // ช่วงวัดของ bots.mts เริ่มหลังอุ่นเครื่อง (นับจากบอทเข้าครบ) · เก็บช่วง 5 วินาทีของเซิร์ฟเวอร์ตลอดช่วงนั้น
  const measureFrom = Date.now();
  const code = await Promise.race([bots.exited, sleep((WARMUP_SEC + MEASURE_SEC + 60) * 1000).then(() => "timeout")]);
  const seconds = (Date.now() - t0) / 1000;
  const windows = ((await (await fetch(`${base}/health?windows=${measureFrom}`)).json()) as { windows?: Window[] }).windows ?? [];
  out.server = summarize(windows);
  // (G18.76) ค้างนานสุดทุกช่วงตั้งแต่เริ่มวัด (รวมช่วงที่ผู้เล่นยังไม่ครบ)
  const loopMaxAllMs = Math.max(0, ...windows.map((w) => w.loopMaxMs));
  (out.server as Record<string, unknown>).loopMaxAllMs = loopMaxAllMs;
  out.heavy = heavy.map((h) => ({ name: h.name, perSec: Math.round((h.sent - h.sentAt0) / seconds), closes: h.closes }));
  out.botsExit = code;
  for (const h of heavy) await h.stop();
  await sleep(1000);
  const cuts = cutLines(serverLog);
  out.cutLines = cuts;
  out.limitLine = fs.readFileSync(serverLog, "utf8").match(/\[message-limit\] (.+) per player/)?.[1] ?? null;
  const cut4002 = heavy.filter((h) => h.closes.includes(4002)).map((h) => h.name);
  check(`${name}.limit`, `ตัวจำกัด${name === "A" ? "เปิด 200/s burst 1000" : "ปิด (off)"}`, out.limitLine === (name === "A" ? "200/s burst 1000" : "off"), out.limitLine ?? "ไม่พบบรรทัดประกาศ");
  check(`${name}.cut`, "ไม่มีผู้เล่นโดนตัด (บันทึกเซิร์ฟเวอร์ + บอทหนักไม่ได้ 4002)", cuts.length === 0 && cut4002.length === 0, { cutLines: cuts.length, cut4002 })
  check(`${name}.freeze`, `ลูปไม่ค้างเกิน ${FREEZE_MS} ms ทุกช่วงตั้งแต่เริ่มวัด`, loopMaxAllMs < FREEZE_MS, `loopMax ${loopMaxAllMs} ms`);
  out.sweeps = sweepsOf(serverLog, windows);;
  check(`${name}.bots`, "bots.mts จบปกติ", code === 0, `exit ${code} · ${path.join(OUT, `bots-${name}.log`)}`);
  log(`รอบ ${name}: ${JSON.stringify(out.server)} · บอทหนัก ${(out.heavy as Array<{ perSec: number }>).map((h) => h.perSec).join("/")} ข้อความต่อวินาที`);
  await stopProcess(bots);
  await stopProcess(server);
  return out;
}

async function cleanup(): Promise<void> {
  for (const h of heavy) await h.stop().catch(() => {});
  for (const p of procs.reverse()) await stopProcess(p).catch(() => {});
  if (!KEEP && fs.existsSync(SAVE_DIR)) {
    for (const f of fs.readdirSync(SAVE_DIR)) if (/^load-[AB]\.sqlite/.test(f)) fs.rmSync(path.join(SAVE_DIR, f), { force: true, maxRetries: 10, retryDelay: 300 });
    if (SAVE_DIR !== OUT && fs.readdirSync(SAVE_DIR).length === 0) fs.rmdirSync(SAVE_DIR);
  }
}

let finishing: Promise<void> | null = null;
function finish(code?: number): Promise<void> {
  finishing ??= (async () => {
    report.checks = results;
    report.endedAt = new Date().toISOString();
    try {
      fs.writeFileSync(path.join(OUT, "load-heavy.json"), JSON.stringify(report, null, 1));
    } catch { /* โฟลเดอร์หาย */ }
    await cleanup();
    const failed = results.filter((r) => !r.ok);
    log(`จบ · ผ่าน ${results.length - failed.length}/${results.length} · ผลที่ ${OUT}`);
    process.exit(code ?? (failed.length ? 1 : 0));
  })();
  return finishing;
}
process.once("SIGINT", () => void finish(130));
setTimeout(() => {
  check("x", `เกินเวลา ${HARD_LIMIT_MS / 60_000} นาที`, false, "หยุดเอง");
  void finish(1);
}, HARD_LIMIT_MS).unref();

try {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(SAVE_DIR, { recursive: true });
  if (freeGB() < MIN_FREE_GB) throw new Error(`ไดรฟ์ของ ${SAVE_DIR} ว่าง ${freeGB().toFixed(1)} GB ต่ำกว่า ${MIN_FREE_GB}`);
  setInterval(() => {
    if (freeGB() >= MIN_FREE_GB) return;
    check("x.disk", `ไดรฟ์ไฟล์บันทึกว่างต่ำกว่า ${MIN_FREE_GB} GB`, false, `${freeGB().toFixed(1)} GB · หยุดเอง`);
    void finish(1);
  }, 5000).unref();
  log(`load-heavy.mts · รอบ ${ROUNDS.join(",")} · อุ่นเครื่อง ${WARMUP_SEC} s วัด ${MEASURE_SEC} s · pickup ${PICKUP} · ผลที่ ${OUT} · ไฟล์บันทึก ${SAVE_DIR} (ว่าง ${freeGB().toFixed(1)} GB)`);
  const got: Record<string, Record<string, unknown> | undefined> = {};
  for (const r of ROUNDS as Array<"A" | "B">) got[r] = await round(r).catch((e) => (check(`${r}.x`, `รอบ ${r} หยุดกลางทาง`, false, String(e?.stack ?? e)), undefined));
  const a = got.A?.server as { loopP99MedianMs: number; windows: number } | undefined;
  const b = got.B?.server as { loopP99MedianMs: number; windows: number } | undefined;
  if (a && b) check("AB.loop", `loop p99 (มัธยฐานช่วงเต็ม) ตัวจำกัดเปิดไม่เกินปิด + ${LOOP_MARGIN_MS} ms`, a.windows > 0 && b.windows > 0 && a.loopP99MedianMs <= b.loopP99MedianMs + LOOP_MARGIN_MS, { on: a, off: b });
} catch (err) {
  check("x", "สคริปต์หยุดกลางทาง", false, String((err as Error)?.stack ?? err));
}
await finish();
