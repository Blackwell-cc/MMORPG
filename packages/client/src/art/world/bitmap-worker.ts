// เธรดถอดรหัสภาพแมพ (Web Worker) · เจ้าของไฟล์: ลูกทีม ก (รอบ 10 · 13 ธ.ค. 2026)
//
// Chrome ถอดรหัส createImageBitmap(blob) ในเธรดเบื้องหลัง แต่ "ย่อ/ขยาย" ตาม resizeWidth/resizeQuality
// ในเธรดที่เรียกใช้ ถ้าเรียกจากหน้าเกม = เธรดหลัก: ชิ้นพื้นละ 20–30 ms ภาพแผนที่ทั้งเมือง 248 ms (ซูม 150%)
// เฟรมค้างตอนเข้าแมพ · เรียกที่นี่แทน = งานทั้งหมดอยู่นอกเธรดหลัก ภาพที่ได้เหมือนเดิมทุกอย่าง (ตัวเลือกเดียวกัน)
//
// รับ { t: "go", id, url, opts, priority } → ตอบ { id, bitmap } (ส่งต่อแบบโอนเจ้าของ ไม่คัดลอก) หรือ { id, error }
// รับ { t: "stop", id } → ยกเลิกการโหลดนั้น (ไม่ตอบ)
// (G9.86) "go" ที่มี blob = ไบต์ที่หน้าเกมดาวน์โหลดแล้ว (ไฟล์ที่ใช้ร่วมกับมินิแมป): ถอดรหัสอย่างเดียว
// (G9.77) ระหว่างรับไฟล์ ตอบ { id, loaded, total } ทุก ~PROGRESS_MS ให้จอโหลดเปลี่ยนแมพนับไบต์ (ดู fetch-bytes.ts)
import type { DecodeReply, DecodeRequest } from "./bitmap-decode.ts";
import { readCounted } from "./fetch-bytes.ts";

/** ส่งความคืบหน้าของไฟล์หนึ่งไม่ถี่กว่านี้ (ไฟล์ 1.6 MB ที่ 0.8 Mbps ~16 วินาที = ~100 ข้อความ) */
const PROGRESS_MS = 150;

const scope = self as unknown as {
  onmessage: ((ev: MessageEvent<DecodeRequest>) => void) | null;
  postMessage(msg: DecodeReply, transfer?: Transferable[]): void;
};
const running = new Map<number, AbortController>();

async function download(id: number, url: string, priority: string, signal: AbortSignal): Promise<Blob> {
  const res = await fetch(url, { signal, priority } as RequestInit);
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  let sentAt = 0;
  return readCounted(res, (loaded, total) => {
    const t = performance.now();
    if (t - sentAt < PROGRESS_MS || signal.aborted) return;
    sentAt = t;
    scope.postMessage({ id, loaded, total });
  });
}

scope.onmessage = (ev) => {
  const m = ev.data;
  if (m.t === "stop") {
    running.get(m.id)?.abort();
    running.delete(m.id);
    return;
  }
  const ac = new AbortController();
  running.set(m.id, ac);
  void (async () => {
    try {
      const blob = m.blob ?? (await download(m.id, m.url, m.priority, ac.signal));
      // (G9.88 ต่อ 4 · แชมป์ ทีม G 25 ธ.ค. 2026) ไบต์ครบแล้ว: ความคืบหน้าส่งไม่ถี่กว่า PROGRESS_MS ก้อนสุดท้ายอาจไม่ได้ส่ง
      // หน้าเกมรู้ว่าไฟล์นี้เหลือแต่ถอดรหัส ไม่ใช้เน็ตแล้ว (ช่องของไฟล์ที่เหลือของแมพใต้จอโหลด ดู REST_SLOTS ใน map-art.ts)
      if (!m.blob && !ac.signal.aborted) scope.postMessage({ id: m.id, loaded: blob.size, total: blob.size });
      const bitmap = await createImageBitmap(blob, m.opts);
      if (ac.signal.aborted) {
        bitmap.close();
        return;
      }
      scope.postMessage({ id: m.id, bitmap }, [bitmap]);
    } catch (err) {
      if (!ac.signal.aborted) scope.postMessage({ id: m.id, error: err instanceof Error ? err.message : String(err) });
    } finally {
      if (running.get(m.id) === ac) running.delete(m.id);
    }
  })();
};
