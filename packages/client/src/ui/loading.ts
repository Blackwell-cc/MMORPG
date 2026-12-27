import { ARRIVAL_LOAD_TEXT_AFTER_MS, ARRIVAL_MAX_MS, ARRIVAL_READY_MS, arrivalOpen, arrivalPercent, arrivalRetryDue, loadFraction, loadingTitle } from "../logic/loading.ts";
import { coverProgress, RestWait } from "../logic/entry-rest.ts";
import type { LinkStatus } from "../logic/text-th.ts";
import { isOptionalLoadingResource, LoadingPicture } from "./loading-picture.ts";

/**
 * (G9.77 หัวหน้าสั่ง 23 ธ.ค.) หัวข้อเริ่มต้นของจอแรกใน index.html: ยังโหลดสคริปต์/ไฟล์เกม ยังไม่ได้ต่อเซิร์ฟเวอร์
 * (วัดจริง 2–5 วินาทีแรกเป็นช่วงโหลดสคริปต์ เดิมขึ้น "กำลังตรวจสอบตัวละคร" ทั้งที่ยังไม่ได้ตรวจอะไร ดิสก์ช้าดูเหมือนค้างที่ตรวจตัวละคร)
 */
export const ARRIVAL_LOADING = "กำลังโหลดเกม";
/** (G18.57) หัวข้อเมื่อเริ่มต่อห้องแล้ว (waitForName ได้สถานะ connecting/connected) จนตรวจชื่อเสร็จ */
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

/** (G18.60) ส่วนของตัวโหลด Phaser ที่จอแรกใช้ (ไม่ผูกกับ Phaser ให้เทสต์ได้) */
export interface ArrivalLoader {
  totalToLoad: number;
  totalComplete: number;
  totalFailed: number;
  inflight: Iterable<{ percentComplete: number }>;
  on(event: string, fn: () => void): unknown;
  off(event: string, fn: () => void): unknown;
  once(event: string, fn: () => void): unknown;
}

/**
 * (G18.60 แชมป์ ทีม G) ส่งความคืบหน้าของไฟล์ก่อนเข้าฉาก (ภาพตัวละคร HUD ~11 MB) เข้าจอแรก
 * นับไบต์ของไฟล์ที่กำลังโหลด (fileprogress) และไฟล์ที่จบแล้ว (progress) · จบแล้วเลิกฟัง
 */
export function followLoader(arrival: ReturnType<typeof startArrival>, load: ArrivalLoader): void {
  if (!arrival) return;
  const report = () => arrival.loading(loadFraction(
    load.totalComplete + load.totalFailed, [...load.inflight].map(f => f.percentComplete), load.totalToLoad));
  load.on("fileprogress", report);
  load.on("progress", report);
  load.once("complete", () => {
    load.off("fileprogress", report);
    load.off("progress", report);
    arrival.loading(1);
  });
}

/** One initial visit. Transfers keep their own screen. */
export function startArrival() {
  const root = document.querySelector<HTMLElement>("#arrival");
  if (!root) return;
  const scene = root.querySelector<HTMLImageElement>(".arrival-scene");
  const picture = scene ? new LoadingPicture(root, scene) : undefined;
  const title = root.querySelector("h1")!;
  const label = root.querySelector(".arrival-readout span")!;
  const number = root.querySelector("strong")!;
  const meter = root.querySelector(".arrival-track")!;
  const retry = root.querySelector("button")!;
  // (G18.57) รับจอต่อจากตัวเฝ้าใน index.html (ตัวเฝ้าหยุดเมื่อเห็น data-boot) · เกมโหลดช้าจนตัวเฝ้าขึ้นปุ่มไปแล้ว = กลับเป็นกำลังตรวจสอบ
  if (root.dataset.boot === "slow") {
    title.textContent = ARRIVAL_LOADING;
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
  // (G9.87) ของในจอครบแล้วรอภาพหน้าต่างและไฟล์ที่เหลือของแมพต่อ (logic/entry-rest.ts)
  let bestRest = 0;
  const restWait = new RestWait();
  // (G9.80 ต่อ 2) ช่วงเงียบของการเปิดใช้ lastProgress (ไบต์ของไฟล์ใดก็ได้) แทนเวลาที่ภาพในจอขึ้นล่าสุด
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
  // (G18.60 แชมป์ ทีม G) ปุ่มลองใหม่ขึ้นเมื่อไม่มีอะไรคืบหน้า 15 วินาที แทนจับเวลาตายตัว 30 วินาที
  //   คืบหน้า = ไบต์/ไฟล์ของ Phaser preload · ไฟล์ใดๆ ของหน้าโหลดเสร็จ · สถานะเชื่อมต่อหรือผลตรวจชื่อเปลี่ยน · ภาพในจอเพิ่ม
  //   คืบหน้าอีกครั้ง = ซ่อนปุ่ม กลับเป็นข้อความโหลด · ระหว่างตั้งชื่อไม่นับ · ตรวจชื่อไม่สำเร็จ = ปุ่มค้างไว้
  let lastProgress = performance.now();
  let loadStartedAt: number | undefined;
  let stallShown = false;
  let failedShown = false;
  let editing = false;
  let loadText: string | undefined;
  let seen = "";
  let seenBytesAt = -Infinity;
  // (G9.77) เริ่มต่อห้องแล้ว: หัวข้อพักเปลี่ยนจาก "กำลังโหลดเกม" เป็น "กำลังตรวจสอบตัวละคร"
  let connecting = false;
  const restTitle = () => (connecting ? ARRIVAL_CHECKING : ARRIVAL_LOADING);
  function showStall(on: boolean) {
    stallShown = on;
    if (failedShown) return;
    retry.hidden = !on;
    label.textContent = on ? "ใช้เวลาโหลดนานกว่าปกติ" : "กำลังโหลด";
    if (!started) title.textContent = on ? (loadText || !connecting ? "โหลดเกมนานกว่าปกติ" : "ตรวจสอบตัวละครนานกว่าปกติ") : (loadText ?? restTitle());
  }
  function progress() {
    lastProgress = performance.now();
    if (stallShown) showStall(false);
  }
  const watch = window.setInterval(() => {
    if (removed || leaving) return;
    if (editing) lastProgress = performance.now();
    else if (!stallShown && arrivalRetryDue(performance.now(), lastProgress, started ? startedAt : undefined)) showStall(true);
  }, 500);
  // ไฟล์อื่นของหน้า (ฟอนต์ สคริปต์ JSON) โหลดเสร็จ = เน็ตยังมา · ไฟล์ที่ worker โหลดไม่เห็นตรงนี้ (ช่วงแผนที่ใช้ภาพในจอแทน)
  let files: PerformanceObserver | undefined;
  try {
    files = new PerformanceObserver(list => {
      if (list.getEntries().some(entry => !isOptionalLoadingResource(entry.name))) progress();
    });
    files.observe({ type: "resource" });
  } catch {
    files = undefined;
  }
  function close() {
    if (removed) return;
    removed = true;
    picture?.cancel();
    window.clearInterval(watch);
    files?.disconnect();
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
    waitForName(status: LinkStatus, check: "checking" | "ready" | "failed" | undefined, isEditing: boolean) {
      if (removed || started) return false;
      // (G18.60) สถานะหรือผลตรวจชื่อเปลี่ยน = เซิร์ฟเวอร์ยังตอบอยู่
      const now = `${status}|${check}|${isEditing}`;
      if (now !== seen) {
        seen = now;
        progress();
      }
      if (status !== "connected" && status !== "connecting") {
        close();
        return false;
      }
      if (!connecting) {
        connecting = true;
        if (!stallShown && !failedShown && !isEditing && loadText === undefined) title.textContent = ARRIVAL_CHECKING;
      }
      editing = isEditing;
      if (isEditing) {
        root.classList.add("naming");
        return true;
      }
      if (check === "failed") {
        failedShown = true;
        title.textContent = "ตรวจสอบชื่อไม่สำเร็จ";
        retry.hidden = false;
        return true;
      }
      if (status !== "connected" || check === "checking") return true;
      started = true;
      startedAt = performance.now();
      loadText = undefined;
      progress();
      root.classList.remove("checking-name", "naming");
      title.textContent = "เตรียมเข้าสู่เกม";
      retry.hidden = true;
      return false;
    },
    close,
    /**
     * (G18.60) ไฟล์ก่อนเข้าฉาก (Phaser preload) 0–1: หัวข้อเดิมบอก "กำลังโหลดเกม N%" แทนค้างนิ่ง · นับเป็นความคืบหน้า
     * โหลดเสร็จเร็ว (มีแคช) ไม่ขึ้นเปอร์เซ็นต์ · นับจากไบต์แรก ไม่ใช่จากจอขึ้น (ฉากเตรียม shader/เสียงก่อนเริ่มโหลด
     * หลายวินาที: วัดจริงเห็นข้อความกะพริบ 0.2 วินาที) · ครบแล้วกลับเป็นหัวข้อพัก (กำลังโหลดเกม จนเริ่มต่อห้อง)
     */
    loading(fraction: number) {
      if (removed || started) return;
      progress();
      advance(arrivalPercent(fraction, false));
      loadStartedAt ??= performance.now();
      if (fraction >= 1) loadText = undefined;
      else if (performance.now() - loadStartedAt >= ARRIVAL_LOAD_TEXT_AFTER_MS) loadText = loadingTitle(fraction);
      else return;
      if (!stallShown && !failedShown && !editing) title.textContent = loadText ?? restTitle();
    },
    /** (G18.60) มีไบต์เข้ามา (ไม่รู้สัดส่วน) */
    progress,
    /** bytesAt = (G9.80 ต่อ) เวลาที่ไบต์ของไฟล์ภาพมาถึงล่าสุด (performance.now) · มาใหม่ = ยังคืบหน้า (ปุ่มลองใหม่ไม่ขึ้น) */
    tick(status: LinkStatus, locationName: string | undefined, coverage: number | undefined, bytesAt?: number, maxMs?: number, rest?: number, mapId?: string) {
      if (removed) return true;
      if (bytesAt !== undefined && bytesAt > seenBytesAt && bytesAt <= performance.now()) {
        seenBytesAt = bytesAt;
        progress();
      }
      if (status === "offline" || status === "stopped" || status === "moved" || status === "reconnecting") {
        close(); // Show the game's existing connection message and retry control.
        return true;
      }
      if (leaving) return false;
      if (mapId) picture?.setMap(mapId);
      if (locationName && title.textContent !== locationName) title.textContent = locationName;
      const connected = status === "connected";
      const available = arrivalPercent(1, connected, coverage === undefined ? undefined : coverProgress(coverage, rest));
      const now = performance.now();
      const elapsed = now - startedAt;
      advance(reduced ? available : Math.min(available, Math.floor(elapsed / 6)));
      if (coverage !== undefined && coverage > bestCoverage) {
        bestCoverage = coverage;
        progress();
      }
      if (rest !== undefined && rest > bestRest) {
        bestRest = rest;
        progress();
      }
      // (G18.57) ครบจอ หรือเกือบครบแต่ค้าง (ไฟล์ภาพเสีย) หรือเกิน 20 วินาที: เปิดเกม ไม่ค้างตลอดไป
      // (G9.80 ต่อ) เกิน 20 วินาทีแล้วภาพในจอยังคืบหน้า = รอต่อ ไม่เกิน 60 วินาที (arrivalOpen)
      // (G9.80 ต่อ 2 · หัวหน้าสั่ง) เน็ตยุ่งไม่ใช่เน็ตค้าง: เปิดก่อนครบเมื่อไม่มีไบต์ของไฟล์ใดเข้ามาเลย 5 วินาที (lastProgress:
      // ไบต์ภาพแมพ/แผ่นมอน ไฟล์หน้าเว็บโหลดเสร็จ ภาพในจอขึ้น) หรือถึงเพดานของแมพนี้ (มีมอน 55 · เมือง 75 วินาที)
      const open = connected && locationName && coverage !== undefined ? arrivalOpen(coverage, elapsed, now - lastProgress, maxMs) : undefined;
      if (!open) {
        readyAt = undefined;
        return false;
      }
      // (G9.87) ของในจอครบแล้ว: รอของที่เหลือต่อ (ไม่เกิน 20 วินาที และไม่เกินเพดานของแมพนี้)
      if (open === "full" && rest !== undefined && restWait.holds(now, rest, startedAt + (maxMs ?? ARRIVAL_MAX_MS))) return false;
      // Require consecutive painted frames at the player's camera, not just a loaded manifest.
      readyAt ??= now;
      if (now - readyAt < ARRIVAL_READY_MS || (!reduced && elapsed < 650)) return false;
      if (open !== "full") console.warn(`[arrival] เปิดเกมก่อนภาพในจอครบ (${open} · ภาพในจอ ${Math.round((coverage ?? 0) * 100)}%)`);
      leaving = true;
      picture?.cancel();
      stallShown = false;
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
