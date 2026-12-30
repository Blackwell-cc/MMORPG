// (G18.99 แชมป์ ทีม H 31 ธ.ค. 2026) หาจังหวะสะดุดของเซิร์ฟเวอร์: คัดลอกเซฟ เปิด load-server.mts กับตัววัด (spike-probe.mts) แล้วปล่อยบอท bots.mts
// ผล: คำสั่ง SQLite นานสุด การเก็บกวาดหน่วยความจำ รอบเกมนานสุด และช่วงที่ลูปค้างพร้อมฟังก์ชันที่ทำให้ค้าง
//   node --import tsx tools/load/spikes.mts --base <สำเนาเซฟ> --dir <โฟลเดอร์ชั่วคราว> --bots 10 --minutes 2 --label ก่อน --out ผล.json [--profile] [--cores 2]
// --base ถูกอ่านอย่างเดียว ทุกรอบคัดลอกเป็นไฟล์ใหม่ใน --dir แล้วลบเมื่อจบ · 127.0.0.1 เท่านั้น ห้ามใช้พอร์ตของเกม
// --node-args "--trace-gc" --server-log <ไฟล์> = ดูรายละเอียดการเก็บกวาดหน่วยความจำของ V8
// --cores N = จำกัดเซิร์ฟเวอร์ไว้ N แกน (Windows) ให้ใกล้เครื่องเช่า · --profile ทำให้ช้าลงเล็กน้อย ตัวเลขก่อน/หลังให้ใช้รอบที่ไม่ใส่
import { execFileSync, fork, spawn } from "node:child_process";
import { copyFileSync, createWriteStream, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Span } from "./spike-probe.mts";

const args = process.argv.slice(2);
const opt = (name: string, fallback = "") => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] ?? fallback : fallback; };
const base = opt("base"), dir = opt("dir"), out = opt("out");
if (!base || !dir) throw new Error("ต้องบอก --base (สำเนาเซฟ) และ --dir");
const port = Number(opt("port", "2916"));
if ([2567, 5173, 8097].includes(port)) throw new Error("พอร์ตนี้ห้ามใช้");
const bots = Number(opt("bots", "10")), minutes = Number(opt("minutes", "2")), warmup = Number(opt("warmup", "40")), cores = Number(opt("cores", "0"));
const label = opt("label", "run"), profile = args.includes("--profile");
const maps = opt("maps", "meadow-01,hollowwood-01,forest-stairs-01").split(",");
/** สวิตช์ชุดเดียวกับเบต้า (แมพที่เปิด และการส่งเฉพาะใกล้ตัว) */
const LIVE = Object.fromEntries(["HOLLOWWOOD", "WEST_FIELDS", "CARAVAN_CAMP", "WINDMILL", "AMBER_BRIDGE", "CRYSTAL_CAVERN", "POLLEN_BELLS", "BELL_PINES", "WIND_RISE", "PLUM_RIDGE",
  "NEAR_MONSTERS", "AREA_EVENTS", "COMPACT_STATE", "OWNER_FIELDS"].map((k) => [`UPCLASS_${k}`, "1"]));

mkdirSync(dir, { recursive: true });
const save = path.join(dir, `spike-${process.pid}.sqlite`);
copyFileSync(base, save);
const env = { ...Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^UPCLASS_/i.test(k))), ...LIVE };
const server = fork("tools/load/load-server.mts", ["--port", String(port), "--save", save, "--commit-timing", "--field-map", maps.join(","), "--bot-level", "auto"], {
  env, stdio: ["ignore", "pipe", "inherit", "ipc"], execArgv: ["--import", "tsx", "--import", "./tools/load/spike-probe.mts", ...opt("node-args").split(" ").filter(Boolean)],
});
if (opt("server-log")) server.stdout!.pipe(createWriteStream(opt("server-log")));
const say = <T extends { type: string }>(type: string) => new Promise<T>((ok) => { const f = (m: T) => { if (m?.type === type) { server.off("message", f); ok(m); } }; server.on("message", f); });
try {
  await new Promise<void>((ok, no) => { server.once("exit", (c) => no(new Error(`เซิร์ฟเวอร์ปิด ${c}`))); setTimeout(() => no(new Error(`เซิร์ฟเวอร์ไม่พร้อมใน 60 วินาที (พอร์ต ${port} มีคนใช้อยู่หรือไม่)`)), 60_000).unref(); server.stdout!.on("data", (d) => { if (String(d).includes('"load-server"')) ok(); }); });
  if (cores > 0 && process.platform === "win32") execFileSync("powershell.exe", ["-NoProfile", "-Command", `(Get-Process -Id ${server.pid}).ProcessorAffinity = ${2 ** cores - 1}`]);
  const report = path.join(dir, `bots-${process.pid}.json`);
  const bot = spawn(process.execPath, ["--import", "tsx", "tools/load/bots.mts", "--url", `http://127.0.0.1:${port}`, "--invite", "UPC-LOAD-TEST", "--bots", String(bots), "--town", "0.2", "--auto", "on", "--spread", "on",
    "--maps", String(maps.length), "--warmup", String(warmup), "--minutes", String(minutes), "--tail", "5", "--churn", opt("churn", "4"), "--out", report], { stdio: ["ignore", "ignore", "inherit"] });
  const ended = new Promise<number | null>((ok) => bot.once("exit", ok));
  await new Promise((r) => setTimeout(r, warmup * 1000 + bots * 150));
  const started = say<{ type: string; at: number }>("started");
  server.send({ type: "start", profile });
  const { at: from } = await started;
  await new Promise((r) => setTimeout(r, minutes * 60_000 - 5000));
  const got = say<{ type: string; to: number; slow: Span[]; gc: Span[]; sql: { what: string; n: number; total: number; max: number }[]; blocks: { at: number; ms: number; self: string[]; server: string[] }[]; heap: { heapUsed: number } }>("result");
  server.send({ type: "stop", minMs: Number(opt("min-ms", "15")) });
  const r = await got;
  await ended;
  const b = JSON.parse(readFileSync(report, "utf8")) as { windows?: { server?: Record<string, number>[] } & Record<string, unknown>[] };
  const sec = (r.to - from) / 1000;
  const f = (n: number) => n.toFixed(1);
  const overlap = (list: Span[], s: { at: number; ms: number }) => list.reduce((n, x) => n + Math.max(0, Math.min(x.at + x.ms, s.at + s.ms) - Math.max(x.at, s.at)), 0);
  const major = r.gc.filter((g) => g.what === "major"), minor = r.gc.filter((g) => g.what === "minor");
  const summary = {
    label, bots, sec: Math.round(sec), cores, profile, heapMB: Math.round(r.heap.heapUsed / 1048576),
    topSql: [...r.sql].sort((x, y) => y.max - x.max).slice(0, 10).map((x) => ({ what: x.what, maxMs: +f(x.max), n: x.n, avgMs: +(x.total / x.n).toFixed(3) })),
    topSqlTotal: [...r.sql].sort((x, y) => y.total - x.total).slice(0, 10).map((x) => ({ what: x.what, totalMs: +f(x.total), n: x.n, avgMs: +(x.total / x.n).toFixed(3) })),
    commits: r.sql.filter((x) => x.what.startsWith("COMMIT")).reduce((n, x) => n + x.n, 0),
    gc: { major: major.length, majorMaxMs: +f(Math.max(0, ...major.map((g) => g.ms))), minor: minor.length, minorMaxMs: +f(Math.max(0, ...minor.map((g) => g.ms))), totalMs: +f(r.gc.reduce((n, g) => n + g.ms, 0)), top: [...r.gc].sort((x, y) => y.ms - x.ms).slice(0, 8).map((g) => `${g.what} ${f(g.ms)}`) },
    blocks: [...r.blocks].sort((x, y) => y.ms - x.ms).slice(0, 25).map((s) => ({ ms: +f(s.ms), sqlMs: +f(overlap(r.slow, s)), gcMs: +f(overlap(r.gc, s)), self: s.self, server: s.server })),
    blockCount: r.blocks.length,
    slow: [...r.slow].sort((x, y) => y.ms - x.ms).slice(0, 25).map((s) => ({ ms: +f(s.ms), what: s.what, stack: s.stack })),
  };
  if (out) writeFileSync(out, JSON.stringify({ summary, bots: b }, null, 1));
  console.log(JSON.stringify(summary, null, 1));
} finally {
  if (server.exitCode === null) { const gone = new Promise((r) => server.once("exit", r)); server.kill(); await gone; }
  for (const x of ["", "-wal", "-shm"]) rmSync(save + x, { force: true });
}
