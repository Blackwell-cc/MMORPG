// (G9.80 ต่อ 2 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) ยืนยันชื่อแล้ว: ภาพของหน้าสร้างตัวละครที่ยังไม่มาและตัวเราไม่ใช้ เลิกขอ
// วัดที่ 1.6 Mbps (b5e22bd2) ยืนยันชื่อทันที: ผม 9 ทรง ~1.4 MB หน้า 0.5 MB พื้นหลังหมู่บ้าน 0.66 MB ยังโหลดต่อระหว่างจอโหลดแรก
// แย่งเน็ตกับภาพในจอ · ไฟล์นี้ไม่ import ภาพ (ทดสอบใน node ได้) · creator-art.ts ถือรายการภาพที่กำลังโหลดจริง

/** ภาพที่กำลังโหลด (HTMLImageElement) ส่วนที่ใช้ที่นี่ */
export interface PendingPicture {
  removeAttribute(name: "src"): void;
}

/** ยกเลิกภาพที่ keep ไม่เก็บ: เอา src ออก (เบราว์เซอร์เลิกขอไฟล์ที่ไม่มีใครใช้) และลบออกจากรายการ · คืนไฟล์ที่ยกเลิก */
export function dropPictures<T extends PendingPicture>(loads: Map<T, string>, keep: (url: string) => boolean): string[] {
  const dropped: string[] = [];
  for (const [img, url] of [...loads]) {
    if (keep(url)) continue;
    loads.delete(img);
    img.removeAttribute("src");
    dropped.push(url);
  }
  return dropped;
}

/**
 * ไฟล์ที่ตัวเราในเกมใช้ต่อ (ไม่ยกเลิก): หน้า + ผมทรงที่เลือก (look = lookUrls ของทรงนั้น) ชุด Novice ตั้งต้น โครงตัว v99g
 * ยกเลิก: ผมทรงอื่น แถบผม (band) หุ่นหน้าสร้างตัว พื้นหลังหมู่บ้าน
 */
export function keptAfterName(look: Iterable<string>): (url: string) => boolean {
  const own = new Set(look);
  return (url) => own.has(url) || url.includes("/novice-b-items/") || url.includes("/v99g/");
}
