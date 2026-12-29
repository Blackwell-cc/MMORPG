// (G17.43 แชมป์ 28 ธ.ค. 2026) การบันทึกเซฟยังทำได้ไหม · ดิสก์เต็มแล้วเกมยังเดินต่อ แต่ความคืบหน้าไม่ลงเซฟ
// จุดที่บันทึกความคืบหน้าเรียก noteSaveError / noteSaveOk · /health และคำเตือนในห้องอ่าน saveHealth()
// ไฟล์นี้ไม่พึ่งไฟล์อื่น

export interface SaveHealth {
  ok: boolean;
  /** เริ่มบันทึกไม่ได้ตั้งแต่เมื่อไร (Date.now()) */
  failingSince?: number;
  /** จุดที่เกิดและรหัสสั้น ไม่มีชื่อผู้เล่น รหัสตัวละคร หรือที่อยู่ไฟล์ */
  lastError?: string;
}

let failingSince: number | undefined;
let lastError: string | undefined;

/** รหัสของปัญหา · ไม่ใช้ error.message เพราะอาจมีชื่อหรือที่อยู่ไฟล์ปนมา */
function codeOf(error: unknown): string {
  if (typeof error !== "object" || error === null) return "error";
  const { code, errstr, name } = error as { code?: unknown; errstr?: unknown; name?: unknown };
  // errstr ของ node:sqlite เป็นข้อความคงที่ เช่น "database or disk is full"
  if (typeof errstr === "string" && errstr) return errstr.slice(0, 60);
  if (typeof code === "string" && /^[A-Z0-9_]{1,40}$/.test(code)) return code;
  return typeof name === "string" && /^\w{1,40}$/.test(name) ? name : "error";
}

/** บันทึกไม่สำเร็จ · where = ป้ายสั้นในโค้ด เช่น "reward" (ห้ามใส่ชื่อหรือรหัสผู้เล่น) */
export function noteSaveError(where: string, error: unknown): void {
  failingSince ??= Date.now();
  lastError = `${where}: ${codeOf(error)}`;
}

/** บันทึกสำเร็จ */
export function noteSaveOk(): void {
  failingSince = undefined;
  lastError = undefined;
}

export function saveHealth(): SaveHealth {
  if (failingSince === undefined) return { ok: true };
  return { ok: false, failingSince, ...(lastError ? { lastError } : {}) };
}

export function resetSaveHealthForTest(): void {
  noteSaveOk();
}
