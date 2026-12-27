// (G2.21) กดค้างด้วยนิ้ว = ชี้ด้วยเมาส์: กล่องรายละเอียดเดิมขึ้นระหว่างกด ปล่อยแล้วปิด · เจ้าของไฟล์: แชมป์
import { touchMode } from "../logic/touch-mode.ts";
import { TAP } from "../logic/touch-tap.ts";

export function bindHold(node: HTMLElement, show: () => void, hide: () => void): void {
  if (!touchMode()) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let start: { x: number; y: number } | undefined;
  let shown = false;
  const end = () => {
    clearTimeout(timer);
    start = undefined;
    if (!shown) return;
    shown = false;
    hide();
    // ปล่อยหลังดูรายละเอียด: ไม่นับเป็นแตะ (ไม่ซื้อ ไม่สวม)
    const eat = (e: Event) => {
      e.stopImmediatePropagation();
      e.preventDefault();
    };
    node.addEventListener("click", eat, { capture: true, once: true });
    setTimeout(() => node.removeEventListener("click", eat, { capture: true }), 60);
  };
  node.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    end();
    start = { x: e.clientX, y: e.clientY };
    timer = setTimeout(() => {
      if (!node.isConnected) return end();
      shown = true;
      show();
    }, TAP.holdMs);
  });
  node.addEventListener("pointermove", (e) => {
    if (start && !shown && Math.hypot(e.clientX - start.x, e.clientY - start.y) > TAP.slop) end();
  });
  for (const type of ["pointerup", "pointercancel", "pointerleave"] as const) node.addEventListener(type, end);
  // เมนูกดค้างของเบราว์เซอร์มาหลังกล่องขึ้น: กันไว้ ไม่ให้นับเป็นคลิกขวา
  node.addEventListener("contextmenu", (e) => {
    if (!start) return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, { capture: true });
}
