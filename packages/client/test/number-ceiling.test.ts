// (G15.44 แชมป์ 25 ธ.ค. 2026) เลขดาเมจไม่ลอยสูงเกิน ไม่เริ่มใต้ HUD · เลขของฟันเดียวในฝูงอยู่ใกล้ตัวมันเอง
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NUMBER_COST, NUMBER_GAP, NUMBER_MAX_LIFT, NUMBER_REACH, NUMBER_RISE, liftNumber, liveNumberBox, numberCost, numberKeepOutBoxes, numberSides, placeNumber, type NumberBox } from "../src/logic/number-lift.ts";
import { QUEST_RAIL_PX, numberKeepOut, monsterPanelPlace } from "../src/logic/monster-panel.ts";
import { blockRects } from "../src/art/hud/v34-layout.ts";
import { HUD_PERCENT } from "../src/art/hud/hud-math.ts";

const read = (p: string): string => readFileSync(new URL(p, import.meta.url), "utf8").replace(/\r\n/g, "\n");

// เรขาคณิตจริงที่ 1366×768 (กล้อง 0.805) หน่วยเดโม · ผู้เล่นที่ (0, 0) กลางจอ
const UNIT = 1.23, Z = 0.805, S = 1 / Z;
const W = 1366, H = 768;
const VIEW = { x: -W / 2 / Z / UNIT, y: -H / 2 / Z / UNIT };
const toDemo = (r: { x: number; y: number; w: number; h: number }): NumberBox => ({ x: VIEW.x + r.x / Z / UNIT, y: VIEW.y + r.y / Z / UNIT, w: r.w / Z / UNIT, h: r.h / Z / UNIT });
const toScreenY = (y: number): number => (y - VIEW.y) * Z * UNIT;
/** สูตรเดียวกับ world.ts numberHud: นอกจอสี่ด้าน + กรอบ HUD (worldView เป็น px โลก) */
const hudBoxes = (pc = 85): NumberBox[] => numberKeepOutBoxes({ x: VIEW.x * UNIT, y: VIEW.y * UNIT, width: W / Z, height: H / Z }, Z, UNIT, numberKeepOut(W, H, pc));
/** ป้ายชื่อเต็มบนหัว (กรณีหนักสุด: ไม่ย้ายลง) + หลอดเลือดของสไลม์ (หลอดที่ 86) */
const mobBoxes = (m: { x: number; y: number }): NumberBox[] => {
  const w = 112 / UNIT / Z * UNIT * 1, h = 17 / UNIT * S;
  return [{ x: m.x - w / 2, y: m.y - 101 - h / 2, w, h }, { x: m.x - 38, y: m.y - 89, w: 76, h: 16 }];
};
const PLATE: NumberBox = { x: -60, y: -132 / UNIT - 38 / UNIT * S, w: 120, h: 38 / UNIT * S };

/** กติกาดันเลขของตัววาด Codex (painters.js paintNumbers): ทับกล่องที่วางแล้ว = ยกเหนือกล่องนั้น */
type Painted = { x: number; y: number; w: number; h: number };
function painterStack(nums: readonly Painted[], mobs: readonly { x: number; y: number }[]): number[] {
  const occupied = mobs.map((m) => ({ x: m.x, top: m.y - 91, bottom: m.y - 64, width: 79 }));
  return nums.map((n) => {
    let y = n.y;
    occupied.sort((a, b) => b.top - a.top);
    for (const o of occupied) if (Math.abs(n.x - o.x) < (n.w + o.width) * 0.47 && y >= o.top && y - n.h <= o.bottom) y = o.top - 5;
    occupied.push({ x: n.x, width: n.w, top: y - n.h, bottom: y });
    return y;
  });
}

let seed = 17;
const rnd = (): number => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
const NEAR = 60 / Z / UNIT;
const packNear = (): { x: number; y: number }[] => Array.from({ length: 5 }, () => {
  const a = rnd() * Math.PI * 2, r = NEAR * Math.sqrt(rnd());
  return { x: r * Math.cos(a), y: r * Math.sin(a) };
});
/** ฟันเดียวโดนทั้งฝูง: วางเลขทีละตัวตามลำดับที่ world.ts ได้ HitEvent (เลขที่วางแล้วเป็น others) */
type Swept = Painted & { x0: number; y0: number; overlap: boolean; forced: boolean };
function sweep(mobs: readonly { x: number; y: number }[], crit: (i: number) => boolean, hud: NumberBox[] = []): Swept[] {
  const out: Swept[] = [];
  mobs.forEach((m, i) => {
    const w = crit(i) ? 96 : 48, h = crit(i) ? 51 : 31;
    const soft = [PLATE, ...mobs.filter((o) => Math.abs(o.x - m.x) <= 220).flatMap(mobBoxes)];
    const others = out.map((n) => ({ x: n.x - n.w / 2, y: n.y - n.h, w: n.w, h: n.h }));
    const spot = placeNumber(m.x + 18, m.y - 96, w, h, soft, { maxLift: NUMBER_MAX_LIFT, side: numberSides(w), hud, others, rise: NUMBER_RISE });
    // ลดต่ำได้เฉพาะเมื่อเลขอื่นเต็มเพดานเหนือจุดเดิม
    const forced = m.y - 96 - liftNumber(m.x + 18, m.y - 96, w, h, others) > NUMBER_MAX_LIFT + 1e-9;
    out.push({ x: spot.x, y: spot.y, w, h, x0: m.x + 18, y0: m.y - 96, overlap: spot.overlap, forced });
  });
  return out;
}

test("G15.44 ก่อนแก้: ปีนกรอบทีละชั้น + ตัววาดดันเลขซ้อนกันขึ้นต่อ → เลขในฝูงลอยเกินเพดานบ่อย", () => {
  seed = 17;
  let over = 0, worst = 0;
  for (let k = 0; k < 300; k++) {
    const mobs = packNear();
    const nums = mobs.map((m, i) => {
      const w = i % 3 === 0 ? 96 : 48, h = i % 3 === 0 ? 51 : 31;
      const soft = [PLATE, ...mobs.flatMap(mobBoxes)];
      return { x: m.x + 18, y: liftNumber(m.x + 18, m.y - 96, w, h, soft), w, h, y0: m.y - 96 };
    });
    const ys = painterStack(nums, mobs);
    const lift = Math.max(...nums.map((n, i) => n.y0 - ys[i]!));
    worst = Math.max(worst, lift);
    if (lift > NUMBER_MAX_LIFT) over++;
  }
  assert.ok(over / 300 > 0.5, `ฝูงที่เลขเกินเพดาน ${Math.round((over / 300) * 100)}%`);
  assert.ok(worst > 150, `สูงสุด ${Math.round(worst)} หน่วย`);
});

test("G15.44 มอน 5 ตัวในระยะ 60 px ฟันเดียวโดนหมด (300 ฝูงสุ่ม คริบางตัว): ทุกเลขไม่ยกเกินเพดาน อยู่ใกล้ตัวมันเอง ไม่ซ้อนกัน · ตัววาดไม่ดันต่อ", () => {
  seed = 29;
  let overlaps = 0, drops = 0, wide = 0, count = 0;
  for (let k = 0; k < 300; k++) {
    const mobs = packNear();
    const nums = sweep(mobs, (i) => (k + i) % 3 === 0);
    nums.forEach((n, i) => {
      count++;
      if (n.overlap) overlaps++;
      if (n.y > n.y0 + 1e-9) {
        drops++;
        // ยกพ้นเลขอื่นในเพดานได้ (ทับป้าย ราคา ≤ 40 + 80·0.25 = 60) → ลดต่ำได้ไม่เกิน 60 / 1.5 = 40
        assert.ok(n.forced || n.y - n.y0 <= 40 + 1e-9, `ฝูง ${k} ตัว ${i} ลดต่ำ ${(n.y - n.y0).toFixed(1)} ทั้งที่ยกพ้นเลขอื่นในเพดานได้`);
      }
      const m = mobs[i]!;
      assert.ok(n.y0 - n.y <= NUMBER_MAX_LIFT + 1e-9, `ฝูง ${k} ตัว ${i} ยก ${(n.y0 - n.y).toFixed(1)}`);
      // ใกล้ตัวมันเอง: เลื่อนข้างไม่เกิน 110 (ส่วนใหญ่ไม่เกินสองก้าวข้าง 77) · เส้นฐานไม่ต่ำกว่าเท้ามอน (+เผื่อ 10)
      assert.ok(Math.abs(n.x - n.x0) <= 110, `ฝูง ${k} ตัว ${i} เลื่อนข้าง ${(n.x - n.x0).toFixed(1)}`);
      if (Math.abs(n.x - n.x0) > 2 * 0.8 * 48 + 1e-9) wide++;
      assert.ok(n.y <= m.y + 10, `ฝูง ${k} ตัว ${i} ต่ำกว่าเท้า ${(n.y - m.y).toFixed(1)}`);
    });
    // ไม่ซ้อนกันเลย (กติกาของตัววาด) → ตัววาด (ไม่มีกล่องมอน: NO_MOBS) วางที่เดิมทุกตัว
    const ys = painterStack(nums, []);
    nums.forEach((n, i) => assert.equal(ys[i], n.y, `ฝูง ${k} ตัวที่ ${i} ถูกตัววาดดัน`));
  }
  // ยอมทับป้ายมอนได้ (ใกล้สำคัญกว่า) แต่ไม่ใช่ส่วนใหญ่ · ลดต่ำกว่าจุดเดิมเฉพาะเมื่อเลขอื่นเต็มเพดาน (ส่วนน้อย)
  assert.ok(overlaps / count < 0.5, `ทับป้าย ${Math.round((overlaps / count) * 100)}%`);
  assert.ok(drops / count < 0.1, `ลดต่ำ ${drops}/${count}`);
  assert.ok(wide / count < 0.01, `เลื่อนข้างเกิน 77 ${wide}/${count}`);
});

test("G15.44 ฟันโดนซ้ำระหว่างเลขชุดแรกยังลอย (100 ฝูง × ช่วงห่าง 0.1–0.6 วิ): เล่นตัววาดทุกเฟรมจนเลขหมด ตัววาดไม่ดันเลขเลย · ไม่เกินเพดาน", () => {
  const sm = (u: number): number => u * u * (3 - 2 * u);
  seed = 41;
  for (let k = 0; k < 100; k++) {
    const mobs = packNear();
    const later = 0.1 + (k % 6) * 0.1;
    // ชุดแรกที่เวลา 0 · ชุดที่สองที่ later: เลขชุดแรกเป็น others ด้วยกรอบตอนนี้ (liveNumberBox) + เลขชุดเดียวกันที่วางแล้ว
    const born: { x: number; base: number; w: number; h: number; time: number }[] = [];
    for (const [time, crit] of [[0, (i: number) => i === 0], [later, (i: number) => i === 2]] as const) {
      const fresh: NumberBox[] = [];
      mobs.forEach((m, i) => {
        const w = crit(i) ? 96 : 48, h = crit(i) ? 51 : 31;
        const live = born.filter((n) => time - n.time < 0.75).map((n) => liveNumberBox(n.x, n.base, n.w, n.h, (time - n.time) / 0.75, NUMBER_RISE));
        const soft = [PLATE, ...mobs.flatMap(mobBoxes)];
        const spot = placeNumber(m.x + 18, m.y - 96, w, h, soft, { maxLift: NUMBER_MAX_LIFT, side: numberSides(w), others: [...live, ...fresh], rise: NUMBER_RISE });
        assert.ok(m.y - 96 - spot.y <= NUMBER_MAX_LIFT + 1e-9, `ฝูง ${k} ตัว ${i} ยกเกินเพดาน`);
        fresh.push({ x: spot.x - w / 2, y: spot.y - h, w, h });
        born.push({ x: spot.x, base: spot.y, w, h, time });
      });
    }
    // ตัววาด: ทุก 1/60 วิ เรียงตามลำดับที่เกิด · ทับกล่องที่วางแล้ว (กติกา 0.47) = ดันขึ้น
    for (let now = 0; now < later + 0.75; now += 1 / 60) {
      const occupied: { x: number; top: number; bottom: number; width: number }[] = [];
      for (const n of born) {
        const u = (now - n.time) / 0.75;
        if (u < 0 || u >= 1) continue;
        const want = n.base - NUMBER_RISE * sm(u);
        let y = want;
        occupied.sort((p, q) => q.top - p.top);
        for (const o of occupied) if (Math.abs(n.x - o.x) < (n.w + o.width) * 0.47 && y >= o.top && y - n.h <= o.bottom) y = o.top - 5;
        occupied.push({ x: n.x, width: n.w, top: y - n.h, bottom: y });
        assert.equal(y, want, `ฝูง ${k} ห่าง ${later.toFixed(1)} วิ: ตัววาดดันเลขตอน ${now.toFixed(2)} วิ`);
      }
    }
  }
});

test("G15.44 มอนชิดขอบบนจอ (ใต้กรอบมอน แถบตัวละคร ปุ่มลัด แผนที่ย่อ): เลขไม่เริ่มใต้ HUD ไม่ลอยเข้าไป ไม่ออกนอกจอ · ใกล้ตัวมอนเท่าที่ทำได้", () => {
  const hud = hudBoxes();
  const panel = toDemo(monsterPanelPlace(W, H, 85).box);
  const hit = (b: NumberBox, n: NumberBox): boolean => n.x < b.x + b.w && b.x < n.x + n.w && n.y < b.y + b.h && b.y < n.y + n.h;
  // ตัวอย่างชัด: มอนกลางจอใต้กรอบมอน 30 px · ตัววาดจะวางเลขในกรอบพอดี
  const m = { x: panel.x + panel.w / 2, y: panel.y + panel.h + 30 / Z / UNIT };
  assert.ok(hit(panel, { x: m.x + 18 - 24, y: m.y - 96 - 31, w: 48, h: 31 }), "ก่อนแก้: เลขเริ่มในกรอบมอน");
  const spot = placeNumber(m.x + 18, m.y - 96, 48, 31, mobBoxes(m), { maxLift: NUMBER_MAX_LIFT, side: numberSides(48), hud, rise: NUMBER_RISE });
  const flight = { x: spot.x - 24, y: spot.y - 31 - NUMBER_RISE, w: 48, h: 31 + NUMBER_RISE };
  for (const b of hud) assert.ok(!hit(b, flight), "พ้น HUD ตลอดทางที่ลอย");
  // (G15.65) เดิม < 130 ตอนแถวไอคอนมี 6 ปุ่ม · ปุ่มที่ 7 ยื่นซ้ายอีก 62 px ช่องว่างข้างแถวจึงไกลขึ้นเท่ากัน
  // ไล่ทุกจุด (ทีละ 1 หน่วย): ไม่มีที่พ้น HUD ที่ใกล้กว่า 130 เหลือเลย ไม่ว่าขึ้น ลง หรือข้าง → ยอมถึง 155 ไม่ใช่ปล่อยให้ทับ HUD
  let nearest = Infinity;
  for (let dx = -155; dx <= 155; dx++) for (let dy = -155 + Math.abs(dx); dy <= 155 - Math.abs(dx); dy++) {
    const at = { x: m.x + 18 + dx - 24, y: m.y - 96 + dy - 31 - NUMBER_RISE, w: 48, h: 31 + NUMBER_RISE };
    if (Math.abs(dx) + Math.abs(dy) < nearest && !hud.some((b) => hit(b, at))) nearest = Math.abs(dx) + Math.abs(dy);
  }
  assert.ok(nearest >= 130, `มีที่ว่างใกล้กว่า ${nearest}: กลับไปใช้เกณฑ์ 130`);
  // (G15.84) เดิม < 155 ตอนมี 7 ปุ่ม · ปุ่ม Discord เป็นปุ่มที่ 8 แถวกว้างขึ้น เลขจึงอ้อมไกลขึ้นเป็น 165
  assert.ok(Math.abs(spot.y - (m.y - 96)) + Math.abs(spot.x - (m.x + 18)) < 170, "ใกล้ตัวมอน");
  // ทั้งแถบบนจอ: ทุกจุดที่ตัวมอนไม่อยู่ใต้ HUD · เทียบกับการค้นทุกจุด (ทีละ 4 หน่วย) ด้วยราคาเดียวกัน
  let worst = 0, n = 0;
  for (let sx = 40; sx <= W - 40; sx += 30) {
    for (let sy = 30; sy <= 300; sy += 15) {
      const mob = { x: VIEW.x + sx / Z / UNIT, y: VIEW.y + sy / Z / UNIT };
      if (hud.some((b) => mob.x > b.x && mob.x < b.x + b.w && mob.y > b.y && mob.y < b.y + b.h)) continue;
      for (const crit of [false, true]) {
        const w = crit ? 96 : 48, h = crit ? 51 : 31, x0 = mob.x + 18, y0 = mob.y - 96;
        const soft = mobBoxes(mob);
        const p = placeNumber(x0, y0, w, h, soft, { maxLift: NUMBER_MAX_LIFT, side: numberSides(w), hud, rise: NUMBER_RISE });
        const box = { x: p.x - w / 2, y: p.y - h - NUMBER_RISE, w, h: h + NUMBER_RISE };
        for (const b of hud) assert.ok(!hit(b, box), `มอนที่จอ (${sx}, ${sy}) คริ ${crit}: เลขที่จอ y ${Math.round(toScreenY(p.y))}`);
        const cost = numberCost(p.x - x0, p.y - y0, p.overlap, NUMBER_MAX_LIFT);
        let brute = Infinity;
        for (let dx = -NUMBER_REACH; dx <= NUMBER_REACH; dx += 4) {
          for (let dy = -NUMBER_MAX_LIFT - 120; dy <= 2 * NUMBER_REACH - Math.abs(dx); dy += 4) {
            if (Math.abs(dx) >= brute) break;
            // ช่องห่าง NUMBER_GAP กับ HUD และป้ายแบบเดียวกับตัววาง (ชิดแต่ไม่ถึงช่องห่าง = ทับ)
            const g = NUMBER_GAP - 0.01;
            const at = { x: x0 + dx - w / 2, y: y0 + dy - h - NUMBER_RISE, w, h: h + NUMBER_RISE };
            if (hud.some((b) => hit(b, { x: at.x - g, y: at.y - g, w: at.w + 2 * g, h: at.h + 2 * g }))) continue;
            const over = soft.some((b) => hit(b, { x: at.x - g, y: y0 + dy - h - g, w: w + 2 * g, h: h + 2 * g }));
            brute = Math.min(brute, numberCost(dx, dy, over, NUMBER_MAX_LIFT));
          }
        }
        n++;
        worst = Math.max(worst, cost - brute);
      }
    }
  }
  assert.ok(n > 700, `จุดทดสอบ ${n}`);
  // ค้นทีละ 4 หน่วย (ทีละ 2 ได้ไม่เกิน 8 เช่นกัน แต่ช้า 4 เท่า): ราคาที่วางได้ต้องไม่แพงกว่าที่ดีที่สุดเกิน 8
  assert.ok(worst <= 8, `แพงกว่าที่ดีที่สุด ${worst.toFixed(1)}`);
});

test("G15.44 เลขที่ลอยอยู่: กรอบตามสูตรลอยของตัววาด · ขอบบนเผื่อระยะที่เลขแก่ไล่เลขใหม่ที่วางเหนือมัน (1.5u(1−u)²) · เลขใหม่ใต้เลขแก่ไม่ถูกไล่", () => {
  const sm = (u: number): number => u * u * (3 - 2 * u);
  for (const u0 of [0, 0.1, 1 / 3, 0.5, 0.8]) {
    let gain = 0, chase = 0;
    for (let tau = 0; tau <= 1 - u0 + 1e-9; tau += 0.001) {
      gain = Math.max(gain, sm(u0 + tau) - sm(u0) - sm(tau));
      chase = Math.min(chase, sm(u0 + tau) - sm(u0) - sm(tau));
    }
    const box = liveNumberBox(10, -100, 48, 31, u0, NUMBER_RISE);
    assert.ok(Math.abs(box.h - 31 - NUMBER_RISE * gain) < 0.05, `u ${u0}: เผื่อ ${(box.h - 31).toFixed(2)} จริง ${(NUMBER_RISE * gain).toFixed(2)}`);
    assert.ok(Math.abs(box.y + box.h - (-100 - NUMBER_RISE * sm(u0))) < 1e-9);
    assert.equal(box.x, 10 - 24);
    assert.ok(chase >= -1e-9, "เลขแก่ไม่เคยลอยช้ากว่าเลขใหม่ (เลขใหม่ข้างล่างไม่ไล่ทัน)");
  }
  assert.ok(Math.abs(liveNumberBox(0, 0, 48, 31, 1 / 3, NUMBER_RISE).h - 31 - NUMBER_RISE * 2 / 9) < 1e-9, "มากสุด 2/9 ของระยะลอย ≈ 8.7");
});

test("G15.44 placeNumber: ไม่มีอะไรทับ = จุดเดิม · ยกในเพดาน · เกินเพดานแล้วก้าวข้างนิดเดียวหรือยอมทับป้าย (ไม่เกินเพดาน)", () => {
  const o = { maxLift: NUMBER_MAX_LIFT, side: numberSides(48), rise: NUMBER_RISE };
  assert.deepEqual(placeNumber(0, -96, 48, 31, [], o), { x: 0, y: -96, overlap: false });
  // ป้ายเดียวเหนือจุดเดิม: ยกพ้นป้าย (เหมือน G15.42)
  const label = { x: -50, y: -110, w: 100, h: 18 };
  const one = placeNumber(0, -96, 48, 31, [label], o);
  assert.equal(one.x, 0);
  assert.equal(one.y, label.y - NUMBER_GAP);
  // หอคอยกรอบแคบสูงเกินเพดานตรงกลาง ก้าวข้างเดียว (38) พ้น → เลื่อนข้างแทนการปีน
  const tower = Array.from({ length: 6 }, (_, i) => ({ x: -10, y: -100 - i * 22, w: 20, h: 24 }));
  const side = placeNumber(0, -96, 48, 31, tower, o);
  // ก้าวเท่าที่พ้นขอบหอคอย + ช่องห่าง (10 + 24 + 4) ไม่ต้องเต็มก้าว 38.4
  assert.equal(Math.abs(side.x), 10 + 24 + NUMBER_GAP);
  assert.ok(-96 - side.y <= NUMBER_MAX_LIFT);
  assert.equal(side.overlap, false);
  // หอคอยกว้าง: ต้องก้าวสองก้าว (77) ถึงพ้น → ยอมทับป้ายที่จุดเดิมแทน (ใกล้สำคัญกว่าป้ายไม่ถูกทับ)
  const wideTower = tower.map((b) => ({ ...b, x: -20, w: 40 }));
  assert.deepEqual(placeNumber(0, -96, 48, 31, wideTower, o), { x: 0, y: -96, overlap: true });
  // ทุกทางทับ: ยอมทับป้าย อยู่ที่จุดเดิม ไม่ลอยหนี
  const wall = [{ x: -500, y: -400, w: 1000, h: 380 }];
  const stuck = placeNumber(0, -96, 48, 31, wall, o);
  assert.equal(stuck.overlap, true);
  assert.equal(stuck.x, 0);
  assert.ok(-96 - stuck.y <= NUMBER_MAX_LIFT);
  assert.deepEqual(numberSides(48), [38.400000000000006, -38.400000000000006, 76.80000000000001, -76.80000000000001]);
  assert.equal(NUMBER_MAX_LIFT, 80);
  // ราคา: ยกในเพดานถูก · เลื่อนข้างนิดเดียวถูกกว่าทับป้าย · ทับป้ายถูกกว่าเลื่อนไกล
  assert.deepEqual(NUMBER_COST, { side: 1, lift: 0.25, drop: 1.5, overlap: 40 });
  assert.ok(numberCost(0, -80, false, 80) < numberCost(38.4, 0, false, 80));
  assert.ok(numberCost(38.4, 0, false, 80) < numberCost(0, 0, true, 80));
  assert.ok(numberCost(0, 0, true, 80) < numberCost(76.8, 0, false, 80));
  assert.equal(numberCost(0, -100, false, 80), 80 * 0.25 + 20 * 1.5);
  assert.equal(numberCost(0, 10, false, 80), 15);
  // ลดลงพ้นป้ายตัวเอง (ป้ายกลาง y − 101 สูง 17: ฐานเลขต้อง ≥ −92.5 + 31 + 4) แพงกว่าทับป้ายที่จุดเดิม
  assert.ok(numberCost(0, -92.5 + 31 + NUMBER_GAP + 96, false, 80) > numberCost(0, 0, true, 80));
  // แถวหน้าจอ: เลขที่ทับแค่ป้ายตัวเองใต้ขอบบนจอ → ยอมทับที่จุดเดิม ไม่เลื่อนไกล
  const top: NumberBox = { x: -500, y: -1500, w: 1000, h: 1500 - 96 - 31 - NUMBER_RISE - 2 };
  const own = { x: -70, y: -110, w: 140, h: 17 };
  const near = placeNumber(0, -96, 48, 31, [own], { ...o, hud: [top] });
  assert.deepEqual(near, { x: 0, y: -96, overlap: true });
});

test("G15.44 numberKeepOut: ช่องกรอบมอน แถบตัวละคร ปุ่มลัด แผนที่ย่อ + กรอบสองเควส แชต ฮอตบาร์ เมนู · อยู่ในจอทุกขนาด HUD", () => {
  for (const [w, h] of [[1366, 768], [1920, 1080]] as const) {
    for (let pc = HUD_PERCENT.min; pc <= HUD_PERCENT.max; pc += HUD_PERCENT.step) {
      const boxes = numberKeepOut(w, h, pc);
      const b = blockRects(w, h, pc);
      assert.equal(boxes.length, 7);
      assert.deepEqual(boxes[0], monsterPanelPlace(w, h, pc).box);
      assert.ok(boxes[3]!.h > b.minimap.h, "แผนที่ย่อรวมกรอบเควสใต้มัน");
      for (const r of boxes) assert.ok(r.x >= -1 && r.y >= -1 && r.x + r.w <= w + 1 && r.y + r.h <= h + 1, `${w}×${h} @${pc}%`);
    }
  }
  assert.equal(QUEST_RAIL_PX, 163);
});

test("G15.44 world.ts / FieldScene: วางเลขทุกแบบด้วย placeNumber ที่มีเพดาน · ตัววาดของ Codex ไม่ได้กล่องมอน · ฉากส่งกรอบ HUD เป็นพิกัดจอ", () => {
  const world = read("../src/art/world/world.ts");
  assert.doesNotMatch(world, /liftNumber\(/, "ไม่มีการปีนไม่จำกัดเหลือ");
  assert.equal(world.match(/maxLift: NUMBER_MAX_LIFT/g)?.length, 4, "เลข HP เลขโล่ ป้ายโบนัส เลขที่ผู้เล่นโดน");
  assert.match(world, /const live = this\.liveNumbers\(now\);/);
  assert.match(world, /others: live, rise: NUMBER_RISE/);
  assert.match(world, /liveNumberBox\(x, base, e\.critical \? 96 : 48, e\.critical \? 51 : 31, u, NUMBER_RISE\)/);
  assert.match(world, /return numberKeepOutBoxes\(cam\.worldView, cam\.zoom, UNIT, this\.numberKeepOut\(\)\);/);
  assert.match(world, /\.\.\.\(hp\.x !== painterX \? \{ numberShift: hp\.x - painterX \} : \{\}\),/);
  assert.match(world, /const dx = typeof e\.numberShift === "number" \? e\.numberShift : 0;/);
  assert.match(world, /paintNumbers\(ctx, numbers, now, CALM, NO_MOBS\);/);
  assert.match(world, /const NO_MOBS: never\[\] = \[\];/);
  assert.match(world, /setNumberKeepOut\(read: \(\) => readonly ScreenRect\[\]\): void \{/);
  // ตัววาดโลกไม่ import อะไรของ HUD
  assert.doesNotMatch(world, /from "\.\.\/hud\/|monster-panel|v34-layout/);
  const scene = read("../src/scenes/FieldScene.ts");
  assert.match(scene, /this\.world\.setNumberKeepOut\?\.\(\(\) => numberKeepOut\(this\.scale\.width, this\.scale\.height, this\.hud\.hudPercent\?\.\(\) \?\? 85\)\);/);
  const renderer = read("../src/view/renderer.ts");
  assert.match(renderer, /setNumberKeepOut\?\(read: \(\) => readonly ScreenRect\[\]\): void;/);
  // ตัวเลขอ้างอิงยังตรงกับตัววาด
  const painter = read("../src/art/world/codex/painters.js");
  assert.match(painter, /if\(Math\.abs\(x-other\.x\)<\(width\+other\.width\)\*\.47&&y>=other\.top&&y-height<=other\.bottom\)/);
  assert.match(painter, /const occupied=mobs\.filter\(\(\[,view\]\)=>view\.visible\)/);
});
