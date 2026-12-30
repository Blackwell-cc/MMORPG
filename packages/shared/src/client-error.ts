// (G9.124 แชมป์ 31 ธ.ค. 2026) ข้อผิดพลาดในหน้าเกมของผู้เล่น → บันทึกเซิร์ฟเวอร์ · C2S.clientError
// ห้องที่ไม่มีตัวรับตัดการเชื่อมต่อคนส่ง: หน้าเกมส่งเฉพาะเมื่อ S2C.updateNotice บอก errors: true
// ตัวกรองเดียวกันใช้สองฝั่ง: หน้าเกมกรองก่อนส่ง เซิร์ฟเวอร์กรองซ้ำเพราะไม่เชื่อค่าจากเครื่องผู้เล่น
// ไฟล์นี้อยู่ในไฟล์แรกของหน้าเกม: ห้าม import อย่างอื่น · ห้ามใช้ lookbehind ใน regex (iPhone รุ่นเก่าอ่านทั้งไฟล์ไม่ได้)

/**
 * error = หลุดถึง window · rejection = promise ที่ไม่มีใครรับ · frame = เฟรมของฉาก · step = ทั้งก้าวของเกม (รวมวาด)
 * loading = จอโหลดค้างจนต้องโหลดหน้าใหม่ · boot = เริ่มเกมไม่สำเร็จ
 */
export const CLIENT_ERROR_KINDS = ["error", "rejection", "frame", "step", "loading", "boot"] as const;
export type ClientErrorKind = (typeof CLIENT_ERROR_KINDS)[number];

export interface ClientErrorMessage {
  kind: ClientErrorKind;
  text: string;
  /** ชื่อฟังก์ชัน ชื่อไฟล์ บรรทัด ของบรรทัดแรกใน stack เช่น "tick game-start-Ab12.js:1:234" */
  at?: string;
  /** รุ่นของหน้าเกม (<meta upclass-build>) */
  page?: string;
  map?: string;
  job?: string;
  device: "pc" | "mobile";
}

export const CLIENT_ERROR_TEXT_MAX = 200;
export const CLIENT_ERROR_AT_MAX = 120;
/** อ่านข้อความดิบไม่เกินเท่านี้ก่อนกรอง */
const RAW_MAX = 1200;

const FILE = /([\w.-]{1,80}\.(?:js|mjs|ts|tsx|css|json|webp|png|jpg|mp3|ogg|woff2|html))(?=$|[^\w])/i;

/** ลิงก์เหลือแค่ชื่อไฟล์ (ไม่มีโฮสต์ ทาง หรือค่าหลัง ?) */
function linkToFile(url: string): string {
  const path = url.split(/[?#]/)[0]!;
  const last = path.slice(path.lastIndexOf("/") + 1);
  return FILE.exec(last)?.[1] ?? "<link>";
}

function quoted(text: string): string {
  // JSON.parse พังแล้วเบราว์เซอร์แนบเนื้อหามาในเครื่องหมายคำพูด: ไม่เก็บเลย
  const json = /json/i.test(text);
  return text.replace(/(^|[^\w])(["'`])([^"'`]*)\2(?!\w)/g, (_all, before: string, q: string, body: string) =>
    `${before}${q}${!json && /^[\w$.\-/#:<>]{0,60}$/.test(body) ? body : "…"}${q}`);
}

/**
 * ข้อความผิดพลาดที่เก็บได้: ตัด ลิงก์ อีเมล รหัส ชื่อที่รู้จัก และทุกตัวที่ไม่ใช่อังกฤษ (ชื่อและแชตไทย)
 * ข้อความของเบราว์เซอร์เป็นอังกฤษเสมอ จึงยังอ่านรู้เรื่อง · กรองซ้ำได้ผลเดิม
 */
export function cleanErrorText(raw: unknown, names: Iterable<string> = [], max = CLIENT_ERROR_TEXT_MAX): string {
  if (typeof raw !== "string") return "";
  let s = raw.slice(0, RAW_MAX);
  s = s.replace(/\b[a-z][a-z0-9+.-]{1,20}:\/\/[^\s"'`)<>]*/gi, linkToFile);
  s = s.replace(/\bwww\.[^\s"'`)<>]*/gi, "<link>");
  for (const name of names) if (name.length >= 2) s = s.split(name).join("<name>");
  s = s.replace(/[^\s@"'`<>]{1,64}@[^\s@"'`<>]{1,64}/g, "<mail>");
  s = s.replace(/[\x00-\x20\x7f]+/g, " ").replace(/[^\x20-\x7e]+/g, "…");
  s = s.replace(/\b(code|token|key|pass\w{0,10}|secret|invite\w{0,10}|session\w{0,10}|ticket|bearer|auth\w{0,10})\s*[=:]\s*[^\s,;)}"'`<…]+/gi, "$1=<code>");
  // ก้อนยาวก่อน (UUID ทั้งตัว) แล้วจึงรหัสตัวใหญ่คั่นขีด
  s = s.replace(/[\w-]{20,}(\.\w{1,5})?/g, (run, ext: string | undefined) => (ext || !/\d/.test(run) ? run : "<code>"));
  s = s.replace(/\b[A-Z0-9]{2,20}(?:-[A-Z0-9]{2,20})+\b/g, "<code>");
  s = s.replace(/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, "<ip>").replace(/\d{9,}/g, "<n>");
  s = quoted(s).replace(/ {2,}/g, " ").trim();
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

/** ตำแหน่งที่รับได้: [ชื่อฟังก์ชัน ]ไฟล์:บรรทัด[:ตัว] · อย่างอื่น = ไม่เก็บ */
const AT = /^(?:[A-Za-z_$][\w$.]{0,50} )?[A-Za-z0-9_][\w.-]{0,79}\.(?:js|mjs|ts|tsx|html):\d{1,7}(?::\d{1,8})?$/;

export function cleanErrorAt(raw: unknown): string | undefined {
  return typeof raw === "string" && raw.length <= CLIENT_ERROR_AT_MAX && AT.test(raw) ? raw : undefined;
}

/** บรรทัดแรกของ stack ที่บอกไฟล์ (Chrome "at fn (ลิงก์:1:2)" · Safari/Firefox "fn@ลิงก์:1:2") เหลือชื่อไฟล์ไม่มีลิงก์ */
export function firstFrame(stack: unknown): string | undefined {
  if (typeof stack !== "string") return undefined;
  for (const line of stack.slice(0, 4000).split("\n")) {
    const place = /([A-Za-z0-9_][\w.-]{0,79}\.(?:js|mjs|ts|tsx|html))(?:\?[^\s:)]{0,200})?:(\d{1,7})(?::(\d{1,8}))?\)?\s*$/.exec(line);
    if (!place) continue;
    const fn = (/^\s*at (?:async |new )?([A-Za-z_$][\w$.]{0,50}) \(/.exec(line) ?? /^\s*([A-Za-z_$][\w$.]{0,50})@/.exec(line))?.[1];
    const at = cleanErrorAt(`${fn ? `${fn} ` : ""}${place[1]}:${place[2]}${place[3] ? `:${place[3]}` : ""}`);
    if (at) return at;
  }
  return undefined;
}

const ID = /^[0-9A-Za-z][0-9A-Za-z._-]{0,63}$/;
export const cleanErrorId = (raw: unknown, max = 64): string | undefined =>
  (typeof raw === "string" && raw.length <= max && ID.test(raw) ? raw : undefined);
