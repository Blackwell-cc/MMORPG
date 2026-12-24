// (G17.34 แชมป์ ทีม E 24 ธ.ค. 2026) ดับเบิลคลิก tools/open-online.cmd = เปิดเกมออนไลน์เองหลังปิดเครื่อง ไม่ต้องรอหัวหน้าทีม
// ขั้น: เกมเปิดอยู่และลิงก์ใช้ได้ = บอกลิงก์แล้วจบ · ไม่งั้น ตรวจรุ่น (beta-update check) → เปิด cloudflared ผ่าน WMI (ปิดหน้าต่างนี้แล้วยังอยู่)
// → รอลิงก์ใหม่ใช้ได้ (DNS ช้าได้ราว 2 นาที · ไม่ขึ้นขอลิงก์ใหม่ครั้งเดียว) → beta-update start ด้วยลิงก์ใหม่ → ตรวจผ่านลิงก์ → คัดลอกลิงก์
// รุ่น โฟลเดอร์ สวิตช์ มาจากไฟล์รุ่นล่าสุดที่ beta-update go/start/remember เขียน (tools/online-state.mjs) · ไม่แก้สคริปต์เอง
// พลาด = ไม่แก้ ไม่กู้ ไม่ลบเซฟ · ปิดเฉพาะ cloudflared ที่ตัวเองเพิ่งเปิด · บอกหนึ่งประโยค + ที่อยู่บันทึกเต็มสำหรับหัวหน้าทีม
//
//   node tools/open-online.mjs [--state <ไฟล์>] [--cloudflared <exe>]
//   เทสต์เท่านั้น: --link-base http://127.0.0.1:<พอร์ต> (ตรวจลิงก์ผ่านที่นี่แทน https://<ลิงก์> ไม่ถาม DNS) · --no-clipboard · --hidden (หน้าต่างซ่อน)
import { spawn, spawnSync } from "node:child_process";
import { Resolver } from "node:dns/promises";
import { appendFileSync, existsSync, mkdirSync } from "node:fs";
import { request } from "node:https";
import { dirname, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { portOwner, processInfo, wmiStart } from "./beta-win.mjs";
import { defaultStateFile, readState } from "./online-state.mjs";

export const CLOUDFLARED = "D:\\tools\\cloudflared\\cloudflared.exe";
export const TUNNEL_TITLE = "UPCLASS link";
/** เวลารอ (มิลลิวินาที) · เทสต์ย่อได้ */
export const WAIT = {
  hostname: 45_000, // cloudflared ได้ชื่อลิงก์ (ตัววัด /quicktunnel)
  slow: 20_000, // เกินนี้บอกว่าช้า (DNS ของลิงก์ใหม่ใช้ได้ราว 2 นาที)
  limit: 180_000, // ลิงก์หนึ่งรอได้นานสุด แล้วขอลิงก์ใหม่ครั้งเดียว
  every: 3_000, // ถามซ้ำทุก
  linkAfterStart: 60_000, // หลังเปิดเกม ตรวจ /health ผ่านลิงก์ได้นานสุด
};

const line = "═".repeat(56);

/**
 * ขั้นทั้งหมด (ไม่แตะเครื่องเอง: ทุกอย่างผ่าน d) · คืน { code: 0 ผ่าน | 1 ไม่สำเร็จ | 2 เกมเปิดแต่ลิงก์ยังไม่ตอบ, link?, reason? }
 * d: say health portOwner tunnelHost tunnelIsOurs startTunnel stopTunnel resolves edgeAnswers linkHealth runUpdate copy exists now sleep
 */
export async function openOnline(o, d) {
  const wait = { ...WAIT, ...(o.wait ?? {}) };
  const fail = (reason, detail) => {
    d.say("");
    d.say(`ไม่สำเร็จ: ${reason}`);
    if (detail) d.say(`รายละเอียดสำหรับหัวหน้าทีม: ${detail}`);
    if (o.log) d.say(`บันทึกเต็ม: ${o.log}`);
    d.say("ส่งภาพหน้าต่างนี้ให้หัวหน้าทีม");
    return { code: 1, reason };
  };
  d.say("UPCLASS ออนไลน์: เปิดเกมให้เพื่อนเล่น");
  d.say("อย่าเพิ่งปิดหน้าต่างนี้จนกว่าจะเห็นลิงก์");
  d.say("");

  const read = o.state ? { state: o.state } : readState(o.stateFile);
  if (!read.state) return fail("ยังไม่ได้ตั้งค่าเปิดเกมเอง", `${read.problem} (${o.stateFile}) · สั่ง beta-update remember หรือ start / go หนึ่งครั้ง`);
  const s = read.state;
  const port = s.port;

  // 1. เกมเปิดอยู่แล้ว
  d.say("[1/5] ดูว่าเกมเปิดอยู่ไหม…");
  const live = await d.health(port);
  if (live) {
    const host = await d.tunnelHost(s.tunnelMetrics);
    const h = host ? await d.linkHealth(host) : null;
    if (!h) return fail("เกมเปิดอยู่แต่ลิงก์ใช้ไม่ได้ จึงไม่ได้ทำอะไรต่อ", `พอร์ต ${port} ตอบรุ่น ${live.version} · ตัววัด ${s.tunnelMetrics} ${host ? `ลิงก์ ${host} ไม่ตอบ` : "ไม่บอกลิงก์"} · ต้องเปิด tunnel ใหม่และเปิดเซิร์ฟเวอร์ใหม่ด้วยลิงก์ใหม่ (go)`);
    d.say(`      เกมเปิดอยู่แล้ว (รุ่น ${live.version}) ไม่ต้องเปิดอะไรเพิ่ม`);
    if (live.version !== s.version) d.say(`      หมายเหตุ: รุ่นล่าสุดที่จดไว้คือ ${s.version}`);
    return done(o, d, `https://${host}`, false);
  }
  const busy = await d.portOwner(port);
  if (busy && /beta-start\.mjs/.test(busy.cmd ?? "")) return fail("เกมกำลังเปิดอยู่ รอสัก 1 นาทีแล้วดับเบิลคลิกใหม่", `PID ${busy.pid} ฟังพอร์ต ${port} แต่ /health ยังไม่ตอบ`);
  if (busy) return fail(`พอร์ต ${port} มีโปรแกรมอื่นใช้อยู่ จึงเปิดเกมไม่ได้`, `PID ${busy.pid} · ${busy.cmd}`);
  d.say("      ยังไม่เปิด");

  // 2. ตรวจรุ่นและเซฟแบบอ่านอย่างเดียว (ก่อนเปิดลิงก์)
  d.say(`[2/5] ตรวจเกมรุ่น ${s.version} ก่อนเปิด…`);
  const base = ["--new", s.folder, "--env", s.env, ...Object.entries(s.sets).flatMap(([k, v]) => ["--set", `${k}=${v}`]), "--tmp", s.tmp, "--tunnel-metrics", s.tunnelMetrics, "--expect-version", s.version];
  const pre = await d.runUpdate(["check", ...base], "check");
  if (pre.code !== 0) {
    const wrong = /ไม่ใช่รุ่นที่จดไว้/.test(pre.reason ?? "");
    return fail(wrong ? "รุ่นเกมในโฟลเดอร์ไม่ตรงกับรุ่นล่าสุดที่จดไว้ จึงไม่เปิด" : "ตรวจเกมก่อนเปิดไม่ผ่าน จึงไม่เปิด", pre.reason ?? `beta-update check จบด้วยรหัส ${pre.code}`);
  }
  d.say("      พร้อม (เซฟใช้ได้ ยังไม่ได้แตะ)");

  // 3. ลิงก์ชั่วคราว
  d.say("[3/5] ขอลิงก์ใหม่จาก Cloudflare…");
  let ours; // cmd PID ของ cloudflared ที่เปิดเอง
  let host;
  let isNew = true;
  const metricsOwner = await d.portOwner(Number(s.tunnelMetrics.split(":")[1]));
  if (metricsOwner) {
    host = (await d.tunnelIsOurs(metricsOwner, port)) ? await d.tunnelHost(s.tunnelMetrics) : null;
    if (!host) return fail(`พอร์ตตัววัดลิงก์ ${s.tunnelMetrics} มีโปรแกรมอื่นใช้อยู่ จึงไม่เปิดลิงก์`, `PID ${metricsOwner.pid} · ${metricsOwner.cmd}`);
    isNew = false;
    d.say("      ลิงก์เดิมยังเปิดอยู่ ใช้ลิงก์เดิม");
  }
  const stopOurs = async () => {
    if (ours !== undefined) await d.stopTunnel(ours);
    ours = undefined;
  };
  const openTunnel = async () => {
    if (!d.exists(o.cloudflared)) return { problem: `ไม่พบโปรแกรมลิงก์ชั่วคราวที่ ${o.cloudflared}` };
    ours = await d.startTunnel({ exe: o.cloudflared, port, metrics: s.tunnelMetrics });
    const until = d.now() + wait.hostname;
    while (d.now() < until) {
      const h = await d.tunnelHost(s.tunnelMetrics);
      if (h) return { host: h };
      await d.sleep(1000);
    }
    return { problem: `cloudflared ไม่บอกชื่อลิงก์ใน ${wait.hostname / 1000} วินาที` };
  };
  // 4. รอจน DNS ของลิงก์ใช้ได้และ Cloudflare ตอบ (เกมยังไม่เปิด: ตอบ 502 ก็นับว่าลิงก์ใช้ได้)
  const ready = async (h) => {
    const start = d.now();
    let told = false;
    let minute = 0;
    while (d.now() - start < wait.limit) {
      if ((await d.resolves(h)) && (await d.edgeAnswers(h))) return true;
      const spent = d.now() - start;
      if (!told && spent >= wait.slow) {
        told = true;
        d.say("      ลิงก์ใหม่ยังไม่พร้อม ไม่ต้องทำอะไร ปกติใช้ราว 2 นาที");
      }
      if (Math.floor(spent / 60_000) > minute) {
        minute = Math.floor(spent / 60_000);
        d.say(`      รอมาแล้ว ${minute} นาที…`);
      }
      await d.sleep(wait.every);
    }
    return false;
  };
  if (!host) {
    let waiting = false;
    const tryLink = async (got) => {
      if (!got.host) return false;
      d.say("      ได้ลิงก์แล้ว");
      if (!waiting) d.say("[4/5] รอให้ลิงก์ใช้ได้ (บางครั้งนานถึง 2 นาที)…");
      waiting = true;
      return ready(got.host);
    };
    let got = await openTunnel();
    if (got.problem && ours === undefined) return fail("เปิดลิงก์ชั่วคราวไม่ได้", got.problem);
    if (!(await tryLink(got))) {
      d.say(got.host ? `      ลิงก์นี้ไม่ขึ้นใน ${wait.limit / 60_000} นาที ขอลิงก์ใหม่อีกครั้ง (ครั้งเดียว)` : "      ยังไม่ได้ลิงก์ ขอลิงก์ใหม่อีกครั้ง (ครั้งเดียว)");
      await stopOurs();
      got = await openTunnel();
      if (!(await tryLink(got))) {
        await stopOurs();
        return fail("ลิงก์ชั่วคราวไม่ขึ้นทั้งสองครั้ง เกมยังไม่ได้เปิดและไม่ได้แตะเซฟ ลองดับเบิลคลิกใหม่อีกครั้งภายหลัง", got.problem ?? `ลิงก์ ${got.host} ไม่ตอบใน ${wait.limit / 1000} วินาที (DNS หรือขอบเครือข่าย Cloudflare)`);
      }
    }
    host = got.host;
    d.say("      ใช้ได้แล้ว");
  } else {
    d.say("[4/5] ตรวจว่าลิงก์เดิมใช้ได้…");
    if (!(await ready(host))) return fail("ลิงก์เดิมไม่ตอบ จึงไม่เปิดเกม", `ลิงก์ ${host} จากตัวที่เปิดอยู่ไม่ตอบใน ${wait.limit / 1000} วินาที`);
    d.say("      ใช้ได้");
  }

  // 5. เปิดเกมด้วย start เดิม (สำเนาดิบและสำรองเซฟก่อนเปิด) พร้อมลิงก์นี้
  d.say("[5/5] เปิดเกม (สำรองเซฟก่อนทุกครั้ง)…");
  const link = `https://${host}`;
  const origins = s.origins.flatMap((name) => ["--set", `${name}=${link}`]);
  const st = await d.runUpdate(["start", ...base, ...origins, "--state", o.stateFile, ...(o.hidden ? ["--hidden"] : [])], "start");
  if (st.code !== 0) {
    if (isNew) await stopOurs();
    return fail("เปิดเกมไม่สำเร็จ เกมยังปิดอยู่ ไม่ได้แก้หรือกู้เซฟ", st.reason ?? `beta-update start จบด้วยรหัส ${st.code}`);
  }
  d.say(`      เปิดแล้ว${st.players !== undefined ? ` ผู้เล่นในเซฟครบ ${st.players} คน` : ""}`);
  const until = d.now() + wait.linkAfterStart;
  let h = null;
  while (d.now() < until) {
    h = await d.linkHealth(host);
    if (h?.version === s.version) break;
    await d.sleep(wait.every);
  }
  if (h?.version !== s.version) {
    const r = done(o, d, link, isNew);
    d.say("หมายเหตุ: เกมเปิดแล้ว แต่ลิงก์ยังไม่ตอบ ลองเปิดลิงก์อีกครั้งในอีกสักครู่");
    return { ...r, code: 2 };
  }
  return done(o, d, link, isNew);
}

function done(o, d, link, isNew) {
  d.say("");
  d.say(line);
  d.say(isNew ? "  ลิงก์เกม (ใหม่):" : "  ลิงก์เกม:");
  d.say("");
  d.say(`        ${link}`);
  d.say("");
  d.say(line);
  const copied = o.noClipboard ? false : d.copy(link);
  if (copied) d.say("คัดลอกลิงก์ไว้แล้ว กด Ctrl+V เพื่อวางในแชต");
  if (isNew) d.say("ลิงก์นี้เป็นลิงก์ใหม่ ลิงก์เก่าใช้ไม่ได้แล้ว ส่งลิงก์นี้ให้เพื่อนอีกครั้ง");
  else d.say("ลิงก์เดิม เพื่อนใช้ลิงก์เดิมได้");
  d.say(`อย่าปิดหน้าต่าง "UPCLASS beta" และ "${TUNNEL_TITLE}" (ปิด = เกมหรือลิงก์ดับ)`);
  return { code: 0, link };
}

// ---------- ของจริงบนเครื่อง ----------

const here = dirname(fileURLToPath(import.meta.url));
const publicDns = new Resolver({ timeout: 3000, tries: 1 });
publicDns.setServers(["1.1.1.1", "8.8.8.8"]);

/** ที่อยู่ IP ของลิงก์จาก DNS สาธารณะ (ไม่ถามตัวจำ DNS ของเครื่อง: ถามก่อนชื่อมีอยู่ เครื่องจำว่า "ไม่มี" ไปหลายนาที) */
async function publicIp(host) {
  try {
    return (await publicDns.resolve4(host))[0] ?? null;
  } catch (err) {
    if (["ENOTFOUND", "ENODATA", "ESERVFAIL"].includes(err?.code)) return null;
    return undefined; // DNS สาธารณะถามไม่ได้ (เน็ตบล็อก) = ใช้ของเครื่อง
  }
}

function httpsGet(host, ip, path, timeoutMs = 8000) {
  return new Promise((done) => {
    const lookup = ip ? (_h, opts, cb) => (opts?.all ? cb(null, [{ address: ip, family: 4 }]) : cb(null, ip, 4)) : undefined;
    const req = request({ host, path, method: "GET", servername: host, lookup, timeout: timeoutMs, headers: { "user-agent": "upclass-open-online" } }, (res) => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", (c) => {
        if (body.length < 65536) body += c;
      });
      res.on("end", () => done({ status: res.statusCode, body }));
    });
    req.on("timeout", () => req.destroy(new Error("timeout")));
    req.on("error", () => done(null));
    req.end();
  });
}

async function getJson(url, timeoutMs = 1500) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}
const isGame = (j) => (j && j.ok === true && typeof j.version === "string" ? j : null);

export function realDeps({ log, linkBase, hidden }) {
  const ips = new Map();
  const say = (t) => {
    console.log(t);
    if (log) appendFileSync(log, `${t}\n`);
  };
  return {
    say,
    now: () => Date.now(),
    sleep: (ms) => sleep(ms),
    exists: (p) => existsSync(p),
    health: async (port) => isGame(await getJson(`http://127.0.0.1:${port}/health`)),
    portOwner: async (port) => portOwner(port),
    tunnelHost: async (metrics) => {
      const j = await getJson(`http://${metrics}/quicktunnel`);
      return typeof j?.hostname === "string" && /^[a-z0-9.-]+$/i.test(j.hostname) ? j.hostname : null;
    },
    tunnelIsOurs: async (owner, port) => /cloudflared/i.test(owner.cmd ?? "") && (owner.cmd ?? "").includes(`http://127.0.0.1:${port}`),
    startTunnel: async ({ exe, port, metrics }) => {
      for (const v of [exe, metrics]) if (/["&|<>^%]/.test(v)) throw new Error(`อักษรพิเศษในคำสั่ง: ${v}`);
      const run = `"${exe}" tunnel --no-autoupdate --url http://127.0.0.1:${port} --metrics ${metrics}`;
      const tunnelLog = log ? `${log.replace(/\.log$/, "")}-tunnel.log` : null;
      const cmd = hidden ? `cmd.exe /c title ${TUNNEL_TITLE} ${port} & ${run}${tunnelLog ? ` > "${tunnelLog}" 2>&1` : ""}` : `cmd.exe /k title ${TUNNEL_TITLE} ${port} & ${run}`;
      const r = wmiStart(cmd, dirname(exe), hidden ? 0 : 7);
      if (!r.ok) throw new Error(`เปิด cloudflared ไม่ได้ (Win32_Process.Create ${r.rv}) ${r.err}`);
      if (log) appendFileSync(log, `เปิด cloudflared: cmd PID ${r.pid} · ${cmd}\n`);
      return r.pid;
    },
    stopTunnel: async (pid) => {
      // ปิดเฉพาะหน้าต่างที่ตัวเองเปิด (ชื่อหน้าต่างของเรา) และ cloudflared ข้างใน
      const p = processInfo(pid);
      if (!p || !(p.cmd ?? "").includes(TUNNEL_TITLE)) return;
      spawnSync("taskkill.exe", ["/PID", String(pid), "/T", "/F"], { windowsHide: true });
      if (log) appendFileSync(log, `ปิด cloudflared ที่เปิดเอง: cmd PID ${pid}\n`);
    },
    resolves: async (host) => {
      if (linkBase) return true;
      const ip = await publicIp(host);
      if (ip) ips.set(host, ip);
      return ip !== null;
    },
    edgeAnswers: async (host) => {
      if (linkBase) return true;
      return !!(await httpsGet(host, ips.get(host), "/health"));
    },
    linkHealth: async (host) => {
      if (linkBase) return isGame(await getJson(`${linkBase}/health`, 3000));
      const r = await httpsGet(host, ips.get(host), "/health");
      try {
        return r?.status === 200 ? isGame(JSON.parse(r.body)) : null;
      } catch {
        return null;
      }
    },
    runUpdate: (args, tag) =>
      new Promise((done) => {
        if (log) appendFileSync(log, `\n> beta-update ${args.join(" ")}\n`);
        const child = spawn(process.execPath, [join(here, "beta-update.mjs"), ...args], { cwd: dirname(here), windowsHide: true });
        let reason;
        let players;
        let rest = "";
        const onText = (text) => {
          if (log) appendFileSync(log, text);
          rest += text;
          const lines = rest.split(/\r?\n/);
          rest = lines.pop() ?? "";
          for (const l of lines) {
            const m = /^\[update\] (?:หยุด|ไม่ผ่าน): (.+)$/.exec(l);
            if (m) reason = m[1];
            const p = /^\[update\] เซฟโหลดครบ: ผู้เล่น (\d+)/.exec(l);
            if (p) players = Number(p[1]);
            if (tag === "start" && /^\[update\] สำรองแล้ว|^สำรองแล้ว: /.test(l)) say("      สำรองเซฟแล้ว");
            if (tag === "start" && /^\[update\] เปิดรุ่น .* \(cmd PID/.test(l)) say("      เปิดเซิร์ฟเวอร์แล้ว รอให้พร้อม…");
          }
        };
        child.stdout.setEncoding("utf8").on("data", onText);
        child.stderr.setEncoding("utf8").on("data", onText);
        child.on("close", (code) => done({ code: code ?? 1, reason, players }));
        child.on("error", (err) => done({ code: 1, reason: err.message }));
      }),
    copy: (text) => spawnSync("clip.exe", { input: text, windowsHide: true }).status === 0,
  };
}

async function main() {
  let values;
  try {
    ({ values } = parseArgs({
      options: {
        state: { type: "string" },
        cloudflared: { type: "string" },
        "link-base": { type: "string" },
        "no-clipboard": { type: "boolean" },
        hidden: { type: "boolean" },
      },
    }));
  } catch (err) {
    console.error(err instanceof Error ? err.message : err);
    process.exit(2);
  }
  if (process.platform !== "win32") {
    console.log("ไม่สำเร็จ: เปิดเกมออนไลน์เองได้บน Windows เท่านั้น");
    process.exit(1);
  }
  const stateFile = resolve(values.state ?? defaultStateFile());
  const read = readState(stateFile);
  let log;
  if (read.state) {
    const dir = join(read.state.tmp, "open-online");
    try {
      mkdirSync(dir, { recursive: true });
      log = join(dir, `open-online-${new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15)}.log`);
    } catch {
      log = undefined;
    }
  }
  const d = realDeps({ log, linkBase: values["link-base"], hidden: values.hidden });
  const r = await openOnline({ stateFile, cloudflared: values.cloudflared ?? CLOUDFLARED, noClipboard: values["no-clipboard"], hidden: values.hidden, log }, d);
  process.exitCode = r.code;
}

const self = fileURLToPath(import.meta.url).toLowerCase();
if (process.argv[1] && resolve(process.argv[1]).toLowerCase() === self) await main();
