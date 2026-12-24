// (G15.40 แชมป์ 25 ธ.ค. 2026) ป้ายมอนในฝูงไม่ทับกันจนอ่านไม่ออก
// มอนในฝูงยืนห่างกัน ~100 px แต่ป้าย "Lv. 2  สไลม์ใบไม้" กว้างกว่านั้น จึงเลือกต่อตัวว่าแสดงป้ายเต็มหรือแค่ "Lv. N":
// - ตัวที่เล็งและตัวที่เมาส์ชี้ได้ป้ายเต็มเสมอ
// - ตัวอื่นเรียงจากใกล้ผู้เล่นไปไกล ได้ป้ายเต็มถ้าไม่ทับป้ายที่วางแล้ว (รวมป้ายชื่อผู้เล่น) ไม่อย่างนั้นเหลือ "Lv. N"
// - ไม่มีตัวไหนถูกซ่อน: "Lv. N" ยังมีสีตามระดับอันตราย
// - ไม่กระพริบตอนมอนเดินเล่น: ต้องมีช่องว่างก่อนขยายเป็นป้ายเต็ม ต้องทับจริงก่อนหดกลับ ตัวที่เต็มอยู่ได้แต้มต่อในการเรียง
//   หดเร็ว (ป้ายทับกันไม่นาน) แต่ขยายช้า จึงไม่สลับไปมา
// หน่วยของกรอบเป็นอะไรก็ได้ที่ตรงกันทั้งหมด (world.ts ใช้หน่วยเดโมบนแคนวาส)

export type LabelMode = "full" | "short";
/** มุมซ้ายบน กว้าง สูง */
export type LabelBox = { x: number; y: number; w: number; h: number };
export type LabelCandidate = {
  id: string;
  /** กลางป้าย */
  x: number;
  y: number;
  /** ความกว้างป้ายเต็ม (ไอคอนธาตุ + เลเวล + ชื่อ) และป้ายสั้น ("Lv. N") */
  full: number;
  short: number;
  h: number;
  /** น้อย = ได้ที่ก่อน (ระยะจากผู้เล่น) */
  rank: number;
  /** ตัวที่เล็งหรือเมาส์ชี้ */
  pinned?: boolean;
};
export type LabelLayoutOptions = {
  /** ต้องว่างเท่านี้รอบป้ายก่อนขยายเป็นป้ายเต็ม */
  gap: number;
  /** ป้ายเต็มอยู่แล้วหดเมื่อทับเกินเท่านี้ */
  keep: number;
  /** แต้มต่อในการเรียงของตัวที่เต็มอยู่ (หน่วยเดียวกับ rank) */
  keepBonus: number;
  /** ทับต่อเนื่องนานเท่านี้ (วินาที) แล้วหดเป็น "Lv. N" */
  shrinkS: number;
  /** ว่างต่อเนื่องนานเท่านี้ (วินาที) แล้วขยายเป็นป้ายเต็ม */
  growS: number;
};
/** ค่าบนจอเป็นพิกเซล CSS · world.ts แปลงเป็นหน่วยของตัวเอง */
// (ลองในทุ่งใบอ่อน 25 ธ.ค. ฝูง 26 ตัว 20 วิ) รอสลับเท่ากัน 0.35 วิ: สลับซ้ำเร็วสุด 684 ms · 0.5 วิ: ไม่กระพริบแต่ป้ายเต็มทับกันนานถึงครึ่งวินาที
// จึงหดเร็ว 0.15 วิ ขยายช้า 0.6 วิ และต้องว่าง 8 px ก่อนขยาย
export const LABEL_LAYOUT = { gapPx: 8, keepPx: 3, keepBonusPx: 40, shrinkS: 0.15, growS: 0.6 } as const;

/** a ทับ b · pad บวก = ต้องห่างเพิ่ม · pad ลบ = ต้องทับลึกกว่านั้นทั้งสองแกน */
export function boxesHit(a: LabelBox, b: LabelBox, pad: number): boolean {
  return a.x - pad < b.x + b.w && b.x < a.x + a.w + pad && a.y - pad < b.y + b.h && b.y < a.y + a.h + pad;
}

type State = { mode: LabelMode; since: number };

export class MonsterLabelLayout {
  private state = new Map<string, State>();

  /** ทุกตัวในรายการได้โหมดหนึ่งเสมอ · reserved = กรอบที่มีของอยู่แล้ว (ป้ายชื่อผู้เล่น) */
  layout(cands: readonly LabelCandidate[], reserved: readonly LabelBox[], now: number, o: LabelLayoutOptions): Map<string, LabelMode> {
    const prev = this.state;
    const next = new Map<string, State>();
    const out = new Map<string, LabelMode>();
    const placed: LabelBox[] = reserved.slice();
    const score = (c: LabelCandidate): number => c.rank - (prev.get(c.id)?.mode === "full" ? o.keepBonus : 0);
    const order = cands.slice().sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned) || score(a) - score(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
    for (const c of order) {
      const full: LabelBox = { x: c.x - c.full / 2, y: c.y - c.h / 2, w: c.full, h: c.h };
      const was = prev.get(c.id);
      let st: State;
      if (c.pinned) st = { mode: "full", since: now };
      else {
        const pad = was?.mode === "full" ? -o.keep : o.gap;
        const want: LabelMode = placed.some((b) => boxesHit(full, b, pad)) ? "short" : "full";
        if (!was || want === was.mode) st = { mode: want, since: now };
        else if (now - was.since >= (want === "short" ? o.shrinkS : o.growS)) st = { mode: want, since: now };
        else st = was;
      }
      next.set(c.id, st);
      out.set(c.id, st.mode);
      placed.push(st.mode === "full" ? full : { x: c.x - c.short / 2, y: c.y - c.h / 2, w: c.short, h: c.h });
    }
    this.state = next;
    return out;
  }
}
