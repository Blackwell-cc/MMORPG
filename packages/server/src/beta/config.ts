// (G17.7 แชมป์ ทีม F 16 ธ.ค. 2026) ค่าตั้งของโหมดเปิดจริง (เบต้า) อ่านจากตัวแปรแวดล้อม · ตัวอย่างครบใน .env.example ที่รากคลัง
// โหมดจริงเปิดเมื่อ UPCLASS_ENV=production เท่านั้น (npm run beta ตั้งให้) · ไม่ตั้ง = โหมดพัฒนาเหมือนเดิมทุกอย่าง
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { GAME_PORT } from "@upclass/shared";
import { normalizeInviteCode } from "@upclass/shared/beta.ts";
import { resolveSaveFile } from "../persistence/durable-services.ts";

/** หน้าเกมที่ build แล้ว (npm run build) */
export const DEFAULT_CLIENT_DIST = fileURLToPath(new URL("../../../client/dist", import.meta.url));
/** ไฟล์เซฟตั้งต้นของโหมดจริง: แยกจากเซฟของ npm run dev (upclass.sqlite) บนเครื่องเดียวกัน */
export const DEFAULT_PRODUCTION_SAVE_FILE = fileURLToPath(new URL("../../data/beta.sqlite", import.meta.url));
/** พอร์ตตั้งต้นของโหมดจริง (ไม่ชนกับ 2567 ของ npm run dev บนเครื่องเดียวกัน) */
export const DEFAULT_PRODUCTION_PORT = 8080;
/** รับเฉพาะในเครื่อง: ลิงก์ชั่วคราวหรือ reverse proxy ในเครื่องเดียวกันต่อเข้ามา (เพื่อนเบต้ารอบแรกผ่าน tunnel ของแชมป์) */
export const DEFAULT_PRODUCTION_HOST = "127.0.0.1";
/** ผู้เล่นพร้อมกันสูงสุดตั้งต้นของโหมดจริง (รอบเพื่อน 5–20 คน · ผลทดสอบโหลดเต็ม G18.16 ค่อยปรับ) */
export const DEFAULT_PRODUCTION_MAX_PLAYERS = 20;

export interface BetaConfig {
  production: boolean;
  port: number;
  /** ว่าง = ทุกช่องทางของเครื่อง (ค่าปกติของ Node) · 127.0.0.1 = รับเฉพาะในเครื่อง (ใช้คู่ลิงก์ชั่วคราว) */
  host: string | undefined;
  saveFile: string;
  /** เช่น https://play.example.com · ว่าง = ยอมเฉพาะหน้าที่มาจากเซิร์ฟเวอร์นี้เอง */
  publicOrigin: string | undefined;
  /** รหัสเชิญ (ทำรูปแล้ว) · ว่าง = ไม่ต้องใช้รหัส */
  inviteCodes: Set<string>;
  /** ผู้เล่นพร้อมกันสูงสุด · 0 = ไม่จำกัด */
  maxPlayers: number;
  clientDist: string;
  /** (G17.49) ไฟล์ของเกมต้องเข้าสู่ระบบก่อน · UPCLASS_FILE_GATE=0 = ปิดชั่วคราว (มีผลเมื่อเปิดระบบบัญชีเท่านั้น) */
  fileGate: boolean;
  backup: { dir: string; everyHours: number; keep: number };
  /** (G17.22) โฟลเดอร์ไฟล์บันทึก server-YYYY-MM-DD.log (UPCLASS_LOG_DIR) · ตั้งต้น = โฟลเดอร์ของไฟล์เซฟ */
  logDir: string;
  version: string;
}

export class BetaConfigError extends Error {}

function int(env: NodeJS.ProcessEnv, name: string, fallback: number, min: number, max: number): number {
  const raw = env[name]?.trim();
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < min || n > max) throw new BetaConfigError(`${name}=${raw} ใช้ไม่ได้ (ต้องเป็นตัวเลข ${min}–${max})`);
  return Math.floor(n);
}

/** อ่านรหัสจากข้อความ: คั่นด้วยจุลภาค ช่องว่าง หรือขึ้นบรรทัดใหม่ · บรรทัดที่ขึ้นต้น # เป็นหมายเหตุ */
export function parseInviteList(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, ""))
    .flatMap((line) => line.split(/[,\s]+/))
    .map(normalizeInviteCode)
    .filter((c) => c.length > 0);
}

/** รหัสสั้นเกินเดาได้ง่าย: ไม่รับ (สร้างด้วย npm run beta:invites ได้รหัส 12 ตัว) */
export const INVITE_CODE_MIN = 6;

function readInvites(env: NodeJS.ProcessEnv): Set<string> {
  const codes = parseInviteList(env.UPCLASS_INVITE_CODES ?? "");
  const file = env.UPCLASS_INVITE_FILE?.trim();
  if (file) {
    if (!existsSync(file)) throw new BetaConfigError(`ไม่พบไฟล์รหัสเชิญ UPCLASS_INVITE_FILE=${file}`);
    codes.push(...parseInviteList(readFileSync(file, "utf8")));
  }
  const short = codes.filter((c) => c.length < INVITE_CODE_MIN);
  if (short.length > 0) throw new BetaConfigError(`รหัสเชิญสั้นเกินไป ${short.length} รหัส (อย่างน้อย ${INVITE_CODE_MIN} ตัว) · สร้างรหัสด้วย npm run beta:invites`);
  return new Set(codes);
}

function readOrigin(env: NodeJS.ProcessEnv): string | undefined {
  const raw = env.UPCLASS_PUBLIC_ORIGIN?.trim();
  if (!raw) return undefined;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new BetaConfigError(`UPCLASS_PUBLIC_ORIGIN=${raw} ไม่ใช่ที่อยู่เว็บ (เช่น https://play.example.com)`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new BetaConfigError(`UPCLASS_PUBLIC_ORIGIN ต้องขึ้นต้น https:// หรือ http://`);
  return url.origin;
}

/** รุ่นที่ build: UPCLASS_VERSION ถ้ามี ไม่งั้นอ่าน build-info.json ที่ npm run beta เขียนไว้ข้างหน้าเกม */
/** (G17.32 ใช้ร่วมกับความเห็นในเกม) รุ่นเกมของหน้าเกมที่ build: UPCLASS_VERSION หรือ commit ใน build-info.json หรือ "dev" */
export function readVersion(env: NodeJS.ProcessEnv, clientDist: string): string {
  const v = env.UPCLASS_VERSION?.trim();
  if (v) return v;
  try {
    const info = JSON.parse(readFileSync(join(clientDist, "build-info.json"), "utf8")) as { commit?: unknown };
    if (typeof info.commit === "string" && info.commit) return info.commit;
  } catch {
    // ยังไม่ได้ build
  }
  return "dev";
}

function on(value: string | undefined): boolean {
  const v = value?.trim().toLowerCase();
  return v === "1" || v === "true" || v === "yes";
}

/**
 * อ่านค่าตั้งทั้งหมด · ตรวจกติกาความปลอดภัยของโหมดจริง ผิดกติกา = BetaConfigError (เซิร์ฟเวอร์ไม่เปิด)
 * - โหมดจริงห้ามเปิดโหมดทดลอง (UPCLASS_PLAYTEST) เพราะให้ Job Lv สูงสุดและเหรียญ 1000
 * - โหมดจริงต้องมีรหัสเชิญ หรือตั้ง UPCLASS_OPEN_BETA=1 ยืนยันว่าตั้งใจเปิดให้ทุกคนที่มีลิงก์
 */
export function readBetaConfig(env: NodeJS.ProcessEnv = process.env): BetaConfig {
  const production = env.UPCLASS_ENV?.trim().toLowerCase() === "production";
  const inviteCodes = readInvites(env);
  const saveFile = resolve(production ? env.UPCLASS_SAVE_FILE?.trim() || DEFAULT_PRODUCTION_SAVE_FILE : resolveSaveFile(env));
  const clientDist = resolve(env.UPCLASS_CLIENT_DIST?.trim() || DEFAULT_CLIENT_DIST);
  if (production) {
    if (on(env.UPCLASS_PLAYTEST)) throw new BetaConfigError("โหมดจริงห้ามเปิดโหมดทดลอง: ลบ UPCLASS_PLAYTEST ออก (โหมดทดลองให้ Job Lv สูงสุดและเหรียญ 1000)");
    if (inviteCodes.size === 0 && !on(env.UPCLASS_OPEN_BETA))
      throw new BetaConfigError("โหมดจริงยังไม่มีรหัสเชิญ: ตั้ง UPCLASS_INVITE_CODES หรือ UPCLASS_INVITE_FILE (หรือ UPCLASS_OPEN_BETA=1 ถ้าตั้งใจให้ทุกคนที่มีลิงก์เข้าได้)");
  }
  return {
    production,
    // โหมดพัฒนาใช้ GAME_PORT 2567 เสมอ (ไม่อ่าน PORT ที่เครื่องมืออื่นอาจตั้งไว้ npm run dev จึงไม่ล้มเพราะค่านี้)
    port: production ? int(env, "PORT", int(env, "UPCLASS_PORT", DEFAULT_PRODUCTION_PORT, 1, 65535), 1, 65535) : GAME_PORT,
    // โหมดจริงรับเฉพาะในเครื่อง (127.0.0.1) เป็นค่าตั้งต้น: ลิงก์ชั่วคราว (tunnel) ต่อเข้ามาทางนี้ · เซิร์ฟเวอร์เช่าตั้ง UPCLASS_HOST=0.0.0.0
    host: env.UPCLASS_HOST?.trim() || (production ? DEFAULT_PRODUCTION_HOST : undefined),
    saveFile,
    publicOrigin: readOrigin(env),
    inviteCodes,
    maxPlayers: int(env, "UPCLASS_MAX_PLAYERS", production ? DEFAULT_PRODUCTION_MAX_PLAYERS : 0, 0, 100_000),
    clientDist,
    fileGate: production && env.UPCLASS_FILE_GATE?.trim() !== "0",
    backup: {
      dir: resolve(env.UPCLASS_BACKUP_DIR?.trim() || join(dirname(saveFile), "backups")),
      everyHours: int(env, "UPCLASS_BACKUP_EVERY_HOURS", production ? 24 : 0, 0, 24 * 30),
      keep: int(env, "UPCLASS_BACKUP_KEEP", 7, 1, 1000),
    },
    logDir: resolve(env.UPCLASS_LOG_DIR?.trim() || dirname(saveFile)),
    version: readVersion(env, clientDist),
  };
}
