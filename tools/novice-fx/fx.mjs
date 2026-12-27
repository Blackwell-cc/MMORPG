// (G5.85 · แชมป์ 25 ธ.ค. 2026) เอฟเฟกต์สามท่าของมือใหม่ ดัดแปลงจาก pixelfx v0.3.1 (MIT · ดู packages/client/public/art/novice-fx/NOTICE.txt)
//   ฟันฉับ   ← melee/sword-slash   : เสี้ยวดาบที่หนาตรงหัวแล้วเรียวไปหาง เส้นเงาตามหลัง ประกายปลาย (สูตรเดิมของ Sprite Fusion, Hugo Duprez)
//   โล่ผลัก   ← impacts/shield-block : แรงกระเพื่อมวิ่งจากจุดชน ขอบโล่สว่าง ของกระเด็น (สูตรเดิมของ Sprite Fusion, Hugo Duprez)
//   พักหายใจลึก ← holy/heal            : กลีบบานรอบเท้า วงแสงลอยขึ้นตามตัว ละอองวนขึ้น
// เวลาเป็นวินาที · t = 0 คือจังหวะโดนของเซิร์ฟเวอร์ (สองท่าแรก) หรือตอนกดใช้ (พักหายใจ)
import { LEAF, WOOD, CREAM, MINT, DARK, TAU, clamp, ease, fbm, lerp, mix, rand, seg, smooth, bump } from "./soft.mjs";

const DEG = Math.PI / 180;

// ---------- ฟันฉับ: หันขวา เท้าคนฟันอยู่ที่ (0, 0) ดาบปาดจากบนลงล่าง ----------
/** ต้องเท่ากับ NOVICE_SLASH_AREA: reach 210 พัด 110 องศา (ทดสอบใน novice-fx.test.ts) */
export const SLASH = { reach: 210, spread: 110, lead: 0.06, step: 0.03, frames: 14 };
const SLASH_R = SLASH.reach * 0.955, HALF = (SLASH.spread / 2) * DEG;

function crescent(s, R, W, tail, head, age, a, rim) {
  const span = head - tail;
  if (span < 0.03) return;
  s.each(-R, -R - 2, R + 2, R + 2, (x, y, put) => {
    const r = Math.hypot(x, y);
    if (r > R + 5 || r < R - W * 2.1) return;
    const u = (Math.atan2(y, x) - tail) / span;
    if (u < 0 || u > 1) return;
    // หนาสุดค่อนไปทางหัว เรียวเป็นเส้นที่หาง (สูตรเดียวกับ sword-slash)
    const w = W * Math.sin(Math.PI * u ** 1.75) ** 0.62;
    if (w < 0.4) return;
    const bend = R - 5 * Math.sin(Math.PI * u) * 0 - r, q = bend / w, fall = Math.min(1, u / 0.3);
    if (q < 0) {
      if (bend > -3.4) put(DARK, 0.42 * a * fall * (1 + bend / 3.4));
      return;
    }
    const cool = clamp(q * 0.9 + age * 0.55 - u * 0.16);
    if (q <= 1) {
      const c = q < rim ? mix(CREAM[4], CREAM[2], q / rim) : mix(mix(CREAM[2], LEAF[4], clamp((q - rim) * 4)), LEAF[2], cool);
      const grain = 0.86 + 0.14 * fbm(u * 13, q * 2.6, 7, 2);
      put(c, a * fall * smooth(0, 0.1, q) ** 0.4 * (1 - smooth(0.5, 1, q)) ** 0.9 * grain);
    }
    // แสงเขียวจางด้านใน ให้รู้ว่าปาดมาจากตัว
    if (q > 0.3) put(LEAF[3], a * fall * 0.17 * (1 - smooth(0.3, 2.1, q)));
  });
}

export function slash(s, t) {
  const u = t + SLASH.lead, sweep = SLASH.lead + 0.02, hold = 0.05, trail = 0.17;
  if (u < 0) return;
  // เริ่มที่ปลายดาบ (ราว 95 จากเท้า) แล้วพุ่งออกถึงสุดระยะหลังจังหวะโดนไม่ถึงหนึ่งในยี่สิบวินาที (เซิร์ฟเวอร์ตัดสินทั้งพัดตอนโดน)
  const far = lerp(0.46, 1, ease.outQuad(clamp(u / 0.1))), R = SLASH_R * far;
  const head = -HALF + 2 * HALF * ease.outQuad(clamp(u / sweep)), tailK = smooth(sweep + hold * 0.4, sweep + hold + trail, u);
  const tail = -HALF + 2 * HALF * tailK * 0.93, age = clamp(u / 0.29), fade = 1 - smooth(0.15, 0.29, u);
  // เส้นลมด้านใน ตามหลังดาบหนึ่งจังหวะ
  for (const [k, w, lag, a] of [[0.82, 5.5, 0.12, 0.7], [0.68, 3.2, 0.24, 0.48]]) {
    const h = lerp(-HALF, head, 1 - lag * 0.5), l = lerp(tail, h, lag);
    if (h - l < 0.08) continue;
    const pts = Array.from({ length: 26 }, (_, i) => { const g = lerp(l, h, i / 25), r = SLASH.reach * far * (k - 0.02 * (i / 25)); return [Math.cos(g) * r, Math.sin(g) * r]; });
    s.stroke(pts, w, (v) => mix(LEAF[3], CREAM[3], v), (v) => a * fade * Math.min(1, v * 2.2));
  }
  crescent(s, R, 27 * (0.62 + 0.38 * far) * (1 - tailK * 0.5), tail, head, age, fade, 0.2);
  // ประกายที่ปลายดาบตอนถึงขอบ
  const g = u - sweep * 0.7;
  if (g > 0 && g < 0.18) {
    const x = Math.cos(HALF * 0.93) * (R - 7), y = Math.sin(HALF * 0.93) * (R - 7), k = Math.sin(Math.PI * (g / 0.18) ** 0.6);
    s.glow(x, y, 18 * k + 2, LEAF[4], 0.5 * k);
    s.star(x, y, 15 * k + 1, CREAM[4], 0.95 * k, 0.4, 0.2);
  }
  // (G5.110 เจ้าของสั่ง 28 ธ.ค.) ใบไม้หลุดจากคมดาบ ปลิวออกไปข้างหน้าแล้วหมุนร่วง: ใบใหญ่ 10 ใบ ใบเล็ก 9 ใบ
  const leaves = (n, seed, size, reachOut, life0) => {
    for (let i = 0; i < n; i++) {
      const q = n > 1 ? i / (n - 1) : 0.5, at = lerp(-HALF * 0.88, HALF * 0.92, q) + (rand(i, seed) - 0.5) * 0.12;
      const t0 = sweep * clamp((at + HALF) / (2 * HALF)) * 0.75, life = life0 + rand(i, seed + 1) * 0.1, k = (u - t0) / life;
      if (k <= 0 || k >= 1) continue;
      const e = ease.outQuad(k), r = R - 14 - rand(i, seed + 2) * 30 + e * reachOut * (0.5 + 0.5 * rand(i, seed + 3));
      const swing = at + e * (0.05 + 0.15 * rand(i, seed + 4)) + Math.sin(k * 6 + i * 1.7) * 0.035;
      const spin = swing + 0.9 + rand(i, seed + 5) * 2.2 + k * (2.6 + 1.8 * rand(i, seed + 6)) * (i % 2 ? 1 : -1);
      const len = size * (0.82 + 0.4 * rand(i, seed + 7)) * (1 - 0.22 * k), a = Math.min(1, k * 9) * (1 - smooth(0.68, 1, k));
      s.leaf(Math.cos(swing) * r, Math.sin(swing) * r, len, spin, a, LEAF, Math.cos(k * 7 + i * 1.3));
    }
  };
  leaves(10, 31, 35, 88, 0.29);
  leaves(9, 47, 18, 70, 0.22);
  for (let i = 0; i < 12; i++) {
    const at = -HALF * 0.85 + rand(i, 21) * HALF * 1.8, t0 = 0.05 + rand(i, 22) * 0.06, k = (u - t0) / (0.16 + 0.1 * rand(i, 23));
    if (k < 0 || k > 1) continue;
    const r = R - 5 + ease.outQuad(k) * 14 - rand(i, 24) * 22;
    s.disc(Math.cos(at + k * 0.08) * r, Math.sin(at + k * 0.08) * r, 2.1 * (1 - k * 0.6), 2.1 * (1 - k * 0.6), i % 3 ? CREAM[3] : LEAF[4], 0.95 * (1 - k), 0.6);
  }
}

// ---------- โล่ผลัก: หน้าโล่ไม้ (วาดตรง ๆ เกมเอียงตามทิศ) ----------
export const PUSH = { step: 0.045, frames: 9 };
const RIM = 45;

export function shield(s, t) {
  const pop = ease.outBack(clamp((t + 0.03) / 0.09), 1.6), fade = 1 - smooth(0.17, 0.38, t), R = RIM * lerp(0.62, 1, pop) * (1 + 0.1 * smooth(0.1, 0.4, t));
  if (fade <= 0) return;
  const flash = 1 - smooth(0, 0.1, t);
  s.glow(0, 0, R * 1.5, CREAM[1], 0.42 * fade * (0.55 + flash * 0.45));
  s.each(-R - 4, -R - 4, R + 4, R + 4, (x, y, put) => {
    const r = Math.hypot(x, y) / R;
    if (r > 1.05) return;
    if (r > 1) return put(WOOD[0], 0.75 * fade * (1 - (r - 1) / 0.05));
    const lit = clamp(0.62 - (x * 0.35 + y * 0.75) / R * 0.62);
    if (r > 0.83) {
      // ขอบโล่: ทองอ่อน สว่างด้านบนซ้าย
      const v = (r - 0.83) / 0.17, k = 1 - Math.abs(v - 0.45) * 1.7;
      return put(mix(WOOD[2], mix(CREAM[1], CREAM[4], lit), clamp(k * 0.75 + lit * 0.35)), 0.96 * fade);
    }
    if (r > 0.79) return put(WOOD[0], 0.8 * fade);
    // แผ่นไม้ห้าแผ่น ลายไม้ตามยาว
    const px = (x / R + 0.83) / 0.332, plank = Math.floor(px), f = px - plank, seam = Math.min(f, 1 - f) * 0.332 * R;
    const grain = fbm(x * 0.32 + plank * 9, y * 0.05 + plank * 3, 11, 3), tone = 0.36 + 0.13 * ((plank * 37) % 5 / 4 - 0.5) + grain * 0.2 + (lit - 0.5) * 0.5;
    let c = mix(mix(WOOD[2], WOOD[3], clamp(tone * 2)), WOOD[5], clamp(tone * 2 - 0.9));
    if (seam < 1.3) c = mix(WOOD[1], c, seam / 1.3);
    // ปุ่มกลางโล่
    if (r < 0.25) c = r > 0.21 ? WOOD[0] : mix(CREAM[0], CREAM[4], clamp(0.75 - (x * 0.5 + y) / (R * 0.25) * 0.55));
    // แรงกระเพื่อมสองวงวิ่งจากกลางออกขอบ (shield-block)
    for (const [t0, k0] of [[0, 1], [0.09, 0.6]]) {
      const k = t - t0 + 0.02, front = k * 6.2;
      if (k > 0 && front < 1.2) c = mix(c, CREAM[4], k0 * 0.85 * Math.max(0, 1 - Math.abs(r - front) / 0.13));
    }
    put(mix(c, CREAM[4], flash * 0.34), 0.95 * fade);
  });
  // ใบอ่อนสองใบบนโล่ = ตราของมือใหม่
  if (R > 30) {
    s.leaf(-R * 0.17, -R * 0.47, R * 0.42, -2.35, fade * (1 - flash * 0.6), LEAF, 1);
    s.leaf(R * 0.17, -R * 0.47, R * 0.42, -0.8, fade * (1 - flash * 0.6), LEAF, -1);
  }
}

/** แรงผลัก: หันขวา จุดชนอยู่ที่ (0, 0) */
export function shove(s, t) {
  const k = clamp(t / 0.36), e = ease.outCubic(k), fade = 1 - smooth(0.4, 1, k);
  // ฝุ่นดินสีครีม
  for (let i = 0; i < 9; i++) {
    const a = (i / 8 - 0.5) * 2.3, v = 48 + rand(i, 41) * 46, d = 12 + ease.outQuad(k) * v;
    s.puff(Math.cos(a) * d, Math.sin(a) * d, (7 + rand(i, 42) * 6) * (0.6 + e * 0.9), 0.5 * (1 - smooth(0.25, 1, k)), CREAM[2], WOOD[4], i);
  }
  // คลื่นผลักสองเสี้ยว
  for (const [r0, r1, w, a, lag] of [[18, 92, 15, 0.95, 0], [10, 70, 8, 0.65, 0.12]]) {
    const kk = clamp((k - lag) / (1 - lag)), ee = ease.outCubic(kk), R = lerp(r0, r1, ee), h = 1.02;
    if (kk <= 0) continue;
    s.each(-4, -R - 4, R + 4, R + 4, (x, y, put) => {
      const r = Math.hypot(x, y), g = Math.atan2(y, x) / h;
      if (Math.abs(g) >= 1 || r > R + 2.4) return;
      const ww = w * Math.cos(g * Math.PI / 2) ** 0.8 * (1 - kk * 0.55), q = (R - r) / ww;
      if (q < 0) return put(WOOD[0], 0.45 * a * fade * (1 - (r - R) / 2.4) * Math.cos(g * Math.PI / 2));
      if (q < 1) put(q < 0.25 ? CREAM[4] : mix(CREAM[2], CREAM[0], q), a * fade * (1 - smooth(0.35, 1, q)));
    });
  }
  // ประกายชนตรงกลาง
  if (t < 0.13) s.glow(2, 0, 34 * (1 - t / 0.16), CREAM[2], 0.7), s.star(4, 0, 46 * (1 - t / 0.13), CREAM[4], 1, 0.35, 0.24);
  // เศษไม้และใบไม้กระเด็น
  for (let i = 0; i < 11; i++) {
    const a = ((i * 0.618) % 1 - 0.5) * 2.2, life = 0.26 + rand(i, 51) * 0.12, kk = t / life;
    if (kk > 1) continue;
    const d = 14 + ease.outQuad(kk) * (56 + rand(i, 52) * 40), x = Math.cos(a) * d, y = Math.sin(a) * d, op = 1 - smooth(0.6, 1, kk);
    if (i % 3 === 2) s.leaf(x, y, 15, a + kk * 4 + i, op, LEAF, Math.cos(kk * 6 + i));
    else s.chip(x, y, 15 + rand(i, 53) * 10, a + kk * (i % 2 ? 5 : -5), op, 3 + (i % 2));
  }
}

// ---------- พักหายใจลึก: เท้าอยู่ที่ (0, 0) ตัวสูงราว 140 · back = หลังตัว ----------
export const BREATH = { step: 0.07, frames: 18 };
const FLAT = 0.34, TOP = -128;

export function breath(s, t, back) {
  const side = back ? (z) => z < 0 : (z) => z >= 0;
  const open = smooth(0, 0.22, t) * (1 - smooth(0.85, 1.22, t));
  if (back) {
    // แอ่งแสงเขียวที่พื้น
    s.each(-60, -24, 60, 24, (x, y, put) => {
      const d = Math.hypot(x / 58, y / (58 * FLAT));
      if (d < 1) put(mix(MINT[4], MINT[2], d), 0.62 * open * (1 - d) ** 1.1);
    });
  }
  // ใบไม้บานรอบเท้า (กลีบบัวของ holy/heal)
  for (let i = 0; i < 9; i++) {
    const g = (i / 9) * TAU + 0.25 + t * 0.35, z = Math.sin(g), k = ease.outBack(seg(t, 0.02 + ((i * 4) % 9) * 0.018, 0.3 + ((i * 4) % 9) * 0.018), 1.5) * (1 - smooth(0.82, 1.12, t));
    if (!side(z) || k < 0.04) continue;
    const r = 27 + 13 * k, lean = Math.cos(g);
    s.leaf(Math.cos(g) * r, z * r * FLAT - 5.5 * k, (17 + 5 * Math.abs(lean)) * Math.min(1.1, k), Math.atan2(-0.62 + z * 0.5, lean), Math.min(1, k * 1.4) * (back ? 0.8 : 1), LEAF, 0.55 + 0.45 * Math.abs(z));
  }
  // วงลมหายใจลอยขึ้นตามตัว สองวงห่างกันหนึ่งจังหวะ
  for (const [t0, t1, a, w] of [[0.14, 0.72, 1, 3.7], [0.3, 0.92, 0.72, 2.6]]) {
    const k = seg(t, t0, t1);
    if (k <= 0 || k >= 1) continue;
    const y = lerp(-4, TOP, ease.inOutSine(k)), r = lerp(43, 25, k) * (0.8 + 0.2 * smooth(0, 0.12, k)), al = a * bump01(k) * (back ? 0.62 : 1);
    s.oval(0, y, r, r * FLAT, w * 3.4, MINT[2], (g) => 0.34 * al * (0.6 + 0.4 * Math.abs(Math.sin(g))), side);
    s.oval(0, y, r, r * FLAT, w, MINT[5], (g) => al * (0.55 + 0.45 * Math.abs(Math.sin(g))), side);
    if (!back) s.oval(0, y + 3.4, r * 0.99, r * FLAT, w * 0.6, MINT[2], 0.75 * al, side);
  }
  // สายลมสองเส้นวนขึ้นรอบตัว
  for (const [ph, a] of [[0, 1], [Math.PI, 0.85]]) {
    const head = seg(t, 0.18, 0.95), tail = seg(t, 0.42, 1.2);
    if (head <= tail) continue;
    let run = [];
    const flush = () => {
      if (run.length > 3) s.stroke(run.map((p) => p.slice(0, 2)), (u) => 8.5 * Math.sin(Math.PI * lerp(run[0][2], run.at(-1)[2], u)) ** 0.8, MINT[4], (u) => (back ? 0.5 : 0.78) * a * Math.sin(Math.PI * lerp(run[0][2], run.at(-1)[2], u)));
      run = [];
    };
    for (let i = 0; i <= 60; i++) {
      const v = i / 60, h = lerp(tail, head, v), g = ph + h * 7.6, r = lerp(41, 21, h), z = Math.sin(g);
      if (side(z)) run.push([Math.cos(g) * r, lerp(2, TOP - 4, h) + z * r * FLAT, v]);
      else flush();
    }
    flush();
  }
  // ละอองกับใบเล็กลอยขึ้น
  for (let i = 0; i < 16; i++) {
    const t0 = 0.16 + (i / 16) * 0.55, life = 0.42 + rand(i, 61) * 0.2, k = (t - t0) / life;
    if (k < 0 || k > 1) continue;
    const g = i * 2.4 + k * 2.6, r = 21 + rand(i, 62) * 23, z = Math.sin(g);
    if (!side(z)) continue;
    const x = Math.cos(g) * r, y = lerp(-4 - rand(i, 63) * 60, -62 - rand(i, 63) * 66, ease.outQuad(k)) + z * r * FLAT, op = bump01(k) * (back ? 0.7 : 1);
    if (i % 4 === 1) s.leaf(x, y, 11, g + k * 3, op, LEAF, Math.cos(k * 7 + i));
    else {
      s.glow(x, y, 6.5, MINT[3], 0.5 * op);
      s.disc(x, y, 1.9, 1.9, i % 3 ? MINT[6] : CREAM[2], op, 0.7);
    }
  }
}
const bump01 = (k) => Math.min(1, smooth(0, 0.16, k) * (1 - smooth(0.72, 1, k)) * 1.02);

// ---------- โดนมอน: ดาวครีมกับใบไม้แตก (ใช้ทั้งฟันฉับและโล่ผลัก) ----------
export const HIT = { step: 0.04, frames: 8 };
export function hit(s, t) {
  const k = clamp(t / 0.32), e = ease.outCubic(k);
  if (k < 0.62) s.oval(0, 0, 9 + 25 * e, 7 + 19 * e, 4.4 * (1 - k) + 0.8, mix(CREAM[3], LEAF[4], k), 0.85 * (1 - k / 0.62));
  s.glow(0, 0, 27 * (1 - k * 0.6), CREAM[1], 0.55 * (1 - k));
  if (k < 0.5) s.star(0, 0, 38 * (1 - k / 0.5) ** 0.7, CREAM[4], 1, 0.3, 0.25);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.5 + rand(i, 71) * 0.5, d = 9 + e * (19 + rand(i, 72) * 11), op = 1 - smooth(0.55, 1, k);
    if (i % 2) s.leaf(Math.cos(a) * d, Math.sin(a) * d * 0.85, 12, a + k * 2.2, op, LEAF, Math.cos(k * 4 + i));
    else s.stroke([0, 0.33, 0.66, 1].map((q) => [Math.cos(a) * (d - 5 + q * 11), Math.sin(a) * (d - 5 + q * 11) * 0.85]), 3.4, CREAM[3], op);
  }
}

/** แสงบนใบดาบตอนฟันฉับ: วางจากโคนดาบ (0, 0) ไปปลาย (100, 0) */
export function gleam(s) {
  const at = (u) => [u * 104 - 2, 0];
  const pts = Array.from({ length: 12 }, (_, i) => at(i / 11));
  s.stroke(pts, (u) => 25 * Math.sin(Math.PI * (0.12 + u * 0.8)) ** 1.1, LEAF[3], 0.36);
  s.stroke(pts, (u) => 11 * Math.sin(Math.PI * (0.1 + u * 0.86)), LEAF[5], 0.72);
  s.stroke(pts, (u) => 4.4 * Math.sin(Math.PI * (0.1 + u * 0.87)), CREAM[4], 0.95);
  s.star(96, 0, 17, CREAM[4], 0.95, 0.3, 0.2);
}
