// (G17.7 แชมป์ ทีม F 16 ธ.ค. 2026) ประกอบส่วนเสริมของโหมดจริงให้ createServer: ห่อห้อง ทางเข้า HTTP CORS บันทึก
// index.ts เรียก betaServerSetup เฉพาะเมื่อ UPCLASS_ENV=production หรือตั้งรหัสเชิญไว้ · ไม่เรียก = โหมดพัฒนาเหมือนเดิม
import { dirname, join } from "node:path";
import { matchMaker, type Room } from "colyseus";
import type { CreateServerOptions } from "../app.ts";
import type { BetaConfig } from "./config.ts";
import { mountBetaHttp, type MiddlewareHost } from "./http.ts";
import { INVITE_REJECT_CODE, SERVER_FULL_CODE } from "@upclass/shared/beta.ts";
import { admitJoin, instrumentRoom, startLoopMonitor } from "./instrument.ts";
import { InviteGate, setInviteGate } from "./invite.ts";
import { latestNews, NOTICE_FILE, readPageBuild, setUpdateNotice, UpdateNotice } from "./update-notice.ts";
import { betaLog, enableBetaLog, flushBetaLogFileSync } from "./log.ts";

/**
 * CORS ของการจับคู่ห้อง (/matchmake): โหมดจริงตอบเฉพาะ origin ที่ตั้งไว้ หรือ origin ของเซิร์ฟเวอร์เอง
 * (ค่าเดิมของ Colyseus สะท้อน origin ใดก็ได้ ซึ่งพอสำหรับเครื่องพัฒนา)
 */
export function corsOriginFor(requestOrigin: string | null, host: string | null, publicOrigin: string | undefined): string {
  if (publicOrigin) return publicOrigin;
  if (requestOrigin && host) {
    try {
      if (new URL(requestOrigin).host === host) return requestOrigin;
    } catch {
      // origin แปลก: ไม่ยอม
    }
  }
  return "null";
}

/** วิธีจับคู่ที่ต้องผ่านด่าน (reconnect ใช้ตั๋วต่อใหม่ของผู้เล่นที่เข้าแล้ว จึงไม่ตรวจซ้ำ) */
const GUARDED_METHODS = new Set(["joinOrCreate", "create", "join", "joinById"]);
const ORIGINAL_INVOKE = Symbol("upclass.originalInvoke");

/**
 * ที่อยู่ของผู้เล่นจริงสำหรับนับรหัสผิด: หลังลิงก์ชั่วคราวของ Cloudflare ทุกคนมาจาก 127.0.0.1
 * จึงใช้ CF-Connecting-IP ก่อน (ไม่งั้นคนเดียวพิมพ์ผิดจะล็อกทุกคน) แล้วค่อยใช้ที่ Colyseus อ่าน (X-Real-IP / X-Forwarded-For / ซ็อกเก็ต)
 */
export function contextIp(ctx: { ip?: string; headers?: Headers } | undefined): string | undefined {
  try {
    const cf = ctx?.headers?.get("cf-connecting-ip")?.trim();
    if (cf) return cf;
  } catch {
    // อ่านหัวไม่ได้: ใช้ค่าเดิม
  }
  return ctx?.ip;
}

/** สถานะ HTTP ของคำขอที่ถูกปฏิเสธ (ตัวเลขรหัสอยู่ในเนื้อหาเสมอ ตัวเกมอ่านจากตรงนั้น) */
export function betaHttpStatus(code: unknown): number | undefined {
  if (code === INVITE_REJECT_CODE) return 403;
  if (code === SERVER_FULL_CODE) return 503;
  // (G17.45) ยังไม่ได้เข้าสู่ระบบ หรือยังไม่มีตัวละคร (auth/seat-gate.ts)
  if (code === 4214) return 401;
  return undefined;
}

/**
 * ตรวจรหัสเชิญและจำนวนผู้เล่นตั้งแต่คำขอจับคู่ (/matchmake) ก่อน Colyseus สร้างหรือจองที่ในห้อง
 * คนที่ใส่รหัสผิดจึงไม่ทำให้เซิร์ฟเวอร์เปิดแผนที่ใหม่ทิ้งเปล่า ๆ · ห้องยังตรวจซ้ำอีกชั้นใน instrumentRoom
 * เรียกซ้ำได้ (ไม่ห่อซ้อน)
 */
export function guardMatchmaking(maxPlayers: number): void {
  const controller = matchMaker.controller as typeof matchMaker.controller & { [ORIGINAL_INVOKE]?: typeof matchMaker.controller.invokeMethod };
  const original = controller[ORIGINAL_INVOKE] ?? controller.invokeMethod;
  controller[ORIGINAL_INVOKE] = original;
  controller.invokeMethod = async function (method, roomName, clientOptions = {}, authOptions) {
    if (GUARDED_METHODS.has(method)) admitJoin(roomName, clientOptions, contextIp(authOptions), maxPlayers);
    return original.call(this, method, roomName, clientOptions, authOptions);
  };
  const statusOf = controller.getHttpStatus;
  if (!(statusOf as { [ORIGINAL_INVOKE]?: true })[ORIGINAL_INVOKE]) {
    const wrapped = function (this: typeof controller, code: number) {
      return (betaHttpStatus(code) ?? statusOf.call(this, code)) as ReturnType<typeof statusOf>;
    };
    (wrapped as unknown as { [ORIGINAL_INVOKE]: true })[ORIGINAL_INVOKE] = true;
    controller.getHttpStatus = wrapped;
  }
}

export function betaServerSetup(cfg: BetaConfig, opts: { startedAt?: number; log?: ((line: string) => void) | null } = {}): CreateServerOptions {
  const startedAt = opts.startedAt ?? Date.now();
  setInviteGate(new InviteGate(cfg.inviteCodes));
  // เทสต์ส่งตัวเก็บเอง (เงียบ) · ปกติพิมพ์ลง stdout
  if (opts.log === undefined) enableBetaLog();
  else enableBetaLog(opts.log);
  startLoopMonitor();
  guardMatchmaking(cfg.maxPlayers);
  // (G17.42) ประกาศอัปเดต: โหมดจริงเท่านั้น · เริ่มอ่านไฟล์ประกาศใน startBetaRuntime
  setUpdateNotice(cfg.production ? new UpdateNotice({ version: cfg.version, build: readPageBuild(cfg.clientDist), news: latestNews(), file: join(dirname(cfg.saveFile), NOTICE_FILE) }) : undefined);
  if (cfg.production) {
    matchMaker.controller.getCorsHeaders = (headers: Headers) => ({
      "Access-Control-Allow-Origin": corsOriginFor(headers.get("origin"), headers.get("host"), cfg.publicOrigin),
      Vary: "Origin",
    });
  }
  return {
    wrapRoom: <T extends new (...args: any[]) => Room>(klass: T, name: string): T => instrumentRoom(klass, name, { maxPlayers: cfg.maxPlayers }),
    server: {
      greet: false,
      express: (app: unknown) => mountBetaHttp(app as MiddlewareHost, { production: cfg.production, version: cfg.version, clientDist: cfg.production ? cfg.clientDist : undefined, startedAt }),
    },
  };
}

/** บันทึกข้อผิดพลาดที่หลุดถึงระดับโปรเซส (ไม่เปลี่ยนพฤติกรรมเดิมของ Node: แค่ดูแล้วปล่อยต่อ) */
export function watchProcessErrors(): void {
  process.on("uncaughtExceptionMonitor", (err, origin) => {
    betaLog("error", { where: origin, error: err, stack: err?.stack?.split("\n").slice(1, 7).map((l) => l.trim()).join(" | ") });
    // (G17.22) โปรเซสกำลังล้ม: เขียนบรรทัดที่ค้างลงไฟล์บันทึกทันที
    flushBetaLogFileSync();
  });
}
