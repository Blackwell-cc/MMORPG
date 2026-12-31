// (G17.9 แชมป์ ทีม F 16 ธ.ค. 2026) บันทึกเหตุการณ์แบบบรรทัด JSON (อ่านด้วยตาได้ และค้นด้วยเครื่องมือได้)
// เปิดเฉพาะโหมดจริงหรือเมื่อเปิดรหัสเชิญ (ปิดอยู่ = ไม่พิมพ์อะไร โหมดพัฒนาและเทสต์จึงเงียบเหมือนเดิม)
// ข้อมูลส่วนตัว: บันทึกได้แค่ชื่อตัวละคร · ห้ามบันทึก playerKey (ใช้แทนรหัสผ่าน) รหัสเชิญ หรือที่อยู่ IP เต็ม

export type BetaEvent =
  | "start"
  | "stop"
  | "join"
  | "join-rejected"
  | "files-bulk"
  | "leave"
  | "last-visit" // (G18.117) การเล่นครั้งก่อนจบอย่างไร ตามที่หน้าเกมบอก · beta/connections.ts
  | "drop"
  | "reconnect"
  | "message-error"
  | "message-rejected"
  | "room-create"
  | "room-dispose"
  | "error"
  | "backup"
  | "backup-error"
  | "disk-low" // (G17.43) ไดรฟ์ที่เก็บเซฟเหลือไม่ถึง 1 GB
  | "chat-report"
  | "client-error" // (G9.124) หน้าเกมของผู้เล่นพัง (ไม่มีชื่อผู้เล่น) · beta/client-errors.ts
  | "update-notice"; // (G17.42) ประกาศก่อนปิดอัปเดตที่อ่านจากไฟล์ (เปลี่ยนหรือยกเลิก)

type Writer = (line: string) => void;

let writer: Writer | null = null;

/** (G17.22) ไฟล์บันทึกคู่กับ stdout (npm run beta เปิดใน startBetaRuntime) · บรรทัดเดียวกันทุกตัวอักษร */
interface LogFileSink {
  write(line: string): void;
  flushSync(): void;
  stats(): { lines: number; errors: number; dropped: number };
}
let fileSink: LogFileSink | null = null;

/** ตั้งไฟล์บันทึก (null = เลิกเขียนไฟล์) · คืนตัวเดิม */
export function setBetaLogFile(sink: LogFileSink | null): LogFileSink | null {
  const before = fileSink;
  fileSink = sink;
  return before;
}

/** ตัวเลขของไฟล์บันทึกให้ /health · ไม่มีไฟล์ = undefined */
export function betaLogFileStats(): { lines: number; errors: number; dropped: number } | undefined {
  return fileSink?.stats();
}

/** โปรเซสกำลังล้ม: เขียนบรรทัดที่ค้างลงไฟล์ทันที */
export function flushBetaLogFileSync(): void {
  try {
    fileSink?.flushSync();
  } catch {
    // ไม่ให้การล้มซ้อนการล้ม
  }
}

/** เปิดบันทึก (ไม่ส่ง = พิมพ์ลง stdout) · ส่ง null = ปิด */
export function enableBetaLog(w: Writer | null = (line) => process.stdout.write(line + "\n")): void {
  writer = w;
}

export function betaLogEnabled(): boolean {
  return writer !== null;
}

/** ช่องที่ห้ามหลุดลงบันทึกแม้มีคนส่งมาผิดที่ */
const SECRET_FIELDS = new Set(["playerKey", "inviteCode", "code", "token", "reconnectionToken", "transferTicket", "ip"]);

export function betaLog(event: BetaEvent, fields: Record<string, unknown> = {}): void {
  if (!writer) return;
  const out: Record<string, unknown> = { t: new Date().toISOString(), ev: event };
  for (const [k, v] of Object.entries(fields)) {
    if (SECRET_FIELDS.has(k) || v === undefined) continue;
    out[k] = v instanceof Error ? `${v.name}: ${v.message}` : v;
  }
  let line: string;
  try {
    line = JSON.stringify(out);
  } catch {
    // ค่าที่แปลงเป็น JSON ไม่ได้: ไม่ให้การบันทึกทำเกมล้ม
    return;
  }
  try {
    writer(line);
  } catch {
    // stdout มีปัญหา: ไม่ให้เกมล้ม
  }
  if (fileSink) {
    try {
      fileSink.write(line);
    } catch {
      // ไฟล์มีปัญหา: ไม่ให้เกมล้ม (ตัวไฟล์นับข้อผิดพลาดเอง)
    }
  }
}

/** ย่อที่อยู่ IP ให้ระบุตัวคนไม่ได้ (ใช้ในบันทึกเท่านั้น): IPv4 เหลือ 2 ช่องแรก IPv6 เหลือ 2 กลุ่มแรก */
export function maskIp(ip: string | undefined): string | undefined {
  if (!ip) return undefined;
  const v4 = /(\d+)\.(\d+)\.\d+\.\d+$/.exec(ip);
  if (v4) return `${v4[1]}.${v4[2]}.x.x`;
  const parts = ip.split(":").filter(Boolean);
  return parts.length >= 2 ? `${parts[0]}:${parts[1]}::x` : "x";
}
