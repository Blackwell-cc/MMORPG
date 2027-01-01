// (G17.72 แชมป์ 1 ม.ค. 2027 · เจ้าของซื้อชื่อเว็บแล้ว) ย้ายบ้าน: คนที่เปิดลิงก์เดิมถูกพาไปชื่อใหม่และยังอยู่ในบัญชีเดิม
// เบราว์เซอร์ไม่ส่งคุกกี้และค่าที่จำไว้ข้ามชื่อเว็บ ถ้าพาไปเฉย ๆ ทุกคนต้องใส่รหัสผ่านและรหัสเชิญใหม่
//   หน้าลิงก์เดิม → ขอใบผ่านทางครั้งเดียว (POST /account-api/move ด้วยคุกกี้เดิม) → ชื่อใหม่แลกใบเป็นการเข้าสู่ระบบ (/account-api/arrive)
//   ใบอยู่หลัง # ของที่อยู่ จึงไม่ถูกส่งไปเซิร์ฟเวอร์ตอนเปิดหน้า ไม่ติดบันทึก และหน้าลบทิ้งทันที
// UPCLASS_MOVED_FROM = ที่อยู่เดิม (https://…) · ไม่ตั้ง หรือเท่ากับชื่อใหม่ = ปิด
import { createHash, randomBytes } from "node:crypto";

/** ใบผ่านทางใช้ได้นานเท่านี้ (พอให้มือถือเน็ตช้าเปิดหน้าใหม่) */
export const MOVE_PASS_MS = 2 * 60_000;
const MAX_PASSES = 500;
const hash = (text: string) => createHash("sha256").update(text).digest("hex");

export class MovedSite {
  private readonly passes = new Map<string, { account: string; until: number }>();
  /** from, to = origin (https://ชื่อ) */
  constructor(readonly from: string, readonly to: string, private readonly now: () => number = Date.now) {}

  /** คำขอนี้มาทางชื่อเดิมไหม (หัว Host) */
  isOld(host: string | undefined): boolean {
    return !!host && host.toLowerCase() === new URL(this.from).host;
  }

  issue(account: string): string {
    const now = this.now();
    for (const [k, v] of this.passes) if (v.until <= now) this.passes.delete(k);
    if (this.passes.size >= MAX_PASSES) this.passes.delete(this.passes.keys().next().value!);
    const code = randomBytes(32).toString("base64url");
    this.passes.set(hash(code), { account, until: now + MOVE_PASS_MS });
    return code;
  }

  /** แลกใบ: ใช้ได้ครั้งเดียว · หมดเวลาหรือไม่รู้จัก = undefined */
  take(code: unknown): string | undefined {
    if (typeof code !== "string" || code.length > 100) return undefined;
    const key = hash(code);
    const pass = this.passes.get(key);
    this.passes.delete(key);
    return pass && pass.until > this.now() ? pass.account : undefined;
  }

  /** หน้าที่ลิงก์เดิมตอบแทนทุกหน้าของเกม */
  page(): string {
    const name = new URL(this.to).host;
    return `<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>UPCLASS Online</title><style>html{background:#12181c;color:#f2e7cf;font:18px/1.6 system-ui,sans-serif}body{margin:0;min-height:100vh;display:grid;place-items:center;text-align:center;padding:16px;box-sizing:border-box}a{color:#f5c869;font-weight:600}</style></head><body><main><p>UPCLASS Online ย้ายมาที่</p><p><a id="go" href="${this.to}/">${name}</a></p><p>กำลังพาไป ตัวละครและของอยู่ครบ</p></main><script>${MOVE_SCRIPT.replace("$TO", JSON.stringify(this.to))}</script></body></html>`;
  }
}

/** ?next= ของหน้าเข้าสู่ระบบเดิมคือที่ที่จะไปต่อ · ชื่อใหม่ตรวจซ้ำว่าเป็นหน้าของเกม (account-rules.ts nextPage) */
const MOVE_SCRIPT = `(async()=>{const to=$TO,h=new URLSearchParams(),q=new URLSearchParams(location.search);
const next=q.get("next")||(/^\\/(account\\.html|login)$/.test(location.pathname)?"":location.pathname+location.search);if(next)h.set("next",next);
try{const i=localStorage.getItem("upclass.invite");if(i)h.set("invite",i)}catch{}
try{const r=await fetch("/account-api/move",{method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},body:"{}",signal:AbortSignal.timeout(6000)});if(r.ok)h.set("pass",(await r.json()).pass)}catch{}
location.replace(to+"/login#"+h)})()`;

/** ค่าตั้ง → ตัวย้าย · ที่อยู่ผิดรูปแบบ = โยน (ไม่เปิดเซิร์ฟเวอร์แบบที่ลิงก์เดิมตายเงียบ) */
export function movedSiteFrom(env: NodeJS.ProcessEnv, to: string | undefined): MovedSite | undefined {
  const raw = env.UPCLASS_MOVED_FROM?.trim();
  if (!raw || !to) return undefined;
  const from = new URL(raw), home = new URL(to);
  if (!/^https?:$/.test(from.protocol)) throw new Error("UPCLASS_MOVED_FROM ต้องขึ้นต้น https://");
  return from.origin === home.origin ? undefined : new MovedSite(from.origin, home.origin);
}

/** เกมจริงเริ่มใช้ชื่อเว็บใหม่ (ประกาศใหญ่ของรุ่นนั้นขึ้นให้คนที่เข้าเกมหลังเวลานี้แล้ว) */
export const MOVED_AT = Date.parse("2027-01-01T21:36:00+07:00");

let current: MovedSite | undefined;
export function setMovedSite(site: MovedSite | undefined): void {
  current = site;
}
export function movedSite(): MovedSite | undefined {
  return current;
}
