// (G18.30) ปิดหน้าเกมหรือไปหน้าอื่น: บอกเซิร์ฟเวอร์ให้ซ่อนตัวทันที (C2S.closingPage) คนอื่นจึงไม่เห็นตัวยืนค้าง 30–90 วินาที
// เซิร์ฟเวอร์เก็บตัวไว้แบบหลุด 30 วินาที: รีโหลดกลับมาที่เดิม HP เดิม ล้มอยู่ก็ยังล้ม (ไม่ใช่ทางเติมเลือด)
// pagehide เกิดตอนรีโหลดด้วย จึงไม่ออกจากห้องแบบตั้งใจ · กลับมาจาก back/forward cache (persisted) = ต่อใหม่เอง

export interface PageCloseLink {
  /** ส่ง "ปิดหน้า" ถ้ายังต่ออยู่ (ส่งไม่ได้ก็ไม่เป็นไร เซิร์ฟเวอร์รู้เองว่าหลุดเหมือนเดิม) */
  closingPage(): void;
  /** หน้ากลับมาจาก back/forward cache: ต่อใหม่ถ้ายังไม่มีห้อง (SDK ต่อใหม่เองถ้ายังลองอยู่) */
  resumeAfterPageShow(): void;
}

type PageEvents = Pick<Window, "addEventListener" | "removeEventListener">;

/** ฟัง pagehide/pageshow · คืนฟังก์ชันเลิกฟัง */
export function watchPageClose(page: PageEvents, link: PageCloseLink): () => void {
  const hide = () => link.closingPage();
  const show = (e: PageTransitionEvent) => {
    if (e.persisted) link.resumeAfterPageShow();
  };
  page.addEventListener("pagehide", hide);
  page.addEventListener("pageshow", show);
  return () => {
    page.removeEventListener("pagehide", hide);
    page.removeEventListener("pageshow", show);
  };
}
