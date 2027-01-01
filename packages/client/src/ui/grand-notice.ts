// (G17.73 แชมป์ 1 ม.ค. 2027 เจ้าของสั่ง) ประกาศพิเศษใหญ่กลางจอ ตอนเกมเปลี่ยนมาใช้ชื่อเว็บของตัวเอง
// โหลดเฉพาะตอนจะขึ้น (ui/update-notice.ts) · ภาพเดิมของเกมทั้งหมด · ชื่อเว็บมาจากเซิร์ฟเวอร์ ไม่อยู่ในโค้ด
import "./grand-notice.css";

export const GRAND_TEXT = {
  title: "UPCLASS Online มีชื่อเว็บของตัวเองแล้ว",
  how: "พิมพ์ชื่อนี้ในเบราว์เซอร์ แล้วเข้าเกมได้เลย",
  facts: ["ตัวละครกับของในกระเป๋าอยู่ครบ", "รหัสเชิญเดิมยังใช้ได้", "ลิงก์เดิมจะพามาที่นี่เอง"],
  copy: "คัดลอกชื่อเว็บ",
  copied: "คัดลอกแล้ว",
  play: "เล่นต่อ",
} as const;

const PICTURES = ["/art/loading/village-clean.webp", "/art/guild/pennants.webp"];
/** รอภาพไม่เกินเท่านี้ เน็ตช้ามากก็ยังขึ้นประกาศ */
const PICTURE_WAIT_MS = 8000;

export interface GrandNotice {
  /** ซ่อนชั่วคราว (เริ่มสู้ เปลี่ยนแมพ) แล้วกลับมาเองจนกว่าจะกดเล่นต่อ */
  show(on: boolean): void;
  destroy(): void;
}

const node = <K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, parent: HTMLElement, text?: string): HTMLElementTagNameMap[K] => {
  const n = document.createElement(tag);
  n.className = cls;
  if (text !== undefined) n.textContent = text;
  parent.append(n);
  return n;
};

/** โหลดและถอดรหัสเสร็จ: มือถือไม่เห็นป้ายที่ธงยังว่าง */
const loaded = (src: string) => {
  const img = new Image();
  img.src = src;
  return img.decode().catch(() => undefined);
};

export async function openGrandNotice(site: string, closed: () => void, host: HTMLElement = document.body): Promise<GrandNotice> {
  await Promise.race([Promise.all(PICTURES.map(loaded)), new Promise((r) => setTimeout(r, PICTURE_WAIT_MS))]);
  const root = document.createElement("div");
  root.className = "gn-root";
  root.hidden = true;
  root.tabIndex = -1;
  root.setAttribute("role", "dialog");
  root.setAttribute("aria-modal", "true");
  root.setAttribute("aria-label", GRAND_TEXT.title);
  const board = node("section", "gn-board", root), view = node("div", "gn-view", board);
  for (let i = 0; i < 16; i++) {
    const leaf = node("i", "gn-leaf", view);
    leaf.style.cssText = `left:${(i * 37 + 9) % 100}%;animation-delay:${((i * 0.37) % 3.2).toFixed(2)}s;--dx:${((i % 5) - 2) * 26}px`;
  }
  node("i", "gn-flag l", board);
  node("i", "gn-flag r", board);
  const sign = node("div", "gn-sign", board);
  node("h1", "gn-title", sign, GRAND_TEXT.title);
  node("strong", "gn-name", sign, site);
  node("p", "gn-how", sign, GRAND_TEXT.how);
  const facts = node("ul", "gn-facts", board);
  for (const fact of GRAND_TEXT.facts) node("li", "", facts, fact);
  const acts = node("div", "gn-acts", board), copy = node("button", "gn-copy", acts, GRAND_TEXT.copy), play = node("button", "gn-play", acts, GRAND_TEXT.play);
  copy.type = play.type = "button";
  copy.onclick = () => void navigator.clipboard?.writeText(site).then(() => { copy.textContent = GRAND_TEXT.copied; }, () => undefined);

  // ปุ่มคีย์บอร์ดไม่ถึงเกมตอนป้ายบังจอ (ปล่อยปุ่มต้องถึงเสมอ ไม่งั้นปุ่มเดินค้าง) · AUTO เดินต่อตามเดิม
  const keys = (ev: KeyboardEvent) => {
    if (root.hidden) return;
    ev.stopImmediatePropagation();
    if (ev.type === "keydown" && ev.key === "Escape") play.click();
  };
  const destroy = () => {
    window.removeEventListener("keydown", keys, true);
    window.removeEventListener("keypress", keys, true);
    root.remove();
  };
  play.onclick = () => { destroy(); closed(); };
  window.addEventListener("keydown", keys, true);
  window.addEventListener("keypress", keys, true);
  host.append(root);
  return {
    show(on) {
      if (root.hidden !== on) return;
      root.hidden = !on;
      if (on) root.focus({ preventScroll: true });
    },
    destroy,
  };
}
