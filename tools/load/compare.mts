// (G18.23 G18.28 แชมป์ ทีม H 23 ธ.ค. 2026) วัดโหลดหลายแบบต่อกันในคำสั่งเดียว แล้วพิมพ์ตารางเทียบ
// แต่ละรอบ: เปิด load-server.mts ใหม่ (ไฟล์บันทึกทิ้งได้ใหม่ ในโฟลเดอร์ของไดรฟ์ที่เลือก · FULL เหมือนเกมจริง · --commit-timing)
// โดยเปิดหรือปิด checkpoint ในเธรดแยก (UPCLASS_CHECKPOINT_WORKER) → บอทจาก bots.mts → อ่าน /health → ปิดเซิร์ฟเวอร์ → ลบไฟล์บันทึก
//
// (G6.76 23 ธ.ค.) ตัวที่ 4 ของแผน (ไม่ใส่ = new): new = ชุดมอนทุ่งใบอ่อนปัจจุบัน · old = 32 จุดเดิม 8 วินาที (load-server --meadow-crowd off)
//   เช่น --plan 10:C:on:old,10:C:on:new --town 0 · ตารางมี tick p95 (เวลาคำนวณหนึ่งรอบของห้อง) และ KB/s ต่อบอท (ข้อมูลที่ผู้เล่นหนึ่งคนได้รับ)
//   node --import tsx tools/load/compare.mts --plan 12:C:on,30:C:on,30:C:off --dir-C <โฟลเดอร์บนไดรฟ์ C> [--dir-D <โฟลเดอร์บนไดรฟ์ D>]
//        [--minutes 1] [--warmup 15] [--tail 5] [--repeat 1] [--port 2913] [--town 0.3] [--out ผล.json] [--stop-if-online http://127.0.0.1:8097]
//
// (G18.69 แชมป์ E 23 ธ.ค.) ท้ายแต่ละขั้นใส่เพิ่มได้ (ไม่ใส่ = เหมือนเดิม): near=on|off (สวิตช์ส่งเฉพาะมอนใกล้ตัว)
//   spread=on|off (บอทในทุ่งกระจายทั่วแมพ ดู spread.mts) map=<mapId> (บอทเริ่มแมพนี้ · แมพที่ปิดอยู่เปิดสวิตช์ตาม MAP_SWITCHES)
//   เช่น --plan 30:C:on:new:near=off:spread=on:map=caravan-camp-01,30:C:on:new:near=on:spread=on:map=caravan-camp-01 --town 0
// --stop-if-online: ก่อนแต่ละรอบอ่าน /health ของเกมจริง (อ่านอย่างเดียว) มีผู้เล่นออนไลน์ = หยุดก่อนรอบถัดไป (รอบที่วัดอยู่วัดจนจบ)
// --plan: จำนวนบอท:ไดรฟ์:worker คั่นด้วยจุลภาค (worker on = ค่าตั้งต้นของเกมจริง · off = UPCLASS_CHECKPOINT_WORKER=0)
// ตัวเลขในตาราง (เฉพาะขั้นวัด ช่วงละ 5 วินาที): loop p50 = มัธยฐานของ p50 รายช่วง · p99 = มัธยฐาน/แย่สุดของ p99 รายช่วง
//   · max = สูงสุดของทุกช่วง · สะดุด = ช่วงที่ max ถึง 100 ms · ckpt เกม = checkpoint ในเธรดเกมตลอดรอบ · ckpt worker = ของเธรดแยก
// Windows จับเวลา event loop ทีละราว 15 ms: เครื่องว่าง p50 ราว 15 ms (ไม่ใช่การสะดุด)
// ใช้กับเครื่องตัวเองเท่านั้น: ห้ามพอร์ตเกมจริงและพอร์ตของเจ้าของ ห้ามโฟลเดอร์ของเกมจริง ลบเฉพาะไฟล์ที่สคริปต์สร้าง
import { spawn, execFileSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { STALL_MS, type BotWindow, type ServerWindowLike } from "./samples.mts";

const args = process.argv.slice(2);
const opt = (name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1]! : fallback;
};
const root = fileURLToPath(new URL("../../", import.meta.url));
const FORBIDDEN_PORTS = [2567, 5173, 8080, 8096, 8097, 20249];
const FORBIDDEN_DIRS = ["c:/upclass-beta", "d:/upclass-wt/beta"];
const INVITE = "UPC-LOAD-TEST";

export interface PlanStep {
  bots: number;
  drive: string;
  worker: boolean;
  /** (G6.76) ชุดมอนทุ่งใบอ่อนปัจจุบัน (new) หรือ 32 จุดเดิม (old) */
  crowd: boolean;
  /** (G18.69) สวิตช์ส่งเฉพาะมอนใกล้ตัว · ไม่ใส่ = ตามค่าตั้งต้นของเซิร์ฟเวอร์ (ปิด) */
  near?: boolean;
  /** (G18.69) บอทในทุ่งกระจายทั่วแมพ (bots.mts --spread on) · ไม่ใส่ = ล่ารอบจุดเกิดด้วยกัน */
  spread?: boolean;
  /** (G18.69) แมพเริ่มของบอทที่ไม่ได้เริ่มเมือง · ไม่ใส่ = ทุ่งหญ้า */
  map?: string;
}

/** (G18.69) สวิตช์ที่ต้องเปิดให้แมพนี้มีในเซิร์ฟเวอร์ (cleanEnv ลบ UPCLASS_* ทั้งหมด) · ตาม shared/data/west-access.ts */
export const MAP_SWITCHES: Readonly<Record<string, readonly string[]>> = {
  "caravan-camp-01": ["UPCLASS_HOLLOWWOOD", "UPCLASS_WEST_FIELDS", "UPCLASS_CARAVAN_CAMP"],
};

/** "12:C:on,30:C:off:old" → ขั้นตอน · ผิดรูปแบบ = โยนข้อผิดพลาด */
export function parsePlan(text: string): PlanStep[] {
  return text.split(",").filter(Boolean).map((part) => {
    const [n, drive, w, ...rest] = part.trim().split(":");
    // ช่องที่ 4 new|old ไม่ใส่ก็ได้ ถึงจะมี near= spread= map= ต่อท้าย
    const c = rest[0] !== undefined && !rest[0].includes("=") ? rest.shift() : undefined;
    const bots = Number(n);
    const bad = () => new Error(`--plan ผิดรูปแบบ: ${part} (ต้องเป็น จำนวน:ไดรฟ์:on|off[:new|old][:near=on|off][:spread=on|off][:map=<mapId>])`);
    if (!Number.isInteger(bots) || bots < 1 || !drive || !/^[A-Za-z]$/.test(drive) || (w !== "on" && w !== "off") || (c !== undefined && c !== "new" && c !== "old"))
      throw bad();
    const step: PlanStep = { bots, drive: drive.toUpperCase(), worker: w === "on", crowd: c !== "old" };
    for (const kv of rest) {
      const [k, v, ...more] = kv.split("=");
      if (more.length || !v) throw bad();
      if ((k === "near" || k === "spread") && (v === "on" || v === "off") && step[k] === undefined) step[k] = v === "on";
      else if (k === "map" && /^[a-z0-9-]+$/.test(v) && step.map === undefined) step.map = v;
      else throw bad();
    }
    return step;
  });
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

function cleanEnv(worker: boolean, map?: string): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith("UPCLASS_") || k === "PORT") delete env[k];
  env.UPCLASS_CHECKPOINT_WORKER = worker ? "1" : "0";
  for (const k of map ? (MAP_SWITCHES[map] ?? []) : []) env[k] = "1";
  return env;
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

async function startServer(port: number, save: string, step: PlanStep): Promise<ChildProcess> {
  const extra = [...(step.near === undefined ? [] : ["--near", step.near ? "on" : "off"]), ...(step.map ? ["--field-map", step.map] : [])];
  const child = spawn(process.execPath, ["--import", "tsx", "tools/load/load-server.mts", "--port", String(port), "--invite", INVITE, "--save", save, "--max", "0", "--commit-timing", "--meadow-crowd", step.crowd ? "on" : "off", ...extra], {
    cwd: root,
    env: cleanEnv(step.worker, step.map),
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

function runBots(url: string, step: PlanStep, label: string, out: string): Promise<{ code: number | null; tail: string }> {
  const child = spawn(
    process.execPath,
    ["--import", "tsx", "tools/load/bots.mts", "--url", url, "--invite", INVITE, "--bots", String(step.bots), "--town", opt("town", "0.3"),
      "--minutes", opt("minutes", "1"), "--warmup", opt("warmup", "15"), "--tail", opt("tail", "5"), "--label", label, "--out", out, ...(step.spread ? ["--spread", "on"] : [])],
    { cwd: root, env: cleanEnv(step.worker, step.map), stdio: ["ignore", "pipe", "pipe"] },
  );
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

async function main(): Promise<void> {
  const plan = parsePlan(opt("plan", "12:C:on,30:C:on,30:C:off"));
  const port = Number(opt("port", "2913"));
  if (FORBIDDEN_PORTS.includes(port)) throw new Error(`พอร์ต ${port} ห้ามใช้ (เกมจริง เครื่องเจ้าของ หรือ tunnel)`);
  const repeat = Math.max(1, Number(opt("repeat", "1")));
  const dirs = new Map<string, string>();
  for (const drive of new Set(plan.map((p) => p.drive))) {
    const dir = path.resolve(opt(`dir-${drive}`, ""));
    if (!opt(`dir-${drive}`, "")) throw new Error(`ต้องบอก --dir-${drive} (โฟลเดอร์ทิ้งได้บนไดรฟ์ ${drive})`);
    if (dir[0]!.toUpperCase() !== drive) throw new Error(`--dir-${drive} ต้องอยู่บนไดรฟ์ ${drive}: ${dir}`);
    const low = dir.replace(/\\/g, "/").toLowerCase();
    if (FORBIDDEN_DIRS.some((f) => low.startsWith(f))) throw new Error(`โฟลเดอร์ของเกมจริง ห้ามใช้: ${dir}`);
    mkdirSync(dir, { recursive: true });
    dirs.set(drive, dir);
  }
  const url = `http://127.0.0.1:${port}`;
  let code = "unknown";
  try {
    code = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  } catch {}
  const rows: Array<Record<string, unknown>> = [];
  const series: Record<string, number[][]> = {};
  const watch = opt("stop-if-online", "").replace(/\/$/, "");
  let stopped = "";
  plan: for (let rep = 1; rep <= repeat; rep++) {
    for (const step of plan) {
      if (watch) {
        const live = await health(watch);
        if (!live) {
          stopped = `อ่าน ${watch}/health ไม่ได้: หยุดก่อนรอบนี้`;
          break plan;
        }
        if (Number(live.players) > 0) {
          stopped = `เกมจริงมีผู้เล่น ${live.players} คน: หยุดก่อนรอบนี้`;
          break plan;
        }
      }
      const tag = `${step.drive}${step.bots}-${step.worker ? "on" : "off"}${step.crowd ? "" : "-old"}${step.map ? `-${step.map.replace(/-0?1$/, "")}` : ""}${step.spread === undefined ? "" : step.spread ? "-spread" : "-onespot"}${step.near === undefined ? "" : step.near ? "-near" : "-all"}${repeat > 1 ? `-r${rep}` : ""}`;
      if (await health(url)) throw new Error(`มีเซิร์ฟเวอร์อยู่ที่ ${url} แล้ว: ไม่ยิงเซิร์ฟเวอร์ที่ไม่ได้เปิดเอง`);
      const save = path.join(dirs.get(step.drive)!, `load-${tag}-${process.pid}.sqlite`);
      const out = path.join(dirs.get(step.drive)!, `load-${tag}-${process.pid}.json`);
      const cpu0 = os.cpus();
      const t0 = Date.now();
      const server = await startServer(port, save, step);
      let bots: { code: number | null; tail: string } = { code: null, tail: "" };
      let end: Record<string, any> | undefined;
      try {
        bots = await runBots(url, step, tag, out);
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
      if (!result) {
        rows.push({ tag, error: `bots.mts จบด้วย ${bots.code} ไม่มีผล: ${bots.tail.slice(-400)}` });
        console.log(`[compare ${tag}] ไม่มีผล`);
        continue;
      }
      const m = measureRow(result.windows.server, result.windows.bots);
      const c = end?.commits as Record<string, any> | undefined;
      const w = c?.checkpointWorker as { runs: number; maxMs: number; fallbacks: number; busy: number; errors: number } | undefined;
      const row = {
        tag,
        bots: step.bots,
        drive: step.drive,
        worker: step.worker,
        meadow: step.crowd ? "new" : "old",
        ...(step.map ? { map: step.map } : {}),
        ...(step.near === undefined ? {} : { near: step.near }),
        ...(result.spread ? { spread: result.spread } : {}),
        ...(result.view ? { view: result.view } : {}),
        seconds: Math.round((Date.now() - t0) / 1000),
        joined: result.bots_side.joined,
        joinFailed: result.bots_side.joinFailed,
        botErrors: result.bots_side.errors.length,
        msgErrors: result.server.msgErrors,
        serverCpuPct: result.server.cpuPct,
        systemCpuPct: cpuPct,
        rssMBMax: result.server.rssMB.max,
        measure: m,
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
      rows.push(row);
      series[tag] = (result.windows.server as Array<ServerWindowLike & { loopP50Ms?: number }>)
        .filter((x) => x.phase === "measure")
        .map((x) => [x.loopP50Ms ?? 0, x.loopP99Ms, x.loopMaxMs, x.commits?.all.checkpoints ?? 0, x.commits?.byOperation.applyKillReward?.count ?? 0]);
      console.log(
        `[compare ${tag}] เข้า ${row.joined}/${step.bots} · loop p50 ${m.loopP50Ms} p99 ${m.loopP99Ms.median}/${m.loopP99Ms.worst} max ${m.loopMaxMs} ms · สะดุด ${m.stallWindows}/${m.windows}` +
          ` · tick p95 ${m.tickP95Ms.median}/${m.tickP95Ms.worst} ms · ${m.recvKBpsPerBot} KB/s ต่อบอท · ckpt เกม ${row.gameCheckpoints} worker ${row.workerCheckpoints ?? "-"} · CPU เครื่อง ${cpuPct}%`,
      );
      await sleep(2000);
    }
  }
  if (stopped) console.log(`[compare] ${stopped} (วัดแล้ว ${rows.length} รอบ)`);
  console.log("\n| รอบ | บอท | ไดรฟ์ | worker | เข้า | loop p50 | p99 (มัธยฐาน/แย่สุด) | max | ช่วงสะดุด | ping p95 | tick p95 (มัธยฐาน/แย่สุด) | KB/s ต่อบอท | ckpt เกม (สูงสุด ms) | ckpt worker (สูงสุด ms) | CPU เครื่อง |");
  console.log("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const r of rows as any[]) {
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
  const file = opt("out", "");
  if (file) {
    writeFileSync(
      file,
      `${JSON.stringify(
        {
          code,
          date: new Date().toISOString(),
          machine: { cpu: os.cpus()[0]?.model, cores: os.cpus().length, ramGB: r1(os.totalmem() / 2 ** 30), node: process.version },
          method: `per run: fresh load-server.mts (FULL, --commit-timing, --max 0, UPCLASS_CHECKPOINT_WORKER as listed) with a throwaway save in --dir-<drive>, deleted after; bots.mts town ${opt("town", "0.3")}, warmup ${opt("warmup", "15")} s, measure ${opt("minutes", "1")} min, tail ${opt("tail", "5")} s; numbers from the measure phase in 5 s windows; checkpoint counts over the whole run`,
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
