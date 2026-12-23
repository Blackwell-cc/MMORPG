// (G9.77 แชมป์ ทีม G · หัวหน้าสั่ง 23 ธ.ค.) แผ่นภาพมอนขนาดใหญ่ (youngleaf 1.8 MB · ป่า 2.3–2.7 MB) โหลดผ่าน fetch
// อ่านทีละก้อนเพื่อนับไบต์: จอโหลดเปลี่ยนแมพขยับเปอร์เซ็นต์ตามไบต์ที่มาถึง และไม่ขึ้น "ลองใหม่" ขณะไฟล์ยังไหลเข้า
// (วัดที่ 1.6 Mbps: โหลดภาพแบบธรรมดาไม่บอกความคืบหน้า เปอร์เซ็นต์นิ่ง 10–11.5 วินาที ต่ำกว่า ~1 Mbps จะเกิน 20 วินาที)
//
// - ได้ครบแล้วแปลงเป็น blob URL ให้ <img> ถอดรหัส แล้วคืน URL ทันทีเมื่อภาพพร้อม (หรือพัง)
// - fetch ใช้ไม่ได้ ตอบผิด ไม่มี Content-Length หรือถูกบีบอัดระหว่างส่ง (ไบต์ไม่ตรงความยาว): ยกเลิกทันทีหลังได้หัว
//   แล้วโหลดภาพแบบธรรมดา (ได้แค่หัวไฟล์ ไม่ใช่ดาวน์โหลดซ้ำทั้งไฟล์)
// - ขาดกลางทาง: โหลดแบบธรรมดาต่อ ถ้าพังอีกจะเป็น "โหลดพลาด" ให้จอโหลดขอใหม่ตามรอบเดิม

/** ไบต์ของแผ่นที่กำลังโหลดผ่าน fetch (ลบออกเมื่อภาพพร้อม พัง หรือเปลี่ยนไปโหลดแบบธรรมดา) */
interface SheetBytes {
  loaded: number;
  total: number;
}

const inflight = new Map<HTMLImageElement, SheetBytes>();
let bytesAt = Number.NEGATIVE_INFINITY;

/** เครื่องมือที่ใช้ (เทสต์ส่งของปลอมแทน) */
export interface SheetFetchDeps {
  fetch?: typeof fetch;
  now?: () => number;
  createObjectURL?: (blob: Blob) => string;
  revokeObjectURL?: (url: string) => void;
}

/** (G9.78) แผ่นภาพที่กำลังดาวน์โหลดอยู่ (การโหลดล่วงหน้ารอจนเป็น 0) */
export function sheetsInFlight(): number {
  return inflight.size;
}

/** เวลา (performance.now) ที่ไบต์ของแผ่นภาพมาถึงล่าสุด · ยังไม่เคย = -Infinity */
export function lastSheetBytesAt(): number {
  return bytesAt;
}

/** แผ่นนี้พร้อมวาดแล้ว */
export function sheetReady(img: HTMLImageElement | undefined): boolean {
  return !!img && img.complete && img.naturalWidth > 0;
}

/**
 * แผ่นนี้โหลดพลาด (รอขอใหม่) · ระหว่าง fetch ภาพยังไม่มี src (complete เป็น true ตามมาตรฐาน) จึงไม่นับเป็นพลาด
 */
export function sheetFailed(img: HTMLImageElement | undefined): boolean {
  return !!img && !inflight.has(img) && !!img.getAttribute("src") && img.complete && img.naturalWidth === 0;
}

/** ส่วนที่มาถึงแล้ว 0–1 สำหรับนับเปอร์เซ็นต์ · ไบต์ครบแต่ยังถอดรหัสไม่เสร็จ = 0.95 (ยังไม่นับว่าพร้อม) */
export function sheetFraction(img: HTMLImageElement | undefined): number {
  if (!img) return 0;
  if (sheetReady(img)) return 1;
  const b = inflight.get(img);
  return b && b.total > 0 ? Math.min(0.95, b.loaded / b.total) : 0;
}

/** โหลดแผ่นภาพเข้า img (เรียกครั้งเดียวต่อแผ่น และอีกครั้งเฉพาะตอนขอใหม่หลังพลาด) */
export function loadSheetImage(img: HTMLImageElement, url: string, deps: SheetFetchDeps = {}): void {
  const doFetch = deps.fetch ?? (typeof fetch === "function" ? fetch : undefined);
  const now = deps.now ?? (() => performance.now());
  const toUrl = deps.createObjectURL ?? (typeof URL.createObjectURL === "function" ? (b: Blob) => URL.createObjectURL(b) : undefined);
  const revoke = deps.revokeObjectURL ?? ((u: string) => URL.revokeObjectURL(u));
  if (!doFetch || !toUrl || typeof Blob === "undefined") {
    img.src = url;
    return;
  }
  const bytes: SheetBytes = { loaded: 0, total: 0 };
  inflight.set(img, bytes);
  const plain = () => {
    inflight.delete(img);
    img.src = url;
  };
  void (async () => {
    let res: Response;
    try {
      res = await doFetch(url);
    } catch {
      plain();
      return;
    }
    const total = Number(res.headers.get("content-length"));
    const encoding = res.headers.get("content-encoding");
    const body = res.body;
    if (!res.ok || !body || !(total > 0) || (encoding !== null && encoding !== "identity")) {
      void body?.cancel().catch(() => undefined);
      plain();
      return;
    }
    bytes.total = total;
    const parts: Uint8Array[] = [];
    try {
      const reader = body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        parts.push(value);
        bytes.loaded += value.byteLength;
        bytesAt = now();
      }
    } catch {
      plain();
      return;
    }
    const blobUrl = toUrl(new Blob(parts as BlobPart[], { type: res.headers.get("content-type") ?? "image/png" }));
    const stop = new AbortController();
    const release = () => {
      stop.abort();
      inflight.delete(img);
      revoke(blobUrl);
    };
    img.addEventListener("load", release, { signal: stop.signal });
    img.addEventListener("error", release, { signal: stop.signal });
    img.src = blobUrl;
  })();
}
