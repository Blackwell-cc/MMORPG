// (G14.10 แชมป์ ทีม H 31 ธ.ค. 2026) หน้าต่างตลาดโลกเป็น <dialog> แบบ showModal: อยู่ชั้นบนสุดของเบราว์เซอร์ ข้อความกลางจอจึงจมอยู่ข้างหลัง
// ผู้เล่นไม่เห็นว่าทำไมลงขายไม่ได้ · ระหว่างตลาดเปิด ยกชั้นข้อความเดิมขึ้นชั้นเดียวกัน (popover) ปิดตลาดแล้วกลับที่เดิม
import "./notice-over-market.css";

const MARKET = "dialog.world-market[open]";

/** เรียกทุกครั้งที่มีข้อความใหม่ · ตลาดไม่ได้เปิด = ไม่ทำอะไร */
export function raiseOverMarket(layer: HTMLElement, doc: Document = document): void {
  const market = doc.querySelector<HTMLDialogElement>(MARKET);
  if (!market || typeof layer.showPopover !== "function") return;
  if (!layer.hasAttribute("popover")) {
    layer.setAttribute("popover", "manual");
    market.addEventListener("close", () => layer.removeAttribute("popover"), { once: true });
  }
  if (!layer.matches(":popover-open")) layer.showPopover();
}
