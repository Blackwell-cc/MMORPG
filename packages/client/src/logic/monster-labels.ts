// (G15.40 แชมป์ 25 ธ.ค. 2026) ป้ายมอนในฝูงไม่ทับกันจนอ่านไม่ออก
// มอนในฝูงยืนห่างกัน ~100 px แต่ป้าย "Lv. 2  สไลม์ใบไม้" กว้างกว่านั้น จึงเลือกต่อตัวว่าแสดงป้ายเต็มหรือแค่ "Lv. N":
// - ตัวที่เล็งและตัวที่เมาส์ชี้ได้ป้ายเต็มเสมอ
// - ตัวอื่นเรียงจากใกล้ผู้เล่นไปไกล ได้ป้ายเต็มถ้าไม่ทับป้ายที่วางแล้ว (รวมป้ายชื่อผู้เล่น) ไม่อย่างนั้นเหลือ "Lv. N"
// - ไม่มีตัวไหนถูกซ่อน: "Lv. N" ยังมีสีตามระดับอันตราย
// - ไม่กระพริบตอนมอนเดินเล่น: ต้องมีช่องว่างก่อนขยายเป็นป้ายเต็ม ต้องทับจริงก่อนหดกลับ ตัวที่เต็มอยู่ได้แต้มต่อในการเรียง
//   หดเร็ว (ป้ายทับกันไม่นาน) แต่ขยายช้า จึงไม่สลับไปมา
// (G15.46 แชมป์ 25 ธ.ค. 2026 หัวหน้าสั่ง) แบบเดิมตัวที่ไกลกว่าหดเป็น "Lv. N" โดยไม่เช็กว่ายังทับป้ายเต็มของตัวที่ใกล้กว่า
// จึงพิมพ์ทับกันค้างอยู่ (ภาพฝูงแรกที่ 1920×1080) · ตอนนี้จัดสามขั้น:
//   1. เลือกตัวที่แสดงจากป้ายเล็กสุด ("Lv. N" · ตัวที่เล็ง/ชี้ = ป้ายเต็ม) · ป้ายสั้นสองป้ายยังทับกัน = ตัวที่ไกลกว่าซ่อน (หลอดเลือดยังอยู่)
//      ตัวรอบผู้เล่นย้ายลงใต้เท้าแทนการซ่อน (G15.43)
//   2. ขยายเป็นป้ายเต็มเฉพาะที่ไม่ทับป้ายใดเลย: ป้ายสั้นของเพื่อนวางข้างป้ายเต็มไม่ได้ = ตัวที่ใกล้กว่าก็หด
//   3. ป้ายที่ย้ายลงหาบรรทัดว่างตามเดิม
// (G15.66 แชมป์ 31 ธ.ค. 2026 หัวหน้าสั่ง) ป้ายตัวที่เล็ง/ชี้เคยไล่ลงใต้เท้าผู้เล่นทุกคนได้ 8 บรรทัด และลงบรรทัดล่างสุดเมื่อไม่มีที่
// บอสที่มีคนรุมจึงมีป้ายอยู่ขอบล่างจอทับแถบสกิล · ตอนนี้ลงได้ไม่เกิน AIM_REACH บรรทัดจากใต้เท้าตัวเอง ไม่มีที่ = ไม่วาด
// ตัวที่เล็งได้เลือกที่ก่อนทุกตัว · กรอบ HUD ส่งมาใน reserved (ห้ามทับเหมือนตัวผู้เล่น)
// หน่วยของกรอบเป็นอะไรก็ได้ที่ตรงกันทั้งหมด (world.ts ใช้หน่วยเดโมบนแคนวาส)

/** hidden (G15.43) = ป้ายที่ย้ายลงใต้เท้าแล้วไม่มีที่ว่างใน MOVED_LINES บรรทัด (หลอดเลือดยังแสดง) */
export type LabelMode = "full" | "short" | "hidden";
/** โหมดและกลางป้ายในแนวตั้งที่จะวาด */
export type LabelPlace = { mode: LabelMode; y: number };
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
  /**
   * (G15.43) มอนรอบตัวผู้เล่นที่ย้ายป้ายลงใต้เท้าได้: กลางป้ายของบรรทัดใต้เท้า เรียงจากใกล้ไปไกล (feetLines)
   * (G15.45) ตัวที่สตัน (ป้ายใต้เท้าอยู่แล้ว): บรรทัดเริ่มถัดจากที่ป้ายสตันลงไป ทุกระยะจากผู้เล่น
   * ไม่มี = ป้ายอยู่บนหัวเสมอและไม่ซ่อน (ฝูงที่ไกลผู้เล่น ตัวที่หลอดลงเท้าอยู่แล้ว)
   */
  lines?: readonly number[];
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
  /** ว่างต่อเนื่องนานเท่านี้ (วินาที) แล้วขยายเป็นป้ายเต็ม · ป้ายที่ซ่อนกลับมา (G15.43) */
  growS: number;
  /** (G15.43) ป้ายที่ย้ายลง: ที่บนหัวว่างเผื่อ gap ต่อเนื่องนานเท่านี้แล้วกลับขึ้น */
  raiseS: number;
};

/** ค่าบนจอเป็นพิกเซล CSS · world.ts แปลงเป็นหน่วยของตัวเอง */
// (ลองในทุ่งใบอ่อน 25 ธ.ค. ฝูง 26 ตัว 20 วิ) รอสลับเท่ากัน 0.35 วิ: สลับซ้ำเร็วสุด 684 ms · 0.5 วิ: ไม่กระพริบแต่ป้ายเต็มทับกันนานสุด 492 ms
// จึงหดเร็ว 0.15 วิ ขยายช้า 0.6 วิ และต้องว่าง 8 px ก่อนขยาย
// (G15.43) ป้ายที่ย้ายลงใต้เท้าขยับไกล (~117 หน่วยเดโม): ลงทันทีที่ทับ (ไม่ทับป้ายชื่อหรือตัวผู้เล่นแม้แวบเดียว) · ขึ้นหลังที่บนหัวว่าง 1 วิ
// (G15.46) keepPx 3 → 0: ป้ายเต็มสองป้ายที่ทับกันไม่เกิน 3 px เคยค้างทับกันตลอดตอนฝูงเดินเล่น · ตอนนี้ทับเท่าไรก็หด (หลัง shrinkS)
// ยังไม่กระพริบเพราะขยายกลับต้องว่าง gapPx ต่อเนื่อง growS
export const LABEL_LAYOUT = { gapPx: 8, keepPx: 0, keepBonusPx: 40, shrinkS: 0.15, growS: 0.6, raiseS: 1 } as const;

/** a ทับ b · pad บวก = ต้องห่างเพิ่ม · pad ลบ = ต้องทับลึกกว่านั้นทั้งสองแกน */
export function boxesHit(a: LabelBox, b: LabelBox, pad: number): boolean {
  return a.x - pad < b.x + b.w && b.x < a.x + a.w + pad && a.y - pad < b.y + b.h && b.y < a.y + a.h + pad;
}

/** (G15.43) ป้ายที่ย้ายลงของตัวอื่น (ไม่ใช่ตัวที่เล็ง/เมาส์ชี้) หาที่ว่างได้กี่บรรทัดแรก · (G15.46) นับจากใต้เท้าตัวเอง */
export const MOVED_LINES = 2;

/** (G15.66) ป้ายที่ย้ายลงของตัวที่เล็ง/ชี้อยู่ห่างใต้เท้าตัวเองได้ไม่เกินกี่บรรทัด (≈ 70 px จอ = ข้ามตัวผู้เล่นที่ยืนบังได้คนเดียว) */
export const AIM_REACH = 2.5;

/**
 * (G15.43 แชมป์ 25 ธ.ค. 2026) บรรทัดของป้ายที่ย้ายลง (กลางป้าย): เริ่มใต้เท้ามอน · ถ้าทับตัวผู้เล่น (มอนยืนสูงกว่าเท้าผู้เล่นบนจอ)
 * เริ่มใต้เท้าผู้เล่นแทน เว้น gap · บรรทัดถัดไปห่าง step · w = ความกว้างที่ใช้เช็กว่าทับตัวผู้เล่นไหม
 */
export function feetLines(x: number, feetY: number, w: number, h: number, bodies: readonly LabelBox[], gap: number, step: number, count: number): number[] {
  let y = feetY;
  for (let i = 0; i < 4; i++) {
    const hit = bodies.find((b) => boxesHit({ x: x - w / 2, y: y - h / 2, w, h }, b, gap));
    if (!hit) break;
    y = hit.y + hit.h + gap + h / 2;
  }
  return Array.from({ length: count }, (_, i) => y + i * step);
}

/**
 * (G15.46 แชมป์ 25 ธ.ค. 2026) บรรทัดของป้ายที่ย้ายลงจากใต้เท้า feetY · ตัวที่เล็ง/เมาส์ชี้ลงไปใต้เท้าผู้เล่นได้ (feetLines: วงเล็งบอกว่าเป็นตัวไหน)
 * ตัวอื่นอยู่ใต้เท้าตัวเองเท่านั้น: บรรทัดที่ทับตัวผู้เล่นใช้ไม่ได้ (place เช็กกับตัวผู้เล่นอยู่แล้ว) ไม่มีที่ = ซ่อน
 * แบบเดิม "Lv. 1" "Lv. 2" ของตัวที่ยืนหลังผู้เล่นไปยืนใต้เท้าผู้เล่น ไม่เห็นว่าเป็นของตัวไหน
 * (G15.66) ตัวที่เล็ง/ชี้: เฉพาะบรรทัดที่ยังติดตัว (AIM_REACH) · ไม่เหลือบรรทัด = ไม่วาด
 */
export function labelLines(c: LabelCandidate, feetY: number, bodies: readonly LabelBox[], gap: number, step: number, count: number): number[] {
  if (!c.pinned) return feetLines(c.x, feetY, c.short, c.h, [], gap, step, count);
  return feetLines(c.x, feetY, c.full, c.h, bodies, gap, step, count).filter((y) => y - feetY <= AIM_REACH * step + 1e-6);
}

/** down = ป้ายย้ายลงใต้เท้า · busy = ครั้งล่าสุดที่ที่บนหัวยังไม่ว่าง (นับเวลากลับขึ้น) */
type State = { mode: LabelMode; since: number; down?: boolean; busy?: number; line?: number; pinned?: boolean };
/** ซ่อนอยู่และต้องรอ growS ก่อนกลับมา · ตัวที่เพิ่งเล็ง/ชี้ไม่ต้องรอ (G15.66) */
const waiting = (c: LabelCandidate, was: State | undefined): was is State => was?.mode === "hidden" && (!c.pinned || !!was.pinned);

export class MonsterLabelLayout {
  private state = new Map<string, State>();

  /** โหมดอย่างเดียว (ตามเดิม) */
  layout(cands: readonly LabelCandidate[], reserved: readonly LabelBox[], now: number, o: LabelLayoutOptions): Map<string, LabelMode> {
    return new Map([...this.place(cands, reserved, now, o)].map(([id, p]) => [id, p.mode]));
  }

  /**
   * ทุกตัวในรายการได้โหมดและตำแหน่ง · reserved = กรอบที่มีของอยู่แล้ว (ป้ายชื่อผู้เล่น ตัวผู้เล่น)
   * - ป้ายบนหัว: ตัวที่เล็ง/เมาส์ชี้ได้ป้ายเต็ม · ตัวอื่นเรียงจากใกล้ผู้เล่น ได้ป้ายเต็มถ้าไม่ทับ ไม่งั้น "Lv. N" (G15.40)
   * - (G15.43) ตัวที่มี lines: ป้ายบนหัวที่ทับของที่วางแล้วแม้ขนาดเล็กสุด (ตัวที่เล็ง = ป้ายเต็ม ตัวอื่น = "Lv. N") ย้ายลงทันที
   *   ป้ายที่ย้ายลงวางหลังป้ายบนหัวทั้งหมด ไม่ทับป้ายใดหรือตัวผู้เล่นเลย · ตัวอื่นที่ไม่มีที่ใน MOVED_LINES บรรทัด = ซ่อน
   * - (G15.66) ตัวที่เล็ง/ชี้วางก่อนทุกตัวทั้งบนหัวและใต้เท้า · ไม่มีที่ติดตัว = ซ่อนเหมือนกัน
   * - (G15.46) ตัวที่ไม่มี lines: "Lv. N" ทับป้ายที่วางแล้ว = ซ่อนทันที · กลับมาเมื่อว่างเผื่อ gap ต่อเนื่อง growS
   *   ป้ายเต็มต้องไม่ทับป้ายสั้นของตัวอื่นด้วย (ไม่ใช่แค่ตัวที่วางก่อน)
   */
  place(cands: readonly LabelCandidate[], reserved: readonly LabelBox[], now: number, o: LabelLayoutOptions): Map<string, LabelPlace> {
    const prev = this.state;
    const next = new Map<string, State>();
    const out = new Map<string, LabelPlace>();
    const placed: LabelBox[] = reserved.slice();
    const boxAt = (c: LabelCandidate, y: number, w: number): LabelBox => ({ x: c.x - w / 2, y: y - c.h / 2, w, h: c.h });
    const hits = (b: LabelBox, pad: number): boolean => placed.some((p) => boxesHit(b, p, pad));
    // แต้มต่อในการเรียง: ไม่ถูกตัวใหม่แย่งที่ไปมา · kept = ป้ายเต็มบนหัว หรือป้ายที่ย้ายลงที่ยังแสดง · shown (G15.46) = แสดงอยู่ (ขั้นเลือกตัวที่แสดง)
    const kept = (c: LabelCandidate): boolean => { const w = prev.get(c.id); return !!w && (w.down ? w.mode !== "hidden" : w.mode === "full"); };
    const shown = (c: LabelCandidate): boolean => { const w = prev.get(c.id); return !!w && w.mode !== "hidden"; };
    const order = (bonus: (c: LabelCandidate) => boolean) => {
      const score = (c: LabelCandidate): number => c.rank - (bonus(c) ? o.keepBonus : 0);
      return (a: LabelCandidate, b: LabelCandidate): number => Number(!!b.pinned) - Number(!!a.pinned) || score(a) - score(b) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    };
    const isDown = (c: LabelCandidate): boolean => !!c.lines && !!prev.get(c.id)?.down;
    const up = cands.filter((c) => !isDown(c)).sort(order(shown));
    const down = cands.filter((c) => isDown(c) && !c.pinned);
    const fresh = new Set<string>();
    // ป้ายที่ย้ายลง (G15.43): กลับขึ้น อยู่บรรทัดเดิม หาบรรทัดใหม่ หรือซ่อน
    const placeDown = (c: LabelCandidate): void => {
      const lines = c.lines!;
      const w = c.pinned ? c.full : c.short;
      const was = fresh.has(c.id) ? undefined : prev.get(c.id);
      let busy = now;
      if (was?.down) {
        // กลับขึ้นเมื่อที่บนหัวว่างเผื่อ gap ต่อเนื่อง raiseS (ไม่เด้งขึ้นลง)
        const clear = !hits(boxAt(c, c.y, w), o.gap);
        busy = clear ? (was.busy ?? now) : now;
        if (clear && now - busy >= o.raiseS) {
          const mode: LabelMode = c.pinned ? "full" : "short";
          next.set(c.id, { mode, since: now });
          out.set(c.id, { mode, y: c.y });
          placed.push(boxAt(c, c.y, w));
          return;
        }
      }
      const st = { ...this.moved(c, lines, was?.down ? was : undefined, placed, now, o), down: true, busy, pinned: c.pinned };
      next.set(c.id, st);
      const y = st.line !== undefined && st.line < lines.length ? lines[st.line]! : c.y;
      out.set(c.id, { mode: st.mode, y });
      if (st.mode !== "hidden") placed.push(boxAt(c, y, st.mode === "full" ? c.full : c.short));
    };
    // (G15.66) ตัวที่เล็ง/ชี้ที่ป้ายอยู่ใต้เท้าแล้ว จองที่ก่อนป้ายบนหัวของตัวอื่น
    for (const c of cands.filter((c) => isDown(c) && c.pinned).sort(order(kept))) placeDown(c);
    // ขั้น 1 (G15.46): ป้ายบนหัวที่แสดง วางด้วยขนาดเล็กสุดก่อน (ตัวที่เล็ง/ชี้ = ป้ายเต็ม ตัวอื่น = "Lv. N")
    const heads: { c: LabelCandidate; was?: State; at: number }[] = [];
    for (const c of up) {
      const min = boxAt(c, c.y, c.pinned ? c.full : c.short);
      // ขนาดเล็กสุดยังทับของที่วางแล้ว (ป้ายชื่อ ตัวผู้เล่น ป้ายอื่น) = ย้ายลงทันที
      if (c.lines && hits(min, 0)) {
        fresh.add(c.id);
        if (c.pinned) placeDown(c);
        else down.push(c);
        continue;
      }
      const before = prev.get(c.id);
      const was = before && !before.down ? before : undefined;
      if (!c.lines) {
        // ย้ายลงไม่ได้: ป้ายเล็กสุดทับ = ซ่อนทันที (ตัวที่ไกลกว่า) · ซ่อนอยู่ต้องว่างเผื่อ gap ต่อเนื่อง growS ก่อนกลับมา
        const hidden = waiting(c, was);
        const blocked = hits(min, hidden ? o.gap : 0);
        if (blocked || (hidden && now - was.since < o.growS)) {
          next.set(c.id, { mode: "hidden", since: blocked ? now : was!.since, pinned: c.pinned });
          out.set(c.id, { mode: "hidden", y: c.y });
          continue;
        }
      }
      heads.push({ c, was: was?.mode === "hidden" ? undefined : was, at: placed.length });
      placed.push(min);
    }
    // ขั้น 2: ขยายเป็นป้ายเต็มถ้าไม่ทับป้ายใดเลย รวมป้ายสั้นของตัวที่มาทีหลัง (ตัวที่ใกล้กว่าก็หดถ้า "Lv. N" ของเพื่อนวางข้างไม่ได้)
    heads.sort((a, b) => order(kept)(a.c, b.c));
    for (const { c, was, at } of heads) {
      let st: State;
      if (c.pinned) st = { mode: "full", since: now };
      else {
        const full = boxAt(c, c.y, c.full);
        const pad = was?.mode === "full" ? -o.keep : o.gap;
        const want: LabelMode = placed.some((p, i) => i !== at && boxesHit(full, p, pad)) ? "short" : "full";
        if (!was || want === was.mode) st = { mode: want, since: now };
        else if (now - was.since >= (want === "short" ? o.shrinkS : o.growS)) st = { mode: want, since: now };
        else st = { mode: was.mode, since: was.since };
        if (st.mode === "full") placed[at] = full;
      }
      next.set(c.id, st);
      out.set(c.id, { mode: st.mode, y: c.y });
    }
    // ขั้น 3: ป้ายที่ย้ายลง (G15.43)
    for (const c of down.sort(order(kept))) placeDown(c);
    this.state = next;
    return out;
  }

  /**
   * (G15.43) ป้ายที่ย้ายลง: ไม่ทับป้ายหรือตัวผู้เล่นเลย (ชิดได้ ไม่ซ้อน)
   * อยู่บรรทัดเดิมตราบที่ยังว่าง · ต้องย้ายก็ไปบรรทัดว่างแรกที่เว้น gap · ตัวอื่นไม่มีที่ = ซ่อนทันที แล้วกลับมาเมื่อว่างต่อเนื่อง growS
   */
  private moved(c: LabelCandidate, lines: readonly number[], was: State | undefined, placed: readonly LabelBox[], now: number, o: LabelLayoutOptions): State {
    const mode: LabelMode = c.pinned ? "full" : "short";
    const w = c.pinned ? c.full : c.short;
    const free = (y: number, pad: number): boolean => !placed.some((b) => boxesHit({ x: c.x - w / 2, y: y - c.h / 2, w, h: c.h }, b, pad));
    const usable = c.pinned ? lines.length : Math.min(MOVED_LINES, lines.length);
    let line = -1;
    if (was?.line !== undefined && was.mode !== "hidden" && was.line < usable && free(lines[was.line]!, 0)) line = was.line;
    else for (let i = 0; i < usable; i++) if (free(lines[i]!, o.gap)) { line = i; break; }
    // ตัวที่เล็ง/เมาส์ชี้: บรรทัดว่างแรกแบบชิดได้ · (G15.66) ไม่มีเลย = ซ่อน (แบบเดิมลงบรรทัดล่างสุดทับของที่อยู่ตรงนั้น)
    if (c.pinned && line < 0) for (let i = 0; i < usable; i++) if (free(lines[i]!, 0)) { line = i; break; }
    if (line < 0) return { mode: "hidden", since: now, line: was?.line };
    // ซ่อนอยู่: ต้องมีที่ว่างต่อเนื่อง growS ก่อนกลับมา (ไม่กระพริบ)
    if (waiting(c, was) && now - was.since < o.growS) return { mode: "hidden", since: was.since, line: was.line };
    return { mode, since: now, line };
  }
}
