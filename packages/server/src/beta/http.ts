// (G17.7 G17.9 G17.2 แชมป์ ทีม F 16 ธ.ค. 2026) ทางเข้า HTTP ของโหมดจริง บนพอร์ตเดียวกับ WebSocket ของ Colyseus
// /health        สถานะเซิร์ฟเวอร์ (รุ่น เวลาเปิด ห้อง ผู้เล่น เวลาต่อรอบ หน่วยความจำ) ไม่มีข้อมูลผู้เล่น
//                ?windows=<ms> เพิ่มค่าช่วงละ 5 วินาทีที่จบหลังเวลานั้น (0 = ทั้งหมดที่เก็บไว้ 30 นาที) ใช้กับทดสอบโหลด G18.23
// /beta          หน้าเกมถามว่าต้องใช้รหัสเชิญไหม
// /beta/invite   POST {code} ตรวจรหัสก่อนเข้า (เซิร์ฟเวอร์ตรวจซ้ำตอนเข้าห้องเสมอ)
// ที่เหลือ        ไฟล์หน้าเกมที่ build แล้ว (packages/client/dist) ไม่มีไฟล์ = 404
// Colyseus ตอบเส้นทางของตัวเอง (/matchmake/...) ก่อน ที่เหลือจึงมาถึงที่นี่ (ตัวเลือก express ของ defineServer)
import { existsSync, readFileSync, statSync } from "node:fs";
import { open, type FileHandle } from "node:fs/promises";
import { pipeline } from "node:stream";
import type { IncomingMessage, ServerResponse } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { DISCORD_PATH, discordInvite } from "@upclass/shared/discord-community.ts";
import { BETA_INFO_PATH, BETA_INVITE_PATH, type BetaInfo } from "@upclass/shared/beta.ts";
import { accountCookie } from "../auth/cookie.ts";
import { pageFor } from "./language.ts";
import { fileGate, PAGE_NAMES, SIGN_IN_PATH, type GateAnswer } from "./file-gate.ts";
import { movedSite } from "./moved-site.ts";
import { inviteGate } from "./invite.ts";
import { saveStatus } from "./save-watch.ts";
import { updateNotice } from "./update-notice.ts";
import { trialClassesAllowed, trialClassesOn } from "../trial-classes.ts";
import { betaLog, betaLogFileStats, maskIp } from "./log.ts";
import { WINDOW_MS, serverStats, serverWindows } from "./instrument.ts";
import { activeCommitTiming } from "../persistence/commit-timing.ts";
import { combatStatsOn } from "../growth/combat-stats.ts";
import { MAP_ROOMS } from "@upclass/shared/data/world.ts";
import { contentTag, ifRangeAllows, noneMatch, parseRange } from "./static-file.ts";

/** ส่วนที่ใช้ของแอป express (ไม่ต้องพึ่งชนิดข้อมูลของ express) */
export interface MiddlewareHost {
  use(fn: (req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) => void): unknown;
}

export interface BetaHttpOptions {
  production: boolean;
  version: string;
  /** โฟลเดอร์หน้าเกมที่ build แล้ว · ไม่ส่ง = ไม่เสิร์ฟไฟล์ (โหมดพัฒนาใช้ Vite) */
  clientDist?: string;
  startedAt?: number;
}

const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".mp3": "audio/mpeg",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
  ".txt": "text/plain; charset=utf-8",
};

/** หัวข้อความกันหน้าเกมถูกฝังในเว็บอื่นและเดาชนิดไฟล์ */
const SAFE_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "SAMEORIGIN",
  "Referrer-Policy": "same-origin",
  // (G17.49) เว็บอื่นเอาภาพหรือสคริปต์ของเกมไปแปะตรง ๆ ไม่ได้
  "Cross-Origin-Resource-Policy": "same-origin",
};

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const text = JSON.stringify(body);
  res.writeHead(status, { ...SAFE_HEADERS, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "Content-Length": Buffer.byteLength(text) });
  res.end(text);
}

function readBody(req: IncomingMessage, limit: number): Promise<string> {
  return new Promise((done, fail) => {
    let size = 0;
    const parts: Buffer[] = [];
    req.on("data", (c: Buffer) => {
      size += c.length;
      if (size > limit) {
        fail(new Error("body-too-large"));
        req.destroy();
        return;
      }
      parts.push(c);
    });
    req.on("end", () => done(Buffer.concat(parts).toString("utf8")));
    req.on("error", fail);
  });
}

function clientIp(req: IncomingMessage): string | undefined {
  // ลิงก์ชั่วคราวของ Cloudflare ส่งที่อยู่จริงใน CF-Connecting-IP · พร็อกซีอื่นใน X-Forwarded-For ตัวแรก
  const cf = req.headers["cf-connecting-ip"];
  const cfIp = (Array.isArray(cf) ? cf[0] : cf)?.trim();
  if (cfIp) return cfIp;
  const fwd = req.headers["x-forwarded-for"];
  const first = (Array.isArray(fwd) ? fwd[0] : fwd)?.split(",")[0]?.trim();
  return first || req.socket.remoteAddress || undefined;
}

/** ไฟล์ภายในโฟลเดอร์หน้าเกม (กันขอไฟล์นอกโฟลเดอร์ด้วย ..) · ไม่มี = undefined */
export function resolveStatic(root: string, urlPath: string): string | undefined {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath.split("?")[0]!.split("#")[0]!);
  } catch {
    return undefined;
  }
  if (decoded.includes("\0")) return undefined;
  const rel = decoded === "/" || decoded === "" ? "index.html" : decoded.replace(/^\/+/, "");
  const base = resolve(root);
  const file = resolve(base, normalize(rel));
  if (file !== base && !file.startsWith(base + sep)) return undefined;
  try {
    const st = statSync(file);
    if (st.isDirectory()) {
      const index = join(file, "index.html");
      return existsSync(index) ? index : undefined;
    }
    return st.isFile() ? file : undefined;
  } catch {
    return undefined;
  }
}

/**
 * (G9.88 ต่อ 2 · แชมป์ ทีม G 25 ธ.ค. 2026 · หัวหน้าสั่ง) รหัสเนื้อหาของโฟลเดอร์ภาพ art/<โฟลเดอร์>/ ที่ build เขียนไว้
 * (packages/client/vite.config.ts artVersions) · หน้าเกมขอไฟล์ภาพแมพด้วย ?v=<รหัส> (src/art/world/art-version.ts)
 * วัด 24 ธ.ค. (หัวหน้า): ไฟล์ภาพทุกไฟล์ no-cache = กลับมาทุ่งถามเซิร์ฟเวอร์ราว 70 ครั้ง ครั้งละ 145–245 ms ผ่านอุโมงค์
 */
export const ART_VERSIONS_FILE = "art-versions.json";
const artVersionsRead = new Map<string, { mtimeMs: number; size: number; versions: Readonly<Record<string, string>> }>();

/** รหัสของโฟลเดอร์ภาพใน dist (ไม่มีไฟล์หรืออ่านไม่ได้ = ว่าง) · อ่านใหม่เมื่อไฟล์เปลี่ยน (build ทับ dist ระหว่างเปิดอยู่) */
export function artVersionsOf(root: string): Readonly<Record<string, string>> {
  const file = join(root, ART_VERSIONS_FILE);
  let st: { mtimeMs: number; size: number };
  try {
    st = statSync(file);
  } catch {
    artVersionsRead.delete(root);
    return {};
  }
  const have = artVersionsRead.get(root);
  if (have && have.mtimeMs === st.mtimeMs && have.size === st.size) return have.versions;
  const versions: Record<string, string> = {};
  try {
    const parsed: unknown = JSON.parse(readFileSync(file, "utf8"));
    if (parsed && typeof parsed === "object") for (const [k, v] of Object.entries(parsed)) if (typeof v === "string" && v) versions[k] = v;
  } catch {
    // อ่านไม่ได้ = ไม่มีรหัส (ทุกไฟล์ no-cache เหมือนเดิม)
  }
  artVersionsRead.set(root, { mtimeMs: st.mtimeMs, size: st.size, versions });
  return versions;
}

/**
 * ไฟล์ใน art/<โฟลเดอร์>/ ที่ขอด้วย ?v= ตรงรหัสปัจจุบันของโฟลเดอร์ = เนื้อหาที่ที่อยู่นี้ไม่เปลี่ยนอีก (เก็บแคชถาวรได้)
 * ไม่มี v · รหัสเก่าหรือไม่รู้จัก · ไฟล์นอก art/<โฟลเดอร์>/ = ไม่ใช่ (no-cache เหมือนเดิม)
 */
export function artVersionMatches(root: string, file: string, query: string, versions: Readonly<Record<string, string>> = artVersionsOf(root)): boolean {
  const v = new URLSearchParams(query).get("v");
  if (!v) return false;
  const base = resolve(root);
  if (!file.startsWith(base + sep)) return false;
  const parts = file.slice(base.length + 1).split(sep);
  return parts.length >= 3 && parts[0] === "art" && versions[parts[1]!] === v;
}

/**
 * (G9.99) ไฟล์หน้าเกม: ETag แบบแข็งจากเนื้อไฟล์ · Accept-Ranges · Range ช่วงเดียว = 206 · If-Range ไม่ตรง = 200 ทั้งไฟล์ ·
 * ช่วงส่งไม่ได้ = 416 · หลายช่วง = 200 ทั้งไฟล์ (static-file.ts) · คำนวณ ETag อ่านและส่งจาก fd เดียวกัน
 * ไฟล์หายไประหว่างทาง (build ใหม่ลบ dist) = 404 ผ่าน next()
 */
async function serveFile(req: IncomingMessage, res: ServerResponse, file: string, root: string, next: () => void, signedIn = false): Promise<void> {
  let fh: FileHandle;
  try {
    fh = await open(file, "r");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT" || (err as NodeJS.ErrnoException).code === "EISDIR") return next();
    throw err;
  }
  let streaming = false;
  try {
    const st = await fh.stat();
    if (!st.isFile()) return next();
    const etag = await contentTag(file, fh, st);
    const type = TYPES[extname(file).toLowerCase()] ?? "application/octet-stream";
    // ไฟล์ใน assets/ มีรหัสในชื่อ (Vite) เก็บแคชได้นาน · index.html และอื่น ๆ ต้องถามใหม่ทุกครั้ง (อัปเดตแล้วเห็นทันที)
    // (G9.88 ต่อ 2) ไฟล์ภาพที่ขอด้วยรหัสของโฟลเดอร์ที่ตรงของตอนนี้ (?v=) เก็บได้นานเหมือนกัน
    const hashed = file.startsWith(join(resolve(root), "assets") + sep) || artVersionMatches(root, file, (req.url ?? "").split("?")[1] ?? "");
    const headers: Record<string, string | number> = {
      ...SAFE_HEADERS,
      "Content-Type": type,
      // (G17.49) ไฟล์ที่ต้องเข้าสู่ระบบ = private: เบราว์เซอร์ของผู้เล่นเก็บได้เหมือนเดิม แต่แคชกลาง (Cloudflare) ห้ามเก็บไปแจกคนอื่น
      "Cache-Control": hashed ? `${signedIn ? "private" : "public"}, max-age=31536000, immutable` : signedIn ? "private, no-cache" : "no-cache",
      ETag: etag,
      "Accept-Ranges": "bytes",
    };
    if (noneMatch(req.headers["if-none-match"], etag)) {
      res.writeHead(304, headers);
      res.end();
      return;
    }
    // If-Range ซ้ำหลายหัว = ไม่รู้ว่าตรงไหม → ส่งทั้งไฟล์
    const ifRange = req.headers["if-range"];
    const rangeOk = req.method === "GET" && (ifRange === undefined || (typeof ifRange === "string" && ifRangeAllows(ifRange, etag)));
    const range = rangeOk ? parseRange(req.headers.range, st.size) : undefined;
    if (range === "unsatisfiable") {
      res.writeHead(416, { ...SAFE_HEADERS, "Accept-Ranges": "bytes", "Content-Range": `bytes */${st.size}`, "Content-Length": 0, "Cache-Control": "no-store" });
      res.end();
      return;
    }
    if (range) {
      headers["Content-Range"] = `bytes ${range.start}-${range.end}/${st.size}`;
      headers["Content-Length"] = range.end - range.start + 1;
      res.writeHead(206, headers);
    } else {
      headers["Content-Length"] = st.size;
      res.writeHead(200, headers);
    }
    const part = range ?? (st.size > 0 ? { start: 0, end: st.size - 1 } : undefined);
    if (req.method === "HEAD" || !part) {
      res.end();
      return;
    }
    streaming = true;
    // ผู้เล่นเปลี่ยนหน้ากลางทาง = res ปิด → pipeline หยุดอ่านและปิด fd
    pipeline(fh.createReadStream({ start: part.start, end: part.end, autoClose: true }), res, () => {});
  } finally {
    if (!streaming) await fh.close().catch(() => {});
  }
}

/** windowsSince: ไม่ส่ง = ไม่มีช่วง 5 วินาทีในคำตอบ (คำตอบปกติเล็กเหมือนเดิม) */
export function healthBody(opts: BetaHttpOptions, startedAt: number, windowsSince?: number): Record<string, unknown> {
  const s = serverStats();
  const mem = process.memoryUsage();
  const cpu = process.cpuUsage();
  const body: Record<string, unknown> = {
    ok: true,
    version: opts.version,
    mode: opts.production ? "production" : "dev",
    uptimeSec: Math.round((Date.now() - startedAt) / 1000),
    rooms: s.rooms,
    players: s.players,
    byRoom: s.byRoom,
    inviteRequired: inviteGate().required,
    // (G18.29 ทีม H) สวิตช์คลาสทดลอง UPCLASS_TRIAL_CLASSES เปิดไหม · ใช้ตรวจหลัง deploy (beta-update HEALTH_SWITCHES)
    trialClasses: trialClassesOn(),
    tick: s.tick,
    messages: s.messages,
    joins: s.joins,
    leaves: s.leaves,
    rejected: s.rejected,
    eventLoop: s.eventLoop,
    memoryMB: { rss: Math.round(mem.rss / 1048576), heapUsed: Math.round(mem.heapUsed / 1048576) },
    cpuMicros: { user: cpu.user, system: cpu.system },
    node: process.version,
    // (G4.20 ทีม H) สวิตช์ค่าพลัง Warrior UPCLASS_COMBAT_STATS เปิดไหม · ใช้ตรวจหลัง deploy ว่าค่าถึงเซิร์ฟเวอร์จริง
    combatStats: combatStatsOn(),
    // (G17.23 แชมป์) แผนที่ที่เซิร์ฟเวอร์เปิดให้ย้ายไปได้ (ตามสวิตช์แผนที่ตอนเปิด) · beta-update เทียบกับแผนที่ที่หน้าเกม build มา
    maps: Object.keys(MAP_ROOMS).sort(),
    // (G18.24 แชมป์) เวลา COMMIT ต่อรายการ เฉพาะตอนตั้ง UPCLASS_COMMIT_TIMING=1 · ไม่ตั้ง = ไม่มีช่องนี้
    ...(activeCommitTiming() ? { commits: activeCommitTiming()!.snapshot() } : {}),
    // (G17.42) ประกาศก่อนปิดอัปเดตที่ผู้เล่นเห็นอยู่ (null = ไม่มี) · beta-update announce ใช้ยืนยันว่าเซิร์ฟเวอร์อ่านแล้ว
    ...(updateNotice() ? { updateNotice: updateNotice()!.closing() ?? null } : {}),
    // (G17.22) ไฟล์บันทึก: จำนวนบรรทัด ข้อผิดพลาด บรรทัดที่ทิ้ง (ไม่บอกที่อยู่ไฟล์)
    ...(betaLogFileStats() ? { logFile: betaLogFileStats() } : {}),
    // (G17.43) บันทึกเซฟได้ไหม และที่ว่างของไดรฟ์เซฟ (ตัวเลขเท่านั้น) · ok ด้านบนยังแปลว่า "เซิร์ฟเวอร์ตอบ" เหมือนเดิม
    save: saveStatus(),
  };
  if (windowsSince !== undefined) {
    body.windowMs = WINDOW_MS;
    body.windows = serverWindows(windowsSince);
  }
  return body;
}

/** ?windows=<ms> → ตัวเลข (ค่าแปลก = 0) · ไม่มี = undefined */
function windowsParam(query: string): number | undefined {
  const v = new URLSearchParams(query).get("windows");
  if (v === null) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function sendMoved(req: IncomingMessage, res: ServerResponse, html: string): void {
  res.writeHead(200, { ...SAFE_HEADERS, "Content-Type": TYPES[".html"]!, "Cache-Control": "no-store", "Content-Length": Buffer.byteLength(html) });
  res.end(req.method === "HEAD" ? undefined : html);
}

/** (G17.49) คำตอบของไฟล์ที่ไม่ส่งให้ · true = ตอบไปแล้ว */
function refuseFile(res: ServerResponse, answer: GateAnswer, url: string): boolean {
  if (answer.kind === "sign-in") {
    res.writeHead(302, { ...SAFE_HEADERS, Location: `${SIGN_IN_PATH}?next=${encodeURIComponent(url)}`, "Cache-Control": "no-store", "Content-Length": 0 });
    res.end();
    return true;
  }
  if (answer.kind === "denied") {
    sendJson(res, 401, { ok: false });
    return true;
  }
  if (answer.kind === "bulk") {
    res.setHeader("Retry-After", String(answer.retryAfterSec));
    sendJson(res, 429, { ok: false });
    return true;
  }
  return false;
}

/** ติดตั้งเส้นทาง HTTP ของโหมดจริงลงแอป express ที่ Colyseus สร้าง */
export function mountBetaHttp(app: MiddlewareHost, opts: BetaHttpOptions): void {
  const startedAt = opts.startedAt ?? Date.now();
  const dist = opts.clientDist && existsSync(join(opts.clientDist, "index.html")) ? resolve(opts.clientDist) : undefined;
  app.use((req, res, next) => {
    const [path = "/", query = ""] = (req.url ?? "/").split("?");
    const method = req.method ?? "GET";
    try {
      if (path === "/health" && (method === "GET" || method === "HEAD")) return sendJson(res, 200, healthBody(opts, startedAt, windowsParam(query)));
      if (path === DISCORD_PATH && (method === "GET" || method === "HEAD")) {
        const invite = discordInvite(process.env.UPCLASS_DISCORD_INVITE);
        res.setHeader("Cache-Control", "no-store");
        if (!invite) return sendJson(res, 503, { ok: false, reason: "discord-unavailable" });
        res.statusCode = 302;
        res.setHeader("Location", invite);
        res.setHeader("Referrer-Policy", "no-referrer");
        res.end();
        return;
      }
      if (path === BETA_INFO_PATH && method === "GET") {
        // (G18.29) trialClasses = หน้าเกมพาไปหน้าเลือก Warrior Mage Archer (ทดลอง) · ปิด = Warrior อย่างเดียวเหมือนเดิม
        const info: BetaInfo = { beta: opts.production, inviteRequired: inviteGate().required, version: opts.version, trialClasses: trialClassesAllowed(), ...updateNotice()?.info() };
        return sendJson(res, 200, info);
      }
      if (path === BETA_INVITE_PATH && method === "POST") {
        void readBody(req, 1024)
          .then((text) => {
            let code: unknown;
            try {
              code = (JSON.parse(text) as { code?: unknown }).code;
            } catch {
              code = undefined;
            }
            const ip = clientIp(req);
            const result = inviteGate().check(code, ip);
            if (!result.ok) betaLog("join-rejected", { room: "invite-check", reason: result.reason, net: maskIp(ip) });
            sendJson(res, result.ok ? 200 : 403, result);
          })
          .catch(() => sendJson(res, 413, { ok: false }));
        return;
      }
      if (dist && (method === "GET" || method === "HEAD")) {
        const found = resolveStatic(dist, PAGE_NAMES.get(path) ?? path);
        // (G15.79) หน้าเดียวกันสองภาษา ที่อยู่เดียวกัน: คุกกี้ภาษาเลือกไฟล์
        const file = found && pageFor(dist, found, req.headers.cookie);
        if (file) {
          // (G17.72) ลิงก์เดิมของเกม: หน้าทุกหน้าพาไปชื่อใหม่ · ไฟล์อื่นและห้องเกมยังตอบ แท็บที่เปิดค้างจึงรู้ว่ามีรุ่นใหม่
          const moved = movedSite();
          if (moved?.isOld(req.headers.host) && extname(file) === ".html") return sendMoved(req, res, moved.page());
          const gate = fileGate();
          const answer = gate?.check(dist, file, accountCookie(req), clientIp(req));
          if (answer && refuseFile(res, answer, req.url ?? "/")) return;
          void serveFile(req, res, file, dist, next, answer?.kind === "ok").catch((err: unknown) => {
            betaLog("error", { where: "http", path: path.slice(0, 80), error: err as Error });
            if (!res.headersSent) sendJson(res, 500, { ok: false });
            else res.destroy();
          });
          return;
        }
      }
      next();
    } catch (err) {
      betaLog("error", { where: "http", path: path.slice(0, 80), error: err as Error });
      if (!res.headersSent) sendJson(res, 500, { ok: false });
      else res.destroy();
    }
  });
}
