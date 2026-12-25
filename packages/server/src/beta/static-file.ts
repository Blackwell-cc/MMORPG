// (G9.99 แชมป์ E 25 ธ.ค. 2026 · หัวหน้าสั่ง) ดาวน์โหลดที่โดนตัดกลางทางต่อได้
// เดิม ETag แบบอ่อน (W/"ขนาด-เวลา") และไม่มี Accept-Ranges: เปลี่ยนหน้าตอนภาพโหลดไปครึ่งหนึ่ง Chrome ทิ้งส่วนที่ได้แล้วเริ่มใหม่
// ตอนนี้: ETag แบบแข็งจากเนื้อไฟล์ (sha256) · Accept-Ranges: bytes · Range ช่วงเดียว = 206 + Content-Range ·
// If-Range ต้องตรง ETag แบบแข็ง ไม่งั้นส่งทั้งไฟล์ 200 · ช่วงที่ส่งไม่ได้ = 416 · หลายช่วงในคำขอเดียว = 200 ทั้งไฟล์
//
// ทำไม ETag มาจากเนื้อไฟล์: ต่อไฟล์จากสองรุ่นปนกัน = ภาพเสีย · ขนาด+เวลาแก้ไขชนกันได้หลัง build ใหม่
// (ไฟล์ที่ขนาดเท่าเดิม เครื่องมือคัดลอกที่คงเวลาเดิม นาฬิกาเครื่อง) · sha256 ต่างทุกครั้งที่เนื้อต่าง
// คำนวณครั้งแรกที่มีคนขอไฟล์นั้น แล้วจำไว้คู่กับ (dev ino ขนาด mtime ctime) ของไฟล์: เขียนไฟล์ใหม่ทุกแบบเปลี่ยน ctime
// (ตั้งค่าเองไม่ได้ ต่างจาก mtime) จึงคำนวณใหม่เอง · อ่านเนื้อและส่งจาก fd เดียวกัน: build ที่แทนไฟล์ระหว่างส่ง (ลบแล้วสร้างใหม่)
// ไม่ปนเข้ามาในคำตอบที่กำลังส่ง
//
// การบีบอัด: เซิร์ฟเวอร์นี้ไม่บีบอัด (ไม่มี Content-Encoding) · ผ่าน Cloudflare: ภาพ/เสียงไม่อยู่ในชนิดที่ Cloudflare บีบอัด
// ETag แบบแข็งจึงผ่านไปถึงเบราว์เซอร์เหมือนเดิม · ไฟล์ตัวหนังสือ (js css html json) Cloudflare อาจบีบอัดแล้วเปลี่ยน ETag เป็นแบบอ่อน:
// เบราว์เซอร์ส่ง W/"…" กลับมาใน If-None-Match ก็ยังได้ 304 (เทียบแบบอ่อนตามมาตรฐาน) · If-Range ด้วย W/"…" = ส่งทั้งไฟล์ (ถูกต้อง)
import { createHash } from "node:crypto";
import type { Stats } from "node:fs";
import type { FileHandle } from "node:fs/promises";

/** ช่วงไบต์ที่ส่ง (รวมปลายทั้งสอง) */
export interface ByteRange {
  start: number;
  end: number;
}

/**
 * อ่านหัว Range กับไฟล์ขนาด size (RFC 9110 §14)
 * - ช่วงเดียวที่ใช้ได้ = { start, end } (ปลายเกินไฟล์ตัดเหลือถึงไบต์สุดท้าย)
 * - "unsatisfiable" = ช่วงเดียวที่เริ่มเลยท้ายไฟล์ หรือขอท้ายไฟล์ 0 ไบต์ → 416
 * - undefined = ไม่สนใจ Range แล้วส่งทั้งไฟล์ 200: ไม่มีหัว หน่วยไม่ใช่ bytes เขียนผิดรูป หรือหลายช่วงในคำขอเดียว
 */
export function parseRange(header: string | undefined, size: number): ByteRange | "unsatisfiable" | undefined {
  if (!header) return undefined;
  const m = /^\s*bytes\s*=\s*(.+)$/i.exec(header);
  if (!m) return undefined;
  const specs = m[1]!.split(",").map((s) => s.trim()).filter(Boolean);
  if (specs.length !== 1) return undefined; // หลายช่วง: ส่งทั้งไฟล์ (ไม่ทำ multipart/byteranges)
  const r = /^(\d*)-(\d*)$/.exec(specs[0]!);
  if (!r || (r[1] === "" && r[2] === "")) return undefined;
  if (r[1] === "") {
    const suffix = Number(r[2]);
    if (!Number.isSafeInteger(suffix)) return undefined;
    if (suffix === 0 || size === 0) return "unsatisfiable";
    return { start: Math.max(0, size - suffix), end: size - 1 };
  }
  const start = Number(r[1]);
  const last = r[2] === "" ? Number.MAX_SAFE_INTEGER : Number(r[2]);
  // ปลายน้อยกว่าต้น = เขียนผิดรูป (ไม่สนใจ) · ต้นเลยท้ายไฟล์ (รวมไฟล์ว่าง) = 416
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(last) || last < start) return undefined;
  if (start >= size) return "unsatisfiable";
  return { start, end: Math.min(last, size - 1) };
}

const opaque = (tag: string) => tag.replace(/^W\//, "");

/** If-None-Match: รายการ ETag หรือ * · เทียบแบบอ่อน (W/"x" ตรงกับ "x") ตาม RFC 9110 §13.1.2 */
export function noneMatch(header: string | undefined, etag: string): boolean {
  if (!header) return false;
  if (header.trim() === "*") return true;
  return header.split(",").some((t) => opaque(t.trim()) === opaque(etag));
}

/**
 * If-Range: ใช้ช่วงได้เมื่อไม่มีหัวนี้ หรือเป็น ETag แบบแข็งที่ตรงกับของตอนนี้ (เทียบแบบแข็ง §13.1.5)
 * ETag แบบอ่อน หรือวันที่ (เซิร์ฟเวอร์นี้ไม่ส่ง Last-Modified) = ไม่ตรง → ส่งทั้งไฟล์
 */
export function ifRangeAllows(header: string | undefined, etag: string): boolean {
  if (header === undefined) return true;
  const t = header.trim();
  return !t.startsWith("W/") && !etag.startsWith("W/") && t === etag;
}

/** ไฟล์เดิม (เนื้อเดิม) = กุญแจเดิม · เขียนทับ/แทนที่ไฟล์ทุกแบบเปลี่ยน ino หรือ ctime */
export function fileKey(st: Pick<Stats, "dev" | "ino" | "size" | "mtimeMs" | "ctimeMs">): string {
  return `${st.dev}:${st.ino}:${st.size}:${st.mtimeMs}:${st.ctimeMs}`;
}

/** ETag แบบแข็งจาก sha256 ของเนื้อไฟล์ (128 บิตแรก) และขนาด */
export function strongTag(sha256: Buffer, size: number): string {
  return `"${size.toString(16)}-${sha256.subarray(0, 16).toString("base64url")}"`;
}

const tags = new Map<string, { key: string; tag: Promise<string> }>();
/** จำ ETag ได้กี่ไฟล์ (หน้าเกมมีไฟล์ราวหลักพัน) · เกินแล้วลบอันเก่าสุด */
const TAG_LIMIT = 20_000;

/**
 * อ่านทีละ 256 KB: sha256 ราว 0.5 ms ต่อชิ้น ไม่ค้างรอบเกมของเซิร์ฟเวอร์ (วัด 25 ธ.ค.: ราว 2 ms ต่อ MB ·
 * หน้าเกมที่ build แล้ว 2239 ไฟล์ 427 MB · คำนวณครั้งเดียวต่อไฟล์ต่อการเปิดเซิร์ฟเวอร์ และเฉพาะไฟล์ที่มีคนขอ)
 */
async function hashHandle(fh: FileHandle, size: number): Promise<string> {
  const h = createHash("sha256");
  const buf = Buffer.allocUnsafe(Math.min(Math.max(size, 1), 1 << 18));
  for (let pos = 0; pos < size; ) {
    const { bytesRead } = await fh.read(buf, 0, Math.min(buf.length, size - pos), pos);
    if (bytesRead === 0) break;
    h.update(buf.subarray(0, bytesRead));
    pos += bytesRead;
  }
  return strongTag(h.digest(), size);
}

/** ETag ของไฟล์ที่เปิดอยู่ (fh + st จาก fh.stat()) · คำขอพร้อมกันของไฟล์เดียวกันรอผลเดียวกัน */
export function contentTag(file: string, fh: FileHandle, st: Stats): Promise<string> {
  const key = fileKey(st);
  const have = tags.get(file);
  if (have && have.key === key) return have.tag;
  const tag = hashHandle(fh, st.size);
  tags.delete(file);
  if (tags.size >= TAG_LIMIT) tags.delete(tags.keys().next().value!);
  tags.set(file, { key, tag });
  tag.catch(() => {
    if (tags.get(file)?.tag === tag) tags.delete(file);
  });
  return tag;
}

/** เทสต์เท่านั้น: ล้าง ETag ที่จำไว้ */
export function forgetTags(): void {
  tags.clear();
}
