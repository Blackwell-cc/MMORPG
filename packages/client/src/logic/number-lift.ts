// (G15.42 แชมป์ 25 ธ.ค. 2026) เลขดาเมจเริ่มเหนือป้ายชื่อ หลอดเลือด คำ BREAK และป้ายชื่อผู้เล่น
// ตัววาดเลขของ Codex (painters.js paintNumbers / paintWarriorHurt) ตั้งเลขไว้เหนือจุดโดนระยะคงที่ (96 / 93 หน่วยเดโม)
// แต่ป้ายชื่อและหลอดของมอนแต่ละชนิดสูงไม่เท่ากัน เลขจึงตกทับชื่อ · ไม่แก้ตัววาด: world.ts ส่งจุดโดนที่ยกขึ้นให้แทน
// หน่วยทั้งหมดเป็นหน่วยเดโมบนแคนวาส · y ของเลข = เส้นฐาน (ตัวเลขอยู่เหนือเส้นนี้)

/** มุมซ้ายบน กว้าง สูง */
export type NumberBox = { x: number; y: number; w: number; h: number };

/** ช่องว่างใต้เลขเหนือกรอบที่หลบ */
export const NUMBER_GAP = 4;

/**
 * เส้นฐานใหม่ของเลขกว้าง w สูง h ที่กลาง x · ไม่ต่ำกว่าเดิม · ยกขึ้นทีละกรอบที่ทับ (ยกน้อยสุดก่อน) จนไม่ทับกรอบไหน
 * กรอบซ้อนกันเป็นชั้น (ชื่อเหนือหลอด) จึงยกพ้นทั้งชั้น · ฝูงที่โดนพร้อมกันก็หลบป้ายของตัวข้าง ๆ ด้วย
 */
export function liftNumber(x: number, y: number, w: number, h: number, boxes: readonly NumberBox[], gap = NUMBER_GAP): number {
  let base = y;
  const left = x - w / 2, right = x + w / 2;
  for (let round = 0; round < 16; round++) {
    let hit: NumberBox | undefined;
    for (const b of boxes) {
      if (left < b.x + b.w && b.x < right && base - h < b.y + b.h && b.y < base && (!hit || b.y > hit.y)) hit = b;
    }
    if (!hit) break;
    base = hit.y - gap;
  }
  return base;
}

// ---------------------------------------------------------------------------------------------
// (G15.44 แชมป์ 25 ธ.ค. 2026) เลขลอยสูงเกิน: ในฝูง liftNumber ปีนกรอบทีละชั้น (ป้าย หลอด BREAK ป้ายชื่อ ป้ายตัวถัดไป)
// จนเลขไปอยู่ราว y 80 px บนจอ 768 px หลังกรอบมอนด้านบนและไกลตัวที่โดน · เลขใกล้ตัวมันสำคัญกว่าป้ายที่ไม่ถูกทับ

/** ยกได้สูงสุดเหนือจุดเดิมของตัววาด (หน่วยเดโม ≈ px จอที่ 1366×768 ซูม 0.805) */
export const NUMBER_MAX_LIFT = 80;
/** ระยะที่เลขของ Codex ลอยขึ้นระหว่างแสดง (painters.js: −39·smooth(u) เลข HP · −37 เลขที่ผู้เล่นโดน) */
export const NUMBER_RISE = 39;

export type NumberPlaceOptions = {
  /** ยกได้ไม่เกินเท่านี้เหนือจุดเดิม */
  maxLift: number;
  /** เลื่อนข้างที่ลอง (ตามลำดับ) เมื่อยกในเพดานแล้วยังไม่พ้น */
  side: readonly number[];
  /** กรอบ HUD (แปลงเป็นหน่วยเดียวกันแล้ว) และขอบบนจอ: เลขไม่เริ่มและไม่ลอยเข้าไปตลอดทาง */
  hud?: readonly NumberBox[];
  /** เลขอื่นที่ยังลอยอยู่ (กรอบตอนนี้): ห้ามซ้อน ไม่งั้นตัววาดของ Codex ดันเลขขึ้นต่อ */
  others?: readonly NumberBox[];
  /** ระยะที่เลขลอยขึ้นระหว่างแสดง (เช็กกับ HUD) */
  rise?: number;
  gap?: number;
  /** ค้นที่ว่างไกลสุดเท่านี้ (ค่าเริ่ม NUMBER_REACH) */
  reach?: number;
};
/** กลางเลข · เส้นฐาน · overlap = ยอมทับป้ายมอนเพราะไม่มีที่ในเพดาน */
export type NumberSpot = { x: number; y: number; overlap: boolean };

/** ระยะเลื่อนข้างสำหรับเลขกว้าง w: ±0.8·min(w, 48) แล้ว ±สองเท่า (ไม่เกิน ~77) */
export function numberSides(w: number): number[] {
  const d = 0.8 * Math.min(w, 48);
  return [d, -d, 2 * d, -2 * d];
}

/**
 * ราคาของการย้ายเลขจากจุดเดิมของตัววาด (หน่วยเดโม): เลื่อนข้าง 1 · ยกในเพดาน 0.25 (เลขลอยขึ้นเองอยู่แล้ว)
 * · ลดลงหรือยกเกินเพดาน 1.5 · ทับป้ายมอน/หลอด/ป้ายชื่อ 40 (เลื่อนข้างนิดเดียว 38 ถูกกว่าทับ · ทับถูกกว่าเลื่อนไกล 77)
 * ลดลงพ้นป้ายตัวเอง (≥ ~38 หน่วย = 58) แพงกว่าทับเสมอ: เลขลดต่ำเฉพาะเมื่อ HUD หรือเลขอื่นบังจริง
 */
export const NUMBER_COST = { side: 1, lift: 0.25, drop: 1.5, overlap: 40 } as const;

/** ราคาของที่ (dx, dy) จากจุดเดิม · dy < 0 = ยกขึ้น */
export function numberCost(dx: number, dy: number, overlap: boolean, maxLift: number): number {
  const up = Math.max(0, -dy);
  const vertical = dy > 0 ? dy * NUMBER_COST.drop : Math.min(up, maxLift) * NUMBER_COST.lift + Math.max(0, up - maxLift) * NUMBER_COST.drop;
  return Math.abs(dx) * NUMBER_COST.side + vertical + (overlap ? NUMBER_COST.overlap : 0);
}

/**
 * ที่ของเลข (กลาง x, เส้นฐาน y) กว้าง w สูง h ที่ตัววาดจะวางที่ (x, y): ที่ราคาต่ำสุด (numberCost) ที่ไม่ทับเลขอื่น
 * และไม่เริ่มใต้กรอบ HUD/นอกจอ หรือลอยเข้าไประหว่างแสดง (rise)
 * ที่ที่ลอง: x เดิม เลื่อนข้าง (side) และชิดขอบกรอบ HUD/เลขอื่น/ป้ายในระยะ reach แล้วที่ x นั้น
 * ยกพ้นป้ายในเพดาน · ยกพ้นแค่เลขอื่นในเพดาน (ทับป้าย) · ลดลงใต้สิ่งที่บัง (ขอบบนจอ เลขอื่นเต็มเพดาน) ทั้งแบบทับป้ายและลงพ้นป้าย
 * · ขึ้นเหนือกรอบ HUD (HUD ด้านล่าง)
 * ไม่มีที่เลย: ยกเท่าที่เพดานให้ที่จุดเดิม
 */
export function placeNumber(x: number, y: number, w: number, h: number, soft: readonly NumberBox[], o: NumberPlaceOptions): NumberSpot {
  const gap = o.gap ?? NUMBER_GAP;
  const hud = o.hud ?? [], others = o.others ?? [], rise = o.rise ?? 0;
  const reach = o.reach ?? NUMBER_REACH;
  const hit = (cx: number, base: number, top: number, b: NumberBox): boolean => cx - w / 2 < b.x + b.w && b.x < cx + w / 2 && base - top < b.y + b.h && b.y < base;
  const hudAt = (cx: number, base: number): NumberBox[] => hud.filter((b) => hit(cx, base, h + rise, b));
  const othersAt = (cx: number, base: number): NumberBox[] => others.filter((b) => hit(cx, base, h, b));
  const capped = (base: number): boolean => y - base <= o.maxLift + 1e-9;
  const edges: number[] = [];
  for (const b of [...hud, ...others, ...soft]) {
    for (const cx of [b.x - w / 2 - gap, b.x + b.w + w / 2 + gap]) if (Math.abs(cx - x) <= reach) edges.push(cx);
  }
  const xs = [...new Set([x, ...o.side.map((d) => x + d), ...edges])].sort((p, q) => Math.abs(p - x) - Math.abs(q - x));
  let best: NumberSpot | undefined;
  let bestCost = Infinity;
  const consider = (cx: number, base: number): void => {
    if (Math.abs(cx - x) + Math.abs(base - y) > 2 * reach || hudAt(cx, base).length || othersAt(cx, base).length) return;
    const overlap = soft.some((b) => hit(cx, base, h, b));
    const cost = numberCost(cx - x, base - y, overlap, o.maxLift);
    if (cost < bestCost - 1e-9) {
      best = { x: cx, y: base, overlap };
      bestCost = cost;
    }
  };
  const hard = soft.length ? [...soft, ...others] : others;
  for (const cx of xs) {
    if (Math.abs(cx - x) * NUMBER_COST.side >= bestCost) break;
    const clean = liftNumber(cx, y, w, h, hard, gap);
    if (capped(clean)) consider(cx, clean);
    const over = liftNumber(cx, y, w, h, others, gap);
    if (capped(over)) consider(cx, over);
    // ลดลงใต้สิ่งที่บัง: แบบยอมทับป้าย และแบบลงพ้นป้ายด้วย
    for (const clean of [false, true]) {
      let down = y;
      for (let i = 0; i < 16; i++) {
        const below = [...hudAt(cx, down).map((b) => b.y + b.h + h + rise + gap), ...othersAt(cx, down).map((b) => b.y + b.h + h + gap)];
        if (clean) for (const b of soft) if (hit(cx, down, h, b)) below.push(b.y + b.h + h + gap);
        if (!below.length) break;
        down = Math.max(...below);
      }
      consider(cx, down);
    }
    let top = y;
    for (let i = 0; i < 12; i++) {
      const above = hudAt(cx, top).map((b) => b.y - gap);
      if (!above.length) break;
      top = Math.min(...above);
    }
    consider(cx, top);
  }
  return best ?? { x, y: Math.max(liftNumber(x, y, w, h, others, gap), y - o.maxLift), overlap: true };
}

/** ระยะเลื่อนข้าง/ชิดขอบที่ค้นได้ (หน่วยเดโม) · ย้ายรวมได้ไม่เกินสองเท่า */
export const NUMBER_REACH = 260;

/**
 * กรอบเลขที่ยังลอยอยู่ (อายุ u ∈ [0, 1) ของช่วงแสดง) ณ ตอนนี้ ตามสูตรลอยของตัววาด (−rise·smooth(u))
 * ขอบบนเผื่อระยะที่เลขนี้ลอยไล่เลขใหม่ที่วางเหนือมันได้: เลขแก่ลอยเร็วกว่าเลขเพิ่งเกิด
 * max_τ [s(u+τ) − s(u) − s(τ)] = 1.5·u·(1−u)² (s = smoothstep) · เลขใหม่ที่อยู่ใต้เลขแก่ไม่มีวันไล่ทัน
 */
export function liveNumberBox(x: number, base: number, w: number, h: number, u: number, rise: number): NumberBox {
  const s = u * u * (3 - 2 * u);
  const gain = rise * 1.5 * u * (1 - u) ** 2;
  const now = base - rise * s;
  return { x: x - w / 2, y: now - h - gain, w, h: h + gain };
}

/**
 * กรอบที่เลขห้ามเริ่มหรือลอยเข้า เป็นหน่วยเดโม: นอกจอสี่ด้าน + กรอบ HUD
 * view = worldView ของกล้อง (px โลก) · rects = กรอบบนจอ CSS px จากมุมซ้ายบนของแคนวาส (ฉากส่งมา)
 */
export function numberKeepOutBoxes(view: { x: number; y: number; width: number; height: number }, zoom: number, unit: number, rects: readonly NumberBox[]): NumberBox[] {
  const z = zoom > 0 ? zoom : 1;
  const left = view.x / unit, top = view.y / unit, right = (view.x + view.width) / unit, bottom = (view.y + view.height) / unit;
  const far = 1e5;
  const out: NumberBox[] = [
    { x: left - far, y: top - far, w: right - left + 2 * far, h: far },
    { x: left - far, y: bottom, w: right - left + 2 * far, h: far },
    { x: left - far, y: top, w: far, h: bottom - top },
    { x: right, y: top, w: far, h: bottom - top },
  ];
  for (const r of rects) out.push({ x: (view.x + r.x / z) / unit, y: (view.y + r.y / z) / unit, w: r.w / z / unit, h: r.h / z / unit });
  return out;
}
