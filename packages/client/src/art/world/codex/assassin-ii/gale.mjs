// G5.223 · assembled from approved Gale Dancer 31df9d200.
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
var dark = "#32222a";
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
var rad = Math.PI / 180;
function scholar(c, img) {
  c.drawImage(img.scholar, -150, -202, 296, 236);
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
var glove = {
  ink: ["#151830", "#2e3465", "#4d5590", "#2d325e", "#191a35"],
  bark: ["#2b1c1a", "#56362b", "#86523a", "#5c3829", "#301c1a"],
  steel: ["#452220", "#754128", "#ac6b45", "#82452f", "#482122"],
  none: ["#a05a40", "#d18463", "#ffd9b5", "#f7bf9b", "#b77554"]
};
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
          c.scale(0.44, 0.44);
          c.drawImage(blade, near ? -62 : -195, -193, 256, 256);
        } else if (blade && (near ? img.layers.hookedMain : img.layers.hookedOff)) {
          c.scale(near ? 1 : -1, 1);
          c.rotate(near ? 1.73 : 1.58);
          c.scale(0.435, 0.435);
          c.drawImage(blade, -78, -181, 256, 256);
        } else if (blade) {
          const { x, y } = bladeOffset[key];
          const scale2 = Math.hypot(x, y) / 219;
          c.rotate(Math.PI / 4 + Math.atan2(y, x));
          c.scale(scale2, scale2);
          if (near ? img.layers?.plumMain : img.layers?.plumOff) c.drawImage(blade, -65, -183, 256, 256);
          else if (near ? img.layers?.pineMain : img.layers?.pineOff) c.drawImage(blade, -53, -203, 256, 256);
          else c.drawImage(blade, -85, -171, 256, 256);
        } else {
          const pivot2 = near ? 306 : 842;
          detail(c, img, key + "Pommel", pivot2, 976, 0.326);
          detail(c, img, key + "Blade", pivot2, 976, 0.326);
        }
      }
      c.restore();
    }
    if (img.layers?.hand) return img.layers.hand(c, key, armed);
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
const bladeOffset = {
  right: { x: 172 * 0.326, y: 204 * 0.326 },
  left: { x: -102 * 0.326, y: 197 * 0.326 }
};
function makeWind(combo) {
  const [up, sweep, cross] = combo.beats;
  const cuts2 = [
    ["right", up - 64, up + 49, up, 0],
    ["left", sweep - 76, sweep + 47, sweep, 1],
    ["left", cross - 66, cross + 55, cross, 2],
    ["right", cross - 65, cross + 52, cross, 2]
  ];
  const sat = (v) => Math.max(0, Math.min(1, v));
  const TAU2 = 2 * Math.PI;
  const rand = (i) => {
    const a = Math.sin(i * 12.9898 + 4.276) * 43758.545;
    return a - Math.floor(a);
  };
  function glow(c, x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, color.slice(0, 7) + "00");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function star(c, x, y, r, angle, color) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-r, 0);
    for (let i = 0; i < 4; i++) {
      c.quadraticCurveTo(0, 0, 0, -r);
      c.rotate(Math.PI / 2);
    }
    c.fill();
    c.restore();
  }
  const history = /* @__PURE__ */ new Map();
  function blade(ms, arm3) {
    const key = ms * 2 + (arm3 === "left" ? 1 : 0);
    if (Number.isInteger(ms) && history.has(key)) return history.get(key);
    const r = combo.sample(ms), p = combo.tip(r, arm3), h = r[arm3].hand;
    const v = { x: p.x, y: p.y, u: (p.x - h.x) / 113, v: (p.y - h.y) / 113 };
    if (Number.isInteger(ms)) history.set(key, v);
    return v;
  }
  function strip(c, points, offset, width, color) {
    c.beginPath();
    for (const side of [-1, 1]) {
      for (let n = 0; n < points.length; n++) {
        const p = points[side > 0 ? points.length - 1 - n : n], d = offset * p.taper + width * p.w * side;
        c.lineTo(p.x + p.u * d, p.y + p.v * d);
      }
    }
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }
  function trail(c, t, [hand2, start, end, beat, i]) {
    const age = t - end;
    if (t <= start || age >= 127) return;
    const from = Math.max(start, t - 133), to = Math.min(t, end);
    const f = sat((t - start) / 52) * (1 - sat(age / 127)) ** 1.3;
    const pts = [];
    for (let n = 0; n <= 40; n++) {
      const u = n / 40, ms = from + (to - from) * u, p2 = { ...blade(ms, hand2) };
      const w = Math.sin(Math.PI * u) ** 1.18;
      if (i === 1) {
        const lag = (1 - u) * sat((t - start) / 68);
        p2.y -= lag * 98;
        p2.x -= lag * 42;
        p2.u = 0;
        p2.v = -0.78;
      }
      if (i === 2) {
        p2.x += 32 * (1 - u) * sat((t - start) / 64);
        p2.u *= 0.69;
        p2.v *= 0.69;
      }
      pts.push({ ...p2, w, taper: w ** 0.68 });
    }
    c.save();
    c.globalAlpha = f;
    const size = i === 2 ? 1.08 : 0.88;
    strip(c, pts, -29, 47 * size, "#1bcfda22");
    strip(c, pts, -13, 39 * size, "#22efda32");
    strip(c, pts, -12, 26 * size, "#008d9b94");
    strip(c, pts, -5, 17 * size, "#25fadbca");
    strip(c, pts, 2, 8 * size, "#b5fff9");
    strip(c, pts, 4, 4 * size, "#ffffff");
    strip(c, pts, 21, 1.85, "#8ffff3");
    strip(c, pts, -32, 2, "#ffdc86");
    strip(c, pts, -43, 1.3, "#64fff0");
    for (let j = 0; j < 9; j++) {
      const p2 = pts[4 + j * 4], offset = (j % 2 ? 1 : -1) * (28 + rand(beat + j) * 49);
      const x = p2.x + p2.u * offset, y = p2.y + p2.v * offset;
      star(c, x, y, 2 + rand(j + 39) * 5, 0.15 + t * 3e-3, j % 3 ? "#bafff8" : "#ffda72");
    }
    const p = pts.at(-1);
    glow(c, p.x, p.y, 53, "#49ffedb0");
    star(c, p.x, p.y, 17, beat * 0.1 + t * 5e-3, "#fffede");
    c.restore();
  }
  function feather(c, x, y, rot, s) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(s, s);
    c.beginPath();
    c.moveTo(-16, 2);
    c.quadraticCurveTo(-9, -8, 1, -6);
    c.lineTo(-2, -3);
    c.lineTo(5, -6);
    c.quadraticCurveTo(10, -6, 18, -9);
    c.quadraticCurveTo(11, 1, 6, 2);
    c.lineTo(7, -1);
    c.lineTo(2, 4);
    c.quadraticCurveTo(-6, 8, -16, 2);
    const g = c.createLinearGradient(-10, 6, 9, -9);
    g.addColorStop(0, "#1bb8b1");
    g.addColorStop(0.62, "#b3fff6");
    g.addColorStop(1, "#fffad7");
    c.fillStyle = g;
    c.fill();
    c.strokeStyle = "#fff3be";
    c.lineWidth = 1.15;
    c.beginPath();
    c.moveTo(-21, 3);
    c.quadraticCurveTo(-1, 2, 14, -7);
    c.stroke();
    c.restore();
  }
  function ray(c, x, y, a, len, w, color) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-0.16 * len, 0);
    c.lineTo(0.08 * len, w);
    c.lineTo(len, 0);
    c.lineTo(0.11 * len, -w);
    c.fill();
    c.restore();
  }
  function impact(c, t, h) {
    const age = t - h.ms, fin = h.i === 2, p = sat(age / (fin ? 212 : 142)), k = 1 - p;
    const { x, y } = h;
    c.save();
    if (k > 0) {
      c.globalAlpha = k ** 0.8;
      glow(c, x, y, fin ? 138 : 92, "#21e9ffba");
      glow(c, x, y, fin ? 79 : 57, "#fffca5ee");
      const lines = fin ? [0.77, -0.77] : h.i === 0 ? [-1.31] : [-0.11];
      for (const a of lines) for (const sign of [0, Math.PI]) {
        const length = (fin ? 200 : 130) * (sign ? 0.52 : 1) * (0.72 + 0.45 * Math.sin(Math.PI * p));
        ray(c, x, y, a + sign, length, 16 * k, "#03e5ef98");
        ray(c, x, y, a + sign, length, 8 * k, "#abfff4");
        ray(c, x, y, a + sign, length, 3.6 * k, "#ffffff");
      }
      star(c, x, y, (fin ? 55 : 37) * k, 0.18 + age * 2e-3, "#fffed4");
    }
    for (let j = 0; j < (fin ? 26 : 15); j++) {
      const n = j + 30 * h.i, a = rand(n) * 4.2 - 2.1, q = sat(age / (130 + rand(n + 101) * 125));
      const d = (20 + (fin ? 224 : 148) * (1 - (1 - q) ** 2)) * (0.48 + 0.62 * rand(n + 17));
      c.globalAlpha = (1 - q) ** 0.82;
      ray(c, x + d * Math.cos(a), y + d * Math.sin(a) + 48 * q * q, a, (12 + rand(n + 80) * 40) * (1 - q), j % 3 ? 3 : 4.5, j % 3 ? "#ffdb7c" : "#dcfffc");
    }
    for (let j = 0; j < (fin ? 6 : 3); j++) {
      const n = j + 8 * h.i, q = sat(age / (252 + rand(n + 60) * 98));
      const a = (j % 2 ? 1 : -1) * (0.48 + rand(n + 90) * 1.45), d = 40 + (fin ? 168 : 123) * (1 - (1 - q) ** 2);
      c.globalAlpha = Math.sin(q * Math.PI) ** 0.62;
      feather(c, x + Math.cos(a) * d, y + Math.sin(a) * d + q * q * 62, a + q * 3.6, (fin ? 1.15 : 0.86) * (0.63 + rand(n) * 0.49));
    }
    c.restore();
  }
  function blades(c, t, behind) {
    for (const cut2 of cuts2) if (cut2[4] === 1 === behind) trail(c, t, cut2);
  }
  return { blade, cuts: cuts2, blades, impact };
}
function createGale(art) {
  const pieces = {
    head: "M86 3H980V646H736L704 655L640 649L585 631L525 634L479 656L401 619L311 683H86Z",
    mask: "M391 186Q454 271 555 250L572 256Q556 207 604 184Q587 257 626 287Q688 340 686 407L699 466L664 446Q572 450 516 421L493 413L460 407L416 384Q460 411 457 397L415 379Q397 365 389 342L423 355Q388 340 374 294Q391 313 420 311Q394 287 390 255Z",
    cord: "M477 406L500 420L473 455Q443 496 323 529L316 559L286 582L300 675L183 671L178 623L106 613L114 503L237 498L277 492Q317 417 431 383L449 401Q349 411 317 481Q392 485 477 406Z",
    silk: "M36 678L250 678Q360 720 440 687L481 711L391 793L360 848L323 936L287 994L222 1080L240 1112L33 1004Z",
    tunic: "M519 637L583 629L701 648L746 666L732 784L714 824L761 942L762 974L725 945L702 1014L664 1011Q587 1104 483 1171L503 1094L356 1188L411 1097L465 1019L528 921L515 897L548 870L537 830L544 786L522 731Z",
    hem: "M526 898L650 920Q658 983 628 1052L488 1169L502 1093L351 1188L378 1109L466 1006Z",
    collar: "M421 639Q468 679 542 660Q606 662 600 719L568 744L524 725L474 749L499 717Q408 719 421 639Z",
    sleeve: "M487 717L545 725L567 744L511 889L504 896Q441 815 373 858L371 822Z",
    cuff: "M388 857Q401 829 477 875L435 972Q387 939 335 945L360 914Z",
    glove: "M368 932Q407 924 442 962L443 1015L421 1048L407 1022L392 1046L364 1059L347 1046L321 1027Q304 989 368 932Z",
    feather: "M170 1265L215 1142L283 1099L259 1101L277 1069L309 1053L324 1019Q336 1015 339 1040Q353 1080 381 1055L396 1017Q444 1052 394 1091L385 1132L316 1225L151 1285Z",
    knot: "M682 935L720 922L758 1009L770 1050L796 1127L794 1163L749 1149L728 1129L715 1172L655 1178L649 1126L680 1052Z",
    foot: "M328 1381Q344 1328 412 1327Q502 1323 524 1403L544 1475H323Z",
    toeR: "M595 1398L634 1359Q661 1291 744 1318L782 1341Q874 1366 865 1453L825 1462L595 1449Z",
    gold: "M378 1225L421 1256L474 1220L528 1253L544 1245L552 1292L520 1300L472 1271L425 1316L362 1273Z"
  };
  const contoursG = Object.fromEntries(Object.entries(pieces).map(([key, d]) => [key, new Path2D(d)]));
  function stamp(c, id, x, y, s = 0.326, angle = 0, sy = s) {
    c.save();
    c.rotate(angle * RAD);
    c.scale(s, sy);
    c.translate(-x, -y);
    c.clip(contoursG[id]);
    c.drawImage(art.gale, 0, 0);
    c.restore();
  }
  const rigs = {
    gale: { body: "gale", cape: "gale", head: "gale", legs: "gale", boots: "gale", gloves: "gale", left: "feather", right: "feather" },
    assassin: { ...sets.assassin }
  };
  function motionAt(ms, cycles, mode) {
    const running = mode === "run", walking = mode === "walk", t = TAU * cycles;
    const r = walking ? locomotion("walk", cycles * profiles.walk.stride * scale) : pose(ms, cycles * stride, running ? 1 : 0, running ? 1 : 0, "assassin");
    if (walking) {
      const a = Math.cos(t - 0.14), b = Math.cos(t - 0.51);
      r.right = armPose(r.right.shoulder, 109 + 16 * a, 91 + 17 * b, 4 * b);
      r.left = armPose(r.left.shoulder, 77 - 14 * a, 61 - 14 * b, -4 * b);
      r.grip = 0.53;
      r.cape = -5 + 3 * Math.sin(t - 0.9);
      r.fold = 4 * Math.sin(t - 1.15);
      r.blink = 0;
    }
    r.breeze = running ? Math.sin(t - 0.85) * 5 - 9 : walking ? 3 * Math.sin(t - 1.1) - 3 : Math.sin(ms / 630);
    r.moving = running || walking;
    return r;
  }
  function faceG(c, r, gale, mask) {
    if (!gale) {
      head2(c, art, r, "assassin");
      if (mask) {
        c.translate(-22, -73);
        stamp(c, "cord", 512, 410, 0.27, -12);
        stamp(c, "mask", 512, 410, 0.27, -12);
      }
      return;
    }
    stamp(c, "head", 585, 641);
    if (!mask) {
      c.save();
      c.scale(0.326, 0.326);
      c.translate(-585, -640);
      const { p, g } = brush(c);
      c.save();
      c.globalCompositeOperation = "destination-out";
      c.fillStyle = "#000";
      c.clip(new Path2D("M76 493L275 485L380 396L432 443L394 485L336 537L315 584L308 694H77Z"));
      c.fillRect(50, 345, 490, 350);
      c.restore();
      p("M258 552Q266 359 375 252Q379 167 501 156Q585 135 651 276Q714 337 697 463Q636 444 569 502Q496 538 434 506L339 570L377 475Q337 523 258 552Z", g(360, 276, 591, 501, "#301e2c", "#71474a", "#311c28", "#221722"), "#1c1019", 10);
      p("M338 409Q438 354 496 249Q575 147 647 283Q582 233 529 355Q483 442 338 409Z", g(407, 295, 470, 424, "#3a2533", "#8b5f60", "#382530"), "#261520", 9);
      p("M394 481Q484 455 551 340Q646 190 705 381Q647 320 568 432Q505 510 394 481Z", g(482, 342, 535, 476, "#422636", "#825657", "#35212d"), "#281522", 9);
      p("M597 453Q609 423 666 378Q717 348 680 458L659 441L622 461Z", "#3d2830", "#24131d", 7);
      p("M303 409Q315 276 462 207Q330 304 356 350L425 314Q373 377 303 409Z", "#895f60aa", null);
      p("M445 333Q489 312 519 246Q552 191 588 210Q554 220 547 259L581 245Q520 269 508 308L504 288Z", "#bd909077", null);
      p("M487 402Q542 373 566 318L604 290L580 324L620 316L557 356L550 349Z", "#ac717c66", null);
      c.restore();
    }
    if (r.blink > 0) {
      c.save();
      c.scale(0.326, 0.326);
      c.translate(-585, -640);
      c.globalAlpha *= r.blink;
      const { p, f } = brush(c);
      f("M598 518L699 540L711 575L622 578Z M749 546L801 512L776 574L750 577Z", "#ffdbbd");
      p("M602 529Q655 563 698 550M751 553Q773 560 792 529", null, "#351e23", 8);
      c.restore();
    }
  }
  function lowerG(c, b, near, k, r) {
    if (k.legs === "none") thigh(c, b, false, near);
    else if (k.legs === "gale") {
      joint(c, b.hip, () => {
        const { p, g, f } = brush(c);
        p("M-29 -7Q-5 -20 27 -9L33 31L27 47L31 54L21 75Q0 85 -24 74L-28 57L-33 47L-29 41Z", g(-31, 2, 29, 12, "#211621", "#40303c", "#271928"), "#1f141b", 3.6);
        f("M-27 38L-22 19L22 27L7 37L25 34Q10 47 -19 49L-8 52L-26 55L-31 47L-17 41Z", "#514050");
        f("M-25 57L20 42L8 55L25 53Q17 66 -6 65Z", "#201621");
      }, -90);
    } else assassinThigh(c, art, b);
    if (k.boots === "none") {
      boot(c, b, false, near);
      return;
    }
    if (k.boots !== "gale") {
      boots(c, art, b, near);
      return;
    }
    joint(c, b.knee, () => {
      const { p, g } = brush(c);
      p("M-24 0Q0 -8 24 -1L23 45Q30 66 11 72H-21Q-29 58 -23 44Z", g(-22, 7, 24, 4, "#21141b", "#54373a", "#32202b", "#231722"), "#1c121a", 3.6);
      p("M-23 40Q-12 36 22 38", null, "#2e1d23", 3);
    }, -90);
    joint(c, b.ankle, () => {
      if (near && !r.moving && !(r.blade && b.ankle.a > 4)) stamp(c, "foot", 429, 1404, 0.328);
      else stamp(c, "toeR", 694, 1389, 0.318, 0, r.moving ? 0.295 : 0.34);
    });
    joint(c, b.knee, () => {
      const hinge = (b.ankle.a - b.knee.a + 90) * RAD;
      c.rotate(Math.min(0.37, Math.max(-0.37, Math.atan2(Math.sin(hinge), Math.cos(hinge)) * 0.458)));
      if (!near) c.scale(-1, 1);
      const { p, g } = brush(c);
      p("M-25 -7Q1 -4 25 -8L27 14L16 20L-7 24L-28 13Z", g(-24, 0, 28, 0, "#251524", "#513845", "#281820"), "#21151c", 3);
      stamp(c, "gold", 457, 1238, 0.332);
    }, -90);
  }
  function upperG(c, r, key, k) {
    if (k.layers?.arm) return k.layers.arm(c, r, key);
    const b = r[key], near = key === "right";
    if (k.gloves === "none") under(c, b, "lower");
    else if (k.gloves === "assassin") bracer(c, art, b);
    else if (near || !r.crossArm) foreG(c, b, near);
    armSleeveG(c, b, near, k);
  }
  function foreG(c, b, near) {
    joint(c, b.elbow, () => {
      const { p, g } = brush(c);
      p("M-16 -7Q0 -19 17 -7L16 44Q5 51 -15 46L-19 23Z", g(-17, 7, 18, 8, "#281725", "#503437", "#241722"), "#21131b", 3);
      if (!near) c.scale(-1, 1);
      stamp(c, "cuff", 433, 857, 0.31, -24);
    }, -90);
  }
  function armSleeveG(c, b, near, k) {
    if (k.body === "none") under(c, b, "upper");
    else if (k.body !== "gale") {
      joint(c, b.shoulder, () => {
        const { p, g } = brush(c);
        p("M-19 -7Q-9 -20 12 -13Q22 -10 21 6L18 48Q6 57 -17 49L-21 19Z", g(-19, 0, 19, 0, "#302026", "#563c38", "#39272a"), "#2c1c20", 3);
        c.rotate(-24 * RAD);
        detail(c, art, "sleeve", 407, 680, 0.355);
      }, -90);
    } else joint(c, b.shoulder, () => {
      if (!near) c.scale(-1, 1);
      const { p, g } = brush(c);
      p("M-19 -4Q-3 -24 19 -4L22 44Q1 41 -23 47Z", g(-25, 2, 20, 30, "#c99668", "#fff4de", "#c79678"), "#291823", 3);
      stamp(c, "sleeve", 517, 726, 0.315, -23);
      p("M-17 -4Q-9 -14 6 -8L-4 0L2 -1L-14 8Z", "#127180", null);
    }, -90);
  }
  function bAngle(key, feather) {
    return feather ? key === "right" ? 128 : 52 : key === "right" ? 50 : 117;
  }
  function graspG(c, r, key, k) {
    if (k[key] === "equipped") {
      const angle = r.blade?.[key] ?? bAngle(key, true) + (key === "right" ? 27 : 99) * r.grip + r[key].hand.a;
      const wrist = { ...r[key].hand, a: angle - bAngle(key, false) };
      return hand(c, k.img, { ...r, grip: 0, [key]: { ...r[key], hand: wrist } }, key, { ...sets.assassin, [key]: "dagger" });
    }
    const near = key === "right", weapon = k[key], feather = weapon === "feather";
    const held = weapon !== "none";
    const turn = r.blade ? r.blade[key] - bAngle(key, feather) - r[key].hand.a : feather ? (near ? 27 : 99) * r.grip : (near ? 105 : 37) * r.grip;
    joint(c, r[key].hand, () => {
      if (held) {
        c.save();
        c.rotate(turn * RAD);
        if (feather) {
          if (!near) c.scale(-1, 1);
          if (!near && r.ready) {
            c.save();
            c.rotate(128 * RAD);
            c.beginPath();
            c.rect(3 + 25 * r.ready, -48, 156, 96);
            c.clip();
            c.rotate(-128 * RAD);
            stamp(c, "feather", 374, 994, 0.318);
            c.restore();
          } else stamp(c, "feather", 374, 994, 0.318);
          if (!near && r.ready) {
            c.scale(-1, 1);
            c.rotate(52 * RAD);
            c.globalAlpha *= r.ready;
            const { p: p2, g: g2 } = brush(c);
            p2("M-39 0L36 0", null, "#25151a", 12);
            p2("M-39 0L36 0", null, "#c79857", 6);
            p2("M-37 -13A13 13 0 1 0 -37 13A13 13 0 1 0 -37 -13Z", g2(-30, -12, -30, 12, "#ffdb89", "#a45b27", "#ffe3a3"), "#382024", 2.5);
            p2("M-37 -7A7 7 0 1 0 -37 7A7 7 0 1 0 -37 -7Z", "#25151a", "#fbe39d", 1.5);
          }
        } else {
          const cx = near ? 306 : 842;
          brush(c).p(near ? "M-19 -12 L14 16" : "M14 -15 L-9 17", null, "#362022", 9);
          for (const part of ["Pommel", "Blade"]) detail(c, art, key + part, cx, 976, 0.326);
        }
        c.restore();
      }
      if (k.layers?.hand) return k.layers.hand(c, key, held);
      if (k.gloves === "none") return;
      const { p, g } = brush(c);
      p("M-17 -8Q-10 -21 9 -16Q22 -10 17 10Q13 21 -5 18Q-18 16 -17 -8Z", g(0, -16, 0, 20, "#51373a", "#30202e"), "#24191d", 3);
      if (k.gloves === "gale") {
        if (!near) c.scale(-1, 1);
        c.rotate((near ? 1 : -1) * r.grip * 0.2);
        stamp(c, "glove", 374, 1010, 0.31);
      } else if (near) {
        c.rotate(25 * r.grip * RAD);
        if (feather || turn > 40) c.scale(-1, 1);
        detail(c, art, "nearHand", 306, 976, 0.326);
      } else detail(c, art, "farHand", 842, 976, 0.326);
    });
    if (k.gloves === "none") fist(c, r[key], "none", held, !near);
  }
  function torsoG(c, r, k) {
    joint(c, r.chest, () => {
      const { p, g } = brush(c);
      if (r.blade && k.body === "gale") {
        p("M18 -97Q38 -105 53 -82L41 -57L25 -58Z", g(30, -94, 35, -61, "#ffedd0", "#d4a982", "#683933"), "#40222a", 3);
        p("M32 -91L48 -81L43 -72L40 -79L39 -74Z", "#0a6a78", null);
      }
      if (k.body === "none") {
        p("M-51 -93Q-25 -117 0 -102Q29 -115 51 -94L45 -33L49 5L-1 17L-50 6L-44 -28Z", g(-35, -80, 38, -31, "#986347", "#f7d6a0", "#b08559"), "#422923", 3);
      } else if (k.body === "gale") {
        p("M-51 -93Q-25 -108 -16 -106L36 -98Q60 -91 50 -76L38 -42L34 -13L-34 -12L-38 -42L-49 -65Z", g(-30, -72, 39, -22, "#8c634d", "#ffe9ca", "#bd8b6b"), "#291927", 3);
        p("M-32 -35L29 -34L61 40L24 25L6 20L-61 42Z", g(-38, -5, 39, 24, "#09505a", "#142135", "#03404f"), "#241822", 3);
        if (r.blade) {
          p("M-48 -85Q-38 -95 -28 -95L-21 -40L-38 -37Z", g(-50, -78, -25, -47, "#4e3532", "#b68559", "#ffecce"), "#341c1d", 2);
          p("M-45 -79L-28 -88L-22 -76L-40 -48L-41 -66L-34 -75Z", "#13656b", null);
        }
        stamp(c, "tunic", 613, 994, 0.344, 0, 0.324);
        c.save();
        c.translate(23, -25);
        c.rotate(-r.fold * 0.013);
        stamp(c, "knot", 680, 919, 0.341, 0, 0.324);
        c.restore();
      } else {
        p("M-39 -93 L37 -90 L43 -32 L-37 -22Z", "#39272a", "#2c1924", 2);
        detail(c, art, "coat", 566, 918, 0.347, 0.326);
      }
    });
  }
  function renderG(c, who, k, r, x, y, size, facing, joints = false) {
    c.save();
    c.translate(x, y);
    c.scale(size * facing, size);
    c.imageSmoothingQuality = "high";
    c.drawImage(art.shadow, (r.shadowX || 0) - 171, -34, 355, 69);
    if (k.customHead) joint(c, r.neck, () => k.customHead.back(c));
    if (!k.layers?.chest && k.cape !== "none") joint(c, r.chest, () => {
      c.translate(-34, -88);
      c.rotate((-r.cape - r.chest.a * 0.7) * RAD);
      if (k.cape === "gale") stamp(c, "silk", 461, 716, 0.366);
      else c.drawImage(art.partsAtlas, 465, 44, 325, 370, -134, -19, 186, 208);
    });
    upperG(c, r, "left", k);
    if (!r.leadLeft) graspG(c, r, "left", k);
    joint(c, r.root, () => brush(c).p("M-47 -9Q-3 -23 44 -11L43 13L13 37L-9 36L-47 21Z", "#31202b", "#20141c", 3));
    if (k.layers?.legs) k.layers.legs(c, r);
    else {
      lowerG(c, r.far, false, k, r);
      lowerG(c, r.near, true, k, r);
    }
    joint(c, r.neck, () => brush(c).p("M-21 -14 Q-3 -20 19 -11 L22 20 Q2 31 -22 16Z", "#d8a18a", "#35222a", 2.5));
    if (k.layers?.chest) k.layers.chest(c, r);
    else torsoG(c, r, k);
    if (r.leadLeft) {
      if (r.crossArm && !k.layers?.arm) foreG(c, r.left, false);
      graspG(c, r, "left", k);
    }
    upperG(c, r, "right", k);
    joint(c, r.chest, () => {
      if (k.layers?.chest) return;
      if (k.body === "gale") stamp(c, "collar", 613, 994, 0.348, 0, 0.324);
      else if (k.body === "assassin") detail(c, art, "scarf", 566, 918, 0.335, 0.325);
    });
    joint(c, r.neck, () => {
      if (k.customHead) k.customHead.front(c);
      else {
        if (who === "gale") c.translate(0, 5);
        faceG(c, r, who === "gale", k.head === "gale");
      }
      k.layers?.head?.(c);
    });
    graspG(c, r, "right", k);
    if (joints) guide(c, r);
    c.restore();
  }
  const combo = (() => {
    const guard = 185, beats = [350, 535, 760], end = 1140, loop = end + 360;
    const home = { arm: [119, 104, 128], off: [67, 58, 52] };
    const plant2 = [93, -24, 0], toe = [-57, -34, 16];
    const ready = { x: -7, y: -134, lean: 5, nod: -6, far: plant2, arm: [126, 115, 134], off: [39, -128, 23] };
    const keys2 = [
      [0, home],
      [82, { x: -12, y: -138, lean: 4, nod: -4, far: [69, -42, -12], arm: [124, 111, 139], off: [55, -4, 54] }],
      [guard, ready],
      [227, { ...ready, y: -136, arm: [128, 118, 143] }],
      // Sink on the rear leg. Drive the right blade up past the far hand.
      [279, { x: 0, y: -108, lean: 17, nod: -10, far: plant2, arm: [103, 24, 78], off: [45, -57, 43] }],
      [300, { x: 17, y: -109, lean: 19, nod: -11, far: plant2, near: [-57, -24, 3], arm: [80, 20, 58], off: [65, -20, 110] }],
      [315, { x: 29, y: -107, lean: 22, nod: -14, far: plant2, near: [-57, -26, 5], arm: [55, 15, 39], off: [105, 70, 152] }],
      [beats[0], { x: 42, y: -126, lean: 16, nod: -14, near: toe, far: plant2, arm: [22, -16, 0], off: [140, 105, 161] }],
      [396, { x: 37, y: -142, lean: 9, nod: -13, near: [-46, -43, 26], far: plant2, arm: [-6, -39, -48], off: [157, 122, 168] }],
      // Pull in the first wrist as the other hand arcs out of the guard.
      [438, { x: 17, y: -127, lean: 11, nod: -10, near: [-39, -28, 8], far: plant2, arm: [41, -12, -18], off: [105, 20, 92] }],
      [484, { x: 11, y: -113, lean: 10, nod: -6, near: [-39, -22, 0], far: plant2, arm: [112, 63, 134], off: [64, -43, 49] }],
      [beats[1], { x: 32, y: -115, lean: 19, nod: -13, near: [-39, -24, 3], far: plant2, arm: [158, 130, 166], off: [21, -22, 4] }],
      [584, { x: 49, y: -110, lean: 22, nod: -14, near: [-39, -34, 16], far: plant2, arm: [170, 143, 192], off: [-8, -6, -13] }],
      // Split the hands vertically, advance the lead foot, cut in opposite diagonals.
      [640, { x: 32, y: -133, lean: 10, nod: -10, near: [-39, -27, 6], far: plant2, arm: [71, 14, 54], off: [61, 48, 56] }],
      [692, { x: 43, y: -136, lean: 11, nod: -14, near: [-39, -36, 19], far: [115, -48, -10], arm: [-6, -32, -42], off: [83, 40, 71] }],
      [724, { x: 57, y: -122, lean: 16, nod: -13, near: [-39, -41, 24], far: [134, -31, -6], arm: [-12, -22, -23], off: [52, 27, 49] }],
      [beats[2], { x: 69, y: -110, lean: 21, nod: -14, near: [-39, -44, 27], far: [136, -24, 0], arm: [5, -6, 31], off: [45, -2, -30] }],
      [808, { x: 73, y: -100, lean: 25, nod: -14, near: [-39, -43, 25], far: [136, -24, 0], arm: [39, 11, 64], off: [7, -27, -44] }],
      [859, { x: 63, y: -104, lean: 21, nod: -12, near: [-39, -39, 21], far: [136, -24, 0], arm: [62, 16, 64], off: [-4, -31, -43] }],
      [905, { x: 43, y: -116, lean: 15, nod: -8, near: [-54, -26, 5], far: [136, -24, 0], arm: [81, 12, 95], off: [10, -43, -8] }],
      [945, { x: 25, y: -121, lean: 10, nod: -9, near: [-57, -22, 0], far: [136, -24, 0], arm: [107, 78, 137], off: [36, -58, 18] }],
      [1045, { x: -1, y: -134, lean: 5, nod: -6, far: [82, -46, -8], arm: [129, 115, 150], off: [53, -14, 42] }],
      [end, home]
    ];
    const twist = [
      [0, 0, 0],
      [110, -6, -7],
      [185, -4, 4],
      [243, -7, 2],
      [303, 22, -10],
      [350, 53, -38],
      [396, 45, -44],
      [452, 0, -14],
      [535, -9, 3],
      [584, -5, -17],
      [642, 16, -29],
      [695, 49, -6],
      [760, 46, -35],
      [818, 37, -51],
      [890, 25, -25],
      [953, 1, -6],
      [1040, -4, 12],
      [1140, 0, 0]
    ].map(([t, x, y]) => [t, { x, y }]);
    const diveKeys=[[0,{"arm":[113,104,34],"off":[86,44,-5]}],[48,{"y":-111,"lean":19,"nod":-14,"arm":[154,124,172],"off":[62,-16,-25],"near":[-76,-24,7],"far":[64,-24,0]}],[125,{"y":-177,"lean":29,"nod":-20,"arm":[165,152,183],"off":[20,-19,-24],"near":[-151,-126,46],"far":[48,-79,-6]}],[182,{"y":-193,"lean":24,"nod":-16,"arm":[84,17,34],"off":[-4,-43,-48],"near":[-130,-108,44],"far":[104,-104,-10]}],[236,{"y":-156,"lean":19,"nod":-14,"arm":[9,-37,-44],"off":[83,27,-7],"near":[-118,-66,39],"far":[104,-59,-9]}],[288,{"y":-107,"lean":21,"nod":-15,"arm":[-7,-21,-32],"off":[128,111,155],"near":[-110,-43,28],"far":[92,-24,0]}],[335,{"y":-129,"lean":10,"nod":-6,"arm":[53,2,-5],"off":[110,73,82],"near":[-87,-36,19],"far":[78,-24,0]}],[390,{"arm":[113,104,34],"off":[86,44,-5]}]], throwKeys=[[0,{"arm":[113,104,34],"off":[86,44,-5]}],[75,{"x":-13,"lean":-10,"nod":8,"arm":[154,82,138],"off":[42,1,-7]}],[140,{"x":22,"y":-136,"lean":18,"nod":-14,"arm":[5,-26,-18],"off":[99,79,37]}],[215,{"x":24,"y":-128,"lean":21,"nod":-13,"arm":[16,8,26],"off":[118,95,40]}],[390,{"arm":[113,104,34],"off":[86,44,-5]}]], chantKeys=[[0,{"arm":[113,104,34],"off":[86,44,-5]}],[90,{"lean":7,"y":-130,"nod":9,"arm":[71,-42,-58],"off":[76,20,-8]}],[224,{"lean":2,"y":-142,"nod":7,"arm":[62,-65,-73],"off":[61,4,-24]}],[324,{"lean":-6,"y":-162,"nod":-3,"arm":[165,203,230],"off":[12,-42,-58]}],[390,{"arm":[113,104,34],"off":[86,44,-5]}]]; function sample(ms,dive=false) {
      if (ms >= end || ms <= 0) return motionAt(Math.max(0, ms - end), 0, "idle");
      const p=track(dive==="throw"?throwKeys:dive==="chant"?chantKeys:dive?diveKeys:keys2,ms), r=solve(p), q=typeof dive==="string"?{x:0,y:0}:dive?{x:-26*Math.sin(ms/390*Math.PI*2),y:32*Math.sin(ms/390*Math.PI)}:track(twist,ms);
      const [u, v, a] = p.arm, [w, z, b] = p.off;
      const turn = q.x;
      r.right = armPose(at(r.chest, -49 + turn, -85 + 0.27 * turn), u, v, Math.max(-106, Math.min(41, (v - 104) * 0.79)));
      r.left = armPose(at(r.chest, 49 - 0.89 * turn, -82 + 0.17 * turn), w, z, (z - 58) * 0.65);
      r.blade = { right: a, left: b };
      r.grip = 0;
      r.cape = q.y;
      r.fold = 0.46 * q.y;
      r.blink = 0;
      r.leadLeft = ms < 302 || ms > 440;
      r.crossArm = ms >= 106 && ms <= 274;
      const settle = Math.min(1, ms / 160, (274 - ms) / 41);
      r.ready = dive?0:Math.max(0,settle);
      if (r.ready) r.left.hand.a += (-37 - r.left.hand.a) * r.ready;
      if (ms > 605 && ms < 982) {
        const w2 = ease(Math.min(1, (ms - 605) / 105, (982 - ms) / 110));
        const ankle = r.near.ankle;
        const planted = -39 - 20 * w2;
        const a2 = ankle.a;
        r.near = leg(r.near.hip, [Math.min(ankle.x, planted), -22 - 42 * Math.sin(a2 * RAD), a2]);
      }
      r.shadowX = r.root.x * 0.73;
      return r;
    }
    function tip(r, side) {
      const h = r[side].hand;
      return at({ ...h, a: r.blade?.[side] ?? h.a + bAngle(side, true) }, 113, 0);
    }
    return { guard, beats, end, loop, sample, tip };
  })();
  const wind = makeWind(combo);
  function clothing(img, worn, swap) {
    const layers = img.layers;
    const k = { ...rigs.gale, img, layers };
    if (swap) for (const part of ["body", "legs", "gloves", "boots", "cape"]) k[part] = rigs.assassin[part];
    for (const key of ["right", "left"]) {
      const blade = key === "right" ? layers?.dagger : layers?.offDagger;
      if (worn[key] === "none") k[key] = "none";
      else if (blade || layers?.guardianKnife) k[key] = "equipped";
    }
    if (layers?.head || layers?.headId) k.customHead = img.customHead;
    return k;
  }
  function draw(c, img, worn, options) {
    const { x, y, size, side, mode, cycles, ms, calm, swap } = options;
    const k = clothing(img, worn, swap);
    const attack = mode === "attack";
    const r = options.dive ? combo.sample(ms,options.dive) : attack ? combo.sample(ms) : motionAt(ms, cycles, mode);
    const fx = attack && !calm && k.left !== "none" && k.right !== "none";
    c.save();
    c.translate(x, y);
    c.scale(side * size, size);
    if (fx) wind.blades(c, ms, true);
    renderG(c, "gale", k, r, 0, 0, 1, 1);
    if (fx) wind.blades(c, ms, false);
    c.restore();
  }
  return {
    draw,
    impact: wind.impact,
    beats: combo.beats,
    duration: combo.end,
    stride: (walking) => (walking ? profiles.walk : profiles.jog).stride * scale
  };
}
export {
  createGale
};
