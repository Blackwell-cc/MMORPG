// (G17.62 แชมป์ 31 ธ.ค. 2026) ดึงชุดสำรองเซฟล่าสุดจากเครื่องเช่ามาเก็บที่คอม และซ้อมกู้คืน
//   node tools/server/pull-backup.mjs                     ดึงชุดล่าสุด ตรวจ แล้วลบชุดเก่าตามกติกา
//   node tools/server/pull-backup.mjs rehearse [ไฟล์]     เปิดสำเนาชุดสำรองเป็นเกมบน 127.0.0.1 แล้วเทียบกับต้นฉบับ (ไม่ใส่ไฟล์ = ชุดล่าสุดในคอม)
//   ตัวเลือก: --config <ไฟล์> --to <โฟลเดอร์ปลายทาง> --from <โฟลเดอร์ในเครื่อง> (ใช้แทนเครื่องเช่าตอนทดสอบ)
// ที่อยู่เครื่อง ผู้ใช้ และพาธกุญแจอ่านจาก ~/.upclass/server.json เท่านั้น (ไม่อยู่ในคลัง ไม่พิมพ์ออกหน้าจอ)
//   { "host": "…", "user": "…", "key": "C:/…", "port": 22, "backups": "/srv/upclass/backups", "to": "D:/…" }  ต้องมี host user key
// การดึงใช้แค่ไฟล์นี้กับ Node 24 และ ssh: คัดลอกไปไว้ที่ ~/.upclass/ แล้วตั้งเวลาได้ ไม่ผูกกับโฟลเดอร์งาน · การซ้อมต้องรันจากคลังที่ npm ci แล้ว
// ผลรอบล่าสุดอยู่ที่ last-pull.txt ในโฟลเดอร์ปลายทาง (รอบที่ตั้งเวลาไว้ไม่มีหน้าต่างให้ดู)
// จบด้วยรหัส 0 = เรียบร้อย · 1 = ไม่สำเร็จ (ชุดเดิมอยู่ครบ) · 2 = ค่าตั้งหรือคำสั่งผิด · 3 = ได้ชุดแล้วแต่ต้องมีคนดู
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { closeSync, copyFileSync, createReadStream, existsSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

/** เก็บทุกชุดของ 14 วันล่าสุดที่มีชุดสำรอง (วันที่ปิดคอมไม่นับ) */
export const KEEP_DAYS = 14;
/** เครื่องเช่าสำรองทุก 24 ชั่วโมง: ชุดล่าสุดเก่ากว่านี้ = การสำรองบนเครื่องเช่าน่าจะหยุด */
export const STALE_HOURS = 30;
/** ไฟล์ระหว่างดึง ชื่อเดียวเสมอ: ดึงพลาดรอบหน้าเขียนทับเอง ไม่ต้องลบอะไรเพิ่ม */
const PART = "latest.part";
const SET = /^game-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})\.sqlite$/;
const DAY = 86_400_000;
/** ใบรับที่เกมกวาดเองทุกครั้งที่เปิด (reward-sweeper pickup-sweeper): ลดได้ ไม่ใช่ของหาย */
const SWEPT = new Set(["applied_rewards", "pickup_requests"]);

class SettingsError extends Error {}
const why = (err) => (err instanceof Error ? err.message : String(err));

/** เวลาในชื่อชุดสำรอง (UTC) · ไม่ใช่ชื่อชุดสำรอง วันที่ไม่มีจริง หรืออยู่ในอนาคต = undefined (ไม่ดึงและไม่ลบ) */
export function setTime(name, now = Date.now()) {
  const m = SET.exec(name);
  if (!m) return undefined;
  const [y, mo, d, h, mi, s] = m.slice(1).map(Number);
  const at = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
  const same = at.toISOString().replace(/[-:]/g, "").slice(0, 15) === `${m[1]}${m[2]}${m[3]}T${m[4]}${m[5]}${m[6]}`;
  return same && at.getTime() <= now + DAY ? at.getTime() : undefined;
}

/** ชุดสำรองในรายชื่อ ใหม่สุดก่อน */
export const setsIn = (names, now) => names.filter((n) => setTime(n, now) !== undefined).sort().reverse();

/** ชื่อที่ลบได้: นอก 14 วันล่าสุดที่มีชุด และไม่ใช่ชุดแรกของสัปดาห์ (จันทร์–อาทิตย์ เวลา UTC เหมือนในชื่อ) */
export function pickRemovals(names, now = Date.now(), keepDays = KEEP_DAYS) {
  const sets = setsIn(names, now);
  const day = (n) => Math.floor(setTime(n, now) / DAY);
  const recent = new Set([...new Set(sets.map(day))].slice(0, keepDays));
  const firstOfWeek = new Map();
  for (const n of sets) firstOfWeek.set(Math.floor((day(n) + 3) / 7), n); // ใหม่ไปเก่า: ตัวท้ายคือชุดแรกของสัปดาห์
  const weekly = new Set(firstOfWeek.values());
  return sets.filter((n) => !recent.has(day(n)) && !weekly.has(n));
}

/** ชุดสำรองในโฟลเดอร์ของคอม เฉพาะไฟล์จริง (ไม่นับโฟลเดอร์หรือทางลัดที่ชื่อเหมือน) */
function localSets(dir, now) {
  if (!existsSync(dir)) return [];
  return setsIn(readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name), now);
}

/** เปิดไฟล์แบบอ่านอย่างเดียว ไม่ทิ้ง -wal -shm ไว้ข้างชุดสำรอง (ใช้กับไฟล์ที่ไม่มีใครเขียนอยู่เท่านั้น) */
function openStill(file) {
  const url = pathToFileURL(resolve(file));
  url.search = "immutable=1";
  return new DatabaseSync(url, { readOnly: true });
}

/** จำนวนแถวของทุกตาราง */
function countRows(db) {
  const names = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").all().map((r) => r.name);
  return Object.fromEntries(names.map((n) => [n, db.prepare(`SELECT COUNT(*) AS n FROM "${n.replaceAll('"', '""')}"`).get().n]));
}

/** ตรวจว่าเป็นเซฟของเกมที่เปิดได้ครบ · ใช้ไม่ได้ = โยนเหตุผล */
export function inspectSet(file) {
  const db = openStill(file);
  try {
    const check = db.prepare("PRAGMA integrity_check").get()?.integrity_check;
    if (check !== "ok") throw new Error(`ไฟล์เสีย (integrity_check: ${String(check).split("\n").slice(0, 2).join(" ")})`);
    const rows = countRows(db);
    if (!("players" in rows)) throw new Error("ไม่มีตารางตัวละคร (ไม่ใช่เซฟของเกม)");
    return { schema: db.prepare("PRAGMA user_version").get().user_version, characters: rows.players, guilds: rows.guilds ?? 0, rows };
  } finally {
    db.close();
  }
}

async function sha256(file) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest("hex");
}

/** อ่าน ~/.upclass/server.json · ข้อความผิดพลาดบอกแค่ชื่อช่อง ไม่พิมพ์ค่า */
export function readServerFile(file) {
  if (!existsSync(file)) throw new SettingsError(`ไม่มีไฟล์ ${file} จึงไม่รู้ว่าเครื่องเช่าอยู่ที่ไหน · สร้างไฟล์ก่อน (ช่อง host user key) ดู docs/beta-deploy.md`);
  let raw;
  try {
    raw = JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  } catch {
    throw new SettingsError(`${file} อ่านไม่ได้: ไม่ใช่ JSON ที่ถูกต้อง`);
  }
  const cfg = { port: 22, backups: "/srv/upclass/backups", ...raw };
  // ค่าเหล่านี้ไปอยู่ในคำสั่ง ssh และคำสั่งบนเครื่องเช่า: รับเฉพาะอักษรที่ไม่มีความหมายพิเศษ
  const rules = { host: /^[a-z0-9][a-z0-9.:-]*$/i, user: /^[a-z_][a-z0-9_-]*$/i, backups: /^\/[\w./-]+$/ };
  for (const [key, rule] of Object.entries(rules)) if (typeof cfg[key] !== "string" || !rule.test(cfg[key])) throw new SettingsError(`${file}: ช่อง ${key} ไม่มีหรือใช้ไม่ได้`);
  if (!Number.isInteger(cfg.port) || cfg.port < 1 || cfg.port > 65535) throw new SettingsError(`${file}: ช่อง port ใช้ไม่ได้`);
  if (typeof cfg.key !== "string" || !existsSync(cfg.key)) throw new SettingsError(`${file}: ช่อง key ไม่มีหรือไม่พบไฟล์กุญแจ`);
  if (cfg.to !== undefined && (typeof cfg.to !== "string" || !cfg.to)) throw new SettingsError(`${file}: ช่อง to ใช้ไม่ได้`);
  return cfg;
}

/** ต้นทาง = โฟลเดอร์ในเครื่อง (ทดสอบ หรือดิสก์ที่ต่อไว้) */
export function folderSource(dir) {
  return {
    list: async () => readdirSync(dir),
    sha256: (name) => sha256(join(dir, name)),
    fetch: async (name, file) => copyFileSync(join(dir, name), file),
  };
}

/** ssh ของ Windows ก่อน (ตัวตั้งเวลาของ Windows ไม่รู้จัก ssh ของ Git) */
function sshProgram() {
  const own = join(process.env.SystemRoot ?? "C:/Windows", "System32/OpenSSH/ssh.exe");
  return [process.platform === "win32" && existsSync(own) ? own : "ssh"];
}

/** ต้นทาง = เครื่องเช่าผ่าน ssh: อ่านอย่างเดียว (ls sha256sum cat) ไม่ถามอะไร ไม่รับเครื่องที่ยังไม่เคยรู้จัก */
export function sshSource(cfg, program = sshProgram()) {
  const options = ["BatchMode=yes", "IdentitiesOnly=yes", "StrictHostKeyChecking=yes", "ConnectTimeout=15", "ServerAliveInterval=15", "ServerAliveCountMax=4"];
  const args = ["-T", "-i", cfg.key, "-p", String(cfg.port), ...options.flatMap((o) => ["-o", o]), `${cfg.user}@${cfg.host}`];
  const hide = (text) => [cfg.host, cfg.user, cfg.key].reduce((t, secret) => t.replaceAll(secret, "…"), text);
  const run = (command, { out = "pipe", minutes = 1 } = {}) =>
    new Promise((done, fail) => {
      const child = spawn(program[0], [...program.slice(1), ...args, command], { stdio: ["ignore", out, "pipe"], windowsHide: true, timeout: minutes * 60_000 });
      let [text, err] = ["", ""];
      child.stdout?.setEncoding("utf8").on("data", (d) => (text += d));
      child.stderr.setEncoding("utf8").on("data", (d) => (err += d));
      child.on("error", (e) => fail(new Error(`เปิดโปรแกรม ssh ไม่ได้ (${e.code ?? "ไม่ทราบเหตุ"})`)));
      child.on("close", (code) => (code === 0 ? done(text) : fail(new Error(`เครื่องเช่าไม่ตอบหรือปฏิเสธ (${code === null ? "หมดเวลา" : `ssh จบด้วยรหัส ${code}`}) ${hide(err.trim()).slice(-300)}`))));
    });
  const at = (name) => `'${cfg.backups.replace(/\/$/, "")}/${name}'`;
  return {
    list: async () => (await run(`ls -1 -- '${cfg.backups}'`)).split(/\r?\n/),
    sha256: async (name) => {
      const sum = /^[0-9a-f]{64}(?=\s)/.exec(await run(`sha256sum -- ${at(name)}`))?.[0];
      if (!sum) throw new Error("เครื่องเช่าไม่ส่งค่าตรวจไฟล์กลับมา");
      return sum;
    },
    fetch: async (name, file) => {
      const fd = openSync(file, "w");
      try {
        await run(`cat -- ${at(name)}`, { out: fd, minutes: 15 });
      } finally {
        closeSync(fd);
      }
    },
  };
}

/**
 * ดึงชุดล่าสุดหนึ่งชุด: เขียน latest.part → เทียบค่าตรวจกับต้นทาง → เปิดตรวจ → เปลี่ยนชื่อ → ตรวจซ้ำ → ค่อยลบชุดเก่า
 * พลาดก่อนเปลี่ยนชื่อ = ชุดเดิมในคอมอยู่ครบ · attention = ได้ชุดแล้วแต่มีเรื่องที่คนต้องดู
 */
export async function pull(source, to, now = Date.now()) {
  const name = setsIn(await source.list(), now)[0];
  if (!name) throw new Error("ต้นทางไม่มีชุดสำรองชื่อแบบ game-YYYYMMDD-HHMMSS.sqlite");
  mkdirSync(to, { recursive: true });
  const before = localSets(to, now);
  const file = join(to, name);
  const want = await source.sha256(name);
  const have = before.includes(name) && (await sha256(file)) === want;
  if (!have) {
    const part = join(to, PART);
    await source.fetch(name, part);
    if ((await sha256(part)) !== want) throw new Error(`${name} มาไม่ครบหรือไม่ตรงกับต้นทาง · ชุดเดิมอยู่ครบ ลองใหม่ได้เลย`);
    try {
      inspectSet(part);
    } catch (err) {
      throw new Error(`${name} บนต้นทางใช้ไม่ได้: ${why(err)} · ชุดเดิมอยู่ครบ`, { cause: err });
    }
    renameSync(part, file);
    // อีกตัวที่ดึงพร้อมกันอาจเขียนทับ .part พอดี: ตรวจไฟล์ที่ชื่อจริงอีกครั้งก่อนลบอะไร
    if ((await sha256(file)) !== want) throw new Error(`${name} เปลี่ยนไประหว่างบันทึก (มีอีกตัวดึงพร้อมกัน) · รอบหน้าจะดึงทับเอง`);
  }
  const info = inspectSet(file);

  const attention = [];
  const hours = Math.floor((now - setTime(name, now)) / 3_600_000);
  if (hours > STALE_HOURS) attention.push(`ชุดล่าสุดบนเครื่องเช่าเก่า ${hours} ชั่วโมงแล้ว การสำรองบนเครื่องเช่าอาจหยุด`);
  const previous = before.find((n) => n < name);
  let had = 0;
  try {
    if (previous) had = inspectSet(join(to, previous)).characters;
  } catch (err) {
    attention.push(`ชุดก่อนหน้า ${previous} เปิดไม่ได้: ${why(err)}`);
  }
  // ตัวละครหายเกินครึ่ง: เก็บชุดเก่าไว้ทั้งหมดจนกว่าคนจะดู
  const shrunk = info.characters * 2 < had;
  if (shrunk) attention.push(`ตัวละครลดจาก ${had} เหลือ ${info.characters} จึงยังไม่ลบชุดเก่า`);
  const removed = shrunk ? [] : pickRemovals(localSets(to, now), now).filter((n) => n !== name);
  for (const old of removed) rmSync(join(to, old));
  return { name, file, fresh: !have, info, removed, kept: localSets(to, now).length, attention };
}

/** เทียบแถวทุกตารางของต้นฉบับกับเซฟที่เกมเปิดแล้ว · คืนรายการที่หายหรือไม่ตรง (ว่าง = ครบ) */
export function compareRows(original, opened) {
  return Object.entries(original).flatMap(([table, n]) => {
    if (!(table in opened)) return [`ตาราง ${table} หายไป`];
    const ok = SWEPT.has(table) ? opened[table] <= n : opened[table] === n;
    return ok ? [] : [`ตาราง ${table} มี ${opened[table]} แถว (ต้นฉบับ ${n})`];
  });
}

const freePort = () =>
  new Promise((done, fail) => {
    const probe = createServer().once("error", fail);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => done(port));
    });
  });

/**
 * ซ้อมกู้คืน: คัดลอกชุดสำรองไปโฟลเดอร์ชั่วคราว เปิดเซิร์ฟเวอร์เกมจริงของคลังนี้บนพอร์ตว่าง 127.0.0.1 แล้วเทียบทุกตาราง
 * ไม่แตะต้นฉบับ ไม่อ่าน .env ไม่ใช้พอร์ตของเกม ไม่เปิดลิงก์ · ปิดเฉพาะตัวที่เปิดเองแล้วลบโฟลเดอร์ชั่วคราว
 */
export async function rehearse(file, repo = fileURLToPath(new URL("../..", import.meta.url))) {
  if (!existsSync(join(repo, "packages/server/src/index.ts"))) throw new SettingsError("การซ้อมต้องรันจากคลังของเกม: node tools/server/pull-backup.mjs rehearse");
  const sum = await sha256(file);
  const original = inspectSet(file);
  const dir = mkdtempSync(join(tmpdir(), "upclass-restore-"));
  let child;
  let closed;
  try {
    const save = join(dir, "game.sqlite");
    copyFileSync(file, save);
    const port = await freePort();
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(UPCLASS_|PORT$)/i.test(k)));
    Object.assign(env, {
      UPCLASS_ENV: "production", UPCLASS_OPEN_BETA: "1", UPCLASS_HOST: "127.0.0.1", PORT: String(port), UPCLASS_VERSION: "restore-rehearsal",
      UPCLASS_SAVE_FILE: save, UPCLASS_LOG_DIR: join(dir, "logs"), UPCLASS_BACKUP_EVERY_HOURS: "0", UPCLASS_BACKUP_DIR: join(dir, "backups"),
      UPCLASS_ACCOUNTS: "1", UPCLASS_NOVICE_ENTRY: "1", UPCLASS_ACCOUNT_ORIGIN: "https://127.0.0.1",
    });
    child = spawn(process.execPath, ["--import", "tsx", "packages/server/src/index.ts"], { cwd: repo, env, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    let log = "";
    let ended = false;
    for (const stream of [child.stdout, child.stderr]) stream.setEncoding("utf8").on("data", (d) => (log = (log + d).slice(-4000)));
    closed = new Promise((done) => {
      child.once("error", (e) => done((ended = true), (log += why(e))));
      child.once("close", () => done((ended = true)));
    });
    const until = Date.now() + 90_000;
    for (;;) {
      if (ended) throw new Error(`เกมเปิดชุดสำรองนี้ไม่ได้:\n${log.trim()}`);
      if (Date.now() > until) throw new Error(`เกมไม่ตอบใน 90 วินาที:\n${log.trim()}`);
      const health = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(1500) }).then((r) => r.json(), () => null);
      if (health?.ok && health.version === "restore-rehearsal") break;
      await new Promise((r) => setTimeout(r, 300));
    }
    // เกมเปิดไฟล์อยู่: อ่านแบบปกติเพื่อเห็นข้อมูลใน -wal ด้วย
    const db = new DatabaseSync(save, { readOnly: true, timeout: 5000 });
    let rows;
    let schema;
    try {
      rows = countRows(db);
      schema = db.prepare("PRAGMA user_version").get().user_version;
    } finally {
      db.close();
    }
    const problems = compareRows(original.rows, rows);
    if ((await sha256(file)) !== sum) problems.push("ไฟล์ต้นฉบับเปลี่ยนไประหว่างซ้อม");
    return { problems, original, opened: { schema, characters: rows.players, guilds: rows.guilds ?? 0, tables: Object.keys(rows).length } };
  } finally {
    child?.kill();
    await closed;
    rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  }
}

async function main() {
  let args;
  try {
    args = parseArgs({ allowPositionals: true, options: { config: { type: "string" }, to: { type: "string" }, from: { type: "string" } } });
  } catch (err) {
    throw new SettingsError(why(err));
  }
  const { values, positionals } = args;
  const [mode = "pull", which, ...extra] = positionals;
  if (!["pull", "rehearse"].includes(mode) || extra.length || (mode === "pull" && which)) throw new SettingsError("ใช้: pull-backup.mjs [--config ไฟล์] [--to โฟลเดอร์] [--from โฟลเดอร์] หรือ pull-backup.mjs rehearse [ไฟล์]");
  const configFile = resolve(values.config ?? join(homedir(), ".upclass", "server.json"));
  // --from หรือซ้อมไฟล์ที่ระบุ ไม่ต้องรู้จักเครื่องเช่า
  const cfg = values.from || (mode === "rehearse" && (which || values.to)) ? undefined : readServerFile(configFile);
  const to = resolve(values.to ?? cfg?.to ?? join(homedir(), ".upclass", "backups"));

  if (mode === "rehearse") {
    const file = which ? resolve(which) : localSets(to)[0] && join(to, localSets(to)[0]);
    if (!file || !existsSync(file)) throw new Error(which ? `ไม่พบไฟล์ ${file}` : `ยังไม่มีชุดสำรองใน ${to} · ดึงก่อน`);
    console.log(`ซ้อมกู้คืนจาก ${file} (เปิดสำเนา ไม่แตะต้นฉบับ)`);
    const r = await rehearse(file);
    console.log(`ต้นฉบับ: ตัวละคร ${r.original.characters} · กิลด์ ${r.original.guilds} · ตาราง ${Object.keys(r.original.rows).length} · รุ่นข้อมูล ${r.original.schema}`);
    console.log(`เปิดเป็นเกม: ตัวละคร ${r.opened.characters} · กิลด์ ${r.opened.guilds} · ตาราง ${r.opened.tables} · รุ่นข้อมูล ${r.opened.schema}`);
    if (r.problems.length) throw new Error(`ซ้อมไม่ผ่าน:\n  ${r.problems.join("\n  ")}`);
    console.log("ซ้อมผ่าน: เกมเปิดชุดนี้ได้และข้อมูลครบ");
    return 0;
  }

  if (values.from && resolve(values.from) === to) throw new SettingsError("--from กับ --to เป็นโฟลเดอร์เดียวกัน: จะลบชุดเก่าของต้นทาง");
  const note = (text) => existsSync(to) && writeFileSync(join(to, "last-pull.txt"), `${new Date().toLocaleString("sv-SE")}\n${text}\n`);
  try {
    const r = await pull(values.from ? folderSource(resolve(values.from)) : sshSource(cfg), to);
    const text = [
      `${r.fresh ? "ดึงแล้ว" : "มีชุดล่าสุดแล้ว"}: ${r.file}`,
      `ตรวจผ่าน: ตัวละคร ${r.info.characters} · กิลด์ ${r.info.guilds} · รุ่นข้อมูล ${r.info.schema} · ในคอมมี ${r.kept} ชุด · ลบชุดเก่า ${r.removed.length}`,
      ...r.attention.map((a) => `ต้องดู: ${a}`),
    ].join("\n");
    note(text);
    console.log(text);
    return r.attention.length ? 3 : 0;
  } catch (err) {
    note(`ไม่สำเร็จ: ${why(err)}`);
    throw err;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(
    (code) => (process.exitCode = code),
    (err) => {
      console.error(`ไม่สำเร็จ: ${why(err)}`);
      process.exitCode = err instanceof SettingsError ? 2 : 1;
    },
  );
}
