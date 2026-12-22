// (G7.115 · แชมป์ 23 ธ.ค. 2026) ทำงานที่ไม่รีบตอนเบราว์เซอร์ว่าง (เช่น โหลดภาพหน้าต่างหลังจอแรกปิด ไม่แย่งภาพแผนที่)
// ตรรกะล้วน · host ใส่แทนได้ในเทสต์

/** รอว่างนานสุดเท่านี้แล้วทำเลย (requestIdleCallback timeout) */
export const IDLE_TIMEOUT_MS = 2000;
/** เบราว์เซอร์ที่ไม่มี requestIdleCallback (Safari): รอสั้น ๆ แล้วทำ */
export const IDLE_FALLBACK_MS = 1000;

export interface IdleHost {
  requestIdleCallback?: (cb: () => void, options: { timeout: number }) => unknown;
  setTimeout(cb: () => void, ms: number): unknown;
}

/** เรียก run ครั้งเดียวตอนว่าง (ไม่เกิน timeoutMs) · ไม่มี requestIdleCallback = หลัง IDLE_FALLBACK_MS */
export function whenIdle(run: () => void, timeoutMs = IDLE_TIMEOUT_MS, host: IdleHost = globalThis as unknown as IdleHost): void {
  if (typeof host.requestIdleCallback === "function") host.requestIdleCallback(() => run(), { timeout: timeoutMs });
  else host.setTimeout(run, Math.min(timeoutMs, IDLE_FALLBACK_MS));
}
