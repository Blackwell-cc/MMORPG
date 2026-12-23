// (G9.86 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) ไฟล์ภาพแผนที่ทั้งแมพ (v71 town-01.webp 1.16 MB) ดาวน์โหลดครั้งเดียว
// ใช้ร่วมกันสองทาง: ภาพรองของพื้นแมพ (MapArt ถอดรหัสในเธรดถอดรหัส) และมินิแมป/แผนที่ใหญ่ของ HUD (map-picture.ts)
// วัดที่ 1.6 Mbps (ff6a282b): ไฟล์เดียวกันขอ 2 ครั้ง (มินิแมปจากหน้าเกม แล้ว MapArt จากเธรดถอดรหัส) = 2.3 MB ระหว่างเปิดกระเป๋า
// - ใครขอก่อนเริ่มดาวน์โหลด อีกทางขอทีหลังได้ไบต์ชุดเดียวกัน (กำลังโหลด = รอไฟล์เดียวกัน · มาครบแล้ว = ได้ทันที)
// - ยกเลิกแยกกัน: ผู้ขอที่ยกเลิกได้ AbortError ของตัวเอง ดาวน์โหลดหยุดจริงเมื่อไม่มีใครรอแล้ว
// - เก็บไฟล์ที่มาครบไว้ KEEP_DONE ไฟล์ล่าสุด (แมพนี้กับแมพก่อน) ให้อีกทางที่ขอทีหลัง
import { absoluteUrl, type OnBytes } from "./bitmap-decode.ts";
import { readCounted } from "./fetch-bytes.ts";

/** ไฟล์ที่มาครบแล้วเก็บไว้เท่านี้ (ล่าสุดก่อน) */
export const KEEP_DONE = 2;

interface Download {
  ac: AbortController;
  /** ผู้ขอที่ยังรอ (ยังไม่ได้ไฟล์ ยังไม่ยกเลิก) */
  users: number;
  done: boolean;
  blob: Promise<Blob>;
  listeners: Set<OnBytes>;
}

const downloads = new Map<string, Download>();
/** ไฟล์ที่มาครบ เก่าสุดก่อน */
const finished: string[] = [];

const abortError = (): Error => {
  const e = new Error("ยกเลิกการโหลดภาพ");
  e.name = "AbortError";
  return e;
};

function keep(key: string): void {
  const at = finished.indexOf(key);
  if (at >= 0) finished.splice(at, 1);
  finished.push(key);
  while (finished.length > KEEP_DONE) downloads.delete(finished.shift()!);
}

function begin(key: string, url: string, priority: "high" | "low" | undefined): Download {
  const ac = new AbortController();
  const listeners = new Set<OnBytes>();
  const blob = (async () => {
    const res = await fetch(url, { signal: ac.signal, ...(priority ? { priority } : {}) } as RequestInit);
    if (!res.ok) throw new Error(`${url} ${res.status}`);
    // นับไบต์ให้ทุกผู้ขอที่รออยู่ (MapArt: จอโหลดเปลี่ยนแมพนับไบต์ G9.77)
    if (!res.headers) return res.blob();
    return readCounted(res, (loaded, total) => {
      for (const f of listeners) f(loaded, total);
    });
  })();
  const dl: Download = { ac, users: 0, done: false, listeners, blob };
  void blob.then(
    () => {
      dl.done = true;
      if (downloads.get(key) === dl) keep(key);
    },
    () => {
      // พลาดหรือยกเลิก: ขอครั้งหน้าดาวน์โหลดใหม่
      if (downloads.get(key) === dl) downloads.delete(key);
    },
  );
  downloads.set(key, dl);
  return dl;
}

/**
 * ไบต์ของไฟล์นี้ (Blob) ดาวน์โหลดร่วมกับผู้ขอไฟล์เดียวกันคนอื่น
 * signal ยกเลิก = ผู้ขอนี้ได้ AbortError · ดาวน์โหลดหยุดเมื่อไม่มีผู้ขอที่รออยู่เหลือ
 * onBytes = ไบต์ที่มาถึงระหว่างโหลด (เข้ามาตอนไฟล์มาครบแล้ว = ไม่เรียก)
 */
export function sharedBytes(url: string, signal: AbortSignal, onBytes?: OnBytes, priority?: "high" | "low"): Promise<Blob> {
  if (signal.aborted) return Promise.reject(abortError());
  const key = absoluteUrl(url);
  const dl = downloads.get(key) ?? begin(key, url, priority);
  dl.users++;
  if (onBytes && !dl.done) dl.listeners.add(onBytes);
  return new Promise<Blob>((resolve, reject) => {
    let left = false;
    const leave = (): void => {
      left = true;
      dl.users--;
      if (onBytes) dl.listeners.delete(onBytes);
      signal.removeEventListener("abort", onAbort);
    };
    const onAbort = (): void => {
      if (left) return;
      leave();
      if (!dl.done && dl.users === 0) {
        dl.ac.abort();
        if (downloads.get(key) === dl) downloads.delete(key);
      }
      reject(abortError());
    };
    signal.addEventListener("abort", onAbort, { once: true });
    dl.blob.then(
      (b) => {
        if (left) return;
        leave();
        resolve(b);
      },
      (err: unknown) => {
        if (left) return;
        leave();
        reject(err);
      },
    );
  });
}

/** ไฟล์นี้กำลังดาวน์โหลดหรือมาครบแล้ว (ผู้ขอทีหลังไม่ต้องเข้าคิวใหม่) */
export function sharedBytesStarted(url: string): boolean {
  return downloads.has(absoluteUrl(url));
}

/** (ไว้ทดสอบ) ลืมทุกไฟล์ · ดาวน์โหลดที่ค้างหยุด */
export function forgetSharedBytes(): void {
  for (const dl of downloads.values()) if (!dl.done) dl.ac.abort();
  downloads.clear();
  finished.length = 0;
}
