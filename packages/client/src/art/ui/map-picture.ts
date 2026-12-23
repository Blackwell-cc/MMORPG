// ภาพแผนที่ทั้งแมพ v71 (WebP 1920 × 1080) สำหรับมินิแมป · เจ้าของไฟล์: ลูกทีม ค (13 ธ.ค. 2026)
// แทน minimap.png v64/v69 (4.4 + 5.3 MB) ที่เคยโหลดผ่านตัวโหลดของ Phaser ก่อนเข้าเกม
// - ก่อนเข้าเกมโหลดแค่ไฟล์ (0.74 MB ต่อแมพ) เก็บเป็น Blob ยังไม่ถอดรหัส
// - ถอดรหัสด้วย createImageBitmap (นอกเธรดหลัก) เมื่อ HUD ต้องใช้แมพนั้นจริง เก็บไว้แค่แมพที่ใช้อยู่
//   เดิม <img> ถอดรหัสตอน drawImage ครั้งแรกบนเธรดหลัก (เฟรมสะดุดตอนเข้าแมพ) และยังส่งขึ้นการ์ดจอเป็นเท็กซ์เจอร์ Phaser ที่ไม่ได้ใช้
import { mapPicture } from "./v71-art.ts";
import { inLine } from "./board-picture.ts";
import { sharedBytes, sharedBytesStarted } from "../world/shared-bytes.ts";

const blobs = new Map<string, Promise<Blob | undefined>>();
const decoded = new Map<string, ImageBitmap | "loading" | "failed">();
/** (G9.80 ต่อ 4) ไฟล์ที่กำลังดาวน์โหลด (ยกเลิกได้ตอนกลับมารอ) */
const aborts = new Map<string, AbortController>();

function blobOf(mapId: string): Promise<Blob | undefined> {
  let p = blobs.get(mapId);
  if (!p) {
    const url = mapPicture(mapId);
    const ac = new AbortController();
    if (url) aborts.set(mapId, ac);
    p = url
      ? // (G9.80 ต่อ 5) ผ่านคิวของภาพที่ปล่อยแล้ว ต่อหัวคิว (มินิแมปอยู่บนจอตลอด) · ถือช่องจนไฟล์มาครบ (ไม่ใช่แค่หัวไฟล์)
        // (G9.86 · หัวหน้าสั่ง) ดาวน์โหลดร่วมกับภาพรองของพื้นแมพ (MapArt): ไฟล์เดียวกันขอครั้งเดียว
        // MapArt เริ่มไปแล้ว (กำลังโหลดหรือมาครบ) = ใช้ไบต์ชุดนั้นเลย ไม่เข้าคิว · ยกเลิกของเราไม่หยุดดาวน์โหลดที่ MapArt ยังรอ
        (sharedBytesStarted(url) ? sharedBytes(url, ac.signal) : inLine(() => sharedBytes(url, ac.signal), true))
          .catch(() => undefined)
          .finally(() => {
            if (aborts.get(mapId) === ac) aborts.delete(mapId);
          })
      : Promise.resolve(undefined);
    blobs.set(mapId, p);
  }
  return p;
}

/**
 * (G9.80) ภาพแผนที่รอจอโหลดเปิดก่อน: ไม่โหลดตอนเปิดเกม ไม่โหลดระหว่างจอแรกหรือจอเปลี่ยนแมพขึ้นอยู่
 * (เดิมโหลดทุกแมพที่เปิดตอนเปิดเกม เมืองและทุ่ง 2.04 MB ที่ 1.6 Mbps ราว 10 วินาที ก่อนจอแรก)
 * จอเปิดแล้ว HUD ขอภาพของแมพที่อยู่ (mapPictureBitmap) จึงเริ่มโหลด: เข้าเกมที่เมือง = town-01.webp หลังเมืองเปิด
 * FieldScene ตั้งทุกเฟรมตามจอโหลด
 */
let held = true;
/**
 * (G9.80 ต่อ 4 · หัวหน้าสั่ง) ปล่อยแล้วกลับมารอ (จอเปลี่ยนแมพขึ้น) = ยกเลิกไฟล์ที่ยังดาวน์โหลดไม่เสร็จ (ภาพแผนที่ 1.1 MB ไม่แย่งเน็ตกับแมพใหม่)
 * ขอภาพแมพนั้นอีกหลังปล่อยครั้งถัดไป = ดาวน์โหลดใหม่ · ไฟล์ที่มาครบแล้ว (กำลังถอดรหัสหรือถอดแล้ว) ไม่แตะ
 */
export function holdMapPictures(on: boolean): void {
  if (on && !held) {
    for (const [mapId, ac] of aborts) {
      ac.abort();
      blobs.delete(mapId);
      if (decoded.get(mapId) === "loading") decoded.delete(mapId);
    }
    aborts.clear();
  }
  held = on;
}
export function mapPicturesHeld(): boolean {
  return held;
}

/** มีภาพแผนที่ v71 ของแมพนี้ไหม */
export function hasMapPicture(mapId: string): boolean {
  return mapPicture(mapId) !== undefined;
}

/**
 * ภาพที่ถอดรหัสแล้วของแมพนี้ ยังไม่พร้อม = undefined (เริ่มถอดรหัสให้แล้ว ถามใหม่รอบหน้า)
 * ถอดรหัสแมพใหม่แล้วปล่อยภาพของแมพอื่น (ใช้ทีละแมพ)
 */
export function mapPictureBitmap(mapId: string): ImageBitmap | undefined {
  const have = decoded.get(mapId);
  if (have instanceof ImageBitmap) return have;
  if (have) return undefined;
  if (!hasMapPicture(mapId) || held) return undefined;
  decoded.set(mapId, "loading");
  const blob = blobOf(mapId);
  void blob
    .then((b) => (b ? createImageBitmap(b) : undefined))
    .then(
      (bitmap) => {
        // (G9.80 ต่อ 4) ยกเลิกตอนกลับมารอแล้ว (blobs ไม่ใช่ตัวนี้) = ทิ้ง ไม่นับเป็นโหลดพลาด
        if (decoded.get(mapId) !== "loading" || blobs.get(mapId) !== blob) {
          bitmap?.close();
          return;
        }
        decoded.set(mapId, bitmap ?? "failed");
        if (bitmap) {
          for (const [id, other] of decoded) {
            if (id === mapId) continue;
            if (other instanceof ImageBitmap) other.close();
            decoded.delete(id);
          }
        }
      },
      () => {
        if (blobs.get(mapId) === blob) decoded.set(mapId, "failed");
      },
    );
  return undefined;
}

/** หน่วยความจำของภาพแผนที่ที่ถอดรหัสอยู่ (MB) ไว้รายงาน */
export function mapPictureStats(): { decoded: string[]; mb: number } {
  let bytes = 0;
  const ids: string[] = [];
  for (const [id, b] of decoded) {
    if (!(b instanceof ImageBitmap)) continue;
    ids.push(id);
    bytes += b.width * b.height * 4;
  }
  return { decoded: ids, mb: Math.round((bytes / 1048576) * 10) / 10 };
}
