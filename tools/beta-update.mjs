// (G17.23 แชมป์ ทีม F 19 ธ.ค. 2026) อัปเดตเบต้าที่เปิดอยู่เป็นรุ่นใหม่ แบบสำรองก่อน ตรวจหลัง และถอยกลับเองเมื่อพลาด
// ใช้กับเครื่องแชมป์ (Windows) ที่เปิดเบต้าบนพอร์ตเดียวกับลิงก์ชั่วคราว (tunnel ชี้ 127.0.0.1:8080) · ไม่แตะ tunnel
//
//   node tools/beta-update.mjs check    --new <โฟลเดอร์รุ่นใหม่> --old <โฟลเดอร์รุ่นที่เปิดอยู่> --env <ไฟล์ค่าตั้ง>
//   node tools/beta-update.mjs build    --new <โฟลเดอร์> [--ref origin/main]   สร้างโฟลเดอร์ (git worktree) หรือย้ายไปรุ่น --ref + npm ci + build หน้าเกม
//                                       (ไม่ย้ายโฟลเดอร์ที่เบต้ากำลังเปิดอยู่ · อัปเดตครั้งถัดไปใช้โฟลเดอร์ใหม่ และ --old = โฟลเดอร์ที่เปิดอยู่)
//   node tools/beta-update.mjs rehearse --new … --old … --env … [--spare-port 2903]   ซ้อมทั้งขั้นบนสำเนาเซฟ พอร์ตสำรอง ไม่แตะของจริง
//   node tools/beta-update.mjs go       --new … --old … --env … --pid <PID ของเซิร์ฟเวอร์เดิม>   อัปเดตจริง
//   node tools/beta-update.mjs rollback --old … --env … [--restore <ไฟล์สำรอง>]   ถอยกลับเอง
//   node tools/beta-update.mjs start    --new … --env … [--set …]   เปิดเบต้าตอนไม่มีเซิร์ฟเวอร์เปิดอยู่ (เช่น หลังเครื่องรีสตาร์ต) ด้วยการตรวจชุดเดียวกับ go
//   node tools/beta-update.mjs remember --new <โฟลเดอร์ที่เปิดอยู่> --env … [--set …]   (G17.34) จดรุ่นที่เปิดอยู่ลงไฟล์รุ่นล่าสุด ไม่เปิดหรือปิดอะไร
// (G17.34) go / start ผ่าน และ remember = เขียนไฟล์รุ่นล่าสุด (--state ตั้งต้น %USERPROFILE%\.upclass\online-state.json) ให้ tools/open-online.cmd
//   ไฟล์เก็บรุ่น โฟลเดอร์ ที่อยู่ไฟล์ค่าตั้ง --set พอร์ต --tmp ตัววัด tunnel · ลิงก์ (UPCLASS_PUBLIC_ORIGIN UPCLASS_ACCOUNT_ORIGIN) เก็บแค่ชื่อ
//   node tools/beta-update.mjs announce --minutes 5 [--env … --new …]   (G17.42) บอกผู้เล่นในเกมว่าอีก 5 นาทีจะปิดอัปเดต (5–30) · ไม่หยุดเซิร์ฟเวอร์ ไม่แตะเซฟ
//     --news <โฟลเดอร์รุ่นใหม่> = บอกรายการบนสุดของ UPDATE_NEWS ของรุ่นนั้นในแชตพร้อมประกาศ (G17.55)
//   node tools/beta-update.mjs announce --cancel                       ยกเลิกประกาศ · ไม่ใส่ --env/--new = ใช้ที่จดในไฟล์รุ่นล่าสุด · go / start ลบประกาศเอง
//   go เปิดได้เฉพาะเมื่อประกาศ (announce --news) อย่างน้อย 5 นาทีครบเวลาแล้วไม่เกิน 15 นาที ทุกครั้งแม้ไม่มีผู้เล่น (G17.70) · --announced ยังรับได้แต่ไม่เปลี่ยนผล
//   --expect-version <รุ่น> = ไม่ไปต่อถ้าหน้าเกมในโฟลเดอร์ไม่ใช่รุ่นนี้ (ตรวจก่อนแตะเซฟ) · --hidden = start เปิดหน้าต่างซ่อน (เทสต์)
// go/rehearse: --set UPCLASS_ชื่อ=ค่า (ใส่ซ้ำได้) = ค่าตั้งเพิ่มให้รุ่นใหม่โดยไม่แก้ไฟล์ค่าตั้ง เช่น --set UPCLASS_COMBAT_STATS=1 (ถอยกลับเปิดรุ่นเดิมโดยไม่มีค่านี้)
// build: ใส่ --env และ --set ชุดเดียวกับตอนเปิด · สวิตช์แผนที่ถูกฝังในหน้าเกมตอน build (vite define) จึงต้อง build ด้วยค่าเดียวกับเซิร์ฟเวอร์
//   build-info.json จดสวิตช์และแผนที่ที่หน้าเกมเปิด · check/rehearse/go ไม่ไปต่อถ้าไม่ตรงกับเซิร์ฟเวอร์ (รุ่น b0e06865 เคยหลุด: หน้าเกมปิดแผนที่ทั้งหมด)
// ทุกโหมด: --tmp <โฟลเดอร์ชั่วคราว> (แคช tsx ของเซิร์ฟเวอร์และไฟล์ซ้อม ควรอยู่ D:) · --tunnel-metrics 127.0.0.1:20241
//
// go ทำตามลำดับ: ผู้เล่น 0 คน → สำรองเซฟและตรวจชุดสำรอง → ผู้เล่นยัง 0 → หยุด PID เดิม (ต้องเป็นตัวที่ฟังพอร์ตอยู่)
// → เปิดรุ่นใหม่ในหน้าต่างของตัวเอง (ปิดเซสชันผู้ช่วยแล้วยังเปิดอยู่) → ตรวจ /health รุ่น หน้าเกม จำนวนผู้เล่นในเซฟ ลิงก์สาธารณะ
// พลาดหลังหยุดของเดิม = ถอยกลับเอง: ปิดรุ่นใหม่ เซฟถูกอัปรุ่นข้อมูลแล้วกู้ชุดสำรองก่อน เปิดรุ่นเดิมจากโฟลเดอร์ --old
// หยุดเซิร์ฟเวอร์ = จบโปรเซสทันที (ไม่มีบรรทัด stop ในบันทึก) · ข้อมูลที่บันทึกแล้วไม่หาย (แต่ละครั้งเป็นรายการ SQLite) จึงต้องผู้เล่น 0 คน
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statfsSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { parseArgs, parseEnv } from "node:util";
import { clientSwitchNames, clientSwitches, mapDiff, sameMaps, serverVars, stampPages, switchDiff } from "./beta-client-build.mjs";
import { standDown } from "./beta-keep.mjs";
import { startUnit } from "./beta-linux.mjs";
import { portOwner } from "./beta-os.mjs";
import { wmiStart } from "./beta-win.mjs";
import { stillSafeToClose } from "./beta-close-check.mjs";
import { clearNotice, MINUTES_MAX, MINUTES_MIN, nextNews, releaseNews, notDue, noticeFile, readMinutes, writeNotice } from "./update-notice.mjs";
import { builtReleases, fillCheckout, GIT_CTIME, modulesProblem, shareModules, sharingOn } from "./release-share.mjs";
import { knowsSecondAccessory, secondAccessoryToBag } from "./second-accessory.mjs";
import { defaultStateFile, liveOrigins, readState, rollbackSets, siteHost, stateFrom, writeState } from "./online-state.mjs";

const here = fileURLToPath(new URL("..", import.meta.url));
const MODES = ["check", "build", "rehearse", "go", "rollback", "start", "remember", "announce"];
const usage = `ใช้: node tools/beta-update.mjs ${MODES.join("|")} --new <โฟลเดอร์> --old <โฟลเดอร์> --env <ไฟล์> [--pid <PID>] [--ref <git ref>] [--spare-port 2903] [--restore <ไฟล์สำรอง>] [--set UPCLASS_ชื่อ=ค่า] [--tmp <โฟลเดอร์>] [--state <ไฟล์>] [--expect-version <รุ่น>] [--hidden] · ประกาศในเกม: announce --minutes <1–30> | announce --cancel`;

let values;
let mode;
try {
  const parsed = parseArgs({
    allowPositionals: true,
    options: {
      new: { type: "string" },
      old: { type: "string" },
      env: { type: "string" },
      pid: { type: "string" },
      ref: { type: "string" },
      "spare-port": { type: "string" },
      restore: { type: "string" },
      tmp: { type: "string" },
      "tunnel-metrics": { type: "string" },
      set: { type: "string", multiple: true },
      state: { type: "string" },
      "expect-version": { type: "string" },
      hidden: { type: "boolean" },
      minutes: { type: "string" },
      cancel: { type: "boolean" },
      news: { type: "string" },
      announced: { type: "boolean" },
    },
  });
  values = parsed.values;
  mode = parsed.positionals[0] ?? "check";
  if (!MODES.includes(mode) || parsed.positionals.length > 1) throw new Error(`ไม่รู้จักโหมด ${parsed.positionals.join(" ")}`);
} catch (err) {
  console.error(`${err instanceof Error ? err.message : err}\n${usage}`);
  process.exit(2);
}

const say = (msg) => console.log(`[update] ${msg}`);
class StepError extends Error {}
const need = (cond, msg) => {
  if (!cond) throw new StepError(msg);
};
const tmpRoot = resolve(values.tmp ?? tmpdir());
const metrics = values["tunnel-metrics"] ?? "127.0.0.1:20241";
const newRoot = values.new ? resolve(values.new) : undefined;
const oldRoot = values.old ? resolve(values.old) : undefined;
let envFile = values.env ? resolve(values.env) : process.env.UPCLASS_ENV_FILE ? resolve(process.env.UPCLASS_ENV_FILE) : undefined;
const stateFile = resolve(values.state ?? defaultStateFile());

// --set: ค่าที่สคริปต์ใช้ตรวจเอง (เซฟ พอร์ต ที่อยู่หน้าเกม รุ่น ไฟล์ค่าตั้ง) เปลี่ยนไม่ได้ · ค่ามีได้แค่อักษรธรรมดา (ส่งผ่าน cmd)
const LOCKED_SETTINGS = new Set(["UPCLASS_ENV", "UPCLASS_ENV_FILE", "UPCLASS_SAVE_FILE", "UPCLASS_PORT", "UPCLASS_HOST", "UPCLASS_CLIENT_DIST", "UPCLASS_VERSION", "UPCLASS_PLAYTEST"]);
const extraSets = {};
for (const pair of values.set ?? []) {
  const m = /^(UPCLASS_[A-Z0-9_]+)=([A-Za-z0-9_.,:/\\-]*)$/.exec(pair);
  if (!m || LOCKED_SETTINGS.has(m[1])) {
    console.error(`--set ${pair} ใช้ไม่ได้: ต้องเป็น UPCLASS_ชื่อ=ค่า (ค่ามีแค่ตัวอักษร ตัวเลข . , : / \\ - _) และไม่ใช่ ${[...LOCKED_SETTINGS].join(" ")}`);
    process.exit(2);
  }
  extraSets[m[1]] = m[2];
}
/** สวิตช์ที่ /health บอกสถานะได้: ชื่อค่าตั้ง → ช่องใน /health (ช่องไม่มี = รุ่นนั้นยังไม่บอก) */
const HEALTH_SWITCHES = { UPCLASS_COMBAT_STATS: "combatStats", UPCLASS_TRIAL_CLASSES: "trialClasses" };
// เหมือนฝั่งเซิร์ฟเวอร์ (combatStatsFromEnv): ตัดช่องว่าง ตัวเล็ก แล้วเท่ากับ "1" หรือ "true" เท่านั้น ("yes" = ปิด)
const isOn = (v) => ["1", "true"].includes(String(v).trim().toLowerCase());
/** พิมพ์สวิตช์จาก /health · คืนรายการที่ไม่ตรงกับ --set */
function switchMismatches(h, label, wantMaps, sets = extraSets) {
  const out = [];
  if (h && Array.isArray(h.maps)) {
    say(`${label}: /health maps (${h.maps.length}) = ${h.maps.join(" ")}`);
    if (wantMaps && !sameMaps(h.maps, wantMaps)) out.push(mapDiff("แผนที่ในเซิร์ฟเวอร์", h.maps, wantMaps));
  } else if (wantMaps) say(`${label}: /health ยังไม่บอกแผนที่ (รุ่นนี้ไม่มีช่อง maps)`);
  for (const [name, field] of Object.entries(HEALTH_SWITCHES)) {
    if (!h || !(field in h)) continue;
    say(`${label}: /health ${field} = ${h[field]}`);
    if (name in sets && h[field] !== isOn(sets[name])) out.push(`${name}=${sets[name]} แต่ /health ${field} = ${h[field]}`);
  }
  return out;
}

/** ตัวแปรแวดล้อมของโปรเซสลูก: ล้าง UPCLASS_* และ PORT ที่ค้างในหน้าต่างนี้ ใช้ไฟล์ค่าตั้งเดียว · แคช tsx ไปที่ --tmp */
function childEnv(extra = {}) {
  const env = {};
  for (const [k, v] of Object.entries(process.env)) if (!/^(UPCLASS_|PORT$)/i.test(k)) env[k] = v;
  return { ...env, TMP: tmpRoot, TEMP: tmpRoot, ...(envFile ? { UPCLASS_ENV_FILE: envFile } : {}), ...extra };
}

/** ค่าตั้งตามโค้ดของโฟลเดอร์นั้น (รุ่นใหม่/รุ่นเดิมอ่านไฟล์ค่าตั้งเดียวกัน) + เลขรุ่นข้อมูลที่โค้ดนั้นรู้จัก */
function configOf(root, extra = {}) {
  const code = `
    import { pathToFileURL } from "node:url";
    if (process.env.UPCLASS_ENV_FILE) process.loadEnvFile(process.env.UPCLASS_ENV_FILE);
    process.env.UPCLASS_ENV = "production";
    const at = (p) => pathToFileURL(process.cwd() + "/" + p).href;
    const { readBetaConfig } = await import(at("packages/server/src/beta/config.ts"));
    const { SCHEMA_VERSION } = await import(at("packages/server/src/persistence/schema.ts"));
    const c = readBetaConfig(process.env);
    console.log(JSON.stringify({ port: c.port, host: c.host ?? null, saveFile: c.saveFile, clientDist: c.clientDist, backupDir: c.backup.dir,
      logDir: c.logDir ?? null, invites: c.inviteCodes.size, maxPlayers: c.maxPlayers, version: c.version, schema: SCHEMA_VERSION }));`;
  const r = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", code], { cwd: root, env: childEnv(extra), encoding: "utf8", windowsHide: true });
  need(r.status === 0, `อ่านค่าตั้งด้วยโค้ดใน ${root} ไม่ได้ (${r.error?.message ?? r.signal ?? `รหัส ${r.status}`}): ${(r.stderr || r.stdout || "").trim().split("\n").slice(-3).join(" ")}`);
  return JSON.parse(r.stdout.trim().split("\n").at(-1));
}

async function health(port, timeoutMs = 1500) {
  try {
    const r = await fetch(`http://127.0.0.1:${port}/health`, { signal: AbortSignal.timeout(timeoutMs) });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

// powershell() portOwner() wmiStart() อยู่ใน beta-win.mjs (G17.34 ใช้ร่วมกับ open-online)

/** ตรวจเซฟแบบอ่านอย่างเดียว (เหมือน inspectSave): ใช้ได้ไหม รุ่นข้อมูล จำนวนผู้เล่น */
function inspect(file) {
  if (!existsSync(file)) return { ok: false, problem: "ไม่มีไฟล์", schema: 0, players: 0 };
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    const check = db.prepare("PRAGMA integrity_check").get();
    const schema = db.prepare("PRAGMA user_version").get().user_version;
    const players = db.prepare("SELECT COUNT(*) AS n FROM players").get().n;
    return { ok: check?.integrity_check === "ok", problem: check?.integrity_check, schema, players };
  } catch (err) {
    return { ok: false, problem: err instanceof Error ? err.message : String(err), schema: 0, players: 0 };
  } finally {
    db.close();
  }
}

/** ชื่อลิงก์ชั่วคราวที่เปิดอยู่ (อ่านจากตัวเลขของ cloudflared ในเครื่อง) · ไม่มี = null */
async function tunnelHost() {
  // (G17.61) มีชื่อเว็บถาวรในค่าตั้ง (เครื่องเช่า) = ตรวจผ่านชื่อนั้น ไม่ต้องถาม cloudflared
  const site = siteHost(envFile && existsSync(envFile) ? parseEnv(readFileSync(envFile, "utf8")) : {}, extraSets);
  if (site) return site;
  try {
    const r = await fetch(`http://${metrics}/quicktunnel`, { signal: AbortSignal.timeout(1500) });
    return (await r.json()).hostname || null;
  } catch {
    return null;
  }
}

/** (G17.41) ที่อยู่เว็บในค่าตั้งเป็นลิงก์ชั่วคราวเก่า: ใช้ลิงก์ที่เปิดอยู่แทน (ก่อนอ่านค่าตั้งของรุ่นใหม่) */
async function useLiveOrigins() {
  const fixed = liveOrigins(parseEnv(readFileSync(envFile, "utf8")), extraSets, await tunnelHost());
  Object.assign(extraSets, fixed);
  if (Object.keys(fixed).length) say(`ที่อยู่เว็บในค่าตั้งเป็นลิงก์เก่า ใช้ลิงก์ที่เปิดอยู่แทน: ${Object.keys(fixed).join(" ")}`);
}

/** (G17.41) ด่านเข้าสู่ระบบต้องรับลิงก์ที่เปิดอยู่: ส่งคำขอเปล่าผ่านลิงก์ · 403 = ผู้เล่นเข้าสู่ระบบไม่ได้ */
async function loginGateOpen(hostname) {
  try {
    const link = `https://${hostname}`;
    const r = await fetch(`${link}/account-api/ticket`, { method: "POST", headers: { origin: link, "content-type": "application/json" }, body: "{}", signal: AbortSignal.timeout(8000) });
    say(`ด่านเข้าสู่ระบบผ่านลิงก์ตอบ ${r.status}`);
    return r.status !== 403;
  } catch (err) {
    say(`ตรวจด่านเข้าสู่ระบบผ่านลิงก์ไม่ได้: ${err instanceof Error ? err.message : err}`);
    return true;
  }
}

/** ลิงก์สาธารณะของ tunnel (อ่านจากตัวเลขของ cloudflared ในเครื่อง) แล้วถาม /health ผ่านลิงก์นั้น */
async function publicHealth() {
  const hostname = await tunnelHost();
  if (!hostname) return { hostname: null, health: null };
  for (let i = 0; i < 6; i++) {
    try {
      const r = await fetch(`https://${hostname}/health`, { signal: AbortSignal.timeout(8000) });
      if (r.ok) return { hostname, health: await r.json() };
    } catch {
      // ลองใหม่ (ขอบเครือข่ายของ Cloudflare ช้าบ้าง)
    }
    await sleep(5000);
  }
  return { hostname, health: null };
}

/** สำรองด้วย beta:backup ของรุ่นใหม่ (ไฟล์ค่าตั้งเดียวกัน) แล้วตรวจชุดสำรองเอง */
function backupNow(root, extraEnv = {}) {
  const r = spawnSync(process.execPath, [join(root, "tools/beta-backup.mjs")], { cwd: root, env: childEnv(extraEnv), encoding: "utf8", windowsHide: true });
  process.stdout.write(r.stdout ?? "");
  need(r.status === 0, `สำรองไม่ผ่าน: ${(r.stderr ?? "").trim()}`);
  const file = /สำรองแล้ว: (.+?) \(/.exec(r.stdout ?? "")?.[1];
  need(file && existsSync(file), "หาไฟล์สำรองที่เพิ่งทำไม่เจอ");
  const info = inspect(file);
  need(info.ok, `ชุดสำรองตรวจไม่ผ่าน: ${info.problem}`);
  say(`ชุดสำรอง ${file} · ใช้ได้ · รุ่นข้อมูล ${info.schema} · ผู้เล่น ${info.players}`);
  return { file, ...info };
}

/**
 * เปิด beta-start --no-build ในหน้าต่างของตัวเองผ่าน WMI (Win32_Process.Create): ไม่ใช่ลูกของหน้าต่างนี้
 * ปิดหน้าต่างคำสั่งหรือเซสชันผู้ช่วยแล้วเซิร์ฟเวอร์ยังอยู่ · หยุดเองได้ด้วย Ctrl+C ในหน้าต่างนั้น
 * hidden = ซ้อม (ไม่โชว์หน้าต่าง ส่งข้อความลงไฟล์ consoleLog)
 */
function startServer(root, { title, overrides = {}, hidden = false, consoleLog }) {
  mkdirSync(tmpRoot, { recursive: true });
  const sets = { UPCLASS_ENV_FILE: envFile, TMP: tmpRoot, TEMP: tmpRoot, ...overrides };
  if (process.platform !== "win32") {
    // (G17.61) Linux: หน่วยของ systemd ฝั่งผู้ใช้ · ตัดการเชื่อมต่อแล้วยังเปิดอยู่ · ดูข้อความด้วย journalctl --user -u <หน่วย>
    const { ok, unit, pid, err } = startUnit({ title, dir: root, env: sets, args: [process.execPath, "tools/beta-start.mjs", "--no-build"], consoleLog });
    need(ok, `เปิดเซิร์ฟเวอร์ผ่าน systemd ไม่ได้: ${err}`);
    say(`หน่วย systemd: ${unit}`);
    return pid;
  }
  for (const v of Object.values(sets)) need(!/["&|<>^%]/.test(String(v)), `ค่าที่ส่งให้หน้าต่างใหม่มีอักษรพิเศษ: ${v}`);
  const setPart = Object.entries(sets).map(([k, v]) => `set "${k}=${v}"`).join(" & ");
  const run = `"${process.execPath}" tools\\beta-start.mjs --no-build${consoleLog ? ` > "${consoleLog}" 2>&1` : ""}`;
  const commandLine = `cmd.exe ${hidden ? "/c" : "/k"} title ${title} & ${setPart} & ${run}`;
  const { ok, rv, pid, err } = wmiStart(commandLine, root, hidden ? 0 : 1);
  need(ok, `เปิดหน้าต่างเซิร์ฟเวอร์ไม่ได้ (Win32_Process.Create ${rv}): ${err}`);
  return pid;
}

/**
 * รอจนพอร์ตตอบรุ่นที่ต้องการ · pid = โปรเซสที่เพิ่งเปิด (G17.61 บน Linux คือตัวเกมเอง): หายไปแล้ว = ไม่รอจนครบเวลา
 * (Windows เป็นหน้าต่าง cmd ที่ค้างไว้ให้อ่านข้อความ จึงไม่เคยหาย) · หายติดกัน 3 รอบเพื่อไม่ตัดสินตอนหน่วยกำลังเปลี่ยนโปรเซส
 */
async function waitUp(port, version, ms = 90_000, pid = 0) {
  const until = Date.now() + ms;
  let last = null;
  let gone = 0;
  while (Date.now() < until) {
    last = await health(port);
    if (last?.ok && last.version === version) return last;
    gone = pid && !last && !alive(pid) ? gone + 1 : 0;
    if (gone >= 3) throw new StepError(`เซิร์ฟเวอร์ (PID ${pid}) ปิดตัวเองก่อนพอร์ต ${port} จะตอบ ดูเหตุในบันทึกของหน่วย: journalctl --user -n 40`);
    await sleep(1000);
  }
  throw new StepError(`พอร์ต ${port} ไม่ขึ้นรุ่น ${version} ใน ${ms / 1000} วินาที (ล่าสุด ${last ? `รุ่น ${last.version}` : "ไม่ตอบ"})`);
}

/** โปรเซสยังอยู่ไหม · เป็นของผู้ใช้อื่น (EPERM) = ยังอยู่ */
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (err) {
    return err.code === "EPERM";
  }
};

async function waitDown(port, ms = 20_000) {
  const until = Date.now() + ms;
  while (Date.now() < until) {
    if (!portOwner(port)) return;
    await sleep(500);
  }
  throw new StepError(`พอร์ต ${port} ยังมีโปรเซสฟังอยู่หลัง ${ms / 1000} วินาที`);
}

/** หยุดเฉพาะเซิร์ฟเวอร์เบต้าที่ฟังพอร์ตนี้อยู่จริง (PID ตรงและเปิดด้วย beta-start.mjs) */
async function stopServer(port, pid) {
  const owner = portOwner(port);
  need(owner, `ไม่มีโปรเซสฟังพอร์ต ${port}`);
  need(pid === undefined || owner.pid === pid, `PID ${pid} ไม่ใช่ตัวที่ฟังพอร์ต ${port} (ตัวจริง ${owner.pid}) ไม่หยุด`);
  need(/beta-start\.mjs/.test(owner.cmd ?? ""), `โปรเซส ${owner.pid} ไม่ใช่ beta-start.mjs (${owner.cmd}) ไม่หยุด`);
  process.kill(owner.pid);
  await waitDown(port);
  say(`หยุดเซิร์ฟเวอร์ PID ${owner.pid} แล้ว พอร์ต ${port} ว่าง`);
}

/** (G17.44) เซิร์ฟเวอร์ที่ล้มไปแล้วและตัวเฝ้ากำลังจะเปิดใหม่บนเซฟนี้: สั่งเลิกก่อนเปิดรุ่นอื่นหรือกู้เซฟ */
function cancelRestart(saveFile) {
  const pid = standDown(saveFile);
  if (pid !== undefined) say(`เซิร์ฟเวอร์เดิมล้มและกำลังจะเปิดใหม่เอง (ตัวเฝ้า PID ${pid}) สั่งเลิกแล้ว`);
}

function smoke(root, port) {
  const r = spawnSync(process.execPath, ["--import", "tsx", "tools/beta-smoke.mts", "--url", `http://127.0.0.1:${port}`, "--no-join"], {
    cwd: root,
    env: childEnv(),
    encoding: "utf8",
    windowsHide: true,
  });
  const lines = (r.stdout ?? "").trim().split("\n");
  const failed = lines.filter((l) => l.startsWith("ไม่ผ่าน"));
  say(`ตรวจหน้าใส่รหัส (beta:smoke --no-join): ผ่าน ${lines.length - failed.length} ข้อ ไม่ผ่าน ${failed.length} ข้อ`);
  for (const l of failed) say(`  ${l}`);
  need(r.status === 0 && failed.length === 0, "beta:smoke ไม่ผ่าน");
}

/** build-info.json ของหน้าเกม (ไม่มี/อ่านไม่ได้ = null) */
function buildInfoOf(dist) {
  try {
    return JSON.parse(readFileSync(join(dist, "build-info.json"), "utf8"));
  } catch {
    return null;
  }
}

/** แผนที่ที่โค้ดของโฟลเดอร์นั้นเปิด เมื่อตั้งค่า vars (ตาราง MAP_ROOMS ชุดเดียวกับที่เซิร์ฟเวอร์และหน้าเกมใช้) */
function mapsOf(root, vars) {
  const code = `
    import { pathToFileURL } from "node:url";
    const { MAP_ROOMS } = await import(pathToFileURL(process.cwd() + "/packages/shared/src/data/world.ts").href);
    console.log(JSON.stringify(Object.keys(MAP_ROOMS).sort()));`;
  const env = childEnv(vars);
  delete env.UPCLASS_ENV_FILE;
  const r = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", code], { cwd: root, env, encoding: "utf8", windowsHide: true });
  need(r.status === 0, `อ่านรายการแผนที่ของ ${root} ไม่ได้: ${(r.stderr ?? "").trim().split("\n").slice(-2).join(" ")}`);
  return JSON.parse(r.stdout.trim().split("\n").pop());
}

/** สวิตช์ที่หน้าเกมของโฟลเดอร์นั้นควรฝัง เมื่อตั้งค่า vars */
function switchesOf(root, vars) {
  const file = join(root, "packages/client/vite.config.ts");
  return clientSwitches(existsSync(file) ? clientSwitchNames(readFileSync(file, "utf8")) : [], vars);
}

/** ชื่อ UPCLASS_* ที่โค้ดอ่าน (ใช้เทียบว่ารุ่นใหม่มีสวิตช์ใหม่ที่ .env ยังไม่ตั้งไหม) */
function envNamesIn(root) {
  const names = new Set();
  const walk = (dir) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (/\.(ts|mts|mjs)$/.test(e.name)) for (const m of readFileSync(p, "utf8").matchAll(/\bUPCLASS_[A-Z0-9_]+\b/g)) names.add(m[0]);
    }
  };
  for (const d of ["packages/server/src", "packages/shared/src"]) if (existsSync(join(root, d))) walk(join(root, d));
  return names;
}

const freeGB = (path) => {
  try {
    const s = statfsSync(path);
    return Math.round(((s.bavail * s.bsize) / 1024 ** 3) * 100) / 100;
  } catch {
    return null;
  }
};

/** ตรวจทุกอย่างแบบอ่านอย่างเดียว · คืนค่าที่โหมดอื่นใช้ต่อ */
async function check() {
  need(envFile && existsSync(envFile), `ไม่พบไฟล์ค่าตั้ง ${envFile ?? "(ใส่ --env)"}`);
  need(newRoot && existsSync(join(newRoot, "tools/beta-start.mjs")), `ไม่พบรุ่นใหม่ที่ ${newRoot ?? "(ใส่ --new)"}`);
  await useLiveOrigins();
  const fileEnv = parseEnv(readFileSync(envFile, "utf8"));
  const shown = Object.entries(fileEnv).map(([k, v]) => (/(_FILE|_DIR|_EVERY_HOURS|_KEEP|_MAX_PLAYERS|^PORT|_PORT|_HOST)$/.test(k) || v === "1" ? `${k}=${v}` : `${k}=<ซ่อน>`));
  say(`ไฟล์ค่าตั้ง ${envFile}: ${shown.join(" · ")}`);
  const fresh = configOf(newRoot, extraSets);
  // (G17.34) ดับเบิลคลิกเปิดเกม: หน้าเกมในโฟลเดอร์ต้องเป็นรุ่นที่จดไว้ (ตรวจก่อนแตะเซฟ)
  const expect = values["expect-version"];
  need(!expect || fresh.version === expect, `หน้าเกมใน ${newRoot} เป็นรุ่น ${fresh.version} ไม่ใช่รุ่นที่จดไว้ ${expect}`);
  if (Object.keys(extraSets).length) say(`ค่าตั้งเพิ่มให้รุ่นใหม่ (--set): ${Object.entries(extraSets).map(([k, v]) => `${k}=${v}`).join(" ")}`);
  say(`รุ่นใหม่ ${newRoot}: รุ่น ${fresh.version} · รุ่นข้อมูล ${fresh.schema} · พอร์ต ${fresh.port} · เซฟ ${fresh.saveFile} · รหัสเชิญ ${fresh.invites} · ผู้เล่นสูงสุด ${fresh.maxPlayers} · บันทึก ${fresh.logDir ?? "(รุ่นนี้ยังไม่มี G17.22)"}`);
  need(existsSync(join(fresh.clientDist, "index.html")) && fresh.version !== "dev", `รุ่นใหม่ยังไม่ได้ build (สั่ง build ก่อน): ${fresh.clientDist}`);
  // หน้าเกมต้อง build ด้วยสวิตช์ชุดเดียวกับที่เซิร์ฟเวอร์จะเปิด (ไฟล์ค่าตั้ง + --set)
  const vars = serverVars(fileEnv, extraSets);
  const wantMaps = mapsOf(newRoot, vars);
  const info = buildInfoOf(fresh.clientDist);
  say(`แผนที่ที่เซิร์ฟเวอร์รุ่นใหม่จะเปิด (${wantMaps.length}): ${wantMaps.join(" ")}`);
  const rebuild = "สั่ง build ใหม่ด้วย --env และ --set ชุดเดียวกับตอนเปิด";
  need(Array.isArray(info?.maps), `หน้าเกมรุ่นใหม่ไม่ได้จดว่า build ด้วยแผนที่ชุดไหน (build ด้วยวิธีอื่น) · ${rebuild}`);
  need(sameMaps(info.maps, wantMaps), `หน้าเกมกับเซิร์ฟเวอร์รุ่นใหม่เปิดแผนที่ไม่ตรงกัน: ${mapDiff("หน้าเกม", info.maps, wantMaps)} · ${rebuild}`);
  const swDiff = switchDiff(info.switches, switchesOf(newRoot, vars));
  need(swDiff && swDiff.length === 0, `สวิตช์ในหน้าเกมรุ่นใหม่ไม่ตรง: ${swDiff ? swDiff.join(" · ") : "ไม่ได้จด"} · ${rebuild}`);
  say(`หน้าเกมรุ่นใหม่ build ด้วยแผนที่ชุดเดียวกัน · สวิตช์ที่เปิด: ${Object.entries(info.switches).filter(([, v]) => v === "1").map(([k]) => k).join(" ") || "-"}`);
  let old = null;
  if (oldRoot) {
    old = configOf(oldRoot);
    old.sets = rollbackSets(readState(stateFile), old.version, extraSets);
    say(`รุ่นเดิมสำหรับถอยกลับ ${oldRoot}: รุ่น ${old.version} · รุ่นข้อมูล ${old.schema} · หน้าเกม ${existsSync(join(old.clientDist, "index.html")) ? "มี" : "ไม่มี"}`);
    need(existsSync(join(old.clientDist, "index.html")), `รุ่นเดิมไม่มีหน้าเกมที่ build แล้ว ถอยกลับไม่ได้: ${old.clientDist}`);
    need(old.saveFile === fresh.saveFile && old.port === fresh.port, "รุ่นใหม่กับรุ่นเดิมอ่านเซฟหรือพอร์ตคนละที่");
    // (G17.38) ถอยกลับเปิดรุ่นเดิมด้วยค่าตั้งเสริมที่จดไว้ตอนเปิดรุ่นนั้น · แค่เตือน: ถอยกลับเป็นทางหนีไฟ
    const oldInfo = buildInfoOf(old.clientDist);
    const oldWant = (old.maps = mapsOf(oldRoot, serverVars(fileEnv, old.sets)));
    if (!Array.isArray(oldInfo?.maps)) say(`เตือน: หน้าเกมรุ่นเดิมไม่ได้จดแผนที่ ถอยกลับแล้วแผนที่ในหน้าเกมอาจไม่ตรงเซิร์ฟเวอร์ (เซิร์ฟเวอร์เดิมเปิด ${oldWant.length} แผนที่)`);
    else if (!sameMaps(oldInfo.maps, oldWant)) say(`เตือน: ถอยกลับแล้ว${mapDiff("หน้าเกมรุ่นเดิม", oldInfo.maps, oldWant)}`);
    const oldNames = envNamesIn(oldRoot);
    const added = [...envNamesIn(newRoot)].filter((n) => !oldNames.has(n));
    if (added.length) say(`ชื่อค่าตั้งที่รุ่นใหม่เพิ่มมา (ไฟล์ค่าตั้ง${added.some((n) => n in fileEnv) ? "ตั้งบางตัวแล้ว" : "ยังไม่ตั้ง"}): ${added.join(" ")}`);
  }
  const live = await health(fresh.port);
  const owner = portOwner(fresh.port);
  say(live ? `ตอนนี้: รุ่น ${live.version} · ผู้เล่น ${live.players} · ห้อง ${live.rooms} · เปิดมา ${live.uptimeSec} วิ` : `ตอนนี้: พอร์ต ${fresh.port} ไม่ตอบ /health`);
  say(owner ? `ฟังพอร์ต ${fresh.port}: PID ${owner.pid} · ${owner.cmd}` : `ไม่มีโปรเซสฟังพอร์ต ${fresh.port}`);
  if (live && old && live.version !== old.version) say(`หมายเหตุ: รุ่นที่เปิดอยู่ (${live.version}) ไม่ตรงหน้าเกมในโฟลเดอร์รุ่นเดิม (${old.version}) ถอยกลับจะได้ ${old.version}`);
  const save = inspect(fresh.saveFile);
  say(`เซฟ: ${save.ok ? "ใช้ได้" : `เสีย (${save.problem})`} · รุ่นข้อมูล ${save.schema} · ผู้เล่น ${save.players}`);
  need(save.ok, "เซฟตรวจไม่ผ่าน ไม่อัปเดต");
  if (fresh.schema > save.schema) say(`รุ่นใหม่จะอัปรุ่นข้อมูล ${save.schema} → ${fresh.schema} ตอนเปิด: ถอยกลับต้องกู้ชุดสำรองก่อน (สคริปต์ทำเอง)`);
  need(fresh.schema >= save.schema, `เซฟรุ่นข้อมูล ${save.schema} ใหม่กว่ารุ่นใหม่ (${fresh.schema}) เปิดไม่ได้`);
  const pub = await publicHealth();
  say(pub.hostname ? `ลิงก์สาธารณะ https://${pub.hostname} · ${pub.health ? `ตอบรุ่น ${pub.health.version}` : "ไม่ตอบ"}` : `ไม่พบลิงก์ชั่วคราว (ถาม ${metrics} ไม่ได้)`);
  say(`ที่ว่าง: ดิสก์เซฟ ${freeGB(dirname(fresh.saveFile))} GB · โฟลเดอร์ชั่วคราว ${freeGB(tmpRoot)} GB (${tmpRoot})`);
  return { fresh, old, live, owner, save, pub, wantMaps };
}

async function rollback(old, port, restoreFile) {
  need(oldRoot && old, "ถอยกลับต้องมี --old");
  cancelRestart(old.saveFile);
  const owner = portOwner(port);
  if (owner) await stopServer(port);
  const save = inspect(old.saveFile);
  if (!save.ok || save.schema > old.schema) {
    need(restoreFile, `เซฟ${save.ok ? `เป็นรุ่นข้อมูล ${save.schema} ใหม่กว่ารุ่นเดิม (${old.schema})` : "เสีย"}: ต้องกู้ชุดสำรองก่อน ใส่ --restore <ไฟล์สำรอง>`);
    say(`กู้ชุดสำรอง ${restoreFile} ก่อนเปิดรุ่นเดิม`);
    const r = spawnSync(process.execPath, [join(newRoot ?? oldRoot, "tools/beta-restore.mjs"), restoreFile, "--yes"], { cwd: newRoot ?? oldRoot, env: childEnv(), encoding: "utf8", windowsHide: true });
    process.stdout.write(r.stdout ?? "");
    need(r.status === 0, `กู้ไม่ผ่าน: ${(r.stderr ?? "").trim()}`);
  }
  if (!knowsSecondAccessory(oldRoot)) say(`รุ่นเดิมไม่มีช่องประดับ 2: ย้ายกลับกระเป๋า ${secondAccessoryToBag(old.saveFile)} ชิ้น`); // (G7.205)
  const pid = startServer(oldRoot, { title: `UPCLASS beta ${port} rollback ${old.version}`, overrides: old.sets });
  say(`เปิดรุ่นเดิมในหน้าต่างใหม่ (cmd PID ${pid}) รอ /health…`);
  await waitUp(port, old.version, undefined, pid);
  smoke(newRoot ?? oldRoot, port);
  const after = inspect(old.saveFile);
  say(`ถอยกลับแล้ว: รุ่น ${old.version} · ผู้เล่นในเซฟ ${after.players} · PID ${portOwner(port)?.pid}`);
}

/** (G17.34) จดรุ่นที่เปิดอยู่ให้ open-online · เขียนไม่ได้ = เตือน (การอัปเดตหรือการเปิดผ่านแล้ว ไม่นับว่าพลาด) */
function rememberRelease(fresh, by) {
  const { state, problem } = stateFrom({
    version: fresh.version,
    folder: newRoot,
    env: envFile,
    sets: extraSets,
    tmp: tmpRoot,
    port: fresh.port,
    tunnelMetrics: metrics,
    by,
  });
  if (!state) {
    say(`เตือน: ไม่จดไฟล์รุ่นล่าสุด (${problem}) · ดับเบิลคลิกเปิดเกมจะใช้รุ่นเดิมที่จดไว้`);
    return false;
  }
  try {
    writeState(stateFile, state);
  } catch (err) {
    say(`เตือน: เขียนไฟล์รุ่นล่าสุด ${stateFile} ไม่ได้: ${err instanceof Error ? err.message : err}`);
    return false;
  }
  say(`จดรุ่นล่าสุด ${fresh.version} ลง ${stateFile} (ดับเบิลคลิก tools/open-online.cmd จะเปิดรุ่นนี้)`);
  return true;
}

/**
 * (G17.42) ประกาศก่อนปิดอัปเดต: เขียนหรือลบไฟล์ข้างเซฟเท่านั้น เซิร์ฟเวอร์ที่เปิดอยู่อ่านเองแล้วบอกผู้เล่นทุกห้อง
 * ไม่หยุดเซิร์ฟเวอร์ ไม่เปิดเซฟ ไม่ตัดสินเวลาอัปเดต (go ยังต้องผู้เล่น 0 คน)
 */
async function announce() {
  const minutes = readMinutes(values.minutes);
  need(values.cancel ? values.minutes === undefined : minutes !== undefined, `announce ต้องใส่ --minutes <${MINUTES_MIN}–${MINUTES_MAX}> หรือ --cancel อย่างใดอย่างหนึ่ง`);
  const remembered = envFile && (newRoot ?? oldRoot) ? undefined : readState(stateFile).state;
  envFile ??= remembered && resolve(remembered.env);
  const root = newRoot ?? oldRoot ?? remembered?.folder;
  need(envFile && existsSync(envFile) && root, "ไม่รู้ว่าเซฟอยู่ที่ไหน: ใส่ --env <ไฟล์ค่าตั้ง> และ --new <โฟลเดอร์ที่เปิดอยู่>");
  const cfg = configOf(root);
  need(existsSync(dirname(cfg.saveFile)), `ไม่พบโฟลเดอร์เซฟ ${dirname(cfg.saveFile)}`);
  const file = noticeFile(cfg.saveFile);
  let id = null;
  if (values.cancel) say(clearNotice(file) ? "ยกเลิกประกาศแล้ว" : "ไม่มีประกาศค้างอยู่");
  else {
    const next = values.news ? await nextNews(resolve(values.news)) : undefined;
    const notice = writeNotice(file, minutes, Date.now(), next);
    id = notice.id;
    if (next) say(`บอกรายละเอียดในแชตด้วย: ${next.title} (${next.items.length} ข้อ)`);
    say(`เขียนประกาศแล้ว: อีก ${minutes} นาทีปิดอัปเดต (ราว ${new Date(notice.closesAt).toLocaleTimeString("th-TH")}) · ${file}`);
  }
  // เซิร์ฟเวอร์อ่านทุก 5 วินาที: รอดูว่าอ่านแล้วจริง
  let h = await health(cfg.port);
  if (!h) return say(`พอร์ต ${cfg.port} ไม่มีเซิร์ฟเวอร์ตอบ: ยังไม่มีผู้เล่นเห็นประกาศ`);
  if (!("updateNotice" in h)) {
    say(`รุ่นที่เปิดอยู่ (${h.version}) ยังไม่มีระบบประกาศ ผู้เล่นไม่เห็น: บอกผู้เล่นเองรอบนี้`);
    process.exitCode = 2;
    return;
  }
  for (let i = 0; i < 15 && (h?.updateNotice?.id ?? null) !== id; i++) {
    await sleep(1000);
    h = await health(cfg.port);
  }
  if (h && (h.updateNotice?.id ?? null) === id) say(id ? `ผู้เล่นเห็นประกาศแล้ว (ในเกมตอนนี้ ${h.players} คน)` : "เซิร์ฟเวอร์เอาประกาศออกแล้ว");
  else {
    say("เซิร์ฟเวอร์ยังไม่อ่านประกาศใน 15 วินาที: ตรวจว่าเซิร์ฟเวอร์ที่เปิดอยู่ใช้เซฟเดียวกัน");
    process.exitCode = 2;
  }
}

/** (G17.42) เซิร์ฟเวอร์เดิมปิดแล้ว: ประกาศของรอบนี้จบ (รุ่นใหม่ไม่นับถอยหลังต่อ) */
function dropNotice(cfg) {
  try {
    if (clearNotice(noticeFile(cfg.saveFile))) say("ลบประกาศก่อนปิดอัปเดตแล้ว");
  } catch (err) {
    say(`เตือน: ลบประกาศไม่ได้ (${err instanceof Error ? err.message : err}) จะหมดอายุเอง`);
  }
}

async function main() {
  if (mode === "announce") return announce();
  if (mode === "build") {
    need(newRoot, "ใส่ --new <โฟลเดอร์>");
    // (G17.65) เครื่องเช่า: ไฟล์ที่เหมือนรุ่นก่อนใช้ไฟล์เดิม (hard link) เขียนดิสก์น้อยลง เกมที่เปิดอยู่ไม่สะดุด · Windows ทำแบบเดิม
    const share = sharingOn();
    const git = (cwd, ...a) => spawnSync("git", [...(share ? GIT_CTIME : []), "-C", cwd, ...a], { encoding: "utf8" });
    if (!existsSync(newRoot)) {
      const ref = values.ref ?? "origin/main";
      git(here, "fetch", "-q", "origin");
      say(`สร้างโฟลเดอร์ ${newRoot} จาก ${ref} (git worktree --detach)`);
      const g = spawnSync("git", ["-C", here, "worktree", "add", ...(share ? ["--no-checkout"] : []), "--detach", newRoot, ref], { stdio: "inherit" });
      need(g.status === 0, "git worktree add ไม่ผ่าน");
      if (share) {
        const src = builtReleases(newRoot)[0];
        const r = fillCheckout(src, newRoot);
        say(r.problem ? `เขียนไฟล์ทั้งหมดใหม่ (${r.problem})` : `ใช้ภาพร่วมกับ ${src} ${r.shared} ไฟล์`);
      }
    } else if (values.ref) {
      // ย้ายโฟลเดอร์ที่มีอยู่ไปรุ่นที่สั่ง · ห้ามย้ายโฟลเดอร์ที่เบต้ากำลังเปิดอยู่ (หน้าเกมจะเปลี่ยนใต้เซิร์ฟเวอร์ที่เปิดอยู่)
      const dirty = git(newRoot, "status", "--porcelain", "--untracked-files=no").stdout.trim();
      need(!dirty, `${newRoot} มีไฟล์แก้ค้าง ไม่ย้ายรุ่น:\n${dirty}`);
      let built = null;
      try {
        built = JSON.parse(readFileSync(join(newRoot, "packages/client/dist/build-info.json"), "utf8")).commit;
      } catch {
        // ยังไม่เคย build
      }
      const port = envFile ? configOf(newRoot).port : 8080;
      const live = await health(port);
      need(!built || live?.version !== built, `${newRoot} คือรุ่นที่เปิดอยู่บนพอร์ต ${port} (รุ่น ${built}) ไม่ย้ายรุ่น: build ลงโฟลเดอร์ใหม่แทน`);
      need(git(newRoot, "fetch", "-q", "origin").status === 0, "git fetch ไม่ผ่าน");
      const co = git(newRoot, "checkout", "-q", "--detach", values.ref);
      need(co.status === 0, `git checkout ${values.ref} ไม่ผ่าน: ${co.stderr.trim()}`);
      say(`ย้าย ${newRoot} ไปรุ่น ${git(newRoot, "rev-parse", "--short", "HEAD").stdout.trim()} (${values.ref})`);
    }
    say(`Patch Note: ${await releaseNews(newRoot)}`);
    // ติดตั้งแล้วจาก package-lock เดียวกัน (npm ci เขียน node_modules/.package-lock.json) = ไม่ติดตั้งซ้ำ
    const lock = join(newRoot, "package-lock.json");
    const installed = join(newRoot, "node_modules/.package-lock.json");
    let fresh = existsSync(installed) && statSync(installed).mtimeMs >= statSync(lock).mtimeMs;
    if (fresh) say("ข้าม npm ci (ติดตั้งแล้วจาก package-lock เดียวกัน)");
    else if (share) {
      for (const src of builtReleases(newRoot)) {
        const problem = modulesProblem(src, newRoot);
        if (problem) {
          say(`ไม่ใช้ node_modules ของ ${src}: ${problem}`);
          continue;
        }
        try {
          const n = shareModules(src, newRoot);
          say(`ข้าม npm ci: ใช้ node_modules ร่วมกับ ${src} ${n.files} ไฟล์`);
          fresh = true;
        } catch (err) {
          say(`ใช้ node_modules ร่วมกับ ${src} ไม่ได้: ${err instanceof Error ? err.message : err}`);
        }
        break;
      }
    }
    // หน้าเกมฝังสวิตช์แผนที่ตอน build: ให้ค่าเดียวกับเซิร์ฟเวอร์ (ไฟล์ค่าตั้ง + --set)
    const buildVars = serverVars(envFile ? parseEnv(readFileSync(envFile, "utf8")) : {}, extraSets);
    for (const step of [...(fresh ? [] : ["npm ci --no-audit --no-fund"]), "npm run build -w @upclass/client"]) {
      say(step);
      // (G17.53) ภาพและเสียงใน dist ใช้ไฟล์เดิมใน public ไม่คัดลอกซ้ำ (UPCLASS_LINK_PUBLIC=0 = คัดลอกแบบเดิม)
      const r = spawnSync(step, { cwd: newRoot, stdio: "inherit", shell: true, env: childEnv(step.includes("build") ? { ...buildVars, UPCLASS_LINK_PUBLIC: process.env.UPCLASS_LINK_PUBLIC ?? "1" } : {}) });
      need(r.status === 0, `${step} ไม่ผ่าน`);
    }
    const out = (...a) => git(newRoot, ...a).stdout.trim();
    const commit = out("rev-parse", "--short", "HEAD") + (out("status", "--porcelain", "--untracked-files=no") ? "-dirty" : "");
    // build ไม่ต้องใช้ไฟล์ค่าตั้ง: ใช้แค่ที่อยู่หน้าเกม (ไม่มีรหัสเชิญก็อ่านค่าได้)
    const cfg = configOf(newRoot, envFile ? {} : { UPCLASS_OPEN_BETA: "1" });
    const switches = switchesOf(newRoot, buildVars);
    const maps = mapsOf(newRoot, buildVars);
    writeFileSync(join(cfg.clientDist, "build-info.json"), JSON.stringify({ commit, builtAt: new Date().toISOString(), switches, maps }, null, 2));
    // (G17.42) หน้าเกมรู้รุ่นของตัวเอง: หน้าที่เปิดค้างไว้ก่อนอัปเดตขึ้นแผงให้รีเฟรช
    const stamped = stampPages(cfg.clientDist, commit);
    say(`build เสร็จ รุ่น ${commit} ที่ ${cfg.clientDist} · ประทับรุ่นใน ${stamped.join(" ") || "ไม่มีหน้าใดเลย"}`);
    say(`หน้าเกมเปิดแผนที่ (${maps.length}): ${maps.join(" ")} · สวิตช์ที่เปิด: ${Object.entries(switches).filter(([, v]) => v === "1").map(([k]) => k).join(" ") || "-"}`);
    if (!envFile) say("เตือน: build โดยไม่มี --env = หน้าเกมปิดสวิตช์แผนที่ทั้งหมด (check จะไม่ผ่านถ้าเซิร์ฟเวอร์เปิดแผนที่)");
    return;
  }

  if (mode === "rollback") {
    need(envFile && existsSync(envFile) && oldRoot, "ใส่ --old และ --env");
    await useLiveOrigins();
    const old = configOf(oldRoot);
    old.sets = rollbackSets(readState(stateFile), old.version, extraSets);
    await rollback(old, old.port, values.restore ? resolve(values.restore) : undefined);
    return;
  }

  const c = await check();
  if (mode === "remember") {
    // (G17.34) จดรุ่นที่เปิดอยู่ครั้งแรก (ก่อนมี go / start ที่จดเอง): ตรวจว่าพอร์ตตอบรุ่นของโฟลเดอร์นี้จริง
    const c = await check();
    need(c.live?.ok && c.live.version === c.fresh.version, `พอร์ต ${c.fresh.port} ${c.live ? `ตอบรุ่น ${c.live.version}` : "ไม่ตอบ"} ไม่ใช่รุ่น ${c.fresh.version} ของ ${newRoot} ไม่จด`);
    const mismatch = switchMismatches(c.live, "รุ่นที่เปิดอยู่", c.wantMaps);
    need(mismatch.length === 0, `สวิตช์หรือแผนที่ของรุ่นที่เปิดอยู่ไม่ตรงกับ --set: ${mismatch.join(" · ")}`);
    if (!rememberRelease(c.fresh, "beta-update remember")) process.exitCode = 1;
    return;
  }

  if (mode === "check") {
    const ready = c.live?.players === 0 && c.owner && c.old;
    say(ready ? "พร้อมอัปเดต (ผู้เล่น 0 คน)" : `ยังไม่พร้อม: ${c.live ? `ผู้เล่น ${c.live.players} คน` : "เซิร์ฟเวอร์ไม่ตอบ"}${c.old ? "" : " · ไม่มี --old สำหรับถอยกลับ"}`);
    return;
  }

  if (mode === "rehearse") {
    // (G17.68) a player must not wait for dozens of script files; older versions have no such tool
    const counter = join(newRoot, "tools/start-files.mjs");
    if (existsSync(counter)) need(spawnSync(process.execPath, [counter], { cwd: newRoot, stdio: "inherit", windowsHide: true }).status === 0, "ไฟล์ตอนเข้าเกมมากเกินไป");
    // ซ้อมทุกขั้นบนพอร์ตสำรองและสำเนาเซฟ: สำรอง (ลงโฟลเดอร์ซ้อม) เปิดรุ่นใหม่ ตรวจ หยุด แล้วซ้อมถอยกลับด้วยรุ่นเดิม
    const spare = Number(values["spare-port"] ?? 2903);
    need(Number.isInteger(spare) && ![2567, 5173, 8080, 8090, c.fresh.port].includes(spare), `พอร์ตซ้อม ${spare} ใช้ไม่ได้`);
    need(!portOwner(spare), `พอร์ตซ้อม ${spare} มีโปรเซสใช้อยู่`);
    need(c.old, "ซ้อมต้องมี --old");
    if (c.fresh.version !== c.old.version) say(`Patch Note: ${await releaseNews(newRoot, oldRoot)}`);
    const dir = join(tmpRoot, `beta-update-rehearse-${Date.now()}`);
    mkdirSync(dir, { recursive: true });
    try {
      const b = backupNow(newRoot, { UPCLASS_BACKUP_DIR: join(dir, "backups"), UPCLASS_BACKUP_KEEP: "1" });
      const run = async (root, cfg, tag) => {
        const save = join(dir, `${tag}.sqlite`);
        copyFileSync(b.file, save);
        const overrides = { ...(tag === "new" ? extraSets : c.old.sets), PORT: String(spare), UPCLASS_SAVE_FILE: save, UPCLASS_LOG_DIR: join(dir, `${tag}-logs`), UPCLASS_BACKUP_EVERY_HOURS: "0", UPCLASS_BACKUP_DIR: join(dir, `${tag}-auto-backups`) };
        const pid = startServer(root, { title: `UPCLASS rehearse ${tag}`, overrides, hidden: true, consoleLog: join(dir, `${tag}-console.log`) });
        say(`ซ้อม ${tag}: เปิดบนพอร์ต ${spare} (cmd PID ${pid}) รอ /health รุ่น ${cfg.version}…`);
        try {
          const h = await waitUp(spare, cfg.version, undefined, pid);
          say(`ซ้อม ${tag}: /health ตอบรุ่น ${h.version} ผู้เล่น ${h.players}`);
          const mismatch = switchMismatches(h, `ซ้อม ${tag}`, tag === "new" ? c.wantMaps : c.old.maps, tag === "new" ? extraSets : c.old.sets);
          need(mismatch.length === 0, `ซ้อม ${tag}: สวิตช์ไม่ตรง ${mismatch.join(" · ")}`);
          smoke(newRoot, spare);
          const after = inspect(save);
          need(after.ok && after.players === b.players && after.schema === cfg.schema, `ซ้อม ${tag}: เซฟหลังเปิด รุ่นข้อมูล ${after.schema} ผู้เล่น ${after.players} (คาด ${cfg.schema} / ${b.players})`);
          say(`ซ้อม ${tag}: เซฟโหลดครบ ผู้เล่น ${after.players} · รุ่นข้อมูล ${after.schema}`);
          if (cfg.logDir) {
            const logs = existsSync(join(dir, `${tag}-logs`)) ? readdirSync(join(dir, `${tag}-logs`)) : [];
            need(logs.some((f) => /^server-\d{4}-\d{2}-\d{2}\.log$/.test(f)), `ซ้อม ${tag}: ไม่มีไฟล์บันทึก server-YYYY-MM-DD.log`);
            say(`ซ้อม ${tag}: ไฟล์บันทึก ${logs.join(" ")}`);
          }
        } catch (err) {
          const log = join(dir, `${tag}-console.log`);
          if (existsSync(log)) for (const l of readFileSync(log, "utf8").trim().split("\n").slice(-15)) say(`  ${tag}| ${l}`);
          throw err;
        } finally {
          cancelRestart(save);
          if (portOwner(spare)) await stopServer(spare);
        }
      };
      await run(newRoot, c.fresh, "new");
      await run(oldRoot, c.old, "rollback");
      if (c.pub.hostname) need(c.pub.health?.version === c.live?.version, "ลิงก์สาธารณะไม่ตอบรุ่นเดียวกับพอร์ตจริง");
      say("ซ้อมผ่านทุกขั้น (ของจริงไม่ถูกแตะ)");
    } finally {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    }
    return;
  }

  if (mode === "start") {
    // (G17.25) เปิดเบต้าตอนพอร์ตว่าง: ไม่มีของเดิมให้ถอยกลับ ตรวจไม่ผ่าน = ปิดตัวที่เพิ่งเปิดแล้วบอกสภาพ
    need(!c.live && !c.owner, `พอร์ต ${c.fresh.port} มีเซิร์ฟเวอร์อยู่แล้ว (PID ${c.owner?.pid ?? "?"}) ใช้ go แทน`);
    const remembered = readState(stateFile).state;
    const previous = remembered?.version !== c.fresh.version ? remembered?.folder : undefined;
    say(`Patch Note: ${await releaseNews(newRoot, previous)}`);
    cancelRestart(c.fresh.saveFile);
    // สำเนาไฟล์เซฟดิบ (รวม -wal -shm) ก่อน: ไม่มีโปรเซสเปิดเซฟ คัดลอกตรงได้ครบ (กันพลาดก่อนเซิร์ฟเวอร์รวม WAL)
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
    const raw = join(dirname(c.fresh.backupDir), `raw-before-start-${stamp}`);
    mkdirSync(raw, { recursive: true });
    const copied = [];
    for (const suffix of ["", "-wal", "-shm"]) {
      const from = c.fresh.saveFile + suffix;
      if (existsSync(from)) {
        copyFileSync(from, join(raw, basename(from)));
        copied.push(`${suffix || "เซฟ"} ${statSync(from).size} B`);
      }
    }
    say(`สำเนาดิบก่อนเปิด ${raw}: ${copied.join(" · ")}`);
    const b = backupNow(newRoot);
    need(b.players >= c.save.players, "ชุดสำรองมีผู้เล่นน้อยกว่าเซฟ");
    need(!(await health(c.fresh.port)) && !portOwner(c.fresh.port), `มีโปรเซสมาฟังพอร์ต ${c.fresh.port} ระหว่างสำรอง ไม่เปิด`);
    dropNotice(c.fresh);
    try {
      const hidden = values.hidden ? { hidden: true, consoleLog: join(tmpRoot, `start-${stamp}-console.log`) } : {};
      const cmdPid = startServer(newRoot, { title: `UPCLASS beta ${c.fresh.port} ${c.fresh.version}`, overrides: extraSets, ...hidden });
      say(`เปิดรุ่น ${c.fresh.version} ในหน้าต่าง${values.hidden ? "ซ่อน" : "ใหม่"} (cmd PID ${cmdPid}) รอ /health…`);
      const h = await waitUp(c.fresh.port, c.fresh.version, undefined, cmdPid);
      say(`/health รุ่น ${h.version} ผู้เล่น ${h.players}`);
      const mismatch = switchMismatches(h, "รุ่นที่เปิด", c.wantMaps);
      need(mismatch.length === 0, `สวิตช์หรือแผนที่ไม่ตรง: ${mismatch.join(" · ")}`);
      smoke(newRoot, c.fresh.port);
      const after = inspect(c.fresh.saveFile);
      need(after.ok && after.players >= b.players && after.schema === c.fresh.schema, `เซฟหลังเปิด: รุ่นข้อมูล ${after.schema} ผู้เล่น ${after.players} (คาด ${c.fresh.schema} / ≥${b.players})`);
      say(`เซฟโหลดครบ: ผู้เล่น ${after.players} · รุ่นข้อมูล ${after.schema}`);
    } catch (err) {
      say(`ไม่ผ่าน: ${err instanceof Error ? err.message : err}`);
      cancelRestart(c.fresh.saveFile);
      if (portOwner(c.fresh.port)) await stopServer(c.fresh.port);
      say(`สภาพตอนนี้: เกมปิดอยู่ (พอร์ต ${c.fresh.port} ว่าง) · เซฟ ${c.fresh.saveFile} · ชุดสำรอง ${b.file} · สำเนาดิบ ${raw}`);
      process.exitCode = 1;
      return;
    }
    const owner = portOwner(c.fresh.port);
    say(`เซิร์ฟเวอร์ PID ${owner?.pid} · หน้าต่าง "UPCLASS beta ${c.fresh.port} ${c.fresh.version}" · ชุดสำรองก่อนเปิด ${b.file}`);
    rememberRelease(c.fresh, "beta-update start");
    const pub = await publicHealth();
    if (!pub.hostname) say(`ยังไม่มีลิงก์สาธารณะ (${metrics} ไม่ตอบ): เปิด cloudflared tunnel --url http://127.0.0.1:${c.fresh.port} --metrics ${metrics} แล้วสั่ง check`);
    else say(`ลิงก์สาธารณะ https://${pub.hostname} ${pub.health?.version === c.fresh.version ? `ตอบรุ่น ${pub.health.version}` : "ยังไม่ตอบรุ่นนี้"}`);
    if (pub.health && !(await loginGateOpen(pub.hostname))) {
      say("ผู้เล่นเข้าสู่ระบบผ่านลิงก์ไม่ได้: ที่อยู่เว็บในค่าตั้งไม่ตรงลิงก์ที่เปิดอยู่");
      process.exitCode = 2;
    }
    return;
  }

  // go
  const pid = Number(values.pid);
  need(Number.isInteger(pid) && pid > 0, "go ต้องใส่ --pid <PID ของเซิร์ฟเวอร์เดิม> (ดูจาก check)");
  need(c.old, "go ต้องมี --old สำหรับถอยกลับ");
  need(c.live, "เซิร์ฟเวอร์เดิมไม่ตอบ /health");
  const newsId = c.fresh.version === c.live.version ? undefined : await releaseNews(newRoot, oldRoot);
  if (newsId) say(`Patch Note: ${newsId}`);
  // (G17.70 เจ้าของสั่ง 1 ม.ค. 2027) ทุกครั้ง แม้ไม่มีผู้เล่น: บันทึกอัปเดตของรุ่นนี้ต้องประกาศในเกมครบอย่างน้อย 5 นาทีก่อน
  const late = notDue(noticeFile(c.fresh.saveFile), Date.now(), newsId);
  need(late === undefined, `ไม่อัปเดต: ${late} (ในเกม ${c.live.players} คน)`);
  need(c.owner?.pid === pid, `PID ${pid} ไม่ใช่ตัวที่ฟังพอร์ต ${c.fresh.port} (ตัวจริง ${c.owner?.pid})`);
  const b = backupNow(newRoot);
  need(b.players >= c.save.players, "ชุดสำรองมีผู้เล่นน้อยกว่าเซฟ");
  // (G17.56) การสำรองทำให้เครื่องช้าชั่วครู่: รอผลได้ 8 วินาที ถามซ้ำได้หนึ่งครั้ง แล้วค่อยบอกตามจริงว่าติดตรงไหน
  const { live: again, problem } = await stillSafeToClose(() => health(c.fresh.port, 8000), { version: c.live.version, playersOk: true });
  need(!problem, problem);
  if (again.players > 0) say(`ประกาศครบเวลาแล้ว ปิดทั้งที่มีผู้เล่น ${again.players} คน (เงิน ของ EXP บันทึกแล้วทุกครั้ง · จุดยืนย้อนได้ราว 20 วิ)`);
  await stopServer(c.fresh.port, pid);
  cancelRestart(c.fresh.saveFile);
  dropNotice(c.fresh);
  let switchWarnings = [];
  try {
    const cmdPid = startServer(newRoot, { title: `UPCLASS beta ${c.fresh.port} ${c.fresh.version}`, overrides: extraSets });
    say(`เปิดรุ่นใหม่ในหน้าต่างใหม่ (cmd PID ${cmdPid}) รอ /health…`);
    const h = await waitUp(c.fresh.port, c.fresh.version, undefined, cmdPid);
    say(`/health รุ่น ${h.version} ผู้เล่น ${h.players}`);
    switchWarnings = switchMismatches(h, "รุ่นใหม่", c.wantMaps);
    smoke(newRoot, c.fresh.port);
    const after = inspect(c.fresh.saveFile);
    need(after.ok && after.players >= b.players && after.schema === c.fresh.schema, `เซฟหลังเปิด: รุ่นข้อมูล ${after.schema} ผู้เล่น ${after.players} (คาด ${c.fresh.schema} / อย่างน้อย ${b.players})`);
    say(`เซฟโหลดครบ: ผู้เล่น ${after.players} · รุ่นข้อมูล ${after.schema}`);
  } catch (err) {
    say(`ไม่ผ่าน: ${err instanceof Error ? err.message : err} → ถอยกลับ`);
    try {
      await rollback(c.old, c.fresh.port, b.file);
    } catch (err2) {
      say(`ถอยกลับเองไม่ผ่าน: ${err2 instanceof Error ? err2.message : err2}`);
      say(`ทำมือ: กู้ชุดสำรองถ้าจำเป็น  node ${join(newRoot, "tools/beta-restore.mjs")} "${b.file}" --yes   (ตั้ง UPCLASS_ENV_FILE=${envFile})`);
      say(`แล้วเปิดของเดิม  npm --prefix ${oldRoot} run beta -- --no-build   (ตั้ง UPCLASS_ENV_FILE=${envFile})`);
      process.exit(3);
    }
    process.exitCode = 1;
    return;
  }
  // (G17.34) รุ่นใหม่เปิดอยู่และผ่านการตรวจในเครื่อง (ไม่ถอยกลับ) = รุ่นล่าสุด
  rememberRelease(c.fresh, "beta-update go");
  const pub = await publicHealth();
  const owner = portOwner(c.fresh.port);
  say(`เซิร์ฟเวอร์ใหม่ PID ${owner?.pid} · ชุดสำรองก่อนอัปเดต ${b.file}${c.fresh.logDir ? ` · บันทึก ${c.fresh.logDir}\\server-<วันที่>.log` : ""}`);
  if (pub.health?.version === c.fresh.version) say(`ลิงก์สาธารณะ https://${pub.hostname} ตอบรุ่น ${pub.health.version} · อัปเดตเสร็จ`);
  else {
    say(`ในเครื่องผ่านแต่ลิงก์สาธารณะ${pub.hostname ? ` https://${pub.hostname} ตอบ ${pub.health ? `รุ่น ${pub.health.version}` : "ไม่ได้"}` : "หาไม่เจอ"}: ตรวจ tunnel (ไม่ถอยกลับเอง เพราะเซิร์ฟเวอร์ใหม่ในเครื่องผ่านแล้ว)`);
    process.exitCode = 2;
  }
  if (pub.health && !(await loginGateOpen(pub.hostname))) {
    say("ผู้เล่นเข้าสู่ระบบผ่านลิงก์ไม่ได้: ที่อยู่เว็บในค่าตั้งไม่ตรงลิงก์ที่เปิดอยู่");
    process.exitCode = 2;
  }
  if (switchWarnings.length) {
    say(`สวิตช์หรือแผนที่ไม่ตรง: ${switchWarnings.join(" · ")} (ไม่ถอยกลับเอง: เซิร์ฟเวอร์ใหม่ผ่านการตรวจอื่นแล้ว)`);
    process.exitCode = 2;
  }
}

try {
  await main();
} catch (err) {
  if (err instanceof StepError) {
    say(`หยุด: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
