// (G17.44 แชมป์ 28 ธ.ค. 2026) เซิร์ฟเวอร์โหมดจริงล้มเพราะข้อผิดพลาดที่ไม่มีใครรับ
// setup.ts watchProcessErrors เขียนเหตุลงไฟล์บันทึก → Colyseus ปิดทุกห้อง บันทึกเซฟ แล้วจบโปรเซส → ที่นี่ให้จบด้วยรหัส 75
// tools/beta-start.mjs เห็น 75 จึงเปิดเซิร์ฟเวอร์ใหม่ (tools/beta-keep.mjs) · เริ่มใช้หลังเปิดพอร์ตสำเร็จ: เปิดไม่ขึ้นตั้งแต่แรก = รหัส 1 ไม่เปิดวน

/** รหัสจบเมื่อล้มเอง (ค่าเดียวกับ CRASH_CODES ใน tools/beta-keep.mjs) */
export const CRASH_EXIT_CODE = 75;
/** ปิดห้องและบันทึกค้างเกินนี้ = จบเลย (ห้องรองานบันทึกของตัวเองไม่เกิน 5 วินาที) */
export const CRASH_SAVE_MS = 20_000;

export function armCrashGuard(proc: NodeJS.Process = process, saveMs = CRASH_SAVE_MS): void {
  let crashed = false;
  let stopping = false;
  for (const signal of ["SIGINT", "SIGTERM"] as const) proc.once(signal, () => (stopping = true));
  proc.on("uncaughtExceptionMonitor", () => {
    // กำลังปิดตามคำสั่งอยู่แล้ว: ไม่นับว่าล้ม
    if (crashed || stopping) return;
    crashed = true;
    setTimeout(() => proc.exit(CRASH_EXIT_CODE), saveMs);
  });
  proc.on("exit", () => {
    if (crashed) proc.exitCode = CRASH_EXIT_CODE;
  });
  // ปิดหน้าต่าง (SIGHUP) หรือตัวเฝ้าหายไป (disconnect) = ปิดแบบบันทึกครบ เหมือน Ctrl+C
  const stop = () => void proc.emit("SIGTERM", "SIGTERM");
  proc.once("SIGHUP", stop);
  if (proc.send) {
    proc.once("disconnect", stop);
    proc.send({ ready: true });
  }
}
