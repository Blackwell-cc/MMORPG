import { arrivalPercent } from "../logic/loading.ts";
import type { LinkStatus } from "../logic/text-th.ts";

/** One initial visit. Transfers keep their own screen. */
export function startArrival() {
  const root = document.querySelector<HTMLElement>("#arrival");
  if (!root) return;
  const title = root.querySelector("h1")!;
  const label = root.querySelector(".arrival-readout span")!;
  const number = root.querySelector("strong")!;
  const meter = root.querySelector(".arrival-track")!;
  const retry = root.querySelector("button")!;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let percent = 0;
  let readyAt: number | undefined;
  let removed = false;
  let leaving = false;

  // Do not send movement or text to the client while its first frame is covered.
  const block = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.key === "F5" || e.key === "F12" || e.target === retry) return;
    if (e.key === "Tab" && !retry.hidden) retry.focus();
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  window.addEventListener("keydown", block, true);
  retry.onclick = () => location.reload();
  const slow = window.setTimeout(() => {
    label.textContent = "ใช้เวลาโหลดนานกว่าปกติ";
    retry.hidden = false;
  }, 30000);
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
    assets: (fraction: number) => advance(arrivalPercent(fraction, false)),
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
      advance(arrivalPercent(1, connected, coverage));
      if (!connected || !locationName || coverage !== 1) {
        readyAt = undefined;
        return false;
      }
      // Require consecutive painted frames at the player's camera, not just a loaded manifest.
      const now = performance.now();
      readyAt ??= now;
      if (now - readyAt < 80) return false;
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
