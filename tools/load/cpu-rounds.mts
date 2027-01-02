// (G18.171 แชมป์ ทีม E 2 ม.ค. 2027) วัดว่า CPU ของเซิร์ฟเวอร์หมดไปกับอะไร ที่ผู้เล่นหลายจำนวน ในเครื่องนี้เท่านั้น (127.0.0.1)
// ต่อรอบ: เปิด load-server.mts ใหม่ (เซฟทิ้ง) → ตัวละครทุกอาชีพมีสกิล อุปกรณ์ และยา (seed-bots.mts) → บอท AUTO กระจายหลายแมพ → เก็บ CPU profile เฉพาะช่วงวัด → ปิดและลบเซฟ
//   node --import tsx tools/load/cpu-rounds.mts --dir <โฟลเดอร์ทิ้งได้บน C> [--bots 30,60,120,200] [--seconds 40] [--warmup 35]
//        [--port 2902] [--town 0.12] [--parts 4] [--label before] [--keep-profiles]
// สวิตช์เซิร์ฟเวอร์ชุดเดียวกับเกมออนไลน์ (มอนใกล้ตัว เหตุการณ์ใกล้ตัว สถานะย่อ ช่องเจ้าของ และทุกแมพที่เปิดแล้ว)
// จำนวนแมพตามจำนวนคน: 30 = 8 · 60 = 12 · 120 = 16 · 200 = 20 (บวกเมือง) ใกล้ของจริงที่ 29 คน 9 ห้อง
import { execFileSync, fork, spawn, type ChildProcess } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cpuTable, KINDS, type CpuProfile, type CpuTable } from "./cpu-profile.mts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const args = process.argv.slice(2);
const opt = (name: string, fallback: string): string => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] !== undefined ? args[i + 1]! : fallback;
};
const dir = opt("dir", "");
if (!dir) {
  console.error("ต้องมี --dir โฟลเดอร์ทิ้งได้");
  process.exit(2);
}
const port = Number(opt("port", "2902"));
const seconds = Number(opt("seconds", "40"));
const warmup = Number(opt("warmup", "35"));
const counts = opt("bots", "30,60,120,200").split(",").map(Number);
const label = opt("label", "run");
const invite = "UPC-LOAD-TEST";

/** ลำดับแมพที่บอทไปก่อนหลัง (ใกล้เมืองก่อน) */
const MAPS = [
  "meadow-01", "hollowwood-01", "forest-stairs-01", "watchtower-01", "caravan-camp-01", "windmill-bluff-01", "amber-root-01", "crystal-cavern-01",
  "plum-ridge-01", "sun-ruins-01", "thunder-plateau-01", "pollen-bells-01", "moon-mirror-01", "wind-rise-01", "ironwhorl-quarry-01", "spirit-wreck-01",
  "embercliff-flats-01", "frostglass-basin-01", "wildwood-01", "shadowveil-pavilion-01",
];
export const SWITCHES = [
  "HOLLOWWOOD", "BELL_PINES", "PLUM_RIDGE", "SUN_RUINS", "WILDWOOD", "WEST_FIELDS", "THUNDER_PLATEAU", "EMBERCLIFF_FLATS", "POLLEN_BELLS", "MOON_MIRROR", "WIND_RISE",
  "CARAVAN_CAMP", "IRONWHORL_QUARRY", "WINDMILL", "SPIRIT_WRECK", "FROSTGLASS_BASIN", "SHADOWVEIL_PAVILION", "WINTERSTORM_PASS", "AMBER_BRIDGE", "CRYSTAL_CAVERN",
  "NEAR_MONSTERS", "AREA_EVENTS", "COMPACT_STATE", "OWNER_FIELDS", "COMBAT_STATS", "CHECKPOINT_WORKER",
] as const;
const mapsFor = (bots: number) => MAPS.slice(0, bots <= 30 ? 8 : bots <= 60 ? 12 : bots <= 120 ? 16 : 20);

function env(): NodeJS.ProcessEnv {
  const e = { ...process.env };
  for (const k of Object.keys(e)) if (k.startsWith("UPCLASS_") || k === "PORT") delete e[k];
  for (const s of SWITCHES) e[`UPCLASS_${s}`] = "1";
  return e;
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const until = <T,>(child: ChildProcess, ev: string, ms: number) => new Promise<T>((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(`รอ ${ev} เกิน ${ms / 1000} วินาที`)), ms);
  const on = (m: unknown) => {
    if ((m as { ev?: string })?.ev !== ev) return;
    clearTimeout(timer);
    child.off("message", on);
    resolve(m as T);
  };
  child.on("message", on);
});

type Health = { players: number; rooms: number; tick: { total: number; totalMs: number; p95Ms: number }; messages: { total: number; totalMs: number }; cpuMicros: { user: number; system: number }; memoryMB: { rss: number }; eventLoop: { lastMinute: { p99Ms: number; maxMs: number } } };
const health = async () => ({ ...((await (await fetch(`http://127.0.0.1:${port}/health`)).json()) as Health), at: Date.now() });
type BotOut = { bots_side: { joined: number; joinFailed: number; deathsPerMinPerBot: number; recvKBpsPerBot: number; attacksPerSec: number; botProcessCpuPct: number; errors: string[]; auto?: unknown; msgsPerSecPerBot: number; patchesPerSecPerBot: number }; coverage: { expected: number; missed: number }; phases: unknown; spread: { atHomePct?: number } };

export interface Round {
  bots: number; rooms: number; players: number; processCpuPct: number; table: CpuTable; tickAvgMs: number; tickP95Ms: number; ticksPerSec: number;
  msgsInPerSec: number; loopP99Ms: number; loopMaxMs: number; rssMB: number; kbPerBot: number; attacksPerSec: number; deathsPerMinPerBot: number; botCpuPct: number[]; missedHits: string; errors: string[]; auto: unknown; msgsPerBot: number; patchesPerBot: number;
}

async function round(bots: number): Promise<Round> {
  const maps = mapsFor(bots);
  const save = path.join(dir, `cpu-${bots}.sqlite`);
  const people = path.join(dir, `people-${bots}.json`);
  execFileSync(process.execPath, ["--import", "tsx", "tools/load/seed-bots.mts", "--save", save, "--out", people, "--bots", String(bots), "--town", opt("town", "0.12"), "--field-map", maps.join(",")], { cwd: root, env: env(), stdio: ["ignore", "ignore", "inherit"] });
  const server = fork(path.join(root, "tools/load/load-server.mts"), [
    "--port", String(port), "--invite", invite, "--save", save, "--max", "0", "--near", "on", "--area", "on", "--field-map", maps.join(","), "--live-rules",
  ], { cwd: root, env: env(), execArgv: ["--import", "tsx"], stdio: ["ignore", "pipe", "inherit", "ipc"] });
  let ready = false;
  server.stdout!.on("data", (d: Buffer) => { if (d.toString().includes('"ev":"load-server"')) ready = true; });
  let gone = false;
  server.once("exit", () => { gone = true; });
  for (let i = 0; i < 240 && !ready && !gone; i++) await sleep(500);
  if (!ready) throw new Error("เปิดเซิร์ฟเวอร์ทดสอบไม่สำเร็จ");
  const parts = Math.max(1, Math.min(Number(opt("parts", "4")), Math.ceil(bots / 30)));
  const outs = Array.from({ length: parts }, (_, k) => path.join(dir, `bots-${bots}-${k + 1}.json`));
  const ramp = 60 * parts;
  const kids = outs.map((out, k) => spawn(process.execPath, [
    "--import", "tsx", "tools/load/bots.mts", "--url", `http://127.0.0.1:${port}`, "--invite", invite, "--bots", String(bots), "--part", `${k + 1}/${parts}`, "--town", opt("town", "0.12"),
    "--minutes", String(seconds / 60), "--warmup", String(warmup), "--ramp", String(ramp), "--tail", "2", "--label", `${label}-${bots}`, "--spread", "on", "--auto", "on", "--maps", String(maps.length),
    "--breakdown", "off", "--people", people, "--out", out,
  ], { cwd: root, env: env(), stdio: ["ignore", "ignore", "inherit"] }));
  try {
    await sleep((ramp * bots) / parts + warmup * 1000 + 3000);
    const a = await health();
    server.send({ cmd: "cpu-start" });
    await until(server, "cpu-started", 10_000);
    await sleep((seconds - 6) * 1000);
    const b = await health();
    const file = path.join(dir, `${label}-${bots}.cpuprofile`);
    const stopped = until<{ ok: boolean }>(server, "cpu-stopped", 60_000);
    server.send({ cmd: "cpu-stop", file });
    if (!(await stopped).ok) throw new Error("เก็บ CPU profile ไม่ได้");
    await Promise.all(kids.map((c) => c.exitCode !== null ? undefined : new Promise((r) => c.once("exit", r))));
    const table = cpuTable(JSON.parse(readFileSync(file, "utf8")) as CpuProfile, 40);
    if (!args.includes("--keep-profiles")) rmSync(file, { force: true });
    const found = outs.map((o) => JSON.parse(readFileSync(o, "utf8")) as BotOut);
    const sec = (b.at - a.at) / 1000, ticks = b.tick.total - a.tick.total;
    const r1 = (n: number) => Math.round(n * 10) / 10, r2 = (n: number) => Math.round(n * 100) / 100;
    const mean = (f: (x: BotOut) => number) => r2(found.reduce((n, x) => n + f(x), 0) / found.length);
    return {
      bots, rooms: b.rooms, players: b.players, processCpuPct: r1((b.cpuMicros.user + b.cpuMicros.system - a.cpuMicros.user - a.cpuMicros.system) / 1e4 / sec), table,
      tickAvgMs: r2((b.tick.totalMs - a.tick.totalMs) / ticks), tickP95Ms: b.tick.p95Ms, ticksPerSec: r1(ticks / sec), msgsInPerSec: r1((b.messages.total - a.messages.total) / sec),
      loopP99Ms: b.eventLoop.lastMinute.p99Ms, loopMaxMs: b.eventLoop.lastMinute.maxMs, rssMB: b.memoryMB.rss, kbPerBot: mean((x) => x.bots_side.recvKBpsPerBot),
      attacksPerSec: r1(found.reduce((n, x) => n + x.bots_side.attacksPerSec, 0)), deathsPerMinPerBot: mean((x) => x.bots_side.deathsPerMinPerBot), botCpuPct: found.map((x) => x.bots_side.botProcessCpuPct),
      missedHits: `${found.reduce((n, x) => n + x.coverage.missed, 0)}/${found.reduce((n, x) => n + x.coverage.expected, 0)}`, errors: found.flatMap((x) => x.bots_side.errors).slice(0, 10),
      auto: found.map((x) => x.bots_side.auto),
      msgsPerBot: found[0]?.bots_side.msgsPerSecPerBot ?? 0, patchesPerBot: found[0]?.bots_side.patchesPerSecPerBot ?? 0,
    };
  } finally {
    for (const c of kids) if (c.exitCode === null) c.kill();
    if (!gone) {
      const left = new Promise((r) => server.once("exit", r));
      server.kill();
      await Promise.race([left, sleep(5000)]);
    }
    await sleep(500);
    for (const s of ["", "-wal", "-shm"]) rmSync(save + s, { force: true });
    for (const o of [...outs, people]) rmSync(o, { force: true });
  }
}

mkdirSync(dir, { recursive: true });
const rounds: Round[] = [];
for (const n of counts) {
  const r = await round(n);
  rounds.push(r);
  writeFileSync(path.join(dir, `${label}.json`), JSON.stringify(rounds, null, 1));
  console.log(`${n} บอท · ${r.rooms} ห้อง · เธรดหลัก ${r.table.busyPct}% · ทั้งโปรเซส ${r.processCpuPct}% · รอบห้องเฉลี่ย ${r.tickAvgMs} ms p95 ${r.tickP95Ms} (${r.ticksPerSec}/วิ) · loop p99 ${r.loopP99Ms} · ${r.kbPerBot} KB/วิ/คน · ตี ${r.attacksPerSec}/วิ · ล้ม ${r.deathsPerMinPerBot}/นาที/คน · พลาดฮิต ${r.missedHits} · บอท CPU ${r.botCpuPct.join("/")}`);
  console.log(`  ข้อความ ${r.msgsPerBot}/วิ/คน สถานะ ${r.patchesPerBot}/วิ/คน ${JSON.stringify(r.auto)}`);
  if (r.errors.length) console.log(`  ${r.errors.join(" | ")}`);
}
console.log(`\n| งาน (% ของหนึ่งคอร์) | ${rounds.map((r) => `${r.bots} บอท`).join(" | ")} |\n|---|${rounds.map(() => "---").join("|")}|`);
for (const k of KINDS) console.log(`| ${k} | ${rounds.map((r) => r.table.kinds[k]).join(" | ")} |`);
console.log(`| **รวมเธรดหลัก** | ${rounds.map((r) => r.table.busyPct).join(" | ")} |`);
const last = rounds.at(-1);
if (last) for (const r of last.table.top.slice(0, 40)) console.log(`${String(Math.round((r.ms / (last.table.seconds * 1000)) * 10000) / 100).padStart(6)}%  ${r.name}  ${r.where}`);
