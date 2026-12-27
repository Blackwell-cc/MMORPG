// (G15.51 แชมป์ ทีม C 28 ธ.ค. 2026 · เจ้าของสั่ง) คลาสและตัวแปรจอสัมผัสของหน้าก่อนเข้าเกม (บัญชี เลือกตัวละคร) และหน้าเกม
// - <html class="touch-ui"> + portrait/landscape + short/narrow · ไม่ใช่จอสัมผัส (หรือ ?touch=0) = ไม่แตะอะไรเลย
// - ตัวแปร --safe-t/r/b/l (รอยบาก อยู่ใน touch-entry.css) --vh (ความสูงที่เห็นจริง) --kb (ความสูงแป้นพิมพ์)
import { touchMode } from "../logic/touch-mode.ts";
import "./touch-entry.css";

const measured = new Set<() => void>();
let measure: (() => void) | undefined;

/** วัดจอทันทีและทุกครั้งที่จอเปลี่ยน (หมุนจอ แป้นพิมพ์ขึ้นหรือลง) · false = ไม่ใช่จอสัมผัส */
export function initTouchPage(onMeasure?: () => void): boolean {
  if (!touchMode()) return false;
  if (onMeasure) measured.add(onMeasure);
  if (measure) {
    onMeasure?.();
    return true;
  }
  const html = document.documentElement;
  html.classList.add("touch-ui");
  measure = () => {
    const vv = window.visualViewport;
    const w = window.innerWidth;
    const h = window.innerHeight;
    // แป้นพิมพ์ขึ้น: iPhone ย่อ visualViewport · Android ย่อทั้งหน้า (ได้ 0 ซึ่งถูกแล้ว)
    const zoomed = (vv?.scale ?? 1) > 1.05;
    const kb = vv && !zoomed ? Math.max(0, Math.round(h - vv.height - vv.offsetTop)) : 0;
    html.style.setProperty("--vh", `${Math.round(h - (kb > 80 ? kb : 0))}px`);
    html.style.setProperty("--kb", `${kb > 80 ? kb : 0}px`);
    html.classList.toggle("tp-portrait", h > w);
    html.classList.toggle("tp-landscape", h <= w);
    html.classList.toggle("tp-short", h < 520);
    html.classList.toggle("tp-narrow", w < 600);
    for (const run of measured) run();
  };
  measure();
  window.addEventListener("resize", measure);
  window.addEventListener("orientationchange", () => setTimeout(() => measure?.(), 250));
  window.visualViewport?.addEventListener("resize", measure);
  window.visualViewport?.addEventListener("scroll", measure);
  document.addEventListener("focusout", () => setTimeout(() => measure?.(), 60));
  return true;
}
