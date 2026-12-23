// (G9.77 · แชมป์ ทีม G 23 ธ.ค. 2026) อ่านเนื้อไฟล์ภาพแมพพร้อมนับไบต์ ให้จอโหลดเปลี่ยนแมพรู้ว่าเน็ตยังมา
// วัดที่ 1.6 Mbps (เธรดถอดรหัสโดนจำกัดเน็ตด้วย): ทุ่งใบอ่อนใช้ 64 วินาที เปอร์เซ็นต์นิ่ง 24 วินาทีระหว่างโหลดภาพของประกอบ
// ใหญ่ (stream-1/2 ไฟล์ละ ~1.6 MB) เพราะเดิม res.blob() ไม่บอกความคืบหน้า
// ใช้ทั้งในเธรดถอดรหัส (bitmap-worker.ts) และทางสำรองในเธรดหลัก (bitmap-decode.ts) · ดาวน์โหลดครั้งเดียวเท่าเดิม

/**
 * เนื้อไฟล์เป็น Blob · รู้ขนาดจริง (Content-Length) และไม่บีบอัด = อ่านทีละก้อน เรียก onBytes(ได้แล้ว, ทั้งหมด) ทุกก้อน
 * ไม่รู้ขนาด / บีบอัด (ขนาดในหัวไม่ใช่ขนาดที่อ่านได้) / ไม่มี body = res.blob() แบบเดิม ไม่นับ
 * อ่านขาดกลางทาง = โยน error เหมือน res.blob() (ผู้เรียกนับเป็นโหลดพลาด แล้วจอโหลดขอใหม่)
 */
export async function readCounted(res: Response, onBytes: (loaded: number, total: number) => void): Promise<Blob> {
  const total = Number(res.headers.get("content-length"));
  const enc = res.headers.get("content-encoding");
  if (!(total > 0) || (enc && enc !== "identity") || !res.body) return res.blob();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    onBytes(loaded, total);
  }
  return new Blob(chunks as BlobPart[], { type: res.headers.get("content-type") ?? "" });
}

/**
 * (G9.78) อ่านเนื้อไฟล์ให้จบแล้วทิ้ง (โหลดล่วงหน้า): ไฟล์ไปอยู่ในแคชของเบราว์เซอร์ ไม่เก็บไบต์หรือภาพไว้ในหน่วยความจำของเกม
 * คืนจำนวนไบต์ที่อ่านได้ · อ่านขาดกลางทาง = โยน error (ยกเลิกด้วย signal ของ fetch ได้)
 */
export async function drain(res: Response): Promise<number> {
  if (!res.body) return (await res.arrayBuffer()).byteLength;
  const reader = res.body.getReader();
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return n;
    n += value.byteLength;
  }
}
