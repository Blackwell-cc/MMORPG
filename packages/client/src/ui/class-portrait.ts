// (G11.61 · แชมป์ 30 ธ.ค. 2026 · เจ้าของสั่ง) ภาพคนตามอาชีพ ทรง และชุดจริง ในหน้าเพื่อน โปรไฟล์ ปาร์ตี้ คำเชิญ แลกของ และประลอง
// - ข้อมูลมาจากเซิร์ฟเวอร์เท่านั้น (shared avatar.ts) · ไม่รู้ = เงาคนกลาง ๆ ไม่ใช่ภาพ Warrior
// - วาดด้วยตัววาดเดียวกับหน้าเลือกตัวละคร (character-painter.ts) โหลดเมื่อต้องใช้ครั้งแรก · วาดทีละคนตอนเครื่องว่าง
// - เก็บภาพที่วาดแล้วไว้ใช้ซ้ำ: แถวปาร์ตี้สร้างใหม่ทุกครั้งที่ HP เปลี่ยน ภาพต้องขึ้นทันทีไม่กะพริบ
import { readAvatar, type Avatar } from "@upclass/shared/avatar.ts";

/** คนที่จำภาพไว้พร้อมกัน (ภาพละราว 100 KB) */
export const PORTRAIT_KEEP = 64;
/** หัวไหล่คน ใช้เส้นและสีเดียวกับไอคอนเพิ่มเพื่อน */
const UNKNOWN = '<svg viewBox="0 0 30 34" aria-hidden="true" focusable="false"><path d="M3 32Q3 19 15 18Q27 19 27 32Z" fill="#2f6a5a" stroke="#1b443a" stroke-width="1.4"/><circle cx="15" cy="11.5" r="7.5" fill="#ffdc8e" stroke="#7b4f26" stroke-width="1.4"/></svg>';

interface Kept {
  image?: HTMLImageElement;
  waiting: Set<HTMLElement>;
}
const kept = new Map<string, Kept>();
let queue: Promise<unknown> = Promise.resolve();

const idle = () => new Promise<void>((done) => ("requestIdleCallback" in globalThis ? requestIdleCallback(() => done(), { timeout: 400 }) : setTimeout(done, 30)));

function unknown(host: HTMLElement): void {
  host.dataset.face = "unknown";
  const mark = document.createElement("span");
  mark.className = "cp-unknown";
  mark.style.cssText = "position:absolute;inset:14% 14% 0;display:grid;place-items:end center";
  mark.innerHTML = UNKNOWN;
  (mark.firstElementChild as SVGElement).style.cssText = "width:100%;height:100%";
  host.replaceChildren(mark);
}

function place(host: HTMLElement, image: HTMLImageElement): void {
  host.dataset.face = "ready";
  host.replaceChildren(image.cloneNode() as HTMLImageElement);
}

async function draw(who: Avatar): Promise<HTMLImageElement> {
  const { paintCharacter } = await import("./character-painter.ts");
  const canvas = document.createElement("canvas");
  await paintCharacter(canvas, { job: who.job, appearance: who.look, gear: who.gear });
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done));
  if (!blob) throw new Error("portrait picture unavailable");
  const image = new Image();
  image.alt = "";
  image.draggable = false;
  image.decoding = "sync";
  image.src = URL.createObjectURL(blob);
  await image.decode();
  return image;
}

function trim(): void {
  for (const [key, entry] of kept) {
    if (kept.size <= PORTRAIT_KEEP) return;
    if (!entry.image) continue;
    kept.delete(key);
    URL.revokeObjectURL(entry.image.src);
  }
}

/** ใส่ภาพของคนนี้ลงในกรอบ (กรอบต้องมีตำแหน่งของตัวเอง · ภาพเป็น <img> 388×524) · เรียกซ้ำได้ */
export function portraitInto(host: HTMLElement, avatar: string | undefined): void {
  const who = readAvatar(avatar);
  host.dataset.avatar = who ? avatar! : "";
  if (!who) return unknown(host);
  const key = avatar!;
  let entry = kept.get(key);
  if (entry?.image) {
    kept.delete(key);
    kept.set(key, entry);
    return place(host, entry.image);
  }
  host.dataset.face = "loading";
  host.replaceChildren();
  if (entry) {
    entry.waiting.add(host);
    return;
  }
  entry = { waiting: new Set([host]) };
  kept.set(key, entry);
  const mine = entry;
  queue = queue.then(async () => {
    await idle();
    // ไม่มีกรอบไหนอยู่บนจอแล้ว (ปิดหน้าต่าง รายชื่อเปลี่ยน): ไม่วาด ครั้งหน้าขอใหม่
    if (![...mine.waiting].some((h) => h.isConnected)) {
      kept.delete(key);
      return;
    }
    try {
      mine.image = await draw(who);
      for (const h of mine.waiting) if (h.dataset.avatar === key) place(h, mine.image);
      trim();
    } catch (error) {
      console.warn("[portrait]", error);
      kept.delete(key);
      for (const h of mine.waiting) if (h.dataset.avatar === key) unknown(h);
    }
    mine.waiting.clear();
  });
}
