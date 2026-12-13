// กล่องวัดความลื่น (?fps=1) ขอบซ้ายกลางจอเกม (r8: มุมซ้ายล่างเป็นแชทของ HUD V34) · ข้อความธรรมดาบนกล่องโปร่ง ไม่ใช่ภาพเกม ไม่รับคลิก
import type { FrameSummary } from "../logic/frame-stats.ts";

export class FpsBox {
  private readonly el: HTMLDivElement;

  constructor(host: HTMLElement) {
    const el = document.createElement("div");
    el.className = "upclass-fps";
    el.setAttribute("aria-hidden", "true");
    Object.assign(el.style, {
      position: "fixed",
      left: "10px",
      top: "50%",
      zIndex: "60",
      padding: "4px 8px",
      borderRadius: "6px",
      background: "rgba(16, 24, 18, 0.72)",
      color: "#e8f5e1",
      font: '500 12px/1.35 "Prompt", "Noto Sans Thai", "Leelawadee UI", Tahoma, sans-serif',
      fontVariantNumeric: "tabular-nums",
      pointerEvents: "none",
      whiteSpace: "pre",
    } satisfies Partial<CSSStyleDeclaration>);
    el.textContent = "FPS …";
    host.appendChild(el);
    this.el = el;
  }

  show(s: FrameSummary): void {
    if (s.frames === 0) return;
    const p95Ok = s.p95Ms <= 1000 / 50; // ช้าสุด 5% ยังเร็วกว่า 50 FPS
    this.el.style.color = p95Ok ? "#e8f5e1" : "#ffcf8a";
    this.el.textContent = `FPS ${s.avgFps.toFixed(1)} · p95 ${s.p95Ms.toFixed(1)} ms · ช้าสุด ${s.worstMs.toFixed(0)} ms`;
  }

  destroy(): void {
    this.el.remove();
  }
}
