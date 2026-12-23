// (G18.74 แชมป์ ทีม H 23 ธ.ค. 2026) ของใช้ร่วมของสคริปต์วัดตัวจำกัดข้อความ (browser-stall.mjs load-heavy.mjs)
// สวิตช์แบบเกมออนไลน์ · เปิดและปิดโปรเซสที่สคริปต์เปิดเอง (ปิดด้วยรหัสโปรเซสของตัวเองเท่านั้น) · พอร์ตว่างที่ไม่ใช่พอร์ตต้องห้าม
// รันด้วย node --import tsx (อ่าน SWITCH_SETS จาก tools/farm-crowd-plan.mts)
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SWITCH_SETS } from "../farm-crowd-plan.mts";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
/** พอร์ตของเจ้าของ เกมออนไลน์ และ tunnel: ห้ามใช้ */
export const FORBIDDEN_PORTS = new Set([2567, 5173, 8080, 8096, 8097, 20249]);
/** สวิตช์ส่งเฉพาะของใกล้ตัวทั้งสี่ตัว (เปิดในเกมออนไลน์) */
export const NEAR_SWITCHES = { UPCLASS_NEAR_MONSTERS: "1", UPCLASS_AREA_EVENTS: "1", UPCLASS_COMPACT_STATE: "1", UPCLASS_OWNER_FIELDS: "1" };
/** การต่อสู้แบบออนไลน์ (UPCLASS_COMBAT_STATS=0 ตามหัว test-server.mts) · คลาสทดลองปิด */
export const ONLINE_COMBAT = { UPCLASS_COMBAT_STATS: "0", UPCLASS_TRIAL_CLASSES: "0" };

/** env ของเซิร์ฟเวอร์ทดสอบ: แมพที่เปิดออนไลน์ + สวิตช์ใกล้ตัว + การต่อสู้ออนไลน์ + extra */
export function liveEnv(extra = {}) {
  // สวิตช์ UPCLASS_* ที่ติดมาจากหน้าต่างที่สั่งรันไม่ใช้ (ผลต้องเหมือนกันทุกเครื่อง)
  const inherited = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("UPCLASS_")));
  const env = { ...inherited, ...SWITCH_SETS.live, ...NEAR_SWITCHES, ...ONLINE_COMBAT, ...extra };
  for (const [k, v] of Object.entries(env)) if (v === undefined) delete env[k];
  return env;
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** พอร์ตว่างจากระบบ (ไม่ใช่พอร์ตต้องห้าม) */
export async function freePort() {
  for (;;) {
    const port = await new Promise((resolve, reject) => {
      const srv = net.createServer();
      srv.unref();
      srv.on("error", reject);
      srv.listen(0, "127.0.0.1", () => {
        const { port: p } = srv.address();
        srv.close(() => resolve(p));
      });
    });
    if (!FORBIDDEN_PORTS.has(port)) return port;
  }
}

/** รอจนพอร์ตรับการเชื่อมต่อ */
export async function waitPort(port, timeoutMs, what = `พอร์ต ${port}`) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    const ok = await new Promise((resolve) => {
      const s = net.connect(port, "127.0.0.1");
      s.once("connect", () => (s.destroy(), resolve(true)));
      s.once("error", () => resolve(false));
    });
    if (ok) return;
    await sleep(300);
  }
  throw new Error(`${what} ไม่เปิดใน ${Math.round(timeoutMs / 1000)} วินาที`);
}

/** เปิดโปรเซส เก็บ stdout+stderr ลงไฟล์ · คืนตัวจับที่ปิดด้วยรหัสโปรเซสของตัวเอง */
export function startProcess(name, cmd, args, { cwd = ROOT, env = process.env, logFile }) {
  const fd = fs.openSync(logFile, "w");
  const proc = spawn(cmd, args, { cwd, env, stdio: ["ignore", fd, fd], windowsHide: true });
  fs.closeSync(fd);
  const exited = new Promise((resolve) => proc.once("exit", (code) => resolve(code)));
  return { name, proc, logFile, exited };
}

/** ปิดโปรเซสที่เปิดเอง (และลูกของมัน เช่น esbuild ของ vite) ด้วยรหัสโปรเซสของตัวเอง */
export async function stopProcess(p) {
  if (!p || p.proc.exitCode !== null || p.proc.signalCode !== null) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(p.proc.pid), "/T", "/F"], { stdio: "ignore" });
  else p.proc.kill("SIGTERM");
  await Promise.race([p.exited, sleep(5000)]);
  if (p.proc.exitCode === null && p.proc.signalCode === null) p.proc.kill("SIGKILL");
}

/** บรรทัดที่ตัวจำกัดข้อความพิมพ์ตอนตัดผู้เล่น (rooms/message-limit.ts) */
export function cutLines(logFile) {
  if (!fs.existsSync(logFile)) return [];
  return fs.readFileSync(logFile, "utf8").split(/\r?\n/).filter((l) => l.includes("[message-limit] cut"));
}

export function makeChecks(log) {
  const results = [];
  return {
    results,
    check(id, title, ok, detail) {
      results.push({ id, title, ok: !!ok, detail });
      log(`${ok ? "ผ่าน" : "ไม่ผ่าน"} · ${id}. ${title} · ${typeof detail === "string" ? detail : JSON.stringify(detail)}`);
    },
  };
}

export function makeLog() {
  const t0 = Date.now();
  return (...m) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1).padStart(6)}s]`, ...m);
}

export function opts(argv) {
  return (name, fallback) => {
    const i = argv.indexOf(`--${name}`);
    return i >= 0 && argv[i + 1] !== undefined && !argv[i + 1].startsWith("--") ? argv[i + 1] : fallback;
  };
}
