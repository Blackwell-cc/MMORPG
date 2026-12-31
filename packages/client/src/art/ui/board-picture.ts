// (G9.80 ต่อ · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) กรอบกระดาน quest-board.png (1.1 MB) รอเหมือนภาพแผนที่ทั้งแมพ
//
// กรอบนี้ใช้กับหน้าต่างกระดานภารกิจ AUTO คลัง ร้าน กระเป๋า สกิล และหน้าต่าง HUD (CSS border-image)
// เดิมกระเป๋าและร้านโหลดล่วงหน้าตั้งแต่สร้างฉาก: วัดที่ 1.6 Mbps เริ่มที่ 41.7 วินาที จบ 69.2 วินาที แย่งเน็ตของในจอที่จอแรกรอ
// ตอนนี้: รอจนจอโหลดเปิดแล้วไฟล์ภาพรอบจอมาครบ หรือ 10 วินาทีหลังจอเปิด (FieldScene เรียก holdBoardPicture พร้อมภาพแผนที่)
// เปิดหน้าต่างที่ใช้กรอบนี้ก่อนนั้น: เริ่มโหลดทันที และระหว่างรอ กรอบวาดจากภาพแทนที่สร้างด้วยโค้ด (ขนาดและผังเดียวกับภาพจริง
// สีจากภาพจริง) ไม่ใช่ตัวหนังสือลอยไม่มีกรอบ · ภาพจริงถอดรหัสเสร็จ = เปลี่ยนเป็นภาพจริงทันที
import { QUEST_UI, questArt } from "./v71-art.ts";

/** ไฟล์กรอบกระดาน (= `${QUEST_ART}quest-board.png` ที่ v86-art และหน้าต่างต่าง ๆ ใช้) */
export const BOARD_URL = questArt(QUEST_UI.board);
/** คลาสบน <html> ระหว่างที่ภาพจริงยังไม่พร้อม */
export const BOARD_WAIT_CLASS = "qb-wait";
/** ชื่อ animation 1 ms ที่กรอบสำรองเล่น: กรอบแสดงบนจอครั้งแรก = animationstart = เริ่มโหลดภาพจริง */
export const BOARD_NEED_ANIMATION = "qb-need";
const STYLE_ID = "qb-wait-style";

/**
 * กล่องที่วาดกรอบนี้ (ทุกที่ที่ตั้ง border-image เป็น quest-board.png) · เทสต์ตรวจว่า CSS ของแต่ละหน้าต่างยังใช้ชื่อเหล่านี้
 * ::before = กรอบอยู่ที่ชิ้นหลังของกล่อง · [data-smooth="1"] = panel-surface วาดผิวจากภาพจริงแล้ว (มีภาพแล้ว ไม่ต้องใช้สำรอง)
 */
export const BOARD_FRAMES = [".d2-panel", ".v88-pop", ".v88-discard-card", ".au-sheet", ".tboard-frame"] as const;
/** กล่องที่ตั้ง border-image บนตัวเอง (คลัง หน้าต่างเปลี่ยนอาชีพ) */
export const BOARD_OWN_FRAMES = [".sta-panel", ".ccw-panel"] as const;

/**
 * (G15.47) สีกระดาษกลางกรอบ: ค่าเฉลี่ยจากภาพจริงตามเส้นตัด 9 ชิ้นซ้ายขวา (x 88–104 และ 1016–1032 ช่วง y 120…524) ·
 * ตำแหน่งเป็นสัดส่วนของช่วงกลางที่ยืด (ช่วงกลางยืดตรง ๆ: สีตามแนวรอยต่อด้านข้างไล่แบบนี้ทั้งหน้าต่าง)
 * (G18.120) ไม่เกิน 8 จุดสี: เกินนี้ Chrome ใช้ shader ไล่สีคนละตัว (LinearGradientBuffer) ที่ไม่มีใครในหน้าใช้ สร้างครั้งแรก
 *   ค้าง 0.2–0.6 วินาที ตอนเปิดหน้าต่างที่มีกรอบนี้ · ตัดจุด 32% และ 69% ออก สีต่างจาก 10 จุดเดิมไม่เกิน 0.64 จาก 255
 */
export const BOARD_PAPER = "linear-gradient(#fae6be,#fdebc6 7%,#feeecc 20%,#fef1d3 45%,#fdf0d1 57%,#f9e9c3 82%,#f6e3b9 94%,#f3dfb1)";
/** (G15.47) พื้นกระดาษยื่นเลยรอยต่อเข้าไปใต้ขอบกรอบข้างละกี่ px · ภาพกรอบทึบทั้งภาพ ส่วนที่ยื่นจึงไม่โผล่ */
export const BOARD_SEAM_OVERLAP = 4;
/**
 * (G15.47 รอบ 2 · ภาพ 1920×1080 25 ธ.ค.) กระดาษในภาพ quest-board.png 1120×640 (วัดจากภาพ: x 31–1088 y 117–540) ·
 * ตัด 9 ชิ้นที่ 120 96 116 · กระดาษยื่นเข้าช่วงมุมของ 9 ชิ้นด้วย (ซ้ายขวา 65 px ล่าง 17 px ของภาพ): รอยต่อมุม–ขอบก็ผ่านกระดาษ
 * พื้นจึงต้องปูถึงขอบกระดาษ ไม่ใช่แค่ช่วงกลาง (รอบแรกเหลือเส้นสั้น ๆ ตรงมุมล่าง) · ไม่เลยขอบกระดาษ: รอยต่อบนขอบทองและแถบเข้มยังเห็นฉากเหมือนเดิม
 */
export const BOARD_PAPER_SOURCE = { height: 640, slice: { top: 120, side: 96, bottom: 116 }, left: 31, top: 117, bottom: 541 } as const;
/** (G15.47) สีกระดาษช่วงมุมล่าง (y 524–540 ของภาพ · ทุกจุดตามแนวนอนสีเดียวกัน) */
export const BOARD_PAPER_BOTTOM = "linear-gradient(#f3dfb1,#f1dbab)";

/**
 * (G15.47) พื้นใต้รอยต่อของกรอบนี้ที่วาดด้วย border-image ตรง ๆ (คลัง เลือกอาชีพ AUTO กระดานภารกิจ/หน้าต่าง HUD):
 * Chromium วาด 9 ชิ้นแยกกัน ที่สเกล HUD เป็นทศนิยม ขอบชิ้นตกกลางจุด ทั้งสองชิ้นลบขอบ (โปร่งครึ่งหนึ่ง) แล้วฉากเกม
 * ข้างหลังโผล่เป็นเส้นเข้มกว่ากระดาษ ~7% (วัดจากภาพหน้าคลัง 1920×1080) · วางกระดาษสีเดียวกันไว้ใต้กรอบ
 * ปูถึงขอบกระดาษซ้ายขวา (รวมช่วงมุม) บน–ล่างเลยรอยต่อ BOARD_SEAM_OVERLAP + แถบกระดาษช่วงมุมล่าง (สองชั้น):
 * จุดที่รอยต่อโปร่งเห็นกระดาษแทนฉาก (ไม่ต้องวาดผิวลงแคนวาสแบบ panel-surface
 * ที่กระเป๋า/ร้านใช้ จึงไม่เพิ่มเวลาเปิดครั้งแรก)
 * edge = ความกว้างขอบที่แสดงจริง (border-image-width / border-width) · คืนค่าของ background (origin/clip = border-box)
 */
export function boardPaperBacking(edge: { top: number; side: number; bottom: number }): string {
  const k = BOARD_SEAM_OVERLAP, p = BOARD_PAPER_SOURCE;
  const r = (v: number) => Math.round(v * 100) / 100;
  // ขอบกระดาษในภาพ → จุดบนจอ: ช่วงมุม/ขอบของ 9 ชิ้นย่อตามความกว้างขอบที่แสดง (คนละอัตราแต่ละแกน)
  const x = r((p.left * edge.side) / p.slice.side);
  const top = r(Math.max(edge.top - k, (p.top * edge.top) / p.slice.top));
  const low = r(((p.height - p.bottom) * edge.bottom) / p.slice.bottom);
  const wide = `calc(100% - ${r(2 * x)}px)`;
  const centre = `${BOARD_PAPER} ${x}px ${top}px/${wide} calc(100% - ${r(top + edge.bottom - k)}px) no-repeat border-box`;
  const bottom = `${BOARD_PAPER_BOTTOM} left ${x}px bottom ${low}px/${wide} ${r(edge.bottom - low)}px no-repeat border-box`;
  return `${centre},${bottom}`;
}

/**
 * กรอบสำรองขนาด 1120 × 640 เท่าภาพจริง: ขอบทอง แถบเขียวบนล่าง กลางสีครีม (ตัดขอบ 120 96 116 96 แบบเดียวกันได้ผังเดิม)
 * สีจากภาพจริง: ขอบ #d4a254 เขียว #2b5446 → #0f2826 ครีม #fef1d4 → #f3ddaf เส้นคั่น #201913 ขอบในครีม #c49047
 */
export function boardStandIn(): string {
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' width='1120' height='640' viewBox='0 0 1120 640'>" +
    "<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#2b5446'/><stop offset='1' stop-color='#0f2826'/></linearGradient>" +
    "<linearGradient id='c' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fef1d4'/><stop offset='1' stop-color='#f3ddaf'/></linearGradient></defs>" +
    "<rect width='1120' height='640' rx='16' fill='#241a12'/>" +
    "<rect x='3' y='3' width='1114' height='634' rx='14' fill='#d4a254'/>" +
    "<rect x='12' y='12' width='1096' height='616' rx='9' fill='url(#g)'/>" +
    "<rect x='27' y='112' width='1066' height='434' rx='10' fill='#201913'/>" +
    "<rect x='30' y='115' width='1060' height='428' rx='8' fill='url(#c)' stroke='#c49047' stroke-width='2'/>" +
    "</svg>";
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** CSS ระหว่างรอ: กรอบสำรองแทนภาพจริง (ค่าตัดขอบและความกว้างเดิมของแต่ละหน้าต่าง) + animation ที่บอกว่ากรอบขึ้นจอแล้ว */
export function boardWaitCss(): string {
  const before = BOARD_FRAMES.map((s) => `html.${BOARD_WAIT_CLASS} ${s}:not([data-smooth="1"])::before`);
  const own = BOARD_OWN_FRAMES.map((s) => `html.${BOARD_WAIT_CLASS} ${s}`);
  return (
    `@keyframes ${BOARD_NEED_ANIMATION}{from{opacity:1}to{opacity:1}}` +
    `${[...before, ...own].join(",")}{border-image-source:${boardStandIn()}!important;animation:${BOARD_NEED_ANIMATION} 1ms}`
  );
}

let image: HTMLImageElement | undefined;
let ready = false;
// (G9.80 ต่อ 2) ภาพอื่นที่รอกติกาเดียวกัน (แผ่นหมวก headwear.png): ปล่อยพร้อมกรอบนี้
let free = false;
const waiting: (() => unknown)[] = [];
// (G9.100 แชมป์ ทีม E · หัวหน้าสั่ง 25 ธ.ค. 2026) ของที่ไม่มีใครบนจอใช้ระหว่างจอโหลด (แผ่นหมวก 1.5 MB เมื่อไม่มีใครในแมพสวมหมวกฝึก): จอโหลดไม่รอ
// วัดที่ 5 Mbit (route5 ของ G): แผ่นหมวกเริ่มที่วินาทีที่ 58 ในคิวที่จอโหลดนับ · จอปิดที่ 89.8 วินาที
// ตอนนี้เริ่มเมื่อจอโหลดปิดและภาพที่ปล่อยแล้วไหลได้ · จอเปลี่ยนแมพขึ้น = งานที่ยังไม่จบกลับมารอที่นี่ (ไม่นับในจอเหมือนกัน)
const later: (() => unknown)[] = [];
/** จอโหลด (จอแรกหรือจอเปลี่ยนแมพ) ขึ้นอยู่ (FieldScene setCoverUp) · เปิดเกม = ขึ้น */
let coverUp = true;

/**
 * (G9.100) เริ่ม start หลังจอโหลดปิด ไม่นับใน pictureItems · จอปิดแล้วและปล่อยแล้ว = เข้าคิวทันที
 * ใช้กับภาพที่ไม่มีใครบนจอใช้ · ใครต้องใช้ภาพนั้นก่อน (คนสวมหมวก) เรียกเริ่มเองเหมือน whenPicturesFree
 */
export function afterCover(start: () => unknown): void {
  if (!coverUp && free) queueJob({ run: start, late: true });
  else later.push(start);
}

/** (G9.100) FieldScene ทุกเฟรม: จอโหลดขึ้นอยู่ · ปิด = ของที่รอหลังจอโหลดเข้าคิว (ต่อจากภาพที่ปล่อยไปแล้ว) */
export function setCoverUp(on: boolean): void {
  coverUp = on;
  flushLater();
}

function flushLater(): void {
  if (coverUp || !free || later.length === 0) return;
  for (const start of later.splice(0)) line.push({ run: start, late: true });
  pumpLine();
}

/** (G9.100) งานที่รอหลังจอโหลด (ไว้ตรวจ) */
export function afterCoverJobs(): number {
  return later.length + line.filter((j) => j.late).length;
}

/**
 * (G9.80 ต่อ 2 · หัวหน้าสั่ง) เริ่ม start เมื่อภาพในจอแรกและรอบจอครบ (FieldScene ปล่อย holdBoardPicture) หรือทันทีถ้าปล่อยแล้ว
 * ใช้กับภาพที่ตัวเราบนจอแรกไม่ใช้ · ใครในจอใช้ภาพนั้นก่อน = ผู้ใช้เรียกเริ่มเอง (ไม่ต้องรอ)
 */
export function whenPicturesFree(start: () => unknown): void {
  if (free) queueJob({ run: start });
  else waiting.push(start);
}

// (G9.80 ต่อ 2 · หัวหน้าสั่ง 23 ธ.ค.) ภาพของหน้าต่างที่ยังปิดซึ่งเดิมโหลดตอนสร้างฉาก (ไอคอนสกิล/ปุ่ม v109 ช่องว่าง v97 รูปคนขาย
// ปุ่มกระดาน): วัดที่ 1.6 Mbps ~1.1 MB ขอพร้อมกันที่ 34–39 วินาที ต่อคิวยาวถึง 68 วินาที แย่งภาพในจอแรก
// ตอนนี้รอกติกาเดียวกับกรอบนี้ · หน้าต่างเปิด (needWindowPictures หรือกรอบขึ้นจอ) = เริ่มทั้งหมดทันที
// ของที่ HUD บนจอแรกใช้ (เช่นไอคอนสกิลบนแถบลัด) เรียก startPicture เอง: เริ่มทันทีเหมือนเดิม
const held = new Map<HTMLImageElement, string>();

// (G9.80 ต่อ 4 · หัวหน้าสั่ง 23 ธ.ค.) จอเปลี่ยนแมพขึ้น (FieldScene กลับมารอ): ภาพที่ปล่อยไปแล้วแต่ยังโหลดไม่เสร็จกลับไปรอ
// วัดที่ 1.6 Mbps (HTTP/2): เดินเข้าทุ่งหลังเมืองเปิด 4.6 วินาที ภาพที่รอทั้งชุด (กรอบกระดาน แผ่นหมวก ภาพแผนที่ ชุด V97 ไอคอนหน้าต่าง
// ราว 5.9 MB) ยังโหลดอยู่ใต้จอเปลี่ยนแมพ: ห้องทุ่งตอบช้าจนหมดเวลา 12 วินาทีครั้งแรก และไฟล์ทุ่งเริ่มที่ 29.6 วินาที จอเปิด 79.7 วินาที
// หยุดเฉพาะภาพที่ไม่ได้อยู่บนจอ (หน้าต่างที่ยังเปิดอยู่โหลดต่อ) · ปล่อยครั้งถัดไป (หลังจอเปิดและรอบจอครบ) เริ่มใหม่
/** ภาพที่ปล่อยแล้วและยังโหลดไม่เสร็จ (โหลดเสร็จหรือพลาด = ออกจากรายการเอง) */
const flying = new Map<HTMLImageElement, string>();
/** ผู้ใช้ภาพที่รอกติกานี้ (แผ่นหมวก ชุด V97): หยุดของตัวเองที่ยังโหลดอยู่ตอนกลับมารอ แล้วรอ whenPicturesFree ใหม่ */
const pausers: (() => void)[] = [];
/** สถานะที่ FieldScene ตั้งล่าสุด (holdBoardPicture) · เปิดเกม = รอ */
let holding = true;

// (G9.80 ต่อ 5 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) ภาพที่ปล่อยแล้วทยอยโหลดทีละ LINE_SLOTS ไฟล์ ไม่ขอพร้อมกันทั้งหมด
// วัดที่ 1.6 Mbps (HTTP/2): ปล่อยครบ 10 วินาทีหลังเมืองเปิดระหว่างเดินไปประตู = ภาพหน้าต่าง ~95 ไฟล์ แผ่นหมวก 1.5 MB
// ภาพแมพ 1.16 MB กรอบกระดาน 1.14 MB ชุดหน้าตัวละคร ขอพร้อมกัน HTTP/2 แบ่งเน็ตเท่ากันทุกไฟล์ ของบนทาง 6 ไฟล์ไม่เสร็จเลยจนถึงตั๋ว
// ไฟล์ในจอของแมพมาก่อน (setLineBusy): ระหว่างนั้นไม่เริ่มไฟล์ใหม่ · รอติดกันเกิน LINE_STARVE_MS = ได้ 1 ช่อง (เดินไม่หยุดก็ยังโหลดจนครบ)
// เปิดหน้าต่าง (needWindowPictures) = รูปบนจอของหน้าต่างเริ่มทันที คิวรอจนรูปเหล่านั้นมาครบ (G9.85)
/** ภาพที่ปล่อยแล้วโหลดพร้อมกันได้เท่านี้ */
export const LINE_SLOTS = 2;
/** ไฟล์ในจอของแมพรอติดกันนานเท่านี้ (ms): ภาพที่รอได้ 1 ช่อง */
export const LINE_STARVE_MS = 4000;
/** late = (G9.100) งานหลังจอโหลด (afterCover): กลับมารอ = ไป later ไม่ใช่ waiting */
type Job = { img?: HTMLImageElement; url?: string; run?: () => unknown; task?: true; board?: true; late?: true };
const line: Job[] = [];
let running = 0;
/** รอบของคิว: กลับมารอ (pause) = งานที่ค้างจากรอบก่อนไม่นับช่องแล้ว */
let lineGen = 0;
let lineBusy = false;
let busySince = 0;
/**
 * (G9.80 ต่อ 5 แก้ · หัวหน้าสั่ง) รูปในคิวที่อยู่บนจอแล้ว (หน้าต่างเปิดอยู่: ไอคอนกระเป๋า ร้าน สกิล) เริ่มทันทีไม่รอช่อง
 * เดิม d8d1c389: ไอคอนที่หน้าต่างสร้างหลังเปิดรอช่อง · แผ่นหมวก 1.5 MB กับภาพแมพ 1.16 MB ถือ 2 ช่องได้ 13 วินาทีที่ 1.6 Mbps
 * = กระเป๋าเปิดแล้วช่องไอคอนว่าง · รูปที่ติดหน้าต่างทีหลังตรวจทุก LINE_SCAN_MS จาก setLineBusy (ดู isConnected ก่อน ถูก)
 */
export const LINE_SCAN_MS = 250;
let lastScan = Number.NEGATIVE_INFINITY;

/** รูปนี้อยู่บนจอ: ดูกล่องแม่ (<img> ที่ยังไม่มี src อาจไม่มีกล่องของตัวเอง) · หน้าต่างที่ซ่อนอยู่ = ไม่ */
function onScreen(img: HTMLImageElement): boolean {
  if (!img.isConnected) return false;
  return shown(img.parentElement ?? img);
}

/**
 * (G9.80 ต่อ 5 แก้ 2 · หัวหน้าสั่ง) หน้าต่างเรียก needWindowPictures ก่อนแสดงได้: ตรวจอีกครั้งก่อนวาดเฟรมถัดไป (requestAnimationFrame)
 * และ setLineBusy เฟรมถัดไปตรวจโดยไม่รอรอบ 250 มิลลิวินาที
 */
let scanAsked = false;
function scanSoon(): void {
  lastScan = Number.NEGATIVE_INFINITY;
  if (scanAsked || typeof requestAnimationFrame !== "function") return;
  scanAsked = true;
  requestAnimationFrame(() => {
    scanAsked = false;
    startShown();
    checkBurst(true);
  });
}

/**
 * (G9.85 · แชมป์ ทีม G 23 ธ.ค. 2026 · หัวหน้าสั่ง) เปิดหน้าต่าง: ภาพเล็กและไอคอนไอเทมของหน้าต่างนั้นมาก่อน
 * กรอบกระดาน (1.14 MB) ฉากหลังหน้าตัวละคร (glade 700 kB) และคิวของภาพที่ปล่อยแล้วรอจนรูปบนจอของหน้าต่างมาครบ
 * หรือ WINDOW_HEAVY_MS นับจากเปิด อะไรมาก่อนก็เริ่มตอนนั้น · ระหว่างรอ กรอบสำรองกับสีพื้นแสดงแทน
 * วัดที่ 1.6 Mbps (ff6a282b): เปิดกระเป๋าที่มีของ 13 กอง ภาพเล็กของกระเป๋ามาครบ 9.7 วินาที ไอคอนไอเทม 11.1 วินาทีหลังคลิก
 * ไฟล์ที่เริ่มพร้อมกันแบ่งเน็ตกัน: กรอบกระดาน + glade + ไอคอน ~2.6 MB
 */
export const WINDOW_HEAVY_MS = 6000;
/** เวลาที่ภาพหนักของหน้าต่างเริ่มแน่นอน (performance.now) · ไม่มีหน้าต่างรอ = -Infinity */
let burstUntil = Number.NEGATIVE_INFINITY;
/** เฟรมที่ผ่านไปหลังเปิดหน้าต่างล่าสุด (เฟรมเดียวกับที่เปิด หน้าต่างยังสร้างรูปอยู่ ไม่นับว่ามาครบ) */
let burstFrames = 0;
let burstTimer: ReturnType<typeof setTimeout> | undefined;
/** กรอบกระดานเริ่มเมื่อรูปของหน้าต่างมาครบ */
let boardAfter = false;
const heavy: (() => void)[] = [];

function clock(): number {
  return typeof performance === "undefined" ? 0 : performance.now();
}

function inBurst(): boolean {
  return burstUntil !== Number.NEGATIVE_INFINITY;
}

/** (G9.85) รูปบนจอของหน้าต่างที่เพิ่งเปิดยังโหลดอยู่ (ไว้ตรวจ) */
export function windowPicturesLoading(): boolean {
  return inBurst();
}

/**
 * (G9.85) ภาพหนักของหน้าต่าง (ฉากหลังหน้าตัวละคร): เริ่มเมื่อรูปบนจอของหน้าต่างที่เพิ่งเปิดมาครบ หรือ WINDOW_HEAVY_MS หลังเปิด
 * ไม่มีหน้าต่างรอ = ทันที
 */
export function afterWindowPictures(start: () => void): void {
  if (inBurst()) heavy.push(start);
  else start();
}

function startBurst(): void {
  burstFrames = 0;
  if (inBurst()) return; // เปิดหน้าต่างอื่นระหว่างรอ: ไม่ต่อเวลา (ภาพหนักรอไม่เกิน WINDOW_HEAVY_MS จากการเปิดครั้งแรก)
  burstUntil = clock() + WINDOW_HEAVY_MS;
  // เฟรมไม่เดิน (แท็บซ่อน ฉากหยุด): ครบเวลาก็เริ่ม
  if (typeof setTimeout === "function") {
    const t = setTimeout(() => {
      burstTimer = undefined;
      endBurst();
    }, WINDOW_HEAVY_MS);
    (t as unknown as { unref?: () => void }).unref?.();
    burstTimer = t;
  }
}

/** frame = เรียกจากเฟรมใหม่ (setLineBusy หรือ requestAnimationFrame) */
function checkBurst(frame: boolean): void {
  if (!inBurst()) return;
  if (frame && burstFrames++ === 0) startShown(); // เฟรมแรกหลังเปิด: รูปที่หน้าต่างสร้างตอนเปิดอยู่บนจอแล้ว
  if (clock() < burstUntil) {
    if (burstFrames === 0) return;
    for (const img of flying.keys()) if (!img.complete && onScreen(img)) return;
  }
  endBurst();
}

function endBurst(): void {
  if (!inBurst()) return;
  burstUntil = Number.NEGATIVE_INFINITY;
  if (burstTimer !== undefined) clearTimeout(burstTimer);
  burstTimer = undefined;
  if (boardAfter) {
    boardAfter = false;
    // จอโหลดขึ้นอยู่และไม่มีหน้าต่างที่ใช้กรอบนี้บนจอ = รอปล่อย (ใส่คิวตอนปล่อย)
    if (!holding || boardShown()) startBoard();
  }
  for (const start of heavy.splice(0)) {
    try {
      start();
    } catch {
      // ผู้เรียกพลาดเอง: ไม่ให้ค้างตัวอื่น
    }
  }
  pumpLine();
}

/** รูปในคิวที่ขึ้นจอแล้วเริ่มทันที (ไม่นับช่อง) */
function startShown(): void {
  for (let i = line.length - 1; i >= 0; i--) {
    const job = line[i]!;
    if (!job.img || job.url === undefined || !onScreen(job.img)) continue;
    line.splice(i, 1);
    if (!job.img.getAttribute?.("src")) launch(job.img, job.url);
  }
}

/**
 * (G9.87 แชมป์ · เจ้าของสั่ง 24 ธ.ค. 2026) จอโหลดขึ้นอยู่และของในจอครบแล้ว: ภาพของทุกหน้าต่างโหลดใต้จอพร้อมกันเท่านี้
 * ผู้เล่นยังไม่เดิน ไม่มีภาพแมพให้แย่งเน็ต · วัดผ่านลิงก์ ไฟล์เล็กเสียเวลาไปกลับ 0.15–0.25 วินาทีต่อไฟล์ ทีละ 2 ไฟล์จึงช้า
 */
export const COVER_SLOTS = 12;
let rush = false;
export function setCoverRush(on: boolean): void {
  if (rush === on) return;
  rush = on;
  if (on) pumpLine();
}

/** (G9.87) ภาพของหน้าต่างที่จอโหลดรอ: จำนวนสูงสุดที่เคยค้าง และที่จบแล้ว (โหลดพลาด = จบ) */
let peak = 0;
export function pictureItems(): { done: number; total: number } {
  const board = image || line.some((j) => j.board) ? 0 : 1;
  const left = held.size + waiting.length + line.length + running + board;
  peak = left === 0 ? 0 : Math.max(peak, left);
  return { done: peak - left, total: peak };
}

function lineSlots(now: number): number {
  if (rush) return COVER_SLOTS;
  // (G9.85) รูปบนจอของหน้าต่างที่เพิ่งเปิดมาก่อน
  if (inBurst()) return 0;
  if (!lineBusy) return LINE_SLOTS;
  // (G9.80 ต่อ 5 แก้ 2 · หัวหน้าสั่ง) จอโหลดขึ้นอยู่ (จอแรกหรือจอเปลี่ยนแมพ แต่เปิดหน้าต่างระหว่างนั้น): ไฟล์ในจอของแมพก่อนเสมอ ไม่มีช่องกันอด
  if (holding) return 0;
  return now - busySince >= LINE_STARVE_MS ? 1 : 0;
}

function queueJob(job: Job, first = false): void {
  if (first) line.unshift(job);
  else line.push(job);
  pumpLine();
}

function pumpLine(): void {
  const now = typeof performance === "undefined" ? 0 : performance.now();
  while (line.length > 0 && running < lineSlots(now)) runJob(line.shift()!);
}

/** เริ่มงานนี้ (นับช่องจนรูปโหลดเสร็จ/พลาด หรือ promise ที่ run คืนจบ) */
function runJob(job: Job): void {
  const gen = lineGen;
  running++;
  let ended = false;
  const done = (): void => {
    if (ended) return;
    ended = true;
    if (gen !== lineGen) return;
    running--;
    pumpLine();
  };
  if (job.img && job.url !== undefined) {
    if (job.img.getAttribute?.("src")) return done();
    launch(job.img, job.url);
    if (job.img.complete || typeof job.img.addEventListener !== "function") return done();
    job.img.addEventListener("load", done, { once: true });
    job.img.addEventListener("error", done, { once: true });
    return;
  }
  if (job.board) {
    const img = startBoard();
    if (!img || img.complete || typeof img.addEventListener !== "function") return done();
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", done, { once: true });
    return;
  }
  let r: unknown;
  try {
    r = job.run?.();
  } catch {
    r = undefined;
  }
  if (r && typeof (r as Promise<unknown>).then === "function") (r as Promise<unknown>).then(done, done);
  else done();
}

/**
 * (G9.80 ต่อ 5) FieldScene ทุกเฟรม: ไฟล์ในจอของแมพยังไม่มา (MapArt.viewLoading) = ภาพที่ปล่อยแล้วรอช่อง
 * ที่เริ่มไปแล้วโหลดต่อ (ไม่ยกเลิก)
 */
export function setLineBusy(on: boolean): void {
  const now = typeof performance === "undefined" ? 0 : performance.now();
  if (on && !lineBusy) busySince = now;
  lineBusy = on;
  if (line.length > 0 && now - lastScan >= LINE_SCAN_MS) {
    lastScan = now;
    startShown();
  }
  checkBurst(true);
  pumpLine();
}

/**
 * (G9.80 ต่อ 5) งานโหลดอื่นที่ใช้คิวนี้ (ภาพแมพของ HUD): run เริ่มเมื่อได้ช่อง คืนผลของ run
 * first = ต่อหัวคิว (มินิแมปอยู่บนจอตลอด)
 */
export function inLine<T>(run: () => Promise<T>, first = false): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    queueJob({ task: true, run: () => run().then(resolve, (e: unknown) => { reject(e); }) }, first);
  });
}

/** ภาพที่ปล่อยแล้วแต่ยังรอช่อง (ไว้ตรวจ) */
export function linePictures(): number {
  return line.length;
}

function launch(img: HTMLImageElement, url: string): void {
  img.src = url;
  if (img.complete) return;
  flying.set(img, url);
  const landed = (): void => {
    if (flying.get(img) === url) flying.delete(img);
  };
  img.addEventListener?.("load", landed, { once: true });
  img.addEventListener?.("error", landed, { once: true });
}

/** อยู่บนจอ (อยู่ในหน้าเว็บและไม่ได้ซ่อนด้วย display:none ของตัวเองหรือกล่องที่ครอบ) */
function shown(el: Element): boolean {
  return el.isConnected && typeof el.getClientRects === "function" && el.getClientRects().length > 0;
}

/** หน้าต่างที่ใช้กรอบกระดานอยู่บนจอ */
function boardShown(): boolean {
  if (typeof document === "undefined" || typeof document.querySelectorAll !== "function") return false;
  for (const el of document.querySelectorAll([...BOARD_FRAMES, ...BOARD_OWN_FRAMES].join(","))) if (shown(el)) return true;
  return false;
}

/** (G9.80 ต่อ 4) ภาพที่ใช้กติกานี้: หยุดของตัวเองตอนกลับมารอ (เรียกทุกครั้งที่กลับมารอ ไม่ใช่ครั้งเดียว) */
export function onPicturesPaused(pause: () => void): void {
  pausers.push(pause);
}

/** ปล่อยภาพที่รออยู่แล้ว (ยังไม่กลับมารอ) */
export function picturesFree(): boolean {
  return free;
}

function pause(): void {
  if (!free) return;
  free = false;
  // (G9.80 ต่อ 5) งานที่ยังไม่เริ่มกลับไปรอ (กรอบกระดาน: ปล่อยครั้งหน้าใส่คิวใหม่) · งานอื่นของคิว (ภาพแมพ) อยู่ต่อ: ตัวเองยกเลิกแล้ว
  const tasks: Job[] = [];
  for (const job of line.splice(0)) {
    if (job.task) tasks.push(job);
    else if (job.late && job.run) later.push(job.run);
    else if (job.img && job.url !== undefined) held.set(job.img, job.url);
    else if (job.run) waiting.push(job.run);
  }
  line.push(...tasks);
  lineGen++;
  running = 0;
  if (image && !image.complete && !boardShown()) {
    image.onload = null;
    image.removeAttribute("src");
    image = undefined;
  }
  for (const [img, url] of flying) {
    if (img.complete) flying.delete(img);
    else if (!shown(img)) {
      flying.delete(img);
      img.removeAttribute("src");
      held.set(img, url);
    }
  }
  for (const p of pausers) p();
}

/** ภาพของหน้าต่างที่ยังปิด: ตั้ง src เมื่อภาพในจอแรกครบ (ปล่อยแล้ว = ทันที) · img = รูปในหน้าต่าง (ไม่ใส่ = รูปโหลดล่วงหน้า) */
export function windowPicture(url: string, img: HTMLImageElement = new Image()): HTMLImageElement {
  img.decoding = "async";
  if (!free) held.set(img, url);
  else if (onScreen(img)) launch(img, url); // (G9.80 ต่อ 5 แก้) หน้าต่างที่เปิดอยู่สร้างรูปนี้ = ไม่รอช่อง
  else queueJob({ img, url });
  return img;
}

/** ภาพนี้ขึ้นจอแล้ว (เช่นไอคอนสกิลบนแถบลัด): เริ่มทันทีแม้ยังรออยู่ · ไม่ได้รอ = ไม่ทำอะไร */
export function startPicture(img: HTMLImageElement): void {
  const at = line.findIndex((j) => j.img === img);
  if (at >= 0) {
    const [job] = line.splice(at, 1);
    if (!img.getAttribute("src")) launch(img, job!.url!);
    return;
  }
  const url = held.get(img);
  if (url === undefined) return;
  held.delete(img);
  if (!img.getAttribute("src")) img.src = url;
}

/** ภาพที่ยังรออยู่ (ไว้ตรวจ) */
export function heldPictures(): number {
  return held.size;
}

/** หน้าต่างเปิดแล้ว: ภาพที่รออยู่บนจอเริ่มทันที · กรอบกระดานกับคิวเริ่มเมื่อรูปบนจอของหน้าต่างมาครบ (G9.85) */
export function needWindowPictures(): void {
  install();
  // (G9.85) ก่อนปล่อย: คิวที่เพิ่งปล่อยไม่เริ่ม 2 ไฟล์แรกแย่งรูปของหน้าต่าง
  startBurst();
  release();
  if (!image) boardAfter = true;
  // (G9.80 ต่อ 5 แก้ 2 · หัวหน้าสั่ง) เริ่มทันทีเฉพาะภาพที่อยู่บนจอ (ของหน้าต่างที่เปิด) · ที่เหลืออยู่ในคิวทีละ 2
  // วัดที่ 1.6 Mbps: เปิดกระเป๋า 5 วินาทีหลังเมืองเปิด = เริ่มทุกภาพที่รอ ~177 ไฟล์พร้อมกัน ภาพเล็กของกระเป๋าเอง (3–10 kB) มาครบ 10 วินาทีหลังคลิก
  startShown();
  scanSoon();
}

/** (G9.80 ต่อ 5) ปล่อย = ทุกอย่างที่รอเข้าคิว (ภาพหน้าต่าง ของที่รออื่น แล้วกรอบกระดาน) */
function release(): void {
  if (free) return;
  free = true;
  // (G9.80 ต่อ 3) ผู้เรียกใส่ src เองไปแล้ว (เช่นรูปคนขายร้านพริมตอนเปิดร้าน) = ไม่ทับด้วยภาพที่จองไว้
  for (const [img, url] of held) if (!img.getAttribute("src")) line.push({ img, url });
  held.clear();
  for (const start of waiting.splice(0)) line.push({ run: start });
  if (!image) line.push({ board: true });
  startShown();
  pumpLine();
  flushLater();
}
let installed = false;

/** ไฟล์นี้รอ (ไม่โหลดล่วงหน้าตอนสร้างหน้าต่าง) · ใช้กรองรายการโหลดล่วงหน้าของกระเป๋าและร้าน */
export function laterPicture(url: string): boolean {
  return url === BOARD_URL;
}

/** ภาพจริงถอดรหัสแล้ว (กรอบสำรองเลิกใช้) */
export function boardPictureReady(): boolean {
  return ready;
}

/** เริ่มโหลดภาพจริงแล้ว */
export function boardPictureStarted(): boolean {
  return image !== undefined;
}

/**
 * (FieldScene ทุกเฟรม) on = ยังรอ · ปล่อยแล้วเริ่มโหลด
 * (G9.80 ต่อ 4) ปล่อยแล้วกลับมารอ (จอเปลี่ยนแมพขึ้น) = ภาพที่ยังโหลดไม่เสร็จและไม่ได้อยู่บนจอหยุด รอปล่อยครั้งถัดไป
 * หน้าต่างเปิดระหว่างจอแรก (needWindowPictures) ไม่นับเป็นการกลับมารอ: FieldScene ยังรออยู่ตลอด
 */
export function holdBoardPicture(on: boolean): void {
  install();
  if (on && !holding) pause();
  holding = on;
  if (!on) release();
}

/** หน้าต่างที่ใช้กรอบนี้ขึ้นจอแล้ว: เริ่มโหลดทันทีแม้ยังรออยู่ · (G9.80 ต่อ 2) พร้อมภาพหน้าต่างที่รออยู่ */
export function needBoardPicture(): void {
  needWindowPictures();
}

/** เริ่มโหลดกรอบจริง (ครั้งเดียว) · คืนรูปที่เพิ่งเริ่ม (เริ่มไปแล้ว/ไม่มี Image = undefined) */
function startBoard(): HTMLImageElement | undefined {
  if (image || typeof Image === "undefined") return undefined;
  const img = new Image();
  image = img;
  img.decoding = "async";
  img.onload = () => {
    if (image !== img) return;
    // ถอดรหัสก่อนสลับ: CSS ได้ภาพที่พร้อมวาด ไม่กะพริบเป็นกรอบว่างหนึ่งเฟรม
    void Promise.resolve(img.decode?.())
      .catch(() => undefined)
      .then(() => {
        ready = true;
        if (typeof document !== "undefined") document.documentElement.classList.remove(BOARD_WAIT_CLASS);
      });
  };
  // โหลดพลาด: คงกรอบสำรองไว้ (ดีกว่ากรอบหาย) · หน้าเว็บโหลดใหม่ค่อยลองอีกครั้ง
  img.src = BOARD_URL;
  return img;
}

function install(): void {
  if (installed || typeof document === "undefined") return;
  installed = true;
  if (ready) return;
  document.documentElement.classList.add(BOARD_WAIT_CLASS);
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = boardWaitCss();
  document.head.append(style);
  // animationstart ของชิ้นหลัง (::before) ส่งขึ้นมาถึง document: หน้าต่างไหนก็ได้ที่ใช้กรอบนี้ขึ้นจอ = ต้องใช้แล้ว
  document.addEventListener(
    "animationstart",
    (e) => {
      if ((e as AnimationEvent).animationName === BOARD_NEED_ANIMATION) needBoardPicture();
    },
    true,
  );
}
