export async function createFang(sources){
// Generated with node tools/assassin-art.mjs from G5.107. Edit the rig source, then rebuild.

// previews/warrior-rig-v99/skeleton.mjs
var RAD = Math.PI / 180;
var REST = {
  x: 0,
  y: -151,
  lean: 0,
  nod: 0,
  near: [-57, -22, 0],
  far: [51, -24, 0],
  arm: [113, -9, 34],
  off: [86, -42, -5]
};
var sizes = { upper: 50, fore: 47, thigh: 70, shin: 64 };
function at(o, x, y, a = 0) {
  const t = o.a * RAD, s = Math.sin(t), c = Math.cos(t);
  return { x: o.x + x * c - y * s, y: o.y + x * s + y * c, a: o.a + a };
}
function bearing(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x) / RAD;
}
function leg(hip, [x, y, angle]) {
  const dx = x - hip.x, dy = y - hip.y;
  const a = sizes.thigh, b = sizes.shin, d = Math.min(a + b, Math.max(Math.abs(a - b) + 1e-3, Math.hypot(dx, dy)));
  const bend = Math.acos(Math.min(1, Math.max(-1, (d * d + a * a - b * b) / (2 * d * a)))) / RAD;
  const thigh2 = { ...hip, a: bearing(hip, { x, y }) - bend };
  const knee = at(thigh2, a, 0);
  knee.a = bearing(knee, { x, y });
  const ankle = { ...at(knee, b, 0), a: angle };
  return { hip: thigh2, knee, ankle };
}
function arm(torso2, x, y, [angle, bend, wrist]) {
  const shoulder = at(torso2, x, y, angle), elbow = at(shoulder, sizes.upper, 0, bend);
  const hand2 = at(elbow, sizes.fore, 0, wrist - angle - bend);
  return { shoulder, elbow, hand: hand2 };
}
function solve(pose2 = {}) {
  const p = { ...REST, ...pose2 }, root = { x: p.x, y: p.y, a: 0 }, chest = { ...root, a: p.lean };
  const neck = at(chest, 0, -119, p.nod), head3 = at(neck, 0, -87);
  const right = arm(chest, -49, -85, p.arm), left = arm(chest, 49, -82, p.off);
  return { root, chest, neck, head: head3, right, left, near: leg(at(root, -29, 0), p.near), far: leg(at(root, 30, -1), p.far) };
}
function blend(a, b, t) {
  const r = {};
  for (const k in REST) {
    const v = a[k] ?? REST[k], w = b[k] ?? REST[k];
    r[k] = Array.isArray(v) ? v.map((n, i) => n + (w[i] - n) * t) : v + (w - v) * t;
  }
  return r;
}
function track(keys3, ms) {
  let k = 0;
  while (k < keys3.length - 2 && ms > keys3[k + 1][0]) k++;
  const [t0, p] = keys3[k], [t1, q] = keys3[k + 1];
  const t = Math.max(0, Math.min(1, (ms - t0) / (t1 - t0)));
  function value(i, name, j) {
    const v = keys3[i][1][name] ?? REST[name];
    return j == null ? v : v[j];
  }
  function slope(i, name, j) {
    if (i === 0 || i === keys3.length - 1) return 0;
    const s = (value(i, name, j) - value(i - 1, name, j)) / (keys3[i][0] - keys3[i - 1][0]);
    const h = (value(i + 1, name, j) - value(i, name, j)) / (keys3[i + 1][0] - keys3[i][0]);
    return s * h <= 0 ? 0 : 2 * s * h / (s + h);
  }
  const pose2 = blend(p, q, t * t * (3 - 2 * t));
  for (const key of Object.keys(pose2)) {
    const d = (j) => t * (1 - t) * (t1 - t0) * ((1 - t) * slope(k, key, j) - t * slope(k + 1, key, j));
    if (Array.isArray(pose2[key])) pose2[key] = pose2[key].map((v, j) => v + d(j));
    else pose2[key] += d(null);
  }
  return pose2;
}

// packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99/skeleton.mjs
var RAD2 = Math.PI / 180;
var REST2 = {
  x: 0,
  y: -151,
  lean: 0,
  nod: 0,
  near: [-57, -22, 0],
  far: [51, -24, 0],
  arm: [113, -9, 34],
  off: [86, -42, -5]
};
var sizes2 = { upper: 50, fore: 47, thigh: 70, shin: 64 };
function at2(o, x, y, a = 0) {
  const t = o.a * RAD2, s = Math.sin(t), c = Math.cos(t);
  return { x: o.x + x * c - y * s, y: o.y + x * s + y * c, a: o.a + a };
}
function bearing2(a, b) {
  return Math.atan2(b.y - a.y, b.x - a.x) / RAD2;
}
function leg2(hip, [x, y, angle]) {
  const dx = x - hip.x, dy = y - hip.y;
  const a = sizes2.thigh, b = sizes2.shin, d = Math.min(a + b, Math.max(Math.abs(a - b) + 1e-3, Math.hypot(dx, dy)));
  const bend = Math.acos(Math.min(1, Math.max(-1, (d * d + a * a - b * b) / (2 * d * a)))) / RAD2;
  const thigh2 = { ...hip, a: bearing2(hip, { x, y }) - bend };
  const knee = at2(thigh2, a, 0);
  knee.a = bearing2(knee, { x, y });
  const ankle = { ...at2(knee, b, 0), a: angle };
  return { hip: thigh2, knee, ankle };
}
function arm2(torso2, x, y, [angle, bend, wrist]) {
  const shoulder = at2(torso2, x, y, angle), elbow = at2(shoulder, sizes2.upper, 0, bend);
  const hand2 = at2(elbow, sizes2.fore, 0, wrist - angle - bend);
  return { shoulder, elbow, hand: hand2 };
}
function solve2(pose2 = {}) {
  const p = { ...REST2, ...pose2 }, root = { x: p.x, y: p.y, a: 0 }, chest = { ...root, a: p.lean };
  const neck = at2(chest, 0, -119, p.nod), head3 = at2(neck, 0, -87);
  const right = arm2(chest, -49, -85, p.arm), left = arm2(chest, 49, -82, p.off);
  return { root, chest, neck, head: head3, right, left, near: leg2(at2(root, -29, 0), p.near), far: leg2(at2(root, 30, -1), p.far) };
}

// packages/client/src/art/world/codex/warrior-v99g/warrior-gait-v99c/gait.mjs
var scale = 0.228 * 1.23;
var profiles = {
  walk: { stride: 280, period: 950, contact: 0.565, flat: 0.092, roll: 0.385, heel: -10, toe: 34, lead: 63 },
  jog: { stride: 1400 / 3, period: 1400 / 3 * scale / 220 * 1e3, contact: 0.324, flat: 0.059, roll: 0.17, heel: -6, toe: 39, lead: 63 }
};
var phase = (x) => x - Math.floor(x);
var ease = (x) => x * x * (3 - 2 * x);
var TAU = Math.PI * 2;
function sole(width) {
  const step = 0.25, table = [];
  let arc = 0;
  for (let i = -80; i <= 260; i++) {
    const a = i * step * RAD2;
    let high = -Infinity;
    for (let k = 0; k <= 160; k++) {
      const t = k / 160, u = 1 - t;
      const x = -30 * u ** 3 - 60 * t * u * u + 3 * (width - 16) * t * t * u + (width - 1) * t ** 3;
      high = Math.max(high, x * Math.sin(a) + (16 + 18 * t * u) * Math.cos(a));
    }
    const depth = high + 1.95;
    if (table.length) arc += 0.5 * (depth + table.at(-1).depth) * step * RAD2;
    table.push({ depth, arc });
  }
  return (angle) => {
    const k = angle / step + 80, i = Math.floor(k), t = k - i, a = table[i], b = table[i + 1];
    return [a.arc + (b.arc - a.arc) * t - table[80].arc, a.depth + (b.depth - a.depth) * t];
  };
}
var support = [sole(54), sole(63)];
function swing(g, side) {
  const start = g.lead - g.stride * g.contact + support[side](g.toe)[0];
  const end = g.lead + support[side](g.heel)[0];
  const keys3 = g === profiles.walk ? [
    [0.635, -87, 9, 39, 46, 180, -21],
    [0.753, -23, 21, 16, 776, 0, -278],
    [0.84, 39, 16, -5, 550, -92, -168],
    [0.905, 64, 10, -12, 182, -140, -25]
  ] : [
    [0.418, -94, 20, 55, 0, 164, 73],
    [0.505, -83, 27, 63, 343, 2, -59],
    [0.645, -10, 23, 31, 644, 41, -298],
    [0.77, 57, 33, -2, 331, -88, -172],
    [0.875, 75, 19, -12, -12, -215, 2]
  ];
  keys3.unshift([g.contact, start, 0, g.toe, -g.stride, 0, 0]);
  keys3.push([1, end, 0, g.heel, -g.stride, 0, 0]);
  return (p) => {
    let i = 0;
    while (p > keys3[i + 1][0]) i++;
    const a = keys3[i], b = keys3[i + 1], span = b[0] - a[0], t = (p - a[0]) / span;
    return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * ease(t) + span * t * (1 - t) * ((1 - t) * a[k + 3] - t * b[k + 3]));
  };
}
var swings = Object.fromEntries(Object.entries(profiles).map(([name, g]) => [name, [swing(g, 0), swing(g, 1)]]));
function target(name, p, side) {
  const g = profiles[name];
  let x, clearance = 0, angle;
  if (p <= g.contact) {
    angle = p < g.flat ? g.heel * (1 - ease(p / g.flat)) : p <= g.roll ? 0 : g.toe * ease((p - g.roll) / (g.contact - g.roll));
    x = g.lead - g.stride * p + support[side](angle)[0];
  } else [x, clearance, angle] = swings[name][side](p);
  return [x + (side ? 16 : -16), -support[side](angle)[1] - clearance - side * 3, angle];
}
function limb(r, name, p, side) {
  const sign = side ? 1 : -1;
  const x = r.root.x + sign * 16 + 8 * Math.cos(TAU * p) + 5 * Math.max(0, Math.cos(TAU * (p + 0.048))) ** 4;
  const y = r.root.y + 1.6 * Math.sin(TAU * p) - side * 2;
  const leg3 = solve2({ x: x + 29, y, near: target(name, p, side) }).near;
  if (leg3.knee.a < 0) leg3.knee.a += 360;
  return leg3;
}
function locomotion(name, distance) {
  const g = profiles[name], run = name === "jog", p = phase(distance / (g.stride * scale));
  const t = TAU * p, weight = Math.cos(2 * t - (run ? 1.34 : 1.23));
  const bob = (run ? 9 : 5.8) * weight;
  const lean = (run ? 6 : 1.8) + (run ? 1.6 : 1.05) * Math.sin(2 * t - 0.8) + 0.6 * Math.cos(t);
  const swing2 = Math.cos(t - 0.14), follow = Math.cos(t - 0.48);
  const r = solve2({
    x: 2.1 * Math.sin(t - 0.6) + 1.5 * Math.sin(2 * t - 0.5),
    y: (run ? -138.8 : -144) + bob,
    lean,
    nod: -0.74 * lean + 0.8 * Math.sin(2 * t - 1.9),
    arm: [
      (run ? 111 : 106) + (run ? 26 : 18) * swing2,
      (run ? -32 : -16) + 7 * follow,
      (run ? 21 : 28) + 6 * Math.cos(t - 0.64) + 2 * Math.sin(2 * t - 0.35)
    ],
    off: [82 - (run ? 15 : 11) * swing2, -41 - 4 * follow, -7 - 4 * Math.cos(t - 0.45)]
  });
  r.near = limb(r, name, p, 0);
  r.far = limb(r, name, phase(p + 0.5), 1);
  const twist2 = 4.3 * Math.cos(t + 0.08);
  for (const b of [r.right, r.left]) {
    for (const joint2 of Object.values(b)) joint2.x += b === r.right ? -twist2 : twist2;
  }
  const settle = (run ? 1.9 : 1.15) * (Math.cos(2 * t - 2.06) - 1.35 * weight);
  for (const j of [r.chest, ...Object.values(r.right), ...Object.values(r.left)]) j.y += settle;
  const followY = settle - 0.14 * bob;
  r.neck.y += followY;
  r.head.y += followY;
  return r;
}

// packages/client/src/art/world/stride-lean.ts
function leanStride(r, role, phase2, weight) {
  if (weight <= 0) return r;
  const t = 2 * Math.PI * phase2;
  const pitch = role === "warrior" ? 12 : role === "novice" ? 11 : 13;
  const lean = weight * (pitch + 1.35 * Math.sin(2 * t - 0.65) + 0.45 * Math.cos(t) - r.chest.a);
  const rad2 = lean * Math.PI / 180, cos = Math.cos(rad2), sin = Math.sin(rad2);
  const rotate = (p) => {
    const x = p.x - r.chest.x, y = p.y - r.chest.y;
    return { x: r.chest.x + x * cos - y * sin, y: r.chest.y + x * sin + y * cos, a: p.a + lean };
  };
  const neck = rotate(r.neck);
  const nod = weight * (5.6 + 0.65 * Math.sin(2 * t - 1.25) - r.neck.a);
  neck.a = r.neck.a + nod;
  const angle = nod * Math.PI / 180, dx = r.head.x - r.neck.x, dy = r.head.y - r.neck.y;
  const head3 = {
    x: neck.x + dx * Math.cos(angle) - dy * Math.sin(angle),
    y: neck.y + dx * Math.sin(angle) + dy * Math.cos(angle),
    a: r.head.a + nod
  };
  const arm4 = (a) => ({
    shoulder: rotate(a.shoulder),
    elbow: rotate(a.elbow),
    hand: { ...rotate(a.hand), a: a.hand.a }
  });
  const left = arm4(r.left);
  const pose2 = { ...r, chest: { ...r.chest, a: r.chest.a + lean }, neck, head: head3, left, right: arm4(r.right) };
  for (const key of ["nock", "tail"]) {
    const p = r[key];
    if (p) pose2[key] = { ...p, x: p.x + left.hand.x - r.left.hand.x, y: p.y + left.hand.y - r.left.hand.y };
  }
  return pose2;
}

// previews/warrior-rig-v99/rise.mjs
var keys = [
  [0, {}],
  [220, { x: -4, y: -147, lean: 1, nod: -2, arm: [117, -8, 31], off: [85, -42, -5] }],
  [440, { x: -13, y: -129, lean: 8, nod: -6, arm: [139, -20, 39], off: [68, -51, -8], far: [69, -49, -10] }],
  [645, { x: -17, y: -118, lean: 15, nod: -9, arm: [153, -21, 24], off: [57, -57, -4], far: [94, -24, 0] }],
  [760, { x: -2, y: -118, lean: 18, nod: -11, arm: [124, -29, 30], off: [68, -48, -7], far: [94, -24, 0] }],
  [845, { x: 15, y: -119, lean: 14, nod: -10, arm: [76, -37, 23], off: [87, -35, -13], far: [94, -24, 0] }],
  [935, { x: 32, y: -124, lean: 8, nod: -8, arm: [26, -25, -18], off: [99, -36, -13], far: [94, -24, 0] }],
  [980, { x: 32, y: -124, lean: 8, nod: -8, arm: [26, -25, -18], off: [99, -36, -13], far: [94, -24, 0] }],
  [1120, { x: 21, y: -138, lean: -9, nod: 1, arm: [13, -13, -46], off: [88, -41, -8], far: [94, -24, 0] }],
  [1260, { x: 15, y: -138, lean: -8, nod: 4, arm: [14, -14, -44], off: [79, -38, -8], far: [94, -24, 0] }],
  [1500, { x: 8, y: -128, lean: 1, nod: 0, arm: [42, -28, -19], off: [87, -36, -2], far: [94, -24, 0] }],
  [1790, { x: -6, y: -137, lean: 4, nod: -2, arm: [94, -21, 22], off: [86, -38, -3], far: [73, -43, -8] }],
  [2050, { x: 0, y: -149, lean: 0, nod: 0, arm: [115, -10, 36], off: [86, -42, -5] }],
  [2240, {}]
];
var rise = { label: "\u0E15\u0E27\u0E31\u0E14\u0E08\u0E31\u0E19\u0E17\u0E23\u0E4C", duration: 2240, timesMs: [0, 645, 935, 2240], pose: (ms) => track(keys, ms) };

// previews/warrior-rig-v99b/motion.mjs
var cycle = 148 * 1.23 / 220 * 1e3;
var align = 0.44;
var travel = 148 / 0.228;
var plant = 0.19;
var knots = [
  [0, plant * travel / 2, -22, 0, -travel, 0, 0],
  [plant, -plant * travel / 2, -22, 0, -travel, 0, 0],
  [0.245, -91, -50, 29, -372, -440, 415],
  [0.33, -105, -88, 60, 0, -203, 170],
  [0.412, -94, -96, 67, 253, 0, 0],
  [0.532, -44, -82, 52, 562, 129, -262],
  [0.68, 40, -64, 9, 510, 127, -224],
  [0.79, 83, -54, -12, 223, 105, -120],
  [0.858, 91, -47, -17, 0, 105, 0],
  [0.93, 85, -36, -13, -248, 236, 171],
  [1, plant * travel / 2, -22, 0, -travel, 0, 0]
];
function footPhase(p, side) {
  let i = 0;
  while (i < knots.length - 2 && p > knots[i + 1][0]) i++;
  const a = knots[i], b = knots[i + 1], h = b[0] - a[0], u = (p - a[0]) / h;
  const [dx, y, angle] = [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * u * u * (3 - 2 * u) + h * u * (1 - u) * ((1 - u) * a[k + 3] - u * b[k + 3]));
  return [dx + (side === 1 ? 30 : -29), y - (side === 1 ? 2 : 0), angle];
}
function stridePose(ms) {
  const p = (ms / cycle + align) % 1;
  return { y: -135, near: footPhase(p, -1), far: footPhase((p + 0.5) % 1, 1) };
}
function liftTorso(r, dy) {
  for (const joint2 of [r.neck, r.head, r.chest, ...Object.values(r.left), ...Object.values(r.right)]) joint2.y += dy;
  return r;
}
var arcKeys = keys.map(([ms, p]) => [ms, { ...p }]);
var tune = (ms, changes) => Object.assign(arcKeys.find(([t]) => t === ms)[1], changes);
tune(440, { arm: [140, -22, 30] });
tune(645, { arm: [151, -20, 23], off: [57, -58, -3] });
tune(760, { arm: [124, -29, 30] });
tune(845, { arm: [78, -31, 20], lean: 13 });
tune(935, { arm: [30, -22, -16], lean: 7 });
tune(980, { arm: [23, -19, -24], lean: 4, nod: -6, off: [99, -36, -12] });
tune(1120, { arm: [13, -13, -45], lean: -8 });
tune(1260, { arm: [16, -13, -42], lean: -7 });
tune(1500, { arm: [52, -27, -13], lean: 1 });
tune(1790, { arm: [100, -18, 25], lean: 4 });
var weights = [1, 4, 10, 16, 19, 16, 10, 4, 1];
function smoothed(ms) {
  const t = Math.min(ms, rise.duration - ms, 80) / 4;
  let total = 0, r;
  for (let i = 0; i < weights.length; i++) {
    const v = track(arcKeys, ms + (i - 4) * t), w = weights[i];
    total += w;
    r = i ? blend(r, v, w / total) : v;
  }
  return r;
}
var sweepTable = Array.from({ length: 561 }, (_, i) => smoothed(i * 4));
function swingPose(ms) {
  const t = Math.max(0, Math.min(rise.duration, ms)) / 4, k = Math.min(559, Math.floor(t));
  return blend(sweepTable[k], sweepTable[k + 1], t - k);
}
var motion = {
  idle: { label: "\u0E22\u0E37\u0E19", duration: 3700, pose: () => ({ ...REST }) },
  walk: { label: "\u0E40\u0E14\u0E34\u0E19", duration: cycle * 4, pose: stridePose },
  rise: { ...rise, pose: swingPose }
};
function evaluate(action, ms) {
  const r = solve(motion[action].pose(ms));
  if (action === "idle") liftTorso(r, -1.35 * (1 - Math.cos(ms * Math.PI * 2 / 3700)));
  if (action === "walk") liftTorso(r, -12);
  return r;
}

// previews/mage-b-fit/cutouts.mjs
function joint(c, j, paint, angle = 0) {
  c.save();
  c.translate(j.x, j.y);
  c.rotate((j.a + angle) * RAD);
  paint();
  c.restore();
}
function gradient(c, x, y, u, v, ...cols) {
  const g = c.createLinearGradient(x, y, u, v);
  cols.forEach((color, i) => g.addColorStop(i / (cols.length - 1), color));
  return g;
}
var band = "M308 416 Q330 424 357 390 L393 366 Q566 274 647 271 Q725 264 771 307";
var hat = band + " L860 263 V4 H110 V405 L242 493 L341 470 L337 456 Q312 443 308 416Z";
var face = band + " Q817 332 850 285 V482 L766 581 L679 609 L612 610 Q568 610 528 588 L467 578 L410 584 L349 554 L354 508 L305 485 L336 459 Q313 444 308 416Z";
var cut = band + " Q804 324 851 276 Q849 316 818 320 Q867 377 928 405 V745 H216 V476 L308 466Z";

// previews/mage-folio/brush.mjs
var ink = "#30202a";
var cache = /* @__PURE__ */ new Map();
function brush(c) {
  function p(path, fill = null, line = ink, width = 3.6) {
    let a = path;
    if (typeof path === "string") {
      if (!cache.has(path)) cache.set(path, new Path2D(path));
      a = cache.get(path);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill(a);
    }
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = width;
      c.stroke(a);
    }
  }
  const f = (d, col) => p(d, col, null);
  const g = (...args) => gradient(c, ...args);
  const e = (x, y, w, h, col, stroke = null, l = 2, angle = 0) => {
    const a = new Path2D();
    a.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    p(a, col, stroke, l);
  };
  const ramp2 = (...col) => (...coords) => g(...coords, ...col);
  const brass = ramp2("#96613c", "#e4ac62", "#ffe8a0", "#ecc17c", "#9f643e");
  const navy = ramp2("#22213e", "#464c86", "#353b73", "#252449");
  const ivory = ramp2("#a47767", "#f5d9ba", "#fff8e5", "#f7dab9", "#ae7b66");
  const hide = ramp2("#482a2a", "#8b5037", "#ae6a46", "#824531", "#522c28");
  return { p, f, e, g, brass, navy, ivory, hide };
}

// previews/warrior-rig-v99b/wardrobe.mjs
var dark = "#32222a";
var sheen = "#fff7ee";
var geometry = /* @__PURE__ */ new Map();
function outline(c, d, col, edge = dark, w = 2.7) {
  let p = d;
  if (typeof d === "string") {
    p = geometry.get(d);
    if (!p) {
      p = new Path2D(d);
      geometry.set(d, p);
    }
  }
  if (col) {
    c.fillStyle = col;
    c.fill(p);
  }
  if (edge) {
    c.lineWidth = w;
    c.strokeStyle = edge;
    c.stroke(p);
  }
}
function ramp(c, x, y, u, v, ...cols) {
  const g = c.createLinearGradient(x, y, u, v);
  cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
  return g;
}
function disk(c, x, y, rx, ry, col, line, w = 2) {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
  outline(c, p, col, line || null, w);
}
var bright = (c) => ramp(c, 0, -17, 0, 23, "#fff6ee", "#b8adbb", "#776779");
var cream = (c) => ramp(c, 0, -6, 0, 16, "#fff9ea", "#fbe3c9", "#c8a286");
function clasp(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  outline(c, "M-16 -2 L-17 -17 L-8 -12 Q0 -15 8 -12 L17 -17 L16 -2 L20 2 L11 7 L0 21 L-11 7 L-20 2Z", bright(c));
  outline(c, "M-16 -13 L-8 -9 L-12 -6Z M16 -13 L8 -9 L12 -6Z M-12 -3 L-3 0 L-3 5 L-9 2Z M12 -3 L3 0 L3 5 L9 2Z M-3 11 L3 11 L0 15Z", dark, null);
  outline(c, "M-6 -10 L0 -12 L4 -10 L0 -2Z M-1 0 L3 6 L0 10Z", sheen, null);
  c.restore();
}
function collar(c, [x, y, u, v, amount], band2) {
  if (!amount) return;
  if (band2) {
    const [a, b, d, e] = band2;
    c.save();
    c.translate(a, b);
    c.rotate(Math.atan2(e - b, d - a));
    const length = Math.hypot(e - b, d - a);
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(length, 0);
    for (const [width, col] of [[19, dark], [14, "#784738"], [9, "#9d6552"]]) {
      c.strokeStyle = col;
      c.lineWidth = width;
      c.stroke();
    }
    c.translate(length * 0.51, 0);
    c.beginPath();
    c.roundRect(-8, -10, 16, 20, 3);
    for (const [width, col] of [[7, dark], [3.5, "#e9d6bc"]]) {
      c.lineWidth = width;
      c.strokeStyle = col;
      c.stroke();
    }
    c.restore();
  }
  c.save();
  c.translate(x, y);
  c.rotate(Math.atan2(v - y, u - x));
  const len = Math.hypot(u - x, v - y);
  c.scale(len / 100, Math.max(0.52, amount));
  outline(c, "M-20 8 Q-16 -6 -3 -6 L-9 -11 Q7 -12 22 -6 Q43 5 67 2 Q78 1 84 -6 Q94 -9 103 -5 L100 -1 Q113 1 117 14 L106 10 L109 23 L91 15 L86 22 L76 15 L68 21 Q60 18 54 13 L56 20 Q44 19 32 12 L35 19 Q18 16 11 9 L9 13 L1 7 L-11 13 L-8 7Z", cream(c), "#412e28", 2.7);
  outline(c, "M-16 5 Q-10 -6 4 -3 L0 -8 Q17 -6 26 -1 L19 -1 L35 8 L14 3 L14 7 L3 2Z M32 1 Q59 8 71 3 L62 9 L49 6 L53 11Z M91 -3 L101 -3 L97 1 L108 6 L94 4Z", "#fffbed", null);
  outline(c, "M10 4 L20 10 L16 6 L35 14 L32 10 L54 17 L51 11 L43 9 L46 13 L27 6 L28 10Z M92 6 L106 16 L103 10 L97 7Z", "#dfb69c", null);
  c.restore();
  if (amount > 0.27) clasp(c, u - (u - x) * 0.15, v + 12, Math.min(0.9, amount * 0.87));
}
function cuff(c, [x, y, r, rotation, hidden]) {
  if (hidden) return;
  c.save();
  c.translate(x, y);
  c.rotate(rotation);
  c.scale(r / 32, r / 32);
  outline(c, "M-15 -4 L-12 -17 L1 -31 L16 -14 L16 -3 L1 5Z", bright(c));
  outline(c, "M1 -27 L12 -14 L3 -15 L0 -6 L-9 -14Z", "#fbf1e7", null);
  outline(c, "M-33 1 Q-28 -11 -12 -10 L-14 -13 Q-3 -12 2 -8 Q16 -14 26 -8 L24 -6 Q34 -3 35 7 L30 5 Q28 15 18 15 L17 11 Q9 17 0 18 L1 14 Q-11 19 -20 14 L-18 11 L-30 13 L-28 5 L-35 7Z", cream(c), dark, 2.7);
  outline(c, "M-29 2 Q-21 -10 -9 -6 L-10 -9 Q0 -7 3 -4 L19 -7 L14 -3 Q25 -4 30 3 L16 0 L19 6 L4 0 L-5 5 L-4 0 L-20 6 L-17 0Z", "#fff8e7", null);
  outline(c, "M-27 8 L-18 5 L-21 10 L-12 9 L-13 12 L-3 10 L0 7 L-2 12 L14 7 L9 13 L1 15 L2 12 L-12 15 L-18 13 L-16 9 L-27 11Z", "#d6b099", null);
  c.restore();
}
function pivot(c, node, fn, angle = 0) {
  c.save();
  c.translate(node.x, node.y);
  c.rotate((node.a + angle) * RAD);
  fn();
  c.restore();
}
function head(c, images) {
  c.save();
  c.translate(-147, -187);
  c.clip(new Path2D("M0 0 H300 V201 L207 201 L190 198 Q176 203 151 197 L130 190 L115 187 L97 191 L85 187 L63 188 L27 179 L10 164Z"));
  c.drawImage(images.face, 0, 0);
  c.restore();
}
var tea = (c, x = -27, u = 28) => ramp(c, x, 0, u, 6, "#162c38", "#356262", "#427876", "#1e3941");
var leather = (c) => ramp(c, -22, -12, 33, 8, "#5e3427", "#ad6645", "#89472f", "#4c2a22");
function torso(c, img, wolf) {
  if (!wolf) {
    c.drawImage(img.parts, 872, 0, 346, 415, -80, -137, 171, 188);
    return;
  }
  outline(c, "M-45 -109 Q4 -139 50 -108 L55 -66 L48 -22 L76 19 Q47 39 12 38 L8 23 L5 41 Q-44 35 -70 16 L-47 -24 L-54 -57Z", tea(c, -64, 56), dark, 4);
  outline(c, "M-61 9 Q-28 24 -3 24 L-1 -12 L9 -14 L5 38 Q-43 33 -68 16Z M12 -16 L22 -13 L25 24 Q47 22 67 11 L73 18 Q52 31 13 36Z", "#f1d5b1", dark, 2);
  outline(c, "M-17 -40 L-32 19 L-48 14 L-29 -28Z M33 -26 L51 20 L37 24Z", "#203942", null);
  outline(c, "M-45 -81 L-29 -110 L36 -100 L48 -62 L42 -24 Q8 -15 -39 -27Z", ramp(c, 0, -92, 0, -26, "#22404b", "#487f78", "#193544"));
  outline(c, "M-41 -31 Q2 -19 48 -30 L54 -10 Q14 1 -48 -10Z", leather(c), dark, 4);
  outline(c, "M-45 -19 L-17 -17 L-25 8 Q-55 9 -62 -3Z", "#72402e");
  outline(c, "M-47 -24 L-15 -21 L-21 -6 Q-47 -5 -57 -13Z", "#925840");
  disk(c, -35, -12, 4, 4, "#dfa455", dark);
  outline(c, "M7 -29 L34 -30 L35 -8 L8 -7Z", bright(c));
  outline(c, "M13 -24 L29 -25 L29 -14 L14 -13Z", "#4f3028", "#432a28", 2);
  outline(c, "M22 -20 L32 -20", null, "#f4dcb9", 3);
  outline(c, "M-46 -114 Q-44 -137 -11 -135 L36 -126 L57 -107 Q58 -78 21 -75 Q-37 -84 -46 -114Z", tea(c, -42, 46), dark, 4);
  outline(c, "M-37 -113 Q-3 -89 47 -100 Q11 -78 -37 -113Z", "#182e3a", null);
  collar(c, [-46, -103, 49, -82, 1], [-43, -37, 37, -78]);
}
function boot(c, b, wolf, near) {
  const a = b.ankle;
  pivot(c, a, () => {
    const t = (b.knee.a - 90 - a.a) * RAD;
    const cs = Math.cos(t), sn = Math.sin(t);
    const to = (x, y) => [x * cs - y * sn, x * sn + y * cs];
    const tilt = Math.min(0.82, Math.max(-0.65, Math.atan2(sn, cs)));
    const W = near ? 54 : 63;
    const [lx, ly] = to(-26, -62), [rx, ry] = to(26, -62);
    const [ox, oy] = to(-23, -42), [ix, iy] = to(23, -42);
    const seam = 26 + tilt * 12;
    const path = new Path2D();
    path.moveTo(lx, ly);
    path.bezierCurveTo(ox, oy, -28 + tilt * 7, -31, -29, -5);
    path.quadraticCurveTo(-31, 6, -30, 16);
    path.bezierCurveTo(-20, 22, W - 16, 22, W - 1, 16);
    path.bezierCurveTo(W + 4, 2, W - 1, -14, W - 11, -19);
    path.bezierCurveTo(W - 18, -23, seam + 2, -21, seam, -26);
    path.bezierCurveTo(seam, -30, ix, iy, rx, ry);
    path.quadraticCurveTo(...to(0, -66), lx, ly);
    path.closePath();
    c.save();
    c.clip(path);
    c.fillStyle = ramp(c, -28, -20, W, -29, "#452627", "#84503c", "#ac6746", "#8e4e35", "#623426");
    c.fillRect(-99, -110, 200, 144);
    c.save();
    c.rotate(t);
    outline(c, "M-34 -69 L31 -69 L31 -48 Q7 -48 -8 -42 L-29 -38Z", "#48262795", null);
    outline(c, "M-30 -38 Q-21 -31 -3 -33 L-22 -26 L-25 -17 L-34 -22Z", "#5e352b", null);
    outline(c, "M-14 -40 Q-6 -45 6 -44 L-4 -39 L-15 -37Z", "#cd8456", null);
    c.restore();
    const cap2 = new Path2D();
    cap2.moveTo(-15, 10);
    cap2.bezierCurveTo(-13, -14, 5, -25, seam, -22);
    cap2.quadraticCurveTo(W + 7, -23, W + 5, 13);
    cap2.closePath();
    outline(c, cap2, ramp(c, 0, -25, 0, 12, "#b77150", "#a55d40", "#75402e"), null);
    outline(c, "M-15 8 Q-14 -10 2 -17 Q11 -21 17 -20", null, "#693723", 2.3);
    outline(c, "M-9 5 Q-4 -11 16 -14 Q3 -10 -3 6Z", "#c67b54", null);
    outline(c, "M-3 -10 Q4 -17 13 -17 Q2 -13 -3 -5Z", "#e39662", null);
    disk(c, W - 20, -12, 8, 3, "#e6a066");
    outline(
      c,
      "M-33 0 Q-23 7 1 6 Q39 9 69 2 L67 28 L-34 26Z",
      ramp(c, -23, 0, W, 0, "#502927", "#945038", "#623626"),
      dark,
      3
    );
    outline(c, "M-28 6 Q-14 11 18 10 Q-9 15 -28 11Z", "#c88256", null);
    if (!near) {
      c.fillStyle = "#34141c22";
      c.fillRect(-95, -105, 190, 140);
    }
    c.restore();
    outline(c, path, null, dark, 3.9);
  });
  pivot(c, b.knee, () => {
    if (wolf) cuff(c, [0, 3, 32, 0]);
    else {
      outline(c, "M-30 -9 Q-5 -5 29 -10 L35 12 L18 20 L12 7 L9 22 Q-21 23 -35 11Z", leather(c), dark, 3.8);
      outline(c, "M-24 -5 L-5 -4 L-20 -1 L-27 9Z", "#d18b64", null);
    }
  }, -90);
}
function thigh(c, b, wolf, near) {
  pivot(c, b.hip, () => {
    outline(
      c,
      "M-25 -6 Q-21 -21 5 -22 Q27 -23 28 -6 L30 50 Q35 78 22 86 Q2 101 -22 84 Q-31 72 -27 53Z",
      wolf ? tea(c) : ramp(c, -26, 0, 25, 15, "#996b54", "#deb997", "#cca88e", "#a07761"),
      dark,
      3.8
    );
    outline(c, "M-26 23 Q-14 33 12 36 L-5 41 L12 49 Q-13 45 -25 40 L-22 56 L-28 59Z", wolf ? "#1e3b40" : "#9a735d", null);
    outline(c, "M21 25 L21 47 L6 41Z", wolf ? "#4e827a" : "#eed2b6", null);
  }, -90);
}
function upperArm(c, b, wolf) {
  pivot(c, b.shoulder, () => {
    outline(c, "M-26 2 Q-27 -19 -4 -21 Q23 -23 26 -3 L22 52 Q1 66 -21 53Z", wolf ? tea(c) : ramp(c, -24, 1, 28, 8, "#16213a", "#40577a", "#1b2435"), dark, 4);
    outline(c, "M-20 32 Q-3 26 23 36 L19 42 Q3 36 -19 40Z", "#142535", null);
    outline(c, "M-32 13 Q-31 -22 -10 -27 Q17 -34 29 -7 L34 15 Q-5 4 -32 13Z", ramp(c, -27, -24, 20, 11, "#867681", "#f4e7e6", "#baadb3", "#8c818d"), dark, 3.8);
    outline(c, "M-31 10 Q-9 1 31 10 L35 21 Q8 13 -33 20Z", bright(c), dark, 3);
    outline(c, "M-28 7 Q-24 -20 -3 -23 Q-13 -15 -16 5Z", "#fff7f2", null);
    disk(c, 24, -6, 10, 10, bright(c), dark, 2.9);
    disk(c, 24, -6, 6, 6, "#d8913e", "#6c472b", 2);
    disk(c, 22, -9, 2.6, 2.6, sheen);
  }, -90);
}
function lowerArm(c, b, wolf) {
  pivot(c, b.elbow, () => {
    outline(c, "M-21 -6 Q1 -19 22 -7 L20 30 L-18 34Z", ramp(c, -23, 0, 24, 0, "#918190", "#fff6f2", "#a6979c", "#746772"), dark, 3.7);
    outline(c, "M-24 -9 Q0 -24 25 -9 L24 1 Q3 -12 -24 2Z", bright(c), dark, 3.2);
    outline(c, "M-22 18 Q-7 9 22 17 L19 45 L-19 45Z", leather(c), dark, 3.6);
  }, -90);
}

// previews/shared-shirt/short-sleeve.json
var short_sleeve_default = {
  version: 1,
  slot: "body",
  canvas: [
    1435,
    1096
  ],
  origin: [
    752,
    900
  ],
  scale: 0.151,
  parts: {
    left: {
      angle: 60,
      anchor: [
        49,
        -82
      ],
      cut: "M956 110 Q1114 347 1050 557 L1100 578 Q1190 502 1300 492 L1395 25 L980 22Z",
      reach: 1.1,
      mask: "M63 -35 L-2 -21 Q-24 -19 -22 1 Q-22 21 -2 22 L63 37Z",
      seam: "M32 -14 L-1 -18 Q-23 -18 -20 0 Q-20 18 -2 18 L28 16Z",
      stroke: 2,
      gradient: [
        0,
        -18,
        0,
        15
      ],
      middle: 0.5
    },
    chest: {
      angle: 0,
      anchor: [
        0,
        0
      ],
      cut: "M425 100 Q562 369 411 549 L424 595 L387 781 L319 1040 H1170 L1078 541 Q1126 328 978 110 L962 32 H438Z",
      reach: 1,
      mask: "M-56 21 L-48 -47 Q-60 -91 -45 -100 L-20 -127 L30 -128 Q58 -109 53 -54 L48 -26 L61 24Z",
      seam: "M-39 -38 Q-66 -85 -46 -101 Q-36 -106 -22 -108 L25 -110 Q57 -104 53 -62 L44 -35Z",
      stroke: 3.4,
      gradient: [
        0,
        -104,
        0,
        -52
      ],
      middle: 0.65
    },
    right: {
      angle: 112,
      anchor: [
        -49,
        -85
      ],
      cut: "M75 539 Q225 480 393 612 Q588 374 474 125 L440 64 H50Z",
      reach: 1,
      mask: "M64 -40 L0 -21 Q-25 -21 -24 1 Q-24 23 -2 24 L64 39Z",
      seam: "M32 -15 Q18 -21 -3 -19 C-27 -19 -32 21 -1 22 Q12 22 30 17Z",
      stroke: 2.3,
      gradient: [
        -23,
        0,
        31,
        0
      ],
      middle: 0.5
    }
  },
  colors: {
    left: [
      "#663928",
      "#d49b73",
      "#d49b73",
      "#d49b73"
    ],
    chest: [
      "#49261e",
      "#ffe4bd",
      "#dba479",
      "#854930"
    ],
    right: [
      "#754334",
      "#ffeacc",
      "#efc59c",
      "#bd875f"
    ]
  }
};

// previews/shared-shirt/fit.mjs
var rad = Math.PI / 180;
function fit(image, item) {
  const [w, h] = short_sleeve_default.canvas;
  if (!image.width || !image.height || Math.abs(image.width * h - image.height * w) > w + h)
    throw Error("\u0E43\u0E0A\u0E49\u0E20\u0E32\u0E1E\u0E42\u0E1B\u0E23\u0E48\u0E07\u0E43\u0E2A\u0E15\u0E32\u0E21\u0E2A\u0E31\u0E14\u0E2A\u0E48\u0E27\u0E19 " + w + " \xD7 " + h);
  const [ox, oy] = short_sleeve_default.origin;
  const texture2 = prepare(image, item.tint);
  const parts = {};
  for (const [name, base] of Object.entries(short_sleeve_default.parts)) {
    const p = { ...base, ...item.parts?.[name] };
    const [ax, ay] = p.anchor;
    const colors = item.colors?.[name] ?? short_sleeve_default.colors[name];
    if (![p.angle, ax, ay, p.reach].every(Number.isFinite) || p.reach <= 0 || colors.length !== 4) throw Error("Invalid " + name);
    const cut2 = new Path2D(p.cut), mask = new Path2D(p.mask), seam = new Path2D(p.seam);
    const sx = ox + ax / short_sleeve_default.scale, sy = oy + ay / short_sleeve_default.scale;
    parts[name] = (c, r, lining = false) => {
      const b = name === "chest" ? r.chest : r[name].shoulder;
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.a * rad);
      if (lining) {
        const g = c.createLinearGradient(...p.gradient);
        g.addColorStop(0, colors[1]);
        g.addColorStop(p.middle, colors[2]);
        g.addColorStop(1, colors[3]);
        c.fillStyle = g;
        c.strokeStyle = colors[0];
        c.lineWidth = p.stroke;
        c.fill(seam);
        c.stroke(seam);
      } else {
        c.clip(mask);
        c.scale(p.reach, 1);
        c.rotate(-p.angle * rad);
        c.scale(short_sleeve_default.scale, short_sleeve_default.scale);
        c.translate(-sx, -sy);
        c.clip(cut2);
        c.drawImage(texture2, 0, 0, w, h);
      }
      c.restore();
    };
  }
  return Object.freeze({ key: item.key, slot: short_sleeve_default.slot, ...parts });
}
function prepare(image, color) {
  const out = document.createElement("canvas");
  out.width = image.width;
  out.height = image.height;
  const c = out.getContext("2d", { willReadFrequently: true });
  c.drawImage(image, 0, 0);
  if (!color) return out;
  c.globalCompositeOperation = "multiply";
  c.fillStyle = color;
  c.fillRect(0, 0, out.width, out.height);
  c.globalCompositeOperation = "destination-in";
  c.drawImage(image, 0, 0);
  return out;
}

// previews/archer-a-rig/fitting.mjs
function prepare2(img, only) {
  const result = {};
  for (const [id, name, tones] of [
    ["forest", "hunter", ["#211d17", "#9c9b57", "#555d33", "#263423"]],
    ["robe", "atlas-jacket", ["#211d2c", "#8178b5", "#41407e", "#17183e"]]
  ]) {
    if (only && only !== id) continue;
    const src = img[name], cv = document.createElement("canvas");
    cv.width = 1435;
    cv.height = 1096;
    const ctx = cv.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(src, 0, 0, cv.width, cv.height);
    const parts = id === "robe" ? {
      chest: { cut: "M422 112 Q544 355 425 540 L411 570 L352 814 L288 1040 H1110 L1030 633 L994 530 Q1062 301 945 112 L914 40 H450Z" }
    } : {};
    result[id] = fit(cv, { key: name, parts, colors: { left: tones, right: tones, chest: tones } });
  }
  if (img.scholar && img["atlas-sky"] && result.robe) {
    for (const key of ["capped", "bare"]) {
      const canvas = document.createElement("canvas");
      canvas.width = 320;
      canvas.height = 300;
      const ctx = canvas.getContext("2d");
      ctx.translate(160, 256);
      ctx.imageSmoothingQuality = "high";
      if (key === "capped") cap(ctx, img, () => scholar(ctx, img));
      else scholar(ctx, img);
      result[key] = canvas;
    }
  }
  return result;
}
function mantle(c, img, r, key) {
  joint(c, r.chest, () => {
    if (key === "moss") c.drawImage(img.mantles, 60, 682, 905, 294, -89, -127, 168, 57);
    if (key === "indigo") c.drawImage(img["atlas-sky"], 147, 720, 960, 397, -94, -131, 183, 73);
  });
}
function cloak(c, r) {
  const { p, g, f } = brush(c);
  joint(c, r.neck, () => {
    c.rotate((-r.neck.a + r.chest.a * 0.42) * RAD);
    p("M-30 11 L25 10 C65 56 53 107 107 181 Q105 202 87 218 Q16 185 -42 202 L-91 222 Q-112 205 -118 185 Q-66 118 -69 60Z", g(-112, 141, 96, 162, "#514e87", "#292949", "#191630", "#282449", "#696599"));
    f("M-44 61 Q-49 175 -107 190 Q-77 196 -64 188 L-32 161Z M29 80 Q33 149 94 197 L57 183Z", "#17162f73");
    p("M-110 188 L-90 212 L-64 198 M78 206 L86 209 L101 184", null, g(-107, 198, 94, 198, "#bc8756", "#fff7e1", "#e8b467"), 4.5);
  });
}
function cap(c, img, draw2) {
  const brim = () => c.drawImage(img["atlas-sky"], 64, 90, 1140, 554, -135, -243, 274, 139);
  brim();
  c.save();
  c.clip(new Path2D("M-123 -115 L-78 -156 L64 -183 L108 -158 L125 -112 L139 56 H-150Z"));
  draw2();
  c.restore();
  c.save();
  c.clip(new Path2D("M-148 -265 H148 V-134 L114 -155 Q93 -165 62 -150 Q-18 -123 -102 -131 L-138 -119Z"));
  brim();
  c.restore();
  const { p } = brush(c);
  p("M-92 -132 Q-16 -123 66 -151 Q14 -127 -56 -126Z", "#2c173951", null);
  p("M-102 -131 C-52 -125 -3 -130 66 -151", null, ink, 1.9);
}
function scholar(c, img) {
  c.drawImage(img.scholar, -150, -202, 296, 236);
}
function farSleeve(c, b, forest) {
  const { p, g, f } = brush(c);
  joint(c, b.shoulder, () => {
    p(
      "M-16 -3 Q-17 -19 1 -22 Q16 -23 35 -20 Q39 0 37 20 L-3 19Z",
      forest ? g(13, -22, 11, 16, "#ac9f5d", "#707239", "#373c24", "#1e2019") : g(13, -22, 11, 16, "#e6dff7", "#a59ad4", "#504e80", "#262644"),
      ink,
      3.2
    );
    f("M-2 -19 L20 -18 L3 -16 L-8 -9Z", "#fff8dd70");
    p(
      "M29 -21 Q25 -3 29 18 L39 19 Q36 -5 40 -20Z",
      forest ? g(29, -20, 34, 17, "#c98142", "#884527", "#452418") : g(29, -20, 34, 17, "#f8e0ca", "#fffcf0", "#b58864"),
      ink,
      2.6
    );
    p("M27 -19 Q24 -6 27 14", null, "#d19950", 1.9);
  });
}
function under(c, b, part = "all") {
  const { p, g } = brush(c);
  if (part !== "lower") joint(c, b.shoulder, () => {
    p("M-6 -17 H49 Q65 -14 62 1 Q61 17 48 17 L-6 17 Q-26 0 -6 -17Z", g(30, -17, 30, 17, "#a46849", "#f5b786", "#ffdcaf", "#c07a54"), ink, 3.2);
  });
  if (part !== "upper") joint(c, b.elbow, () => {
    p("M-8 -15 Q-13 0 -8 16 L48 14 V-15Z", g(15, -16, 15, 16, "#b57549", "#efbf95", "#fdcea1", "#c87552"), ink, 2);
  });
}
function belt(c, r, forest) {
  joint(c, r.root, () => {
    const { p, g, f, e, brass, hide } = brush(c);
    const tone = forest ? ["#1c251f", "#455d41", "#324933", "#1d3021"] : ["#1c1c3d", "#444885", "#363470", "#242144"];
    const braid = g(-55, 24, 55, 9, "#845237", "#f6cf87", "#fcf0c3", "#945929");
    if (!forest) {
      p("M-44 -17 L49 -18 L61 30 Q45 43 24 46 L14 27 L7 49 Q-33 47 -63 33Z", g(-60, 15, 57, 25, "#b88673", "#f6d7ba", "#fff6e3", "#ffe6c3", "#b08a74"), ink, 3.2);
      f("M-30 -7 L1 -3 L-18 36 L-31 34Z M19 -3 L35 40 L29 43Z", "#bd856755");
    }
    p("M-47 -18 L46 -19 L63 24 Q48 34 29 37 L15 2 L6 39 Q-28 39 -64 26Z", g(-56, 12, 63, 19, ...tone), ink, 3.6);
    f("M-44 -7 L12 -5 L6 25 L4 12 L-35 33 L-27 10 L-52 22Z M22 4 L55 20 L40 2Z", "#07091e43");
    p("M-60 26 Q-32 36 4 36 L15 -3 L31 34 Q48 30 60 23", null, braid, 3);
    p("M-46 -24 Q-13 -19 48 -23 L51 -4 Q-12 1 -51 -5Z", hide(-49, -14, 46, -10), ink, 3.4);
    p("M-17 -20 L-18 -4 M34 -21 L36 -6", null, "#57332a", 2.2);
    if (forest) {
      p("M-52 -13 Q-37 -9 -21 -11 L-28 17 Q-42 22 -62 12Z", hide(-52, -5, -36, 14), ink, 3.1);
      p("M-54 -15 Q-36 -12 -20 -13 L-24 -3 Q-45 7 -58 -5Z", hide(-54, -10, -31, -5), ink, 2.6);
      e(-40, -4, 3.5, 3.5, braid, ink, 1.4);
      p("M2 -24 Q2 -27 6 -27 H26 Q31 -27 31 -22 V-5 Q31 -1 26 -1 H5 Q2 -1 2 -6Z", brass(4, -26, 31, -3), ink, 2.9);
      p("M8 -20 H25 V-7 H8Z", "#724029", ink, 2);
      p("M4 -13 H14", null, "#edb859", 3.5);
    } else {
      e(16, -12, 12, 12, brass(7, -24, 21, 0), ink, 2.4);
      e(16, -12, 8.5, 8.5, "#282348", "#8c532f", 1.6);
      f("M16 -20 L19 -14 L24 -12 L19 -10 L16 -4 L13 -10 L8 -12 L13 -14Z", "#ffd998");
    }
  });
}

// previews/archer-a-rig/tailor.mjs
var cloth = {
  grove: ["#1e2420", "#454834", "#606345", "#494c34", "#252c22"],
  dusk: ["#191932", "#343359", "#535285", "#34345b", "#1c1c38"],
  plain: ["#24212a", "#464046", "#716765", "#4f4446", "#30282f"]
};
function trouser(c, b, kind) {
  const { p, g, f } = brush(c), tone = cloth[kind] || cloth.plain;
  joint(c, b.hip, () => {
    p("M-24 -10 Q-4 -19 20 -10 Q29 -7 29 14 L28 38 Q34 51 27 58 C29 64 25 71 23 80 Q0 91 -24 78 L-26 62 Q-32 59 -29 51 L-26 43 Q-30 26 -24 -10Z", g(-31, 18, 29, 34, ...tone), ink, 3.65);
    f("M-26 29 Q3 36 18 27 Q6 39 -10 41 Q-2 52 14 48 Q1 56 -26 45 L-23 41Z M-26 55 Q-10 67 19 59 L23 80 L-21 79Z", "#14132360");
    f("M-6 19 Q13 26 26 17 L26 26 Q9 32 -6 19 M-19 50 Q-3 57 7 56 Q-16 63 -24 54Z", "#fff6d41c");
  }, -90);
}
var leather2 = {
  trail: ["#402421", "#70402a", "#9c5d37", "#74402c", "#4a2821"],
  inkboot: ["#251c28", "#56342f", "#89503b", "#61382e", "#38222a"],
  plain: ["#33232c", "#554045", "#735455", "#4b3741", "#30212a"]
};
function boot2(c, b, kind, near) {
  const { p, g, f, e } = brush(c), tone = leather2[kind] || leather2.plain;
  const dark2 = "#2c1920", blue = kind === "inkboot", w = near ? 54 : 63;
  joint(c, b.ankle, () => {
    const t = (b.knee.a - b.ankle.a - 90) * RAD;
    const q = (x, y) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];
    const s = new Path2D();
    s.moveTo(...q(-24, -64));
    s.bezierCurveTo(...q(-25, -35), -30, -33, -30, 1);
    s.lineTo(-30, 16);
    s.bezierCurveTo(-20, 22, w - 16, 22, w - 1, 16);
    s.bezierCurveTo(w + 5, -10, w - 7, -21, 28, -23);
    s.bezierCurveTo(24, -27, ...q(22, -38), ...q(25, -64));
    s.quadraticCurveTo(...q(0, -69), ...q(-24, -64));
    s.closePath();
    c.save();
    c.clip(s);
    c.fillStyle = g(-24, -25, w - 1, -35, ...tone);
    c.fillRect(-112, -120, 230, 150);
    c.save();
    c.rotate(t);
    f("M-34 -69 H35 L34 -46 Q14 -35 -28 -42Z", "#22171c69");
    f("M-26 -39 Q1 -28 16 -39 Q7 -31 -15 -30 L-23 -20Z", "#24182260");
    f("M-15 -39 Q-1 -33 7 -37 L-5 -32Z", "#ffcd8052");
    c.restore();
    const cap2 = new Path2D();
    cap2.moveTo(-16, 7);
    cap2.bezierCurveTo(-13, -11, 1, -24, 26, -22);
    cap2.quadraticCurveTo(w + 9, -22, w + 3, 9);
    cap2.closePath();
    p(cap2, g(13, -23, 18, 12, ...blue ? ["#ae6950", "#8e503e", "#663329", "#4b2926"] : ["#bd774a", "#a9653a", "#85442a", "#562c20"]), null);
    p("M-18 5 Q-10 -23 22 -22", null, "#572e27", 2.5);
    f("M-10 0 Q-4 -14 11 -16 Q1 -11 -4 0Z", "#ffc48580");
    e(w - 21, -13, 7.5, 2.9, "#ffce928f", null, 0, -0.06);
    const sole2 = new Path2D();
    sole2.moveTo(-37, -2);
    sole2.bezierCurveTo(-21, 8, w - 14, 8, w + 6, 1);
    sole2.lineTo(w + 9, 26);
    sole2.lineTo(-36, 26);
    sole2.closePath();
    p(sole2, g(-28, 16, w, 12, "#392122", "#814535", "#573028", "#382025"), dark2, 3.1);
    f("M-26 7 Q-8 10 15 10 L-19 12Z", "#eda56d66");
    if (!near) f("M-120 -110 H120 V26 H-120Z", "#210e2614");
    c.restore();
    p(s, null, dark2, 3.9);
  });
  joint(c, b.knee, () => {
    const d = blue ? "M-29 -8 Q-6 -3 27 -9 L33 12 Q22 19 7 20 L1 11 L-1 20 Q-23 20 -34 11Z" : "M-30 -10 Q5 -4 28 -9 L34 10 Q27 17 15 19 L11 9 L6 21 Q-20 21 -35 11Z";
    p(d, g(-30, -14, 25, 15, ...tone), dark2, 3.8);
    f("M-27 -5 Q-5 -1 18 -5 Q-3 1 -15 0 L-29 8Z", "#f1ae7961");
    f("M15 -3 L25 -5 L30 10 L22 12Z", "#ffcf9319");
  }, -90);
}
var glove = {
  ink: ["#151830", "#2e3465", "#4d5590", "#2d325e", "#191a35"],
  bark: ["#2b1c1a", "#56362b", "#86523a", "#5c3829", "#301c1a"],
  steel: ["#452220", "#754128", "#ac6b45", "#82452f", "#482122"],
  none: ["#a05a40", "#d18463", "#ffd9b5", "#f7bf9b", "#b77554"]
};
function sleeve(c, b, kind) {
  const { p, g, f, brass } = brush(c), dye = glove[kind], blue = kind === "ink";
  joint(c, b.elbow, () => {
    if (kind === "none") return;
    p("M-9 -15 Q-4 -19 5 -19 L43 -15 L46 15 L6 18 Q-1 19 -9 14 Q-13 0 -9 -15Z", g(6, -19, 4, 21, ...dye), ink, 3.4);
    f("M10 -13 L24 -11 Q6 -8 13 12 Q2 -3 10 -13Z", "#ffffff1e");
    p("M-11 -18 Q-6 -2 -11 17 L2 19 Q8 0 2 -20Z", blue ? g(0, -18, 2, 19, "#bd945e", "#fff6e3", "#e6d4af", "#ae844b") : g(0, -18, 4, 21, "#663922", "#ab6b42", "#77432b"), ink, 2.4);
    p("M7 -17 Q12 -1 7 17", null, blue ? brass(1, -17, 3, 19) : "#c88752", 2);
    f("M36 -14 Q26 -4 32 14 L41 12 L43 -13Z", "#110e1a46");
  });
}
function fist(c, b, kind, gripping = false, mirror = false) {
  const { p, f, g } = brush(c), dye = glove[kind];
  joint(c, b.hand, () => {
    if (mirror) c.scale(-1, 1);
    if (gripping) {
      p("M-14 -16 Q-6 -22 10 -19 Q23 -16 23 -4 L18 15 Q14 23 -10 19 Q-21 10 -14 -16Z", g(-16, -15, 16, 18, ...dye), ink, 3.1);
      for (let i = 0; i < 4; i++) {
        c.save();
        c.translate(i === 0 ? 1 : 0, -15 + i * 9.5);
        p("M-13 -5 Q-3 -6 5 -4 C10 -3 9 4 5 5 L-14 5 Q-21 3 -18 -2 Q-17 -5 -13 -5Z", g(-18, 2, 9, -4, ...dye), ink, 2.35);
        f("M-13 -3 Q-3 -5 0 -2 L-13 -1Z", "#fff9ea38");
        c.restore();
      }
      p("M7 -19 Q18 -21 21 -11 Q21 -3 15 -2 Q8 0 6 -7Z", g(4, -20, 19, 1, ...dye), ink, 2.6);
    } else {
      p("M-21 -12 Q-18 -23 2 -21 Q18 -21 21 -8 C25 1 20 11 14 15 Q8 22 1 19 Q-13 24 -20 11 Q-25 3 -21 -12Z", g(-16, -18, 6, 21, ...dye), ink, 3.35);
      p("M-12 16 Q-15 8 -12 5 M-3 19 Q-7 11 -4 6 M7 18 Q4 12 6 7 M17 -6 Q7 -2 10 7 Q15 12 19 6", null, ink, 2.3);
      f("M-17 -10 Q-9 -21 6 -17 L-8 -12 L-15 -4Z", "#fff4d536");
    }
  });
}

// previews/archer-a-rig/kit.mjs
var masks = /* @__PURE__ */ new Map();
function contour(key) {
  if (!masks.has(key)) masks.set(key, new Path2D(key));
  return masks.get(key);
}
function texture(c, img, outline2, x, y, unit = 0.35, details) {
  c.save();
  c.scale(unit, unit);
  c.translate(-x, -y);
  c.clip(contour(outline2));
  c.drawImage(img.archer, 0, 0);
  if (details) details();
  c.restore();
}
var hair = "M114 61 H808 L817 425 L826 512 L752 566 L718 610 L677 685 Q648 679 624 657 Q569 671 501 644 L475 637 L492 691 Q455 682 438 661 L416 661 Q389 689 359 692 L369 667 Q347 666 338 644 L300 646 L296 626 L300 604 L277 557 L265 567 L242 550 L134 515Z";
function hunter(c, img, r) {
  const { p, g } = brush(c);
  p("M-81 -49 Q-77 -26 -95 -23 Q-91 -16 -80 -19 Q-88 -5 -94 -7 Q-90 1 -78 -3 Q-82 5 -86 7 Q-70 11 -63 -3 L-44 -15Z", g(-95, -38, -80, 0, "#55424a", "#231e27"), ink, 3);
  texture(c, img, hair, 523, 645, 0.35, () => {
    if (r.blink > 0.02) {
      const { p: p2, f, g: g2 } = brush(c);
      for (const [cover, lid] of [
        ["M475 512 Q550 520 611 554 L604 597 L510 602Z", "M489 551 Q540 590 594 564"],
        ["M650 552 Q673 527 698 520 L686 593 L652 599Z", "M655 568 Q674 584 689 550"]
      ]) {
        c.save();
        c.globalAlpha *= r.blink;
        f(cover, g2(501, 524, 500, 595, "#f8c8aa", "#ffdbbc", "#ffddbf"));
        p2(lid, null, "#27171d", 8);
        c.restore();
      }
    }
  });
}
function cape(c, r) {
  const { p, g, f } = brush(c);
  joint(c, r.neck, () => {
    c.rotate((-r.neck.a + r.chest.a * 0.42 - 1.65 * r.cape) * RAD);
    const lag = r.fold;
    const d = new Path2D();
    d.moveTo(-11, 19);
    d.bezierCurveTo(-74, 15, -77, 78, -119, 113);
    d.bezierCurveTo(-168, 161, -159 + lag, 194, -124 + lag, 226);
    d.bezierCurveTo(-108 + lag, 180, -42, 200, 0, 161);
    d.lineTo(45, 133);
    d.lineTo(25, 25);
    d.closePath();
    p(d, g(-148, 116, -33, 169, "#62723c", "#384931", "#142921", "#172520"));
    c.save();
    c.clip(d);
    f("M-133 229 Q-135 170 -98 151 L-24 60 L-48 176 Q-95 163 -115 205Z", g(-118, 176, -74, 198, "#425236", "#354732", "#182d23"));
    f("M-44 85 Q-40 143 -86 184 L7 162 L20 90Z", "#091b1b77");
    const rim = new Path2D();
    rim.moveTo(-48, 24);
    rim.bezierCurveTo(-68, 99, -151 + lag, 124, -123 + lag, 229);
    rim.lineTo(-201, 226);
    rim.lineTo(-185, 114);
    rim.closePath();
    p(rim, g(-160, 160, -99, 181, "#a9a04e", "#82833c", "#5d692f", "#39472a"));
    f("M-148 195 Q-150 144 -95 100 Q-140 144 -148 195Z", "#dacf75");
    c.restore();
  });
}

// previews/assassin-rig/rig.mjs
var screen = 0.228;
var stride = profiles.jog.stride * scale;
var speed = stride / (profiles.jog.period / 1e3);
var sets = {
  assassin: { body: "assassin", cape: "wine", legs: "assassin", boots: "assassin", gloves: "assassin", head: "none", right: "dagger", left: "dagger" },
  warrior: { body: "armor", cape: "none", legs: "linen", boots: "leather", gloves: "steel", head: "none", right: "dagger", left: "dagger" },
  archer: { body: "forest", cape: "moss", legs: "grove", boots: "trail", gloves: "bark", head: "none", right: "dagger", left: "dagger" },
  mage: { body: "robe", cape: "indigo", legs: "dusk", boots: "inkboot", gloves: "ink", head: "atlas", right: "dagger", left: "dagger" }
};
var contours = {
  hair: "M160 10 H880 V490 L750 485 Q748 540 655 565 Q575 567 495 529 L452 529 L414 541 L320 545 L160 520Z",
  coat: "M462 624 L687 633 L715 699 L699 760 L714 818 L725 866 L706 878 L770 1007 L719 1023 L684 970 L548 1044 L393 992 L436 934 L411 917 L448 811 L478 810 L472 790 L451 751 L421 693Z",
  scarf: "M314 664 Q318 620 360 593 Q350 544 416 546 Q417 524 475 536 L587 572 L672 557 Q757 558 720 603 Q784 648 753 684 L740 675 Q685 735 512 660 Q491 697 391 712 Q324 713 278 752Z",
  sleeve: "M335 713 Q370 690 409 681 L462 664 L430 758 L414 778 L400 823 Q355 794 298 794 L313 757 L326 747Z",
  bracer: "M271 799 Q327 779 409 830 Q393 862 377 887 L363 934 L344 925 Q302 916 267 919 L273 875 Q257 865 267 841Z",
  nearHand: "M279 906 Q321 909 357 934 L382 967 L379 989 Q327 1003 302 1047 Q202 1021 250 947Z",
  farHand: "M772 945 Q785 922 831 904 Q852 905 891 947 Q920 975 898 995 Q898 1007 886 1016 Q883 1029 872 1033 Q867 1043 852 1045 Q837 1011 800 996 Q772 971 772 945Z",
  leftBlade: "M772 1018 Q773 990 808 998 Q851 1013 858 1050 L848 1076 L744 1174 L738 1174 Q737 1110 772 1018Z",
  leftPommel: "M848 918 Q860 884 889 890 Q926 898 907 959Z",
  rightBlade: "M301 1050 Q332 995 385 985 L397 1002 L382 1016 Q450 1090 480 1180 Q397 1131 329 1071 L316 1077Z",
  rightPommel: "M204 945 Q218 886 271 912 L237 971Z",
  farToe: "M573 1340 Q593 1293 636 1279 Q726 1254 801 1303 L873 1350 V1423 L551 1431Z",
  toe: "M265 1331 Q277 1293 352 1288 Q437 1287 487 1346 L501 1425 L435 1448 H247Z"
};
var cuts = /* @__PURE__ */ new Map();
function detail(c, img, part, x, y, sx, sy = sx) {
  if (!cuts.has(part)) cuts.set(part, new Path2D(contours[part]));
  c.save();
  c.scale(sx, sy);
  c.translate(-x, -y);
  c.clip(cuts.get(part));
  c.drawImage(img.approved, 0, 0);
  c.restore();
}
function armPose(origin, upper, fore, wrist) {
  const shoulder = { ...origin, a: upper };
  const elbow = at(shoulder, sizes.upper, 0, fore - upper);
  return { shoulder, elbow, hand: at(elbow, sizes.fore, 0, wrist - fore) };
}
function pose(ms, distance, amount = 0, lean = 0, role = "warrior") {
  const idle = evaluate("idle", ms);
  const moving = locomotion("jog", distance);
  const phase2 = distance / stride * Math.PI * 2;
  const breath = Math.sin(ms / 3700 * Math.PI * 2);
  const weight = amount * amount * (3 - 2 * amount);
  const mix = (a, b) => a + (b - a) * weight;
  const point = (a, b) => ({ x: mix(a.x, b.x), y: mix(a.y, b.y), a: mix(a.a, b.a) });
  const r = {};
  for (const key of ["root", "chest", "neck"]) r[key] = point(idle[key], moving[key]);
  r.neck.a += 0.85 * breath * (1 - weight);
  r.head = at(r.neck, 0, -87);
  for (const side of ["near", "far"]) {
    const hip = point(idle[side].hip, moving[side].hip);
    const ankle = point(idle[side].ankle, moving[side].ankle);
    r[side] = solve({ x: hip.x + 29, y: hip.y, near: [ankle.x, ankle.y, ankle.a] }).near;
  }
  for (const side of ["left", "right"]) {
    const near = side === "right";
    const shoulder = point(idle[side].shoulder, moving[side].shoulder);
    const swing2 = Math.cos(phase2 - 0.16);
    const follow = Math.cos(phase2 - 0.53);
    const upperRest = near ? 119 + breath : 67;
    const foreRest = near ? 104 : 58;
    const upper = near ? 112 + 19 * swing2 : 75 - 12 * swing2;
    const fore = near ? 79 + 15 * follow : 48 - 11 * follow;
    const wrist = (near ? 1 : -1) * (breath * (1 - lean) + 8 * lean * Math.cos(phase2 - 0.85));
    r[side] = armPose(shoulder, upperRest + (upper - upperRest) * lean, foreRest + (fore - foreRest) * lean, wrist);
  }
  r.grip = lean;
  r.cape = weight * (-10 + 4 * Math.sin(phase2 - 0.9)) + 0.82 * breath;
  r.fold = weight * 7 * Math.sin(phase2 - 1.15) + 1.5 * breath;
  r.blink = Math.max(0, 1 - Math.abs(ms % 3700 - 2500) / 85);
  return leanStride(r, role, distance / stride, lean);
}
function head2(c, img, r, id) {
  if (id === "warrior") return head(c, img);
  if (id === "archer") return hunter(c, img, r);
  if (id === "mage") return scholar(c, img);
  if (r.back) {
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      c.beginPath();
      c.rect(-155, -195, 157, 215);
      c.clip();
      detail(c, img, "hair", 431, 538, 0.395, 0.335);
      c.restore();
    }
    const { p, g } = brush(c);
    p(
      "M-72 -110 Q-28 -169 24 -140 Q85 -122 75 -69 L62 -76 Q76 -40 45 -11 L43 -24 Q33 0 7 10 L12 -6 Q-22 13 -48 -5 L-37 -10 Q-69 -17 -77 -56Z",
      g(5, -150, -24, 4, "#584044", "#45343b", "#241e26"),
      "#211820",
      3
    );
    p("M-44 -100 Q4 -102 26 -134 Q11 -85 -33 -67 M48 -102 Q34 -48 -13 -27", null, "#78595b", 4);
    return;
  }
  detail(c, img, "hair", 552, 538, 0.335);
  if (r.blink > 0) {
    c.save();
    c.scale(0.335, 0.335);
    c.translate(-552, -538);
    c.globalAlpha *= r.blink;
    const { p, f, g } = brush(c);
    f("M513 409 L631 427 L637 484 L545 484Z M691 427 L740 409 L724 478 H690Z", g(524, 412, 522, 490, "#fac6a6", "#ffdfc6"));
    p("M521 420 Q572 484 629 448 M691 448 Q716 474 736 419", null, "#331e1d", 8);
    c.restore();
  }
}
function boots(c, img, b, near) {
  joint(c, b.knee, () => {
    const { p, g, f } = brush(c);
    p(
      "M-24 -4 H24 L23 56 Q24 74 1 76 Q-23 74 -24 56Z",
      g(-24, 0, 24, 0, "#502a21", "#98563a", "#ab704e", "#75432e"),
      "#301c1b",
      3.5
    );
    f("M-23 8 H23 V26 Q-10 36 -23 30Z", "#2c181955");
    p("M-24 31 Q0 25 24 31 L24 43 Q0 36 -24 43Z", g(-23, 0, 23, 0, "#6b3829", "#b3714e", "#844831"), "#452421", 2.5);
  }, -90);
  joint(c, b.ankle, () => {
    if (near) detail(c, img, "toe", 347, 1374, 0.344, 0.33);
    else detail(c, img, "farToe", 663, 1350, 0.328, 0.33);
  });
  joint(c, b.knee, () => {
    const { p, g, f } = brush(c);
    c.translate(0, 6);
    const bend = (b.hip.a - b.knee.a) * RAD;
    const heel = (b.ankle.a + 90 - b.knee.a) * RAD;
    const tilt = 0.24 * Math.atan2(Math.sin(bend), Math.cos(bend)) + 0.36 * Math.atan2(Math.sin(heel), Math.cos(heel));
    c.rotate(Math.max(-0.44, Math.min(0.44, tilt)));
    if (!near) c.scale(-1, 1);
    p(
      "M-28 -10 Q-2 -4 27 -10 L33 12 Q26 17 9 18 L4 7 L0 19 Q-20 20 -33 13Z",
      g(-34, 0, 34, 0, "#663a2c", "#9d6041", "#b37956", "#8f563a", "#663c2e"),
      "#2c191c",
      3.3
    );
    f("M-26 -8 Q-4 -2 24 -8 Q8 -2 -19 -3 L-27 9Z", "#ffcd945c");
    f("M14 -4 L24 -6 L29 10 Q22 3 14 -4Z", "#62332863");
  }, -90);
}
function assassinThigh(c, img, b) {
  joint(c, b.hip, () => {
    const { p, g, f } = brush(c);
    const shape = "M-29 -11 Q-7 -22 29 -13 L32 35 Q35 43 29 49 L31 55 L24 64 L22 76 Q0 86 -22 76 L-25 63 Q-35 56 -29 48 L-32 39Z";
    p(shape, g(-30, 12, 32, 11, "#2b2026", "#503a38", "#36262b"));
    c.save();
    c.clip(new Path2D(shape));
    c.drawImage(img.partsAtlas, 132, 913, 163, 211, -34, -12, 68, 92);
    f("M-31 46 Q-4 55 16 43 Q5 55 -14 58 L-27 55 L-15 63 L-23 66Z", "#24191e85");
    f("M-31 -10 H33 V19 Q0 31 -31 18Z", "#22161c55");
    c.restore();
    p(shape, null, "#28191d", 3.4);
  }, -90);
}
function legs(c, img, b, k, near) {
  if (k.legs === "assassin") {
    assassinThigh(c, img, b);
  } else if (k.legs === "linen") thigh(c, b, false, near);
  else trouser(c, b, k.legs);
  if (k.boots === "assassin") boots(c, img, b, near);
  else if (k.boots === "leather") boot(c, b, false, near);
  else boot2(c, b, k.boots, near);
}
function bracer(c, img, b) {
  joint(c, b.elbow, () => {
    const { p, g } = brush(c);
    p(
      "M-17 -1 Q-15 -17 0 -17 Q18 -17 18 0 L16 47 H-16Z",
      g(-18, 0, 18, 0, "#322328", "#503933", "#392527"),
      "#27191b",
      3
    );
    c.rotate(-17 * RAD);
    detail(c, img, "bracer", 346, 806, 0.312);
  }, -90);
}
function arm3(c, img, r, key, k) {
  if (img.layers?.arm) return img.layers.arm(c, r, key);
  const b = r[key], top = img.tailor[k.body];
  if (k.gloves === "assassin") bracer(c, img, b);
  if (k.body === "assassin") {
    joint(c, b.shoulder, () => {
      const { p, g } = brush(c);
      p(
        "M-19 -7 Q-9 -20 12 -13 Q22 -10 21 6 L18 48 Q6 57 -17 49 L-21 19Z",
        g(-19, 0, 19, 0, "#302026", "#563c38", "#39272a"),
        "#2c1c20",
        3
      );
      c.rotate(-24 * RAD);
      detail(c, img, "sleeve", 407, 680, 0.355);
    }, -90);
  } else if (k.body === "armor") upperArm(c, b, false);
  else {
    under(c, b, "upper");
    if (top && key === "left") farSleeve(c, b, k.body === "forest");
    else if (top) {
      top.right(c, r, true);
      top.right(c, r);
    }
  }
  if (k.gloves === "assassin") return;
  if (k.gloves === "steel") lowerArm(c, b, false);
  else {
    under(c, b, "lower");
    sleeve(c, b, k.gloves);
  }
}
function hand(c, img, r, key, k) {
  const b = r[key], armed = k[key] === "dagger" && !(key === "right" ? r.freeRight : r.freeLeft);
  const near = key === "right";
  const turn = armed ? r.grip * (near ? 105 : 37) : 0;
  const wristRoll = 25 * r.grip;
  joint(c, b.hand, () => {
    if (armed) {
      c.save();
      c.rotate(turn * RAD);
      if (img.layers?.guardianKnife && (near || !img.layers.offDagger)) img.layers.guardianKnife(c, near);
      else {
        const { p } = brush(c);
        p(key === "right" ? "M-19 -12 L14 16" : "M14 -15 L-9 17", null, "#362022", 9);
        const blade = near ? img.layers?.dagger : img.layers?.offDagger;
        if (blade && (near ? img.layers.furnaceMain : img.layers.furnaceOff)) {
          c.rotate(near ? 1.73 : -1.58);
          c.scale(.44,.44);
          c.drawImage(blade,near ? -62 : -195,-193,256,256);
        } else if (blade && (near ? img.layers.hookedMain : img.layers.hookedOff)) {
          // Mirror the small recurved knives. The pommel exits the outside of the palm.
          c.scale(near ? 1 : -1,1);
          c.rotate(near ? 1.73 : 1.58);
          c.scale(.435,.435);
          c.drawImage(blade,-78,-181,256,256);
        } else if (blade) {
          // Both hands use the same straight blade (grip 85,171; tip 219 px
          // along -45 degrees). Follow the stock grip and slash tip on each side.
          const {x,y} = bladeOffset[key];
          const scale = Math.hypot(x,y) / 219;
          c.rotate(Math.PI/4 + Math.atan2(y,x));
          c.scale(scale,scale);
          if(near ? img.layers?.plumMain : img.layers?.plumOff)c.drawImage(blade,-65,-183,256,256);
          else if(near ? img.layers?.pineMain : img.layers?.pineOff)c.drawImage(blade,-53,-203,256,256);
          else c.drawImage(blade,-85,-171,256,256);
        } else {
          const pivot2 = near ? 306 : 842;
          detail(c, img, key + "Pommel", pivot2, 976, 0.326);
          detail(c, img, key + "Blade", pivot2, 976, 0.326);
        }
      }
      c.restore();
    }
    if (img.layers?.hand) return img.layers.hand(c,key,armed);
    if (k.gloves === "assassin") {
      const { p, g } = brush(c);
      p(
        "M-17 -8 Q-10 -21 9 -16 Q22 -10 17 10 Q13 21 -5 18 Q-18 16 -17 -8Z",
        g(0, -16, 0, 20, "#5d443d", "#392a2d"),
        "#24191d",
        3
      );
      if (near) {
        c.rotate(wristRoll * RAD);
        if (turn > 40) c.scale(-1, 1);
        detail(c, img, "nearHand", 306, 976, 0.326);
      } else detail(c, img, "farHand", 842, 976, 0.326);
    }
  });
  if (!img.layers?.hand && k.gloves !== "assassin") {
    if (near && armed) {
      const grip = { ...b, hand: { ...b.hand, a: b.hand.a + wristRoll } };
      fist(c, grip, k.gloves, false);
    } else fist(c, b, k.gloves, armed, !near);
  }
}
function guide(c, r) {
  const chain = (color, ...points) => {
    c.beginPath();
    for (const p of points) c.lineTo(p.x, p.y);
    c.strokeStyle = "#182a2c";
    c.lineWidth = 6;
    c.stroke();
    c.strokeStyle = color;
    c.lineWidth = 2.5;
    c.stroke();
    for (const p of points) {
      c.beginPath();
      c.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    }
  };
  chain("#f2cb70", r.neck, r.root);
  for (const [a, b, color] of [[r.right, r.near, "#80e2ff"], [r.left, r.far, "#ffc2a8"]]) {
    chain(color, r.neck, a.shoulder, a.elbow, a.hand);
    chain(color, r.root, b.hip, b.knee, b.ankle);
  }
}
function draw(c, img, k, x, y, size, facing, r, showRig = false, id = "assassin") {
  c.save();
  c.translate(x, y);
  c.scale(size * facing * (r.reverse ? -1 : 1), size);
  c.imageSmoothingQuality = "high";
  c.drawImage(img.shadow, -171, -34, 355, 69);
  const mantle2 = () => joint(c, r.chest, () => {
    c.translate(-15, -91);
    c.rotate((-r.cape - r.chest.a * 0.7) * RAD);
    c.drawImage(img.partsAtlas, 465, 44, 325, 370, -147, -19, 186, 208);
  });
  const layers = img.layers;
  if (img.customHead && !r.back) joint(c,r.neck,()=>img.customHead.back(c));
  if (!layers?.chest && k.cape === "wine" && !r.back) mantle2();
  else if (k.cape === "moss") cape(c, r);
  else if (k.cape === "indigo") cloak(c, r);
  if (id === "assassin") {
    arm3(c, img, r, "left", k);
    if (!layers?.guardianKnife && !layers?.windOffhand && !layers?.hookedOff && !layers?.furnaceOff) hand(c, img, r, "left", k);
  }
  if (layers?.legs) layers.legs(c,r);
  else legs(c, img, r.far, k, false);
  if (id !== "assassin") arm3(c, img, r, "left", k);
  if (!layers?.legs) legs(c, img, r.near, k, true);
  joint(c, r.neck, () => brush(c).p("M-21 -14 Q-3 -20 19 -11 L22 20 Q2 31 -22 16Z", "#d8a18a", "#35222a", 2.5));
  if (layers?.chest) layers.chest(c,r);
  else if (k.body === "assassin") joint(c, r.chest, () => {
    brush(c).p("M-39 -93 L37 -90 L43 -32 L-37 -22Z", "#39272a", "#2c1924", 2);
    detail(c, img, "coat", 566, 918, 0.347, 0.326);
  });
  else if (k.body === "armor") joint(c, r.chest, () => torso(c, img, false));
  else if (k.body === "none") {
    joint(c, r.chest, () => brush(c).p("M-52 -98 Q-22 -116 0 -101 Q25 -114 52 -94 L60 17 Q0 36 -61 17Z", "#e4c3a2"));
  } else {
    const top = img.tailor[k.body];
    top.chest(c, r, true);
    joint(c, r.chest, () => brush(c).p("M-27 -101 L-19 -130 L24 -124 L35 -97 L24 -73 L-25 -77Z", "#f2c7a6"));
    top.chest(c, r);
    belt(c, r, k.body === "forest");
  }
  if (id !== "assassin" || layers?.guardianKnife || layers?.windOffhand || layers?.hookedOff || layers?.furnaceOff) hand(c, img, r, "left", k);
  arm3(c, img, r, "right", k);
  if (!layers?.chest && k.body === "assassin") joint(c, r.chest, () => {
    const twist2 = r.twist ?? 0;
    c.translate(0.46 * twist2, 0);
    c.scale(1 - Math.max(0, twist2) * 2e-3, 1);
    detail(c, img, "scarf", 566, 918, 0.335, 0.325);
  });
  if (!layers?.chest && r.back && k.cape === "wine") {
    joint(c, r.chest, () => {
      c.translate(4, -95);
      c.rotate(0.23);
      c.drawImage(img.partsAtlas, 465, 44, 325, 370, -97, -16, 213, 220);
    });
  }
  mantle(c, img, r, k.cape);
  joint(c, r.neck, () => {
    if (img.customHead && !r.back) img.customHead.front(c);
    else if (k.head === "atlas") cap(c, img, () => head2(c, img, r, id));
    else head2(c, img, r, id);
    if (!r.back) layers?.head?.(c);
  });
  hand(c, img, r, "right", k);
  if (showRig) guide(c, r);
  c.restore();
}
async function load(sources) {
  const img = Object.fromEntries(await Promise.all(Object.entries(sources).map(async ([k, url]) => {
    const image = new Image();
    image.src = url;
    await image.decode();
    return [k, image];
  })));
  img.tailor = prepare2(img);
  return img;
}

// previews/assassin-rig/attack.mjs
var first = 170;
var second = 350;
var third = 540;
var duration = 800;
var rest = { off: [67, 58, 117], arm: [119, 104, 50] };
var planted = [96, -24, 0];
var keys2 = [
  [0, rest],
  [62, { x: -12, y: -122, lean: 9, nod: -4, far: [68, -39, -8], arm: [131, 80, 63], off: [51, 18, 76] }],
  [125, { x: 38, y: -111, lean: 19, nod: -11, far: planted, arm: [24, 19, 33], off: [126, 106, 146] }],
  [first, { x: 38, y: -123, lean: 16, nod: -14, far: planted, near: [-57, -28, 8], arm: [17, -13, 0], off: [163, 135, 155] }],
  [216, { x: 24, y: -141, lean: 8, nod: -10, far: planted, near: [-57, -29, 10], arm: [12, -32, -76], off: [134, 114, 139] }],
  [241, { x: 17, y: -139, lean: 7, nod: -10, far: planted, arm: [23, -29, -64], off: [114, 75, 93] }],
  [285, { x: 4, y: -124, lean: 8, nod: -6, far: planted, arm: [86, 21, -8], off: [97, -63, 9] }],
  [324, { x: 19, y: -123, lean: 12, nod: -8, far: planted, arm: [130, 96, 85], off: [54, -62, 16] }],
  [second, { x: 31, y: -122, lean: 15, nod: -10, far: planted, arm: [162, 121, 125], off: [16, -49, 25] }],
  [385, { x: 41, y: -121, lean: 17, nod: -13, far: planted, near: [-57, -27, 7], arm: [169, 135, 131], off: [-2, -23, 21] }],
  [415, { x: 34, y: -126, lean: 14, nod: -11, far: planted, arm: [113, 22, 38], off: [6, -9, 21] }],
  [470, { x: 16, y: -141, lean: 7, nod: -9, far: planted, arm: [6, -39, -62], off: [92, 63, 93] }],
  [495, { x: 43, y: -127, lean: 13, nod: -11, far: planted, near: [-57, -31, 13], arm: [-7, -26, -33], off: [137, 106, 133] }],
  [third, { x: 43, y: -114, lean: 23, nod: -13, far: planted, near: [-57, -33, 16], arm: [35, -17, 20], off: [171, 150, 158] }],
  [591, { x: 39, y: -103, lean: 20, nod: -10, far: planted, arm: [53, 12, 100], off: [152, 111, 148] }],
  [625, { x: 26, y: -107, lean: 17, nod: -9, far: planted, arm: [76, 17, 137], off: [139, 106, 139] }],
  [715, { x: 1, y: -136, lean: 4, nod: -5, far: [77, -43, 1], arm: [125, 77, 73], off: [78, 52, 85] }],
  [duration, rest]
];
var twist = [
  [0, 0, 0],
  [62, -6, -7],
  [125, 52, -23],
  [first, 46, -35],
  [216, 50, -28],
  [285, 6, -9],
  [second, -6, -23],
  [385, -7, -31],
  [415, 6, -26],
  [470, 50, -14],
  [495, 54, -22],
  [third, 33, -40],
  [591, 24, -47],
  [625, 9, -34],
  [715, -4, 3],
  [duration, 0, 0]
].map(([t, x, y]) => [t, { x, y }]);
var gustKeys = [
  ...keys2.filter(([ms]) => ms <= 385),
  [440, { x: 23, y: -125, lean: 13, nod: -9, far: planted, arm: [145, 126, 97], off: [21, 5, 51] }],
  [530, { x: -2, y: -134, lean: 3, nod: -3, far: [81, -35, 0], arm: [116, 92, 45], off: [59, 52, 100] }],
  [620, rest]
];
var gustTwist = [...twist.filter(([ms]) => ms <= 385), [455, { x: -4, y: -15 }], [620, { x: 0, y: 0 }]];
var blinkKeys = [
  ...keys2.filter(([t]) => t <= 216),
  [310, { x: 12, y: -135, lean: 8, nod: -6, far: planted, arm: [55, 16, 18], off: [85, 71, 110] }],
  [415, { x: -3, y: -134, lean: 2, nod: -2, arm: [113, 98, 57], off: [65, 51, 116] }],
  [500, rest]
];
var blinkTwist = [...twist.filter(([t]) => t <= 216), [300, { x: 22, y: -20 }], [420, { x: -3, y: 3 }], [500, { x: 0, y: 0 }]];
var repeatPair = (sequence, bridge) => [
  ...sequence.filter(([t]) => t <= 385),
  [440, bridge],
  ...sequence.filter(([t]) => t >= 125).map(([t, p]) => [t + 360, p])
];
var nightKeys = repeatPair(keys2, { x: -4, y: -115, lean: 8, nod: -7, far: planted, arm: [92, 51, 45], off: [83, 23, 74] });
var nightTwist = repeatPair(twist, { x: 11, y: -18 });
function strike(ms, idle, gust = false) {
  return keyedStrike(ms, idle, gust ? gustKeys : keys2, gust ? gustTwist : twist);
}
function shadowStrike(ms, idle, beats, end) {
  const night = beats.length === 5;
  const times = [0, ...beats, end], poses = night ? [0, 170, 350, 530, 710, 900, 1160] : [0, 170, 500];
  if (ms <= 0 || ms >= end) return idle;
  const i = times.findIndex((t) => t >= ms);
  const u = (ms - times[i - 1]) / (times[i] - times[i - 1]);
  const frame = poses[i - 1] + u * (poses[i] - poses[i - 1]);
  return keyedStrike(frame, idle, night ? nightKeys : blinkKeys, night ? nightTwist : blinkTwist);
}
function keyedStrike(ms, idle, sequence, turns) {
  const end = sequence.at(-1)[0];
  if (ms <= 0 || ms >= end) return idle;
  const p = track(sequence, ms);
  const { x: turn, y: cloth2 } = track(turns, ms);
  const t = Math.min(1, ms / 62, (end - ms) / 85);
  const settle = 1 - t * t * (3 - 2 * t);
  const r = solve(p);
  const lift = (idle.chest.y - idle.root.y) * settle;
  r.chest.y += lift;
  r.neck = at(r.chest, 0, -119, p.nod + idle.neck.a * settle);
  r.head = at(r.neck, 0, -87);
  const [upper, fore, edge] = p.arm;
  const [back, lower, tip2] = p.off;
  const breath = idle.right.hand.a * settle;
  r.right = armPose(at(r.chest, -49 + turn, -85 + 0.42 * turn), upper + breath, fore, edge - 50 + breath);
  r.left = armPose(at(r.chest, 49 - 1.37 * turn, -82 + 0.22 * turn), back, lower, tip2 - 117 - breath);
  r.twist = turn;
  r.grip = 0;
  r.cape = cloth2 + idle.cape * settle;
  r.fold = idle.fold * settle;
  r.blink = idle.blink * settle;
  return r;
}

function motionAt(ms,cycles,mode){
 const running=mode==='run', walking=mode==='walk', t=TAU*cycles
 const r=walking?locomotion('walk',cycles*profiles.walk.stride*scale):pose(ms,cycles*stride,running?1:0,running?1:0,'assassin')
 if(walking){
   const a=Math.cos(t-.14),b=Math.cos(t-.51)
   r.right=armPose(r.right.shoulder,109+16*a,91+17*b,4*b)
   r.left=armPose(r.left.shoulder,77-14*a,61-14*b,-4*b)
   r.grip=.53
   r.cape=-5+3*Math.sin(t-.9)
   r.fold=4*Math.sin(t-1.15)
   r.blink=0
 }
 r.breeze=running?Math.sin(t-.85)*5-9:walking?3*Math.sin(t-1.1)-3:Math.sin(ms/630)
 r.moving=running||walking
 return r
}

// Shadow Fang A. Attachments use coordinates of the 627 px career portrait.
// Registration: centre x 327, eyes y 209, soles y 600. V99g eye height 299.
const art={}
await Promise.all(Object.entries(sources).map(async ([id,url])=>{
 const img=new Image()
 img.src=url
 await img.decode()
 art[id]=img
}))
art.tailor={}
const rigs={
 fang:{head:'fang',body:'fang',cape:'fang',gloves:'fang',legs:'fang',boots:'fang',right:'venom',left:'venom'},
 assassin:{...sets.assassin}
}
const fangCuts={
 veiled:'M114 0H545V246L429 246L420 254L411 264L404 249L381 269L336 265L331 272L310 246L267 214L241 212H130Z',
 hair:'M114 0H545V244L431 247L422 210L408 219L402 230L389 221Q349 232 319 220L305 221L302 229Q274 224 267 214L247 211H130Z',
 mask:'M305 229Q308 215 323 224Q362 238 392 222L405 225Q420 217 424 230Q429 250 411 263L404 248L379 267Q351 269 336 257L332 272L323 252Q305 241 305 229Z',
 mantle:'M108 327H218L208 347L184 397L183 422L193 445L201 475L211 489L214 511L201 500L203 527H107Z',
 curl:'M427 258H550V405L486 396L467 373L460 355L460 338L427 324Z',
 serpent:'M136 266L176 223Q224 202 270 216Q332 229 340 294L324 286L338 309L310 304L278 302L249 309L205 319L142 322Z',
 vest:'M322 253L379 262L407 271L390 282L416 303L386 315L378 354L390 378L421 408L400 406L378 417L361 391L325 439L301 464L264 445L245 414L250 397L266 364L277 332L292 302L327 299Z',
 vial:'M302 351L313 348L322 351L322 363L331 369L319 421Q314 438 285 423L281 412L292 368L300 363Z',
 arm:'M213 313Q242 292 278 320L257 355L208 345Z',
 bracer:'M386 360Q401 331 429 328L451 356L467 382Q438 368 416 404L391 380Z',
 glove:'M186 402Q199 365 245 391L250 411L231 410L221 426L206 426L196 432Z',
 farGlove:'M422 404Q448 362 475 396L478 427L470 437L453 420L438 432L429 430Z',
 fang:'M198 438Q203 420 223 425L232 410Q251 404 263 426L261 454L283 526L278 530L220 479L218 462Q195 459 198 438Z',
 poison:'M278 528Q282 521 286 533L292 553Q290 565 278 561L275 551Z',
 clasp:'M344 481L375 482L414 478L426 509L360 517L336 510Z',
 toe:'M214 566Q245 531 272 541L278 557L287 566L297 561L305 563L312 574L313 601L207 604Z',
 boot:'M344 543L352 529Q378 537 414 521L437 533Q467 540 470 589L450 599H332Z'
}
const skins=Object.fromEntries(Object.entries(fangCuts).map(([k,path])=>[k,new Path2D(path)]))
function attach(c,id,x,y,s=.765,deg=0,sy=s){
 c.save();c.rotate(deg*RAD);c.scale(s,sy);c.translate(-x,-y)
 c.clip(skins[id]);c.drawImage(art.fang,0,0);c.restore()
}
function faceF(c,r,who,k){
 if(who==='assassin'){
   head2(c,art,r,who)
   if(k.head==='fang')attach(c,'mask',330,249,.864,0,.84)
   return
 }
 const {p,g,f}=brush(c)
 // Complete the jaw underneath the detachable veil.
 p('M-69 -36L-51 -38L-20 -29L-5 -13Q-12 5 -31 10L-28 2Q-50 10 -64 -7Q-50 -4 -50 -13Q-69 -7 -77 -23Q-62 -19 -56 -30Z',g(-62,-21,-45,7,'#512c42','#23161f'),'#21121c',2)
 p('M-31 -36L57 -40Q69 -6 41 9Q21 21 -14 4L-34 -20Z',g(20,-35,14,13,'#ef976c','#ffd3a4','#ffdec1'),'#26151c',3)
 p('M32 -3L43 -4',null,'#843e36',1.6)
 if(k.head!=='fang')p('M52 -45L67 -45L57 -28L51 -24Z','#351b2b','#251422',1)
 attach(c,k.head==='fang'?'veiled':'hair',327,247)
 if(k.head!=='fang'){
   f('M-8 -21Q13 -20 28 -23L47 -21L54 -19L49 -9L-7 -11Z',g(13,-24,13,-11,'#ffd6af','#ffdab500'))
   p('M-24 -27Q-23 -15 -14 -12Q-30 -11 -35 -25',g(-30,-29,-29,-14,'#341823','#4b2e39'),'#20131e',1.5)
   p('M38 -14L41 -12L39 -9',null,'#b76c4c',1)
 }
 if(r.blink>0){
   c.save();c.globalAlpha*=r.blink
   f('M-7 -37L25 -27L20 -19L-2 -23Z M53 -28L65 -38L62 -25L54 -22Z','#ffd7ae')
   p('M-4 -34Q6 -23 23 -26M54 -26Q59 -26 64 -34',null,'#2b1822',3)
   c.restore()
 }

}
function tailsF(c,r,k){
 if(k.cape==='none')return
 joint(c,r.chest,()=>{
   c.translate(-34,-88)
   c.rotate((-r.cape-r.chest.a*.7)*RAD)
   if(k.cape==='wine')return c.drawImage(art.partsAtlas,465,44,325,370,-134,-19,186,208)
   const {p,g}=brush(c)
   p('M-37 43Q28 1 101 42L121 83L70 145Q38 179 -48 155L-60 177L-78 121Z',g(-43,45,34,163,'#632c58','#210f27','#43203b'),'#221422',3)
   p('M-29 20Q-73 21 -91 56L-112 119Q-70 81 -72 153L-36 144L4 64L16 25Z',g(-67,43,-42,133,'#6e315a','#411c3b','#27132c'),'#281225',2)
   attach(c,'mantle',282,287)
   c.translate(85,46);c.rotate((r.fold-r.breeze)*RAD)
   p('M-43 -13Q-9 -27 47 5L76 31Q41 56 -13 31L-54 21Z',g(-13,-17,0,42,'#35192c','#824471','#47213f'),'#291624',3)
   attach(c,'curl',393,347)
 })
}
function bodyF(c,r,k){
 joint(c,r.chest,()=>{
  const {p,g}=brush(c)
  if(k.body==='assassin'){
    p('M-39 -93 L37 -90 L43 -32 L-37 -22Z','#39272a','#2c1924',2)
    detail(c,art,'coat',566,918,.347,.326)
  }else if(k.body==='none'){
    p('M-51 -93Q-25 -117 0 -102Q29 -115 51 -94L45 -33L49 5L-1 17L-50 6L-44 -28Z',g(-35,-80,38,-31,'#986347','#f7d6a0','#b08559'),'#422923',3)
  }else{
    p('M-53 -90L-18 -112L25 -115L48 -93L39 -37L58 -10L65 5L42 12L26 -4L-16 37L-67 18L-52 -31Z',g(-52,-87,47,25,'#2f192b','#453045','#251729'),'#190f17',4)
    p('M-53 -37L40 -37L48 -23L-60 -20Z','#342129','#180f19',3)
    p('M-48 -12L-18 31L3 17L21 -6L39 12L61 3',null,'#bd8849',3)
    attach(c,'vest',327,402)
    c.save();c.translate(-10,-37);c.rotate(-r.fold*.01)
    attach(c,'vial',314,353);c.restore()
  }
 })
}
function sleeveF(c,r,key,k){
 const b=r[key],near=key==='right'
 if(k.gloves==='assassin')bracer(c,art,b)
 else if(k.gloves==='none')under(c,b,'lower')
 else joint(c,b.elbow,()=>{
   if(near)c.scale(-1,1)
   const {p,g}=brush(c)
   p('M-17 -5Q-3 -19 15 -7L18 40Q0 54 -16 43Z',g(-20,5,20,8,'#211623','#48323c','#251923'),'#1f121a',3)
   attach(c,'bracer',408,344,.749,31)
 },-90)
 if(k.body==='none')return under(c,b,'upper')
 joint(c,b.shoulder,()=>{
   const {p,g}=brush(c)
   p('M-19 -7Q-9 -20 12 -13Q22 -10 21 6L18 43Q6 52 -17 44L-21 19Z',g(-19,0,19,0,'#302026','#563c38','#39272a'),'#2c1c20',3)
   if(k.body==='assassin'){c.rotate(-24*RAD);detail(c,art,'sleeve',407,680,.355)}
   else{
     if(!near)c.scale(-1,1)
     attach(c,'arm',257,290,.758,-25)
   }
 },-90)
}
function gripF(c,r,key,k){
 const near=key==='right',b=r[key]
 if(k[key]==='venom'){
   joint(c,b.hand,()=>{
     const angle=r.blade?r.blade[key]-64-b.hand.a:(near?98:96)*r.grip
     c.rotate(angle*RAD)
     const {p}=brush(c)
     p('M-5 -10L12 17',null,'#2a1621',10)
     attach(c,'fang',219,405)
     p('M43 88L47 95',null,'#482624',2.6)
     c.translate(47,93);c.rotate(-r.grip*96*RAD)
     if(!r.dry)attach(c,'poison',280,528)
   })
 }
 // The class 1 knives have a different resting angle. Reorient just the
 // attachment when testing that loadout on the new attack.
 if(r.blade&&k[key]==='dagger'){
   const wrist={...b.hand,a:r.blade[key]-(near?50:117)}
   hand(c,{...art,layers:{hand(){}}},{...r,[key]:{...b,hand:wrist}},key,k)
   if(k.gloves!=='fang')return hand(c,art,r,key,{...k,[key]:'none'})
 }else{
   if(k.gloves!=='fang')return hand(c,art,r,key,k)
   if(k[key]==='dagger')hand(c,{...art,layers:{hand(){}}},r,key,k)
 }
 joint(c,b.hand,()=>{
   const {p,g}=brush(c)
   p('M-18 -8Q-10 -23 9 -16Q22 -10 18 10Q15 21 -5 18Q-18 17 -18 -8Z',g(0,-16,0,20,'#51373a','#30202e'),'#24191d',3)
   c.rotate((near?1:-1)*r.grip*.31)
   if(near)attach(c,'glove',218,405,.76)
   else attach(c,'farGlove',449,407,.76)
 })
}
function pClasp(c){
 const {p,g}=brush(c)
 p('M-30 -12Q-2 -6 27 -14L31 9Q-2 21 -32 11Z',g(-30,0,28,0,'#1f1622','#704742','#2a1923'),'#1d1119',3)
}
function legF(c,b,near,k,r){
 if(k.legs==='none')thigh(c,b,false,near)
 else if(k.legs==='assassin')assassinThigh(c,art,b)
 else joint(c,b.hip,()=>{
   const {p,g,f}=brush(c)
   p('M-29 -7Q-5 -20 27 -9L30 28L32 41L28 47L30 55L18 75Q0 85 -23 74L-29 57L-33 47L-29 41Z',g(-31,2,29,12,'#201421','#483341','#211422'),'#1b1019',3)
   f('M-27 38L-22 19L22 27L7 37L25 34Q10 47 -19 49L-8 52L-26 55L-31 47L-17 41Z','#544050')
   f('M-25 57L20 42L8 55L25 53Q17 66 -6 65Z','#201621')
 },-90)
 if(k.boots==='none')return boot(c,b,false,near)
 if(k.boots==='assassin')return boots(c,art,b,near)
 joint(c,b.knee,()=>{
   const {p,g}=brush(c)
   p('M-23 0L24 -2L24 31Q31 57 15 70L-21 70L-24 33Z',g(-23,2,23,4,'#221621','#503745','#251623'),'#1c131d',3)
 },-90)
 joint(c,b.ankle,()=>{
   if(near&&!r.moving&&!(r.blade&&b.ankle.a>4)){
     const {p,g}=brush(c)
     p('M-37 -6Q-20 -50 17 -30Q39 -17 36 7L-35 13Z',g(-23,-27,19,2,'#563a43','#2c1921'),'#22131c',3)
     p('M-31 -15Q-8 -42 25 -17',null,'#e2a955',6)
     attach(c,'toe',260,570,.75)
     p('M-35 -8Q-13 -39 26 -18L33 -9Q-8 -31 -35 1Z',g(-32,-9,30,-17,'#773e27','#dfa15f','#ffe4ad','#93532d'),'#30191a',2)
   }else{
     const {p,g}=brush(c)
     p('M-31 -11Q-25 -19 -23 -32Q-1 -22 20 -36L28 -14L16 6L-33 8Z',g(-30,-20,22,-18,'#1a121a','#50323c','#2a1d26'),'#211219',2)
     attach(c,'boot',393,566,.73,0,.74)
   }
 })
 joint(c,b.knee,()=>{
   const hinge=(b.ankle.a-b.knee.a+90)*RAD
   c.rotate(Math.min(.37,Math.max(-.37,Math.atan2(Math.sin(hinge),Math.cos(hinge))*.458)))
   if(near)c.scale(-1,1)
   pClasp(c)
   attach(c,'clasp',380,495,.76)
 },-90)
}
function renderF(c,who,k,r,x,y,size,facing,joints=false){
 c.save();c.translate(x,y);c.scale(size*facing,size);c.imageSmoothingQuality='high'
 c.drawImage(art.shadow,(r.shadowX||0)-171,-34,355,69)
 tailsF(c,r,k)
 sleeveF(c,r,'left',k)
 if(r.moving||r.tucked)gripF(c,r,'left',k)
 joint(c,r.root,()=>brush(c).p('M-47 -9Q-3 -23 44 -11L43 13L13 37L-9 36L-47 21Z','#31202b','#20141c',3))
 legF(c,r.far,false,k,r)
 legF(c,r.near,true,k,r)
 joint(c,r.neck,()=>brush(c).p('M-21 -14 Q-3 -20 19 -11 L22 20 Q2 31 -22 16Z','#d8a18a','#35222a',2.5))
 bodyF(c,r,k)
 if(!r.moving&&!r.tucked)gripF(c,r,'left',k)
 const raised=r.shoulderTravel>24
 if(!raised)sleeveF(c,r,'right',k)
 if(k.body==='assassin')joint(c,r.chest,()=>detail(c,art,'scarf',566,918,.335,.325))
 joint(c,r.neck,()=>faceF(c,r,who,k))
 if(k.body==='fang')joint(c,r.chest,()=>{
   const turn=r.shoulderTravel||0
   c.translate(-49+turn*.48,-85+.16*turn);c.rotate(r.fold*.006)
   attach(c,'serpent',263,291)
 })
 if(raised)sleeveF(c,r,'right',k)
 gripF(c,r,'right',k)
 if(joints)guide(c,r)
 c.restore()
}

// Reuse the playable Assassin's normal attack and its three timing marks.
// Only the grip, neutral pose, layer order and cloth follow-through are class-specific.
const combo=(()=>{
 const guard=62,beats=[first,second,third],end=duration,loop=end+300
 function reference(ms){
   return strike(ms,motionAt(Math.max(0,ms-end),0,'idle'))
 }
 function sample(ms){
   const r=reference(ms)
   r.dry=true
   if(ms<=0||ms>=end)return r
   const settle=1-ease(Math.min(1,ms/guard,(end-ms)/85))
   // The longer offhand clears the floor as it passes behind the rear leg.
   const arc=(center,half)=>Math.max(0,1-((ms-center)/half)**2)**2
   const lift=21*arc(93,32)+23*arc(670,56)
   r.blade={right:r.right.hand.a+50+14*settle,left:r.left.hand.a+117-53*settle+lift}
   for(const side of ['left','right']){
     const b=r[side]
     b.hand.a=(r.blade[side]-64)*.72+(b.elbow.a-(side==='left'?58:104))*.28
   }
   r.tucked=ms>72&&ms<271||ms>456&&ms<714
   r.shoulderTravel=r.twist
   r.fold=.21*r.cape;r.breeze=.11*r.cape;r.cape*=.38
   r.shadowX=r.root.x*.7
   return r
 }
 function tip(r,key){
   return at({...r[key].hand,a:r.blade?.[key]??64+r[key].hand.a},105,0)
 }
 return {guard,beats,end,loop,sample,reference,tip}
})()

// Shared blade renderer. Only an explicit server contact may start a field impact.
function makeVenom(combo){
 const [up,sweep,down]=combo.beats
 const cuts=[['right',up-58,up+46,up,0],['left',sweep-72,sweep+41,sweep,1],['right',down-65,down+70,down,2]]
 const sat=v=>Math.max(0,Math.min(1,v))
 const TAU=2*Math.PI
 const rand=i=>{const a=Math.sin(i*12.9898+4.276)*43758.545;return a-Math.floor(a)}
 function glow(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
 }
 function star(c,x,y,r,angle,color){
  c.save();c.translate(x,y);c.rotate(angle)
  c.fillStyle=color;c.beginPath();c.moveTo(-r,0)
  for(let i=0;i<4;i++){c.quadraticCurveTo(0,0,0,-r);c.rotate(Math.PI/2)}
  c.fill();c.restore()
 }
 // Resample each blade independently. The bright leading edge stays on its tip.
 // Taper both ends of the ribbon along each cut.
 const history=new Map()
 function blade(ms,arm){
  const key=ms*2+(arm==='left'?1:0)
  if(Number.isInteger(ms)&&history.has(key))return history.get(key)
  const r=combo.sample(ms),p=combo.tip(r,arm)
  const v={x:p.x,y:p.y}
  if(Number.isInteger(ms))history.set(key,v)
  return v
 }
 function strip(c,points,offset,width,color){
  c.beginPath()
  for(const side of [-1,1]){
   for(let n=0;n<points.length;n++){
    const p=points[side>0?points.length-1-n:n],d=offset*p.taper+width*p.w*side
    c.lineTo(p.x+p.u*d,p.y+p.v*d)
   }
  }
  c.closePath();c.fillStyle=color;c.fill()
 }
 // Directional wake on the approved dagger trajectory. No collision or damage logic.
 function trail(c,t,[hand,start,end,beat,i]){
  if(t<=start||t>=end+105)return
  const fin=i===2,flat=i===1
  const flow=sat((t-start)/55),fade=sat((t-end)/105)
  const from=Math.max(start,t-124),to=Math.min(t,end)
  const pts=[]
  for(let n=0;n<=48;n++){
   const u=n/48,p={...blade(from+(to-from)*u,hand)}
   const w=Math.sin(Math.PI*u)**.88,lag=(1-u)*flow
   // Stretch the spent portion of the wake only. The live point stays on the tip.
   if(flat){
    p.x-=lag*79;p.y+=lag*11-w*6*flow
    p.u=0;p.v=-1
   }else{
    p.x-=(fin?34:48)*lag;p.y+=(fin?-33:34)*lag
    p.u=1;p.v=(fin?-.25:.22)*(1-u)
   }
   const spikes=Math.max(0,1-Math.abs(u-.31)*18)+.66*Math.max(0,1-Math.abs(u-.58)*30)
   pts.push({...p,w,taper:w**.78,barb:w*(1+.5*spikes)})
  }
  c.save();c.globalAlpha=flow*(1-fade)**1.45
  const width=(fin?1.08:flat?.96:1)*(.32+.68*flow)
  const ink=(base,tip)=>{
   const a=pts[0],b=pts.at(-1),g=c.createLinearGradient(a.x,a.y,b.x,b.y)
   g.addColorStop(0,base+'22');g.addColorStop(.38,base);g.addColorStop(.87,tip);return g
  }
  const band=(o,w,col,arr=pts)=>strip(c,arr,o*width,w*width,col)
  band(-10,58,'#8417f22c')
  band(-17,41,'#31054fdb',pts.map(p=>({...p,w:p.barb})))
  band(-18,35,ink('#440288','#9d24fd'))
  band(-18,27,ink('#8721eb','#dc88ff'))
  band(-11,24,'#220e42')
  band(-5,20,ink('#38085b','#699800'))
  band(-3,17,ink('#528a17','#98ff00'))
  band(1,10,ink('#a9fc0c','#e4ff63'))
  band(5,4,ink('#d8ff80','#ffffff'))
  band(17,1.8,'#b7ff55')
  band(-42,1.5,'#efacff')
  band(31,1.1,'#abf93d')
  for(let j=0;j<10;j++){
   const p=pts[3+j*4],d=(j%3?1:-1)*(25+rand(beat+j)*44)
   const x=p.x+p.u*d,y=p.y+p.v*d
   drop(c,x,y,flat?0:fin?1.2:-1.2,1.2+rand(j+39)*3,j%3===0)
  }
  const p=pts.at(-1)
  glow(c,p.x,p.y,44,'#bfff50ce')
  star(c,p.x,p.y,19,t*.004,'#ffffdc')
  c.restore()
 }
 function drop(c,x,y,a,s,dark){
  c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)
  c.beginPath();c.moveTo(-3.2,0)
  c.bezierCurveTo(-1,-.23,.82,-2,1,0)
  c.bezierCurveTo(.82,2,-1,.23,-3.2,0)
  c.fillStyle=dark?'#9e29ef':'#aafa0c';c.fill()
  c.strokeStyle=dark?'#4d0d81':'#42780c';c.lineWidth=.19;c.stroke()
  c.fillStyle=dark?'#ffbaff':'#ffffbc';c.beginPath();c.ellipse(.04,-.29,.57,.18,-.14,0,TAU);c.fill();c.restore()
 }
 function ray(c,x,y,a,len,w,color){
  c.save();c.translate(x,y);c.rotate(a);c.fillStyle=color
  c.beginPath();c.moveTo(-.16*len,0);c.lineTo(.08*len,w);c.lineTo(len,0);c.lineTo(.11*len,-w);c.fill()
  c.restore()
 }
 // Two hooked fangs snap shut over the last contact.
 function bite(c,x,y,p){
  c.save();c.translate(x,y);c.rotate(-.33+p*.18)
  const r=.75+Math.sin(sat(p*1.6)*Math.PI)*.32
  c.scale(r,r)
  for(const side of [-1,1]){
   c.save();c.scale(side,1);c.translate(11*(1-p),11*p)
   c.beginPath();c.moveTo(21,-93)
   c.quadraticCurveTo(123,-39,24,65)
   c.quadraticCurveTo(74,-24,21,-93)
   c.fillStyle='#41065e';c.strokeStyle='#b354ff';c.lineWidth=5;c.stroke();c.fill()
   c.beginPath();c.moveTo(40,-71);c.quadraticCurveTo(101,-14,24,65)
   c.quadraticCurveTo(78,-19,40,-71)
   c.fillStyle='#bfff21';c.fill()
   c.strokeStyle='#efff9a';c.lineWidth=2;c.stroke()
   c.restore()
  }
  c.restore()
 }
 function impact(c,t,h){
  const age=t-h.ms,fin=h.i===2,p=sat(age/(fin?188:118)),k=1-p
  const {x,y}=h,axis=[-1.24,-.09,.94][h.i]
  c.save()
  if(k>0){
   c.globalAlpha=k**.8
   glow(c,x,y,fin?139:96,'#8e14fdef')
   if(fin)bite(c,x+79+p*28,y+6,p)
   glow(c,x,y,fin?85:55,'#c3fe18ed')
   for(const sign of [0,Math.PI]){
    const a=axis+sign,length=(fin?169:124)*(sign?.66:1)*(.8+.37*Math.sin(Math.PI*p))
    ray(c,x,y,a,length*1.12,16*k,'#4a0064d0')
    ray(c,x,y,a,length*1.07,11*k,'#c05dff')
    ray(c,x,y,a,length,8*k,'#aaff01')
    ray(c,x,y,a,length*.93,3.5*k,'#ffffec')
    ray(c,x,y,a+1.31,length*.58,6*k,'#deff6d')
   }
   star(c,x,y,(fin?52:36)*k,axis+.34,'#fffeda')
  }
  for(let j=0;j<(fin?32:21);j++){
   const n=j+39*h.i,q=sat(age/(119+rand(n+101)*121))
   if(q===1)continue
   const a=rand(n)*4-2+(h.i-1)*.26
   const d=(45+(fin?159:128)*(1-(1-q)**2))*(.78+.29*rand(n+17))
   const tx=x+d*Math.cos(a),ty=y+Math.min(d*Math.sin(a)+42*q*q,(-y+8)*(1-(1-q)**3)+40)
   c.globalAlpha=(1-q)**.68*(j%2?sat(q*6):1)
   if(j%2)drop(c,tx,ty,a+q*q*.7,(fin?1.1:.88)*(2+rand(n)*4)*(1-q*.4),j%3===0)
   else ray(c,tx,ty,a,(16+rand(n+80)*56)*(1-q),j%3?2.8:5,j%3?'#caff32':'#c965ff')
  }
  c.restore()
 }
 function blades(c,t,behind){
  for(const cut of cuts)if((cut[4]===1)===behind)trail(c,t,cut)
 }
 return {blade,cuts,blades,impact}
}

// Inside createFang. Use the same portrait, hand visibility and wardrobe in both views.
// Crouch low, open both blades like jaws, thrust together and recoil.
const biteKeys=[
 [0,rest],
 [106,{x:-10,y:-116,lean:8,nod:-2,arm:[143,120,152],off:[34,16,30]}],
 [194,{x:-12,y:-103,lean:11,nod:-8,arm:[169,163,206],off:[30,-42,-55],far:[86,-24,0]}],
 [274,{x:35,y:-116,lean:22,nod:-16,arm:[16,-30,-34],off:[34,4,29],far:[86,-24,0],near:[-58,-29,8]}],
 [365,{x:43,y:-114,lean:21,nod:-17,arm:[29,1,11],off:[4,-31,-10],far:[86,-24,0],near:[-58,-29,8]}],
 [446,{x:26,y:-120,lean:11,nod:-9,arm:[48,11,28],off:[13,-12,19],far:[86,-24,0]}],
 [535,{x:5,y:-132,lean:5,nod:-4,arm:[103,68,53],off:[50,35,90]}],
 [620,rest]
]
const turnKeys=[[0,{x:0,y:0}],[178,{x:-18,y:-12}],[280,{x:41,y:-46}],[380,{x:24,y:-38}],[620,{x:0,y:0}]]
function bitePose(ms){
 const idle=motionAt(0,0,'idle')
 if(ms<=0||ms>=620)return idle
 const r=keyedStrike(ms,idle,biteKeys,turnKeys)
 r.blade={right:r.right.hand.a+50,left:r.left.hand.a+117}
 for(const side of ['left','right']){
   const b=r[side]
   b.hand.a=(r.blade[side]-64)*.72+(b.elbow.a-(side==='left'?58:104))*.28
 }
 r.fold=.15*r.cape;r.breeze=.26*r.cape;r.cape*=.55;r.shoulderTravel=r.twist
 return r
}

let venomCoat
function fangPose(ms,i){
 if(!i)return bitePose(ms)
 const idle=motionAt(0,0,'idle')
 const [at,end]=({1:[360,610],2:[395,645],3:[480,710],7:[650,970]})[i]
 if(ms>=end)return idle
 // Shadow stomp, chain cast, coat crossed daggers, raise and crush the eclipse.
 const [arm,off,strike,other]=({
   1:[[142,164,195],[15,-60,-85],[29,74,96],[71,96,122]],
   2:[[168,132,139],[70,54,62],[-12,-34,-29],[23,8,5]],
   3:[[52,-24,-35],[104,157,160],[121,155,173],[28,-42,-62]],
   7:[[206,249,266],[-46,-101,-112],[17,49,86],[58,118,124]]
 })[i]
 const lift=i===1?32:i===7?48:9,travel=i===3?0:24
 const open={x:-12,y:-124,lean:-7,nod:-8,arm,off,far:[51,-12,3]}
 const snap={x:travel,y:i===3?-125:-97,lean:i===3?1:21,nod:5,arm:strike,off:other,near:[-50,-12,4]}
 const r=keyedStrike(ms,idle,[[0,rest],[at*.45,open],[at*.72,open],[at,snap],[at+64,snap],[end,rest]],
  [[0,{x:0,y:0}],[at*.58,{x:-10,y:-lift}],[at,{x:travel,y:0}],[end,{x:0,y:0}]])
 r.blade={right:r.right.hand.a+58,left:r.left.hand.a+103}
 r.fold=.15*r.cape;r.breeze=.35*r.cape;r.cape*=.55;r.shoulderTravel=r.twist
 return r
}

const venom=makeVenom(combo)

function draw(c,img,worn,{x,y,size,side,mode,cycles,ms,calm,swap}){
 const k={...rigs.fang}
 if(swap)for(const part of ['body','legs','gloves','boots','cape'])k[part]=rigs.assassin[part]
 for(const key of ['left','right'])if(worn[key]==='none')k[key]='none'
 const attack=mode==='attack'
 const r=mode==='bite'?fangPose(ms,arguments[3].skill):attack?combo.sample(ms):motionAt(ms,cycles,mode)
 const armed=k.left!=='none'&&k.right!=='none'
 const light=attack&&armed&&!calm

 c.save()
 c.translate(x,y);c.scale(side*size,size)
 if(light)venom.blades(c,ms,true)
 renderF(c,'fang',k,r,0,0,1,1)
 if(light)venom.blades(c,ms,false);if(armed&&!calm){const tips=[combo.tip(r,'left'),combo.tip(r,'right')];if(mode==='bite')arguments[3].glint(c,...tips);if(venomCoat)venomCoat(c,...tips)}
 c.restore()
}
return {
 draw,coat(fn){venomCoat=fn},impact:venom.impact,beats:combo.beats,duration:combo.end,
 stride:walking=>(walking?profiles.walk:profiles.jog).stride*scale
}

}
