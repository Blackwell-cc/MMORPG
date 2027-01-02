// (G17.49 แชมป์ 29 ธ.ค. 2026 · เจ้าของสั่งกันคนอื่นดูดเกมไปใช้) ไฟล์ของเกมส่งให้คนที่เข้าสู่ระบบแล้วเท่านั้น
// เดิมใครมีลิงก์ก็โหลดสคริปต์ ภาพ และเสียงได้ทุกไฟล์โดยไม่มีบัญชี
// - เปิดให้ทุกคน = หน้าเข้าสู่ระบบกับไฟล์ที่หน้านั้นใช้ (อ่านจาก account.html ของ build เอง ชื่อไฟล์เปลี่ยนทุกรุ่น)
// - หน้าอื่นของเกมโดยไม่ได้เข้าสู่ระบบ = พาไปหน้าเข้าสู่ระบบ · ไฟล์อื่น = 401
// - (G17.50) บัญชีเดียวโหลดไฟล์ไม่ซ้ำกันเกิน BULK_FILES ใน BULK_WINDOW_MS = 429 จนหมดช่วง และจดลงบันทึก
// ข้อจำกัดตามจริง: เบราว์เซอร์ต้องได้ไฟล์ไปวาดภาพ คนที่มีบัญชีจึงยังเก็บภาพที่ตัวเองเห็นได้ · โค้ดเซิร์ฟเวอร์ไม่เคยถูกส่งออก
import { readFileSync, statSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { betaLog, maskIp } from "./log.ts";

/** หน้าเดียวที่เปิดได้ก่อนเข้าสู่ระบบ */
export const SIGN_IN_PAGE = "account.html";
/** (G17.72) ชื่อสั้นของหน้า → ไฟล์จริง · ชื่อไฟล์เดิมยังเปิดได้ (ที่คั่นหน้าของผู้เล่น) */
export const PAGE_NAMES: ReadonlyMap<string, string> = new Map([["/login", SIGN_IN_PAGE], ["/characters", "characters.html"]]);
export const SIGN_IN_PATH = "/login";
/** ผลตรวจบัญชีจำไว้เท่านี้ (เข้าแมพครั้งหนึ่งขอราว 100–200 ไฟล์ ไม่ถามฐานข้อมูลทุกไฟล์) */
export const SESSION_CACHE_MS = 60_000;
const SESSION_CACHE_MAX = 2000;
/** เดินผ่าน 10 แมพราว 900 ไฟล์ · ทั้งเกมราว 2,900 ไฟล์ */
export const BULK_FILES = 1500;
export const BULK_WINDOW_MS = 10 * 60_000;

export type GateAnswer = { kind: "public" } | { kind: "ok" } | { kind: "sign-in" } | { kind: "denied" } | { kind: "bulk"; retryAfterSec: number };

export interface FileGateOptions {
  /** รหัสบัญชีของคุกกี้ · ไม่ได้เข้าสู่ระบบ = undefined */
  account(token: string): string | undefined;
  now?: () => number;
  bulkFiles?: number;
}

/** ไฟล์ที่หน้าเข้าสู่ระบบใช้: ลิงก์ในหน้า ไฟล์ที่ CSS อ้าง และสคริปต์ที่สคริปต์ดึงต่อ (ที่อยู่เทียบกับ dist คั่นด้วย /) */
export function signInFiles(dist: string): Set<string> {
  const found = new Set<string>();
  const add = (rel: string) => {
    if (found.has(rel) || rel.includes("..")) return;
    let text = "";
    try {
      if (!statSync(join(dist, rel)).isFile()) return;
      if (/\.(html|css|js)$/.test(rel)) text = readFileSync(join(dist, rel), "utf8");
    } catch {
      return;
    }
    found.add(rel);
    if (rel.endsWith(".html")) for (const m of text.matchAll(/\s(?:src|href)=["']\/([^"'?#]+)/g)) add(m[1]!);
    else if (rel.endsWith(".css")) for (const m of text.matchAll(/url\(\s*["']?\/([^"')?#]+)/g)) add(m[1]!);
    else if (rel.endsWith(".js")) for (const m of text.matchAll(/["'`]\.\/([\w.-]+\.(?:js|css))["'`]/g)) add(rel.slice(0, rel.lastIndexOf("/") + 1) + m[1]!);
  };
  add(SIGN_IN_PAGE);
  add(`en/${SIGN_IN_PAGE}`); // (G15.79) หน้าเข้าสู่ระบบภาษาอังกฤษ
  return found;
}

export class FileGate {
  private readonly sessions = new Map<string, { account: string; until: number }>();
  private readonly bulk = new Map<string, { until: number; files: Set<string>; logged: boolean }>();
  private readonly open = new Map<string, { mtimeMs: number; files: Set<string> }>();
  private readonly now: () => number;
  private readonly bulkFiles: number;

  constructor(private readonly opts: FileGateOptions) {
    this.now = opts.now ?? Date.now;
    this.bulkFiles = opts.bulkFiles ?? BULK_FILES;
  }

  private publicFiles(root: string): Set<string> {
    let mtimeMs = 0;
    try {
      mtimeMs = statSync(join(root, SIGN_IN_PAGE)).mtimeMs;
    } catch {
      // ไม่มีหน้าเข้าสู่ระบบ = ไม่มีไฟล์เปิด
    }
    const have = this.open.get(root);
    if (have && have.mtimeMs === mtimeMs) return have.files;
    const files = signInFiles(root);
    this.open.set(root, { mtimeMs, files });
    return files;
  }

  private accountOf(token: string | undefined): string | undefined {
    if (!token) return undefined;
    const now = this.now();
    const have = this.sessions.get(token);
    if (have && have.until > now) return have.account;
    const account = this.opts.account(token);
    this.sessions.delete(token);
    if (account === undefined) return undefined;
    if (this.sessions.size >= SESSION_CACHE_MAX) this.sessions.delete(this.sessions.keys().next().value!);
    this.sessions.set(token, { account, until: now + SESSION_CACHE_MS });
    return account;
  }

  /** file = ไฟล์จริงใน root (resolveStatic) */
  check(root: string, file: string, token: string | undefined, ip?: string): GateAnswer {
    const base = resolve(root);
    const rel = file.slice(base.length + 1).split(sep).join("/");
    if (this.publicFiles(base).has(rel)) return { kind: "public" };
    const account = this.accountOf(token);
    const page = rel.endsWith(".html");
    if (account === undefined) return page ? { kind: "sign-in" } : { kind: "denied" };
    if (page) return { kind: "ok" };
    const now = this.now();
    let seen = this.bulk.get(account);
    if (!seen || seen.until <= now) {
      for (const [k, v] of this.bulk) if (v.until <= now) this.bulk.delete(k);
      this.bulk.set(account, (seen = { until: now + BULK_WINDOW_MS, files: new Set(), logged: false }));
    }
    if (!seen.files.has(rel)) {
      if (seen.files.size >= this.bulkFiles) {
        if (!seen.logged) {
          seen.logged = true;
          betaLog("files-bulk", { account, files: seen.files.size, net: maskIp(ip) });
        }
        return { kind: "bulk", retryAfterSec: Math.ceil((seen.until - now) / 1000) };
      }
      seen.files.add(rel);
    }
    return { kind: "ok" };
  }
}

let current: FileGate | undefined;
/** ตั้งตอนเปิดเซิร์ฟเวอร์ (index.ts) · ไม่ตั้ง = ส่งทุกไฟล์เหมือนเดิม (ในเครื่องและเทสต์) */
export function setFileGate(gate: FileGate | undefined): void {
  current = gate;
}
export function fileGate(): FileGate | undefined {
  return current;
}
