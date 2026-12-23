// เธรดถอดรหัสภาพแมพ (Web Worker) · เจ้าของไฟล์: ลูกทีม ก (รอบ 10 · 13 ธ.ค. 2026)
//
// Chrome ถอดรหัส createImageBitmap(blob) ในเธรดเบื้องหลัง แต่ "ย่อ/ขยาย" ตาม resizeWidth/resizeQuality
// ในเธรดที่เรียกใช้ ถ้าเรียกจากหน้าเกม = เธรดหลัก: ชิ้นพื้นละ 20–30 ms ภาพแผนที่ทั้งเมือง 248 ms (ซูม 150%)
// เฟรมค้างตอนเข้าแมพ · เรียกที่นี่แทน = งานทั้งหมดอยู่นอกเธรดหลัก ภาพที่ได้เหมือนเดิมทุกอย่าง (ตัวเลือกเดียวกัน)
//
// รับ { t: "go", id, url, opts, priority } → ตอบ { id, bitmap } (ส่งต่อแบบโอนเจ้าของ ไม่คัดลอก) หรือ { id, error }
// รับ { t: "stop", id } → ยกเลิกการโหลดนั้น (ไม่ตอบ)
// (G9.77) ระหว่างรับไฟล์ ตอบ { id, loaded, total } ทุก ~PROGRESS_MS ให้จอโหลดเปลี่ยนแมพนับไบต์ (ดู fetch-bytes.ts)
// (G9.78) รับ { t: "warm", id, url } → ดาวน์โหลดอย่างเดียว (ความสำคัญต่ำ อ่านแล้วทิ้ง) ให้ไฟล์ไปรอในแคชของเบราว์เซอร์
//   ตอบ { id, warmed: ไบต์ } หรือ { id, error } · ยกเลิกด้วย { t: "stop", id } เหมือนกัน · ไม่ถอดรหัส ไม่เก็บภาพ
import type { DecodeReply, DecodeRequest } from "./bitmap-decode.ts";
import { drain, readCounted } from "./fetch-bytes.ts";

/** ส่งความคืบหน้าของไฟล์หนึ่งไม่ถี่กว่านี้ (ไฟล์ 1.6 MB ที่ 0.8 Mbps ~16 วินาที = ~100 ข้อความ) */
const PROGRESS_MS = 150;

const scope = self as unknown as {
  onmessage: ((ev: MessageEvent<DecodeRequest>) => void) | null;
  postMessage(msg: DecodeReply, transfer?: Transferable[]): void;
};
const running = new Map<number, AbortController>();

scope.onmessage = (ev) => {
  const m = ev.data;
  if (m.t === "stop") {
    running.get(m.id)?.abort();
    running.delete(m.id);
    return;
  }
  const ac = new AbortController();
  running.set(m.id, ac);
  if (m.t === "warm") {
    void (async () => {
      try {
        const res = await fetch(m.url, { signal: ac.signal, priority: "low" } as RequestInit);
        if (!res.ok) throw new Error(`${m.url} ${res.status}`);
        const warmed = await drain(res);
        if (!ac.signal.aborted) scope.postMessage({ id: m.id, warmed });
      } catch (err) {
        if (!ac.signal.aborted) scope.postMessage({ id: m.id, error: err instanceof Error ? err.message : String(err) });
      } finally {
        if (running.get(m.id) === ac) running.delete(m.id);
      }
    })();
    return;
  }
  void (async () => {
    try {
      const res = await fetch(m.url, { signal: ac.signal, priority: m.priority } as RequestInit);
      if (!res.ok) throw new Error(`${m.url} ${res.status}`);
      let sentAt = 0;
      const blob = await readCounted(res, (loaded, total) => {
        const t = performance.now();
        if (t - sentAt < PROGRESS_MS || ac.signal.aborted) return;
        sentAt = t;
        scope.postMessage({ id: m.id, loaded, total });
      });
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
