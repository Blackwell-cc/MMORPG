// (G15.51 แชมป์ ทีม C 28 ธ.ค. 2026 · เจ้าของสั่ง) ฐานหน้าจอสัมผัสของทุกหน้า
// - คลาส touch-ui และการวัดจออยู่ใน ui/touch-page.ts (หน้าเข้าเกมใช้ด้วย) · สไตล์ในเกมอยู่ใน ui/mobile.css
// - <html class="win-open"> เมื่อมีหน้าต่างเปิด: ทีม D ใช้ซ่อนแป้นเดินและปุ่มสกิล
import { touchMode } from "../logic/touch-mode.ts";
import { NO_INSETS, setTouchHud, type Insets } from "../logic/touch-hud.ts";
import { initTouchPage } from "./touch-page.ts";
import { applyTouchText } from "../logic/touch-text.ts";
import "./mobile.css";

/** หน้าต่างทุกบาน (ราก) · บานที่มองเห็นอย่างน้อยหนึ่ง = win-open */
const WINDOWS = [
  ".d2", ".pty-win", ".tboard", ".tdlg", ".wmap", ".sta-win", ".frd-panel", ".frd-shade", ".ccw", ".bg-root",
  ".un-root", ".un-window", ".auto-window", ".wc-dialog", ".peer-card", ".chat-a-layer", "dialog[open]", "[data-touch-window]",
].join(",");

/** แตะนานกว่านี้ = ดูรายละเอียด ไม่ใช่กด */
const HOLD_MS = 450;

const holds = new Set<string>();
let started = false;

/** แผ่นแชตหรือเมนูของ HUD เปิดอยู่ = ถือว่ามีหน้าต่าง */
export function holdWindow(key: string, open: boolean): void {
  if (open) holds.add(key);
  else holds.delete(key);
  if (started) refreshOpen();
}

function visible(n: Element): boolean {
  if (n.closest("[hidden]")) return false;
  const r = n.getBoundingClientRect();
  return r.width > 1 && r.height > 1 && getComputedStyle(n).visibility !== "hidden";
}

function refreshOpen(): void {
  const open = holds.size > 0 || [...document.querySelectorAll(WINDOWS)].some(visible);
  document.documentElement.classList.toggle("win-open", open);
}

function readInsets(probe: HTMLElement): Insets {
  const s = getComputedStyle(probe);
  const px = (v: string) => Math.round(Number.parseFloat(v) || 0);
  return { t: px(s.paddingTop), r: px(s.paddingRight), b: px(s.paddingBottom), l: px(s.paddingLeft) };
}

/** เรียกครั้งเดียวต่อหน้า ก่อนสร้างเกม */
export function initTouchUi(): boolean {
  if (started) return true;
  if (!touchMode()) return false;
  started = true;
  applyTouchText();
  const probe = document.createElement("div");
  probe.className = "touch-safe-probe";
  probe.setAttribute("aria-hidden", "true");
  document.body.append(probe);
  let last = NO_INSETS;
  setTouchHud(last);
  initTouchPage(() => {
    const next = readInsets(probe);
    if (next.t === last.t && next.r === last.r && next.b === last.b && next.l === last.l) return;
    last = next;
    setTouchHud(next);
    window.dispatchEvent(new Event("touch-layout"));
  });
  // iPhone เลื่อนทั้งหน้าเองตอนแป้นพิมพ์ปิด: ดึงกลับ
  document.addEventListener("focusout", () => setTimeout(() => window.scrollTo(0, 0), 60));
  // แตะค้างไม่เปิดเมนูของเบราว์เซอร์ (ช่องพิมพ์ยังใช้ได้)
  document.addEventListener("contextmenu", (e) => {
    if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) e.preventDefault();
  });
  // แตะค้างดูรายละเอียดของ แล้วปล่อย = ไม่ย้ายหรือขายชิ้นนั้น
  let pressed = 0;
  document.addEventListener("pointerdown", () => (pressed = performance.now()), true);
  document.addEventListener("click", (e) => {
    if (!e.isTrusted || performance.now() - pressed < HOLD_MS) return;
    if (e.target instanceof Element && e.target.closest(".sta-slot,.d2-slot,.d2-card")) e.stopPropagation();
  }, true);
  document.addEventListener("gesturestart", (e) => e.preventDefault());
  setInterval(refreshOpen, 200);
  return true;
}
