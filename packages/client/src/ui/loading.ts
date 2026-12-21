import { arrivalOpen, arrivalPercent } from "../logic/loading.ts";
import type { LinkStatus } from "../logic/text-th.ts";

/** (G18.57) หัวข้อเริ่มต้นของจอแรกใน index.html */
export const ARRIVAL_CHECKING = "กำลังตรวจสอบตัวละคร";

/**
 * (G18.57 แชมป์ ทีม G) เริ่มเกมไม่สำเร็จก่อนฉากเกมรับจอ (ตรวจบัญชีหมดเวลา เน็ตหลุด สร้างเกมพัง):
 * บอกตรง ๆ พร้อมปุ่มลองใหม่ทันที ไม่ปล่อยจอ "กำลังตรวจสอบตัวละคร" ค้างเงียบ
 */
export function failArrival(title = "เข้าเกมไม่สำเร็จ"): boolean {
  const root = document.querySelector<HTMLElement>("#arrival");
  if (!root) return false;
  root.dataset.boot = "failed";
  root.querySelector("h1")!.textContent = title;
  const retry = root.querySelector("button")!;
  retry.onclick = () => location.reload();
  retry.hidden = false;
  return true;
}

/** One initial visit. Transfers keep their own screen. */
export function startArrival() {
  const root = document.querySelector<HTMLElement>("#arrival");
  if (!root) return;
  const title = root.querySelector("h1")!;
  const label = root.querySelector(".arrival-readout span")!;
  const number = root.querySelector("strong")!;
  const meter = root.querySelector(".arrival-track")!;
  const retry = root.querySelector("button")!;
  // (G18.57) รับจอต่อจากตัวเฝ้าใน index.html (ตัวเฝ้าหยุดเมื่อเห็น data-boot) · เกมโหลดช้าจนตัวเฝ้าขึ้นปุ่มไปแล้ว = กลับเป็นกำลังตรวจสอบ
  if (root.dataset.boot === "slow") {
    title.textContent = ARRIVAL_CHECKING;
    retry.hidden = true;
  }
  root.dataset.boot = "game";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let started = false;
  let startedAt = 0;
  let percent = 0;
  let readyAt: number | undefined;
  // (G18.57) ภาพในจอสูงสุดที่เคยถึง และเวลาที่ขึ้นล่าสุด: ไม่คืบหน้า = ไฟล์เสีย ไม่ต้องรอตลอดไป
  let bestCoverage = 0;
  let progressAt = 0;
  let removed = false;
  let leaving = false;

  // Do not send movement or text to the client while its first frame is covered.
  const block = (e: KeyboardEvent) => {
    if (e.target instanceof Element && e.target.closest(".nm-root")) return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.key === "F5" || e.key === "F12" || e.target === retry) return;
    if (e.key === "Tab" && !retry.hidden) retry.focus();
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  window.addEventListener("keydown", block, true);
  retry.onclick = () => location.reload();
  const armRetry = () => window.setTimeout(() => {
    if (!started) title.textContent = "ตรวจสอบตัวละครนานกว่าปกติ";
    label.textContent = "ใช้เวลาโหลดนานกว่าปกติ";
    retry.hidden = false;
  }, 30000);
  let slow = armRetry();
  function close() {
    if (removed) return;
    removed = true;
    clearTimeout(slow);
    window.removeEventListener("keydown", block, true);
    root?.remove();
  }
  function advance(value: number) {
    if (value <= percent) return;
    percent = value;
    number.textContent = percent + "%";
    meter.setAttribute("aria-valuenow", String(percent));
    root?.style.setProperty("--progress", percent + "%");
  }
  return {
    // Do not start a map progress bar until the server has resolved the name.
    waitForName(status: LinkStatus, check: "checking" | "ready" | "failed" | undefined, editing: boolean) {
      if (removed || started) return false;
      if (status !== "connected" && status !== "connecting") {
        close();
        return false;
      }
      if (editing) {
        clearTimeout(slow);
        root.classList.add("naming");
        return true;
      }
      if (check === "failed") {
        clearTimeout(slow);
        title.textContent = "ตรวจสอบชื่อไม่สำเร็จ";
        retry.hidden = false;
        return true;
      }
      if (status !== "connected" || check === "checking") return true;
      started = true;
      startedAt = performance.now();
      progressAt = startedAt;
      clearTimeout(slow);
      slow = armRetry();
      root.classList.remove("checking-name", "naming");
      title.textContent = "เตรียมเข้าสู่เกม";
      retry.hidden = true;
      return false;
    },
    close,
    tick(status: LinkStatus, locationName: string | undefined, coverage: number | undefined) {
      if (removed) return true;
      if (status === "offline" || status === "stopped" || status === "moved" || status === "reconnecting") {
        close(); // Show the game's existing connection message and retry control.
        return true;
      }
      if (leaving) return false;
      if (locationName && title.textContent !== locationName) title.textContent = locationName;
      const connected = status === "connected";
      const available = arrivalPercent(1, connected, coverage);
      const now = performance.now();
      const elapsed = now - startedAt;
      advance(reduced ? available : Math.min(available, Math.floor(elapsed / 6)));
      if (coverage !== undefined && coverage > bestCoverage) {
        bestCoverage = coverage;
        progressAt = now;
      }
      // (G18.57) ครบจอ หรือเกือบครบแต่ค้าง (ไฟล์ภาพเสีย) หรือเกิน 20 วินาที: เปิดเกม ไม่ค้างตลอดไป
      const open = connected && locationName && coverage !== undefined ? arrivalOpen(coverage, elapsed, now - progressAt) : undefined;
      if (!open) {
        readyAt = undefined;
        return false;
      }
      // Require consecutive painted frames at the player's camera, not just a loaded manifest.
      readyAt ??= now;
      if (now - readyAt < 120 || (!reduced && elapsed < 650)) return false;
      if (open !== "full") console.warn(`[arrival] เปิดเกมก่อนภาพในจอครบ (${open} · ภาพในจอ ${Math.round((coverage ?? 0) * 100)}%)`);
      leaving = true;
      clearTimeout(slow);
      retry.hidden = true;
      label.textContent = "พร้อมแล้ว";
      advance(100);
      window.setTimeout(() => {
        root.classList.add("leaving");
        window.setTimeout(close, reduced ? 0 : 420);
      }, reduced ? 0 : 280);
      return false;
    },
  };
}
