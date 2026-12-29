// กล้อง V80 ที่เจ้าของอนุมัติ (13 ธ.ค. 2026 · Codex coord/visual-handoff-v80.md บนสาขา codex/visual-team-v71)
// - 100% = สเกลกล้อง 0.805 เป็นค่าเริ่มต้นและมุมกว้างสุด ทั้งทุ่งใบอ่อนและหมู่บ้าน
// - ล้อขึ้นซูมเข้า ล้อลงซูมออก 100–150% ทีละ 5% ต่อจังหวะล้อ ปรับค่าเป้าหมายให้อยู่ในช่วงก่อนเลื่อนกล้อง
// - เลื่อนนุ่ม 160 ms (ลดการเคลื่อนไหว = เปลี่ยนทันที) ป้ายระดับซูมขึ้น 1.6 วินาที (ค่าจาก V79 ที่ V80 คงไว้)
// สูตรล้อเมาส์และการเลื่อนนุ่มพอร์ตจาก previews/guide-v77/view.mjs ของ Codex ตรงตัว
// ไฟล์นี้ไม่มี Phaser หรือ DOM (เทสต์ด้วย node ได้) · ตัวผูกกับฉากอยู่ที่ scenes/camera-zoom.ts · ลูกทีม ก รอบ 9

export const CAMERA_ZOOM = {
  /** สเกลกล้องที่ 100% (1 หน่วยโลก = 0.805 พิกเซล CSS) */
  baseScale: 0.805,
  minPercent: 100,
  maxPercent: 150,
  stepPercent: 5,
  /** เวลาเลื่อนกล้องนุ่มไปยังระดับใหม่ (ms) */
  easeMs: 160,
  /** ป้ายระดับซูมค้างบนจอ (ms) */
  hintMs: 1600,
} as const;

/** สเกลกล้องของ Phaser (cam.zoom) ที่ระดับซูมนี้ (%) · คูณระดับ/100 ครั้งเดียว */
export function cameraScale(percent: number): number {
  return (CAMERA_ZOOM.baseScale * percent) / 100;
}

/**
 * (G2.28 เจ้าของสั่ง 30 ธ.ค. 2026) มือถือ: 100% = มุมกว้างที่เห็นมอนในระยะยิงของธนูและเวท (500) ทั้งซ้ายและขวา
 * จอตั้งวัดจากความกว้าง จอนอนวัดจากความสูง · บีบนิ้วซูมเข้าได้ถึงประมาณขนาดเดิมก่อนวันนี้ · จูนที่นี่ที่เดียว คอมพิวเตอร์ไม่ใช้
 */
export const PHONE_VIEW = { width: 1040, height: 900, minScale: 0.36, maxPercent: 220, stepPercent: 10, decodePercents: [100, 150, 220] } as const;

/** (G2.28) สเกลกล้องที่ 100% ของจอมือถือขนาดนี้ (px CSS) · จอสัมผัสใหญ่ไม่เกินสเกลของคอมพิวเตอร์ */
export function phoneBaseScale(width: number, height: number): number {
  return Math.max(PHONE_VIEW.minScale, Math.min(CAMERA_ZOOM.baseScale, width / PHONE_VIEW.width, height / PHONE_VIEW.height));
}

export function clampPercent(percent: number): number {
  return Math.max(CAMERA_ZOOM.minPercent, Math.min(CAMERA_ZOOM.maxPercent, percent));
}

/**
 * (G2.25 เจ้าของสั่ง 29 ธ.ค. 2026) มือถือ: เท้าตัวละครอยู่ต่ำกว่ากลางจอเท่านี้ของครึ่งจอล่าง · 0 = กลางจอ 1 = ขอบล่าง
 * แนวตั้ง 0.4 = เท้าอยู่ที่ 70% ของความสูงจอ · แนวนอน 0.25 = 62.5% · จูนที่นี่ที่เดียว คอมพิวเตอร์อยู่กลางจอเหมือนเดิม
 */
export const HERO_DROP = { portrait: 0.4, landscape: 0.25 } as const;

/** (G2.25) มือถือ: กลางกล้องอยู่เหนือเท้าตัวละครกี่หน่วยโลก · จอกว้าง width สูง height (px CSS) ที่สเกลกล้อง scale */
export function heroLift(width: number, height: number, scale: number): number {
  const drop = height > width ? HERO_DROP.portrait : HERO_DROP.landscape;
  return (drop * height) / 2 / scale;
}

/** (G2.28) ป้ายชื่อและหลอดเหนือหัวคนเมื่อซูมออกกว่าคอมพิวเตอร์: ย่อลงถึง 80% ไม่ให้ใหญ่กว่าตัว · ที่ 0.805 ขึ้นไป = 1 */
export const plateShrink = (scale: number): number => Math.max(0.8, Math.min(1, 0.6 + scale / 2));

/** (G2.28) มุมกว้างของมือถือ: ป้ายคนในเมืองเหลือชื่อ ("มีนา · เจ้าหน้าที่กิลด์" → "มีนา") ไม่ทับกัน · เข้าใกล้หรือซูมเข้าได้ชื่อเต็ม */
const FULL_TAG_SCALE = 0.6;
export const townTagText = (label: string, scale: number, near: boolean): string => (scale >= FULL_TAG_SCALE || near ? label : label.split(" · ")[0]!);

/** สเกลกล้องสูงสุด (150%) */
export const MAX_CAMERA_SCALE = cameraScale(CAMERA_ZOOM.maxPercent);

/**
 * ระดับที่ใช้ถอดรหัสภาพพื้นและของประกอบ: ปัดขึ้นเป็น 100 / 125 / 150%
 * ซูมเข้าทีละ 5% จึงถอดภาพใหม่อย่างมาก 2 ครั้งต่อชิ้น ไม่ถอดใหม่ทุกจังหวะล้อ (ภาพคมที่ 150% โดยไม่จองหน่วยความจำ 150% ตลอด)
 */
const DECODE_PERCENTS = [100, 125, 150] as const;
export function decodePercent(percent: number): number {
  const p = clampPercent(percent);
  return DECODE_PERCENTS.find((d) => p <= d + 1e-9) ?? CAMERA_ZOOM.maxPercent;
}

/**
 * คีย์ใน scene.registry: สเกลที่ใช้ถอดรหัสภาพแมพ = cameraScale(decodePercent(ระดับปลายทาง)) ไม่รวมความละเอียดจอ
 * ตัววาดโลก (art/world/world.ts) อ่านค่านี้ตอนโหลดภาพ ไม่ใช้ cam.zoom ระหว่างเลื่อนนุ่ม (จะถอดภาพซ้ำทุกเฟรม)
 */
export const DECODE_SCALE_KEY = "upclass.camera.decodeScale";

/** ช่วงซูมของเครื่องนี้ · base = สเกลกล้องที่ 100% · decodeBase = ฐานของความละเอียดภาพแมพ (มือถือใช้ค่ามากสุดของจอตั้งและจอนอน หมุนจอจึงไม่ถอดภาพใหม่) */
export interface ZoomRange {
  readonly base: number;
  readonly decodeBase: number;
  readonly maxPercent: number;
  readonly stepPercent: number;
  readonly decodePercents: readonly number[];
}

/** คอมพิวเตอร์: ค่า V80 ที่เจ้าของรับ */
export const DESK_ZOOM: ZoomRange = {
  base: CAMERA_ZOOM.baseScale,
  decodeBase: CAMERA_ZOOM.baseScale,
  maxPercent: CAMERA_ZOOM.maxPercent,
  stepPercent: CAMERA_ZOOM.stepPercent,
  decodePercents: DECODE_PERCENTS,
};

/** (G2.28) มือถือจอขนาดนี้ (px CSS) */
export function phoneZoom(width: number, height: number): ZoomRange {
  return {
    base: phoneBaseScale(width, height),
    decodeBase: Math.max(phoneBaseScale(width, height), phoneBaseScale(height, width)),
    maxPercent: PHONE_VIEW.maxPercent,
    stepPercent: PHONE_VIEW.stepPercent,
    decodePercents: PHONE_VIEW.decodePercents,
  };
}

/** ระดับซูมปัจจุบัน + การเลื่อนนุ่ม (ease-out ลูกบาศก์ เหมือน view.mjs) */
export class ZoomLevel {
  constructor(private range: ZoomRange = DESK_ZOOM) {
    this.current = this.from = this.target = this.scaleAt(this.percent);
  }

  /** ระดับที่เลือก (%) หลังปรับเข้าช่วงแล้ว */
  percent: number = CAMERA_ZOOM.minPercent;
  /** สเกลที่ใช้วาดตอนนี้ (ระหว่างเลื่อนนุ่มอยู่ระหว่าง from กับ target) */
  current: number;
  private from: number;
  private target: number;
  private elapsed = 0;

  /** สเกลปลายทาง (ใช้เลือกความละเอียดภาพ ไม่ใช้ค่าระหว่างเลื่อน) */
  get targetScale(): number {
    return this.target;
  }

  private scaleAt(percent: number): number {
    return (this.range.base * percent) / 100;
  }

  /** สเกลที่ใช้ถอดรหัสภาพแมพ: ระดับปลายทางปัดขึ้นเป็นขั้น (ดู decodePercent) */
  get decodeScale(): number {
    const step = this.range.decodePercents.find((d) => this.percent <= d + 1e-9) ?? this.range.maxPercent;
    return (this.range.decodeBase * step) / 100;
  }

  /** (G2.28) จอเปลี่ยนขนาดหรือหมุน: ระดับ (%) เท่าเดิม สเกลเปลี่ยนตามจอใหม่ทันที · คืน true เมื่อสเกลเปลี่ยน */
  fit(range: ZoomRange): boolean {
    if (range.base === this.range.base && range.decodeBase === this.range.decodeBase) return false;
    this.range = range;
    this.current = this.from = this.target = this.scaleAt(this.percent);
    return true;
  }

  /** ตั้งระดับใหม่ (ปรับเข้าช่วงก่อน) แล้วเริ่มเลื่อนจากสเกลปัจจุบัน · คืนระดับหลังปรับ */
  set(percent: number): number {
    this.percent = Math.max(CAMERA_ZOOM.minPercent, Math.min(this.range.maxPercent, percent));
    this.from = this.current;
    this.target = this.scaleAt(this.percent);
    this.elapsed = 0;
    return this.percent;
  }

  /** ซูมตามจำนวนจังหวะล้อ (+ = เข้า) */
  stepBy(notches: number): number {
    return this.set(this.percent + notches * this.range.stepPercent);
  }

  /** กลับ 100% · instant = ไม่เลื่อนนุ่ม */
  reset(instant = false): number {
    const p = this.set(CAMERA_ZOOM.minPercent);
    if (instant) this.current = this.target;
    return p;
  }

  /** เดินเวลา dt (ms) · calm = ลดการเคลื่อนไหว (เปลี่ยนทันที) · คืน true เมื่อสเกลเปลี่ยน */
  advance(dtMs: number, calm: boolean): boolean {
    if (this.current === this.target) return false;
    this.elapsed += Math.max(0, dtMs);
    const t = calm ? 1 : Math.min(1, this.elapsed / CAMERA_ZOOM.easeMs);
    this.current = t === 1 ? this.target : this.target + (this.from - this.target) * (1 - t) ** 3;
    return true;
  }
}

/** ข้อมูลล้อเมาส์ที่ใช้ (ฟิลด์เดียวกับ WheelEvent) */
export interface WheelLike {
  deltaX: number;
  deltaY: number;
  deltaMode: number;
  timeStamp: number;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
}

/** ล้อที่เกมไม่รับ: กดปุ่มร่วม (Ctrl+ล้อ = ซูมเบราว์เซอร์) เลื่อนแนวนอน หรือไม่มีแกนตั้ง */
export function wheelIgnored(e: WheelLike): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return true;
  return !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY);
}

/**
 * แปลงล้อเป็นจังหวะซูม (+ = ซูมเข้า) ตาม view.mjs: ล้อ 1 คลิกส่ง 100 พิกเซลหรือ 3 บรรทัด
 * ทัชแพดส่งค่าละเอียด สะสมทีละ 64 · หยุดเกิน 220 ms หรือเปลี่ยนทิศ = เริ่มนับใหม่
 */
export class WheelSteps {
  private remainder = 0;
  private lastWheel = Number.NEGATIVE_INFINITY;

  notches(e: WheelLike): number {
    const delta = e.deltaMode === 1 ? 32 * e.deltaY : e.deltaMode === 2 ? 100 * e.deltaY : e.deltaY;
    if (e.timeStamp - this.lastWheel > 220 || delta * this.remainder < 0) this.remainder = 0;
    this.lastWheel = e.timeStamp;
    let steps: number;
    if (Math.abs(delta) >= 32) {
      steps = Math.sign(delta) * Math.max(1, Math.round(Math.abs(delta) / 100));
      this.remainder = 0;
    } else {
      this.remainder += delta;
      steps = Math.trunc(this.remainder / 64);
      this.remainder -= steps * 64;
    }
    // ล้อลง (deltaY บวก) = ซูมออก
    return steps === 0 ? 0 : -steps;
  }

  reset(): void {
    this.remainder = 0;
  }
}
