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
          if(blade.src?.includes("/sv-assassin-"))c.drawImage(blade,-64,-166,225,225);
          else if(near ? img.layers?.plumMain : img.layers?.plumOff)c.drawImage(blade,-65,-183,256,256);
          else if(near ? img.layers?.pineMain : img.layers?.pineOff)c.drawImage(blade,-53,-203,256,256);
          else if(blade.src?.includes("/art/moon-storm/"))c.drawImage(blade,-83,-181,256,256);else c.drawImage(blade,-85,-171,256,256);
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
    // (G7.223) Turned away: the player's own hair from behind. The worn head piece stays on, except a face mask.
    if (img.customHead) (r.back && img.customHead.behind ? img.customHead.behind : img.customHead.front)(c);
    else if (k.head === "atlas") cap(c, img, () => head2(c, img, r, id));
    else head2(c, img, r, id);
    if (!r.back || (img.customHead && !layers?.faceMask)) layers?.head?.(c);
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
function whirl(ms, idle, times, duration2) {
  if (ms <= 0 || ms >= duration2) return idle;
  const spacing = times[1] - times[0];
  const phase2 = (ms - times[0]) * Math.PI / spacing;
  const u = Math.min(1, ms / 116, (duration2 - ms) / 150), t = u * u * (3 - 2 * u);
  const x = Math.cos(phase2), z = Math.sin(phase2), lift = Math.sin(phase2 * 2);
  const r = solve(track([[0, rest], [1, {
    x: 13 * x,
    y: -119 + 6 * lift,
    lean: 9 + 7 * x,
    nod: -9 - 7 * x,
    near: [-68, -26, 3],
    far: [80, -27, -3]
  }]], t));
  const turn = t * (28 + 29 * x);
  r.right = armPose(
    at(r.chest, -49 + turn, -85 + turn * 0.45),
    119 + t * (-29 - 72 * x),
    104 + t * (-22 - 90 * x - 16 * z),
    t * (26 - 84 * x)
  );
  r.left = armPose(
    at(r.chest, 49 - 1.37 * turn, -82 + turn * 0.22),
    67 + t * (21 + 72 * x),
    58 + t * (28 + 86 * x - 19 * z),
    t * (-22 + 85 * x)
  );
  r.twist = turn;
  r.grip = 0;
  r.cape = idle.cape * (1 - t) - t * (39 + 19 * z);
  r.fold = idle.fold * (1 - t);
  r.blink = idle.blink * (1 - t);
  return r;
}
function doubleTurn(ms, idle, beats, end, calm) {
  const span = beats[1] - beats[0];
  const u = Math.max(0, Math.min(2, (ms - beats[0]) / span + 0.5));
  const phase2 = u * Math.PI * 2;
  const depth = Math.sin(phase2), across = Math.cos(phase2);
  const r = whirl(ms, idle, [beats[0], beats[0] + span / 2], end);
  if (calm || u <= 0 || u >= 2) return r;
  const t = Math.min(1, u * 5, (2 - u) * 5);
  r.reverse = across < 0;
  r.back = depth < -0.42;
  r.cape = -t * (52 + 21 * depth);
  const shift = t * 32 * Math.abs(depth);
  const lift = t * (10 + 19 * depth);
  r.right = armPose(at(r.chest, -49 + shift, -85 + lift), 119 + t * (51 - 28 * depth), 104 + t * (69 + 16 * depth), 125 * t);
  r.left = armPose(at(r.chest, 49 - shift, -82 - lift), 67 + t * (-54 + 22 * depth), 58 + t * (-65 - 19 * depth), -121 * t);
  return r;
}
var venomKeys = [
  [0, rest],
  [94, { x: -9, y: -120, lean: 7, nod: -5, arm: [154, 178, 183], off: [75, 12, 42] }],
  [190, { x: 23, y: -117, lean: 14, nod: -12, far: planted, arm: [21, -16, 0], off: [134, 115, 162] }],
  [266, { x: 28, y: -116, lean: 19, nod: -11, far: planted, arm: [-10, 4, -9], off: [152, 132, 167] }],
  [396, { x: 4, y: -127, lean: 7, nod: -7, arm: [72, 9, 16], off: [65, 53, 119] }],
  [600, rest]
];
var venomTurns = [[0, { x: 0, y: 0 }], [94, { x: -5, y: -4 }], [204, { x: 53, y: -39 }], [320, { x: 32, y: -26 }], [600, { x: 0, y: 0 }]];
function levelCut(ms, idle) {
  return keyedStrike(ms, idle, venomKeys, venomTurns);
}
var chargeKeys = [
  [0, rest],
  [105, { y: -114, lean: 8, nod: -3, arm: [97, 16, -37], off: [72, 125, 196] }],
  [265, { y: -148, lean: 1, nod: -6, arm: [142, 162, 142], off: [42, 16, 32] }],
  [500, rest]
];
var chargeTurns = [[0, { x: 0, y: 0 }], [105, { x: 11, y: -16 }], [265, { x: 0, y: -38 }], [500, { x: 0, y: 0 }]];
function focus(ms, idle) {
  return keyedStrike(ms, idle, chargeKeys, chargeTurns);
}
function throwPose(ms, idle, beats, end) {
  const flask = beats.length === 1;
  const frames = [[0, rest]], turns = [[0, { x: 0, y: 0 }]];
  for (const [i, release] of beats.entries()) {
    const near = i % 2 === 0;
    const aim = flask ? -28 : 0;
    const pull = near ? [146, 221, 176] : [115, 210, 169];
    const send = near ? [12, aim - 14, aim - 7] : [11, aim - 21, aim - 4];
    const guard = near ? [82, 31, 85] : [103, 45, 41];
    frames.push(
      [release - (flask ? 143 : 72), { x: 1, y: -124, lean: 7, nod: -4, far: planted, arm: near ? pull : guard, off: near ? guard : pull }],
      [release, { x: 26, y: -129, lean: 15, nod: -9, far: planted, arm: near ? send : guard, off: near ? guard : send }]
    );
    turns.push([release - 75, { x: near ? 0 : 32, y: -11 }], [release, { x: near ? 47 : -6, y: -29 }]);
  }
  frames.push([end, rest]);
  turns.push([end, { x: 0, y: 0 }]);
  const r = keyedStrike(ms, idle, frames, turns);
  if (flask || beats.some((t, i) => i % 2 === 0 && ms >= t && ms < t + 108)) r.freeRight = ms > 42 && ms < end - 95;
  r.freeLeft = beats.some((t, i) => i % 2 === 1 && ms >= t && ms < t + 108);
  return r;
}

// previews/assassin-rig/slash.mjs
var cuts2 = [
  { key: "right", start: first - 38, end: first + 45, side: -1, width: 31 },
  { key: "left", start: second - 64, end: second + 32, side: 1, width: 22 },
  { key: "right", start: third - 44, end: third + 51, side: 1, width: 43 }
];
const bladeOffset = {
  right: {x: 172 * 0.326, y: 204 * 0.326},
  left: {x: -102 * 0.326, y: 197 * 0.326}
};
function tip(r, key) {
  const {x,y} = bladeOffset[key];
  return at(r[key].hand,x,y);
}
function trails(idle) {
  return cuts2.map((cut2) => {
    const points = [];
    for (let t = cut2.start; t < cut2.end; t += 2) points.push(tip(strike(t, idle), cut2.key));
    points.push(tip(strike(cut2.end, idle), cut2.key));
    return { ...cut2, points };
  });
}
function ribbon(c, points, offset, width, color) {
  c.beginPath();
  for (const p of points) {
    const v = p.w * (offset + width);
    c.lineTo(p.x + p.nx * v, p.y + p.ny * v);
  }
  for (let i = points.length - 1; i >= 0; i--) {
    const p = points[i], v = p.w * (offset - width);
    c.lineTo(p.x + p.nx * v, p.y + p.ny * v);
  }
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function flare(c, x, y, length, thickness, angle, color) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(-length, 0);
  c.lineTo(0, -thickness);
  c.lineTo(length * 0.55, 0);
  c.lineTo(0, thickness);
  c.fill();
  c.restore();
}
function sweep(c, cut2, ms, r, wind) {
  const { key, start, end, points, side, width } = cut2;
  if (ms <= start + 3 || ms >= end + 112) return;
  const age = Math.max(0, ms - end) / 112;
  const fade = 1 - age;
  const from = Math.floor(age * age * (points.length - 2));
  const live = ms < end;
  const path = points.slice(from, live ? Math.ceil((ms - start) / 2) : points.length);
  if (live) path.push(tip(r, key));
  const n = path.length - 1;
  const arc = path.map((p, i) => {
    const a = path[Math.max(0, i - 2)], b = path[Math.min(n, i + 2)];
    const x = b.x - a.x, y = b.y - a.y, k = side / Math.max(0.01, Math.hypot(x, y));
    const w = Math.sin(Math.PI * i / n) * Math.min(1, n / 36) * fade;
    return { x: p.x, y: p.y, nx: -y * k, ny: x * k, w };
  });
  c.save();
  c.globalAlpha *= fade;
  const strip = (a, b, color) => ribbon(c, arc, a, b, color);
  if (wind) {
    strip(7, 42, "#15cfff42");
    strip(7, 28, "#099dde99");
    strip(6, 19, "#1fffea");
    strip(2, 11, "#aeffed");
    strip(0, 6, "#ffffff");
    strip(-23, 1.8, "#f2fffc");
    strip(40, 2, "#7ffff0");
    c.restore();
    return;
  }
  strip(width * 0.28, width * 0.89, "#ff393a25");
  strip(width * 0.42, width * 0.6, "#7b1129cf");
  strip(width * 0.38, width * 0.47, "#e02d3b");
  strip(width * 0.26, width * 0.31, "#ff794a");
  strip(width * 0.17, width * 0.21, "#ffc77e");
  strip(width * 0.1, width * 0.125, "#fffde0");
  strip(-width * 0.34, 1.55, "#cb2535");
  strip(-width * 0.37, 0.82, "#fff4b1");
  if (width > 35) strip(width * 1.16, 1.8, "#f75a37");
  for (let i = 1; i < points.length - 1; i += 5) {
    const a = points[i], b = points[i + 1], t = (ms - start - i * 2) / 105;
    if (t <= 0 || t >= 1) continue;
    const angle = Math.atan2(b.y - a.y, b.x - a.x) + Math.cos(i * 7) * 1.2;
    const speed2 = 35 + 39 * Math.abs(Math.sin(i * 7));
    const x = a.x + Math.cos(angle) * speed2 * t, y = a.y + Math.sin(angle) * speed2 * t + 14 * t * t;
    const k = Math.sin(t * Math.PI);
    flare(c, x, y, 13 * k, 2.9 * k, angle, "#cc2838");
    flare(c, x, y, 10 * k, 1.45 * k, angle, "#ffed9a");
  }
  if (live) {
    const p = path[n], k = Math.sin(Math.PI * (ms - start) / (end - start));
    const glow = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, 29);
    glow.addColorStop(0, "#fffbd8");
    glow.addColorStop(0.28, "#ffac5688");
    glow.addColorStop(1, "#ff392100");
    c.fillStyle = glow;
    c.fillRect(p.x - 36, p.y - 36, 72, 72);
    flare(c, p.x, p.y, 23 * k, 3.6 * k, -0.6, "#ffffe6");
    flare(c, p.x, p.y, 17 * k, 2.7 * k, 0.97, "#ffffe6");
  }
  c.restore();
}
function drawSlashes(c, paths, ms, r, x, y, size, face2, wind = false, kit) {
  c.save();
  c.translate(x, y);
  c.scale(size * face2, size);
  for (const cut2 of paths) {
    if (kit?.[cut2.key] === "none") continue;
    if (!wind || cut2.start < second) sweep(c, cut2, ms, r, wind);
  }
  c.restore();
}
export {
  doubleTurn,
  draw,
  drawSlashes,
  focus,
  levelCut,
  load,
  pose,
  screen,
  sets,
  shadowStrike,
  stride,
  strike,
  throwPose,
  trails,
  whirl
};
