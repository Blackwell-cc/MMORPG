// Generated with node tools/cleric-art.mjs from G5.122. Edit the rig source, then rebuild.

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
function solve(pose3 = {}) {
  const p = { ...REST, ...pose3 }, root = { x: p.x, y: p.y, a: 0 }, chest = { ...root, a: p.lean };
  const neck2 = at(chest, 0, -119, p.nod), head3 = at(neck2, 0, -87);
  const right = arm(chest, -49, -85, p.arm), left = arm(chest, 49, -82, p.off);
  return { root, chest, neck: neck2, head: head3, right, left, near: leg(at(root, -29, 0), p.near), far: leg(at(root, 30, -1), p.far) };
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
  const pose3 = blend(p, q, t * t * (3 - 2 * t));
  for (const key of Object.keys(pose3)) {
    const d = (j) => t * (1 - t) * (t1 - t0) * ((1 - t) * slope(k, key, j) - t * slope(k + 1, key, j));
    if (Array.isArray(pose3[key])) pose3[key] = pose3[key].map((v, j) => v + d(j));
    else pose3[key] += d(null);
  }
  return pose3;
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
function solve2(pose3 = {}) {
  const p = { ...REST2, ...pose3 }, root = { x: p.x, y: p.y, a: 0 }, chest = { ...root, a: p.lean };
  const neck2 = at2(chest, 0, -119, p.nod), head3 = at2(neck2, 0, -87);
  const right = arm2(chest, -49, -85, p.arm), left = arm2(chest, 49, -82, p.off);
  return { root, chest, neck: neck2, head: head3, right, left, near: leg2(at2(root, -29, 0), p.near), far: leg2(at2(root, 30, -1), p.far) };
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
  let arc2 = 0;
  for (let i = -80; i <= 260; i++) {
    const a = i * step * RAD2;
    let high = -Infinity;
    for (let k = 0; k <= 160; k++) {
      const t = k / 160, u = 1 - t;
      const x = -30 * u ** 3 - 60 * t * u * u + 3 * (width - 16) * t * t * u + (width - 1) * t ** 3;
      high = Math.max(high, x * Math.sin(a) + (16 + 18 * t * u) * Math.cos(a));
    }
    const depth = high + 1.95;
    if (table.length) arc2 += 0.5 * (depth + table.at(-1).depth) * step * RAD2;
    table.push({ depth, arc: arc2 });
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
  const leg4 = solve2({ x: x + 29, y, near: target(name, p, side) }).near;
  if (leg4.knee.a < 0) leg4.knee.a += 360;
  return leg4;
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
  const twist = 4.3 * Math.cos(t + 0.08);
  for (const b of [r.right, r.left]) {
    for (const joint2 of Object.values(b)) joint2.x += b === r.right ? -twist : twist;
  }
  const settle = (run ? 1.9 : 1.15) * (Math.cos(2 * t - 2.06) - 1.35 * weight);
  for (const j of [r.chest, ...Object.values(r.right), ...Object.values(r.left)]) j.y += settle;
  const followY = settle - 0.14 * bob;
  r.neck.y += followY;
  r.head.y += followY;
  return r;
}

// packages/client/src/art/world/stride-lean.ts
function leanStride(r, role, phase3, weight) {
  if (weight <= 0) return r;
  const t = 2 * Math.PI * phase3;
  const pitch = role === "warrior" ? 12 : role === "novice" ? 11 : 13;
  const lean = weight * (pitch + 1.35 * Math.sin(2 * t - 0.65) + 0.45 * Math.cos(t) - r.chest.a);
  const rad2 = lean * Math.PI / 180, cos = Math.cos(rad2), sin = Math.sin(rad2);
  const rotate = (p) => {
    const x = p.x - r.chest.x, y = p.y - r.chest.y;
    return { x: r.chest.x + x * cos - y * sin, y: r.chest.y + x * sin + y * cos, a: p.a + lean };
  };
  const neck2 = rotate(r.neck);
  const nod = weight * (5.6 + 0.65 * Math.sin(2 * t - 1.25) - r.neck.a);
  neck2.a = r.neck.a + nod;
  const angle = nod * Math.PI / 180, dx = r.head.x - r.neck.x, dy = r.head.y - r.neck.y;
  const head3 = {
    x: neck2.x + dx * Math.cos(angle) - dy * Math.sin(angle),
    y: neck2.y + dx * Math.sin(angle) + dy * Math.cos(angle),
    a: r.head.a + nod
  };
  const arm4 = (a) => ({
    shoulder: rotate(a.shoulder),
    elbow: rotate(a.elbow),
    hand: { ...rotate(a.hand), a: a.hand.a }
  });
  const left = arm4(r.left);
  const pose3 = { ...r, chest: { ...r.chest, a: r.chest.a + lean }, neck: neck2, head: head3, left, right: arm4(r.right) };
  for (const key of ["nock", "tail"]) {
    const p = r[key];
    if (p) pose3[key] = { ...p, x: p.x + left.hand.x - r.left.hand.x, y: p.y + left.hand.y - r.left.hand.y };
  }
  return pose3;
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
function blade(c, [rx, ry, tx, ty, width]) {
  const len = Math.hypot(tx - rx, ty - ry);
  c.save();
  c.translate(rx, ry);
  c.rotate(Math.atan2(ty - ry, tx - rx));
  c.scale(len / 100, width / 13);
  outline(c, "M-4 -13 L21 -16 Q36 -13 49 -24 Q88 -24 124 0 Q99 2 90 18 Q66 15 52 25 Q30 17 -4 14Z", ramp(c, 0, -23, 0, 24, "#ddd1d8", "#fff7f2", "#837b92", "#e6d9dd"), dark, 3.3);
  outline(c, "M1 -7 Q32 -8 52 -17 Q83 -18 111 -2 Q91 -1 85 10 Q67 9 52 17 Q25 10 2 8Z", ramp(c, 0, -16, 0, 16, "#3f5667", "#559992", "#22394b"), "#403446", 1.65);
  outline(c, "M8 3 C27 -5 41 6 52 -6 C61 -14 81 -10 76 -1 C75 4 64 7 62 2 C67 3 72 -4 65 -4 C56 -5 58 8 41 6 Q22 -1 8 3Z", "#adefe0", null);
  outline(c, "M49 -22 Q86 -22 118 -1 L83 -14 L50 -19Z M21 17 L51 23 L63 18 L51 19Z", "#fff8ed", null);
  outline(c, "M-7 -4 Q-14 -26 -6 -33 Q-2 -16 13 -16 L20 -6 L13 0 L20 8 L10 15 Q-1 16 -8 30 Q-13 19 -7 4 L-10 1Z", bright(c), dark, 3);
  outline(c, "M-5 -1 L4 -9 L12 0 L4 9Z", "#efa730", dark, 2.1);
  outline(c, "M-2 -1 L4 -6 L5 -1 L1 2Z", sheen, null);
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
function glove(c) {
  outline(c, "M-23 2 Q-22 -20 -8 -22 Q7 -26 18 -14 L21 8 Q15 23 0 22 Q-22 20 -23 2Z", leather(c), dark, 3.4);
  outline(c, "M-11 18 Q-15 10 -11 5 M-2 21 Q-7 13 -3 8 M8 20 Q2 12 8 7", null, "#482921", 2.5);
  outline(c, "M-18 -3 Q-13 -16 -2 -17 Q11 -18 17 -9 L11 3 Q-7 6 -18 -3Z", "#965437", "#573225", 2.3);
  outline(c, "M-14 -8 Q-5 -17 9 -11 L1 -10 L-6 -8Z", "#c57c55", null);
}
function sword(c, wolf, drawHand = glove) {
  disk(c, -32, 0, 11, 13, wolf ? bright(c) : "#efb444", dark, 3.4);
  outline(c, "M-27 -8 H34 V9 H-27Z", "#66372b", dark, 3);
  if (wolf) blade(c, [28, 0, 127, 0, 13]);
  else {
    outline(c, "M25 -13 L99 -11 L132 0 L99 12 L25 14Z", ramp(c, 0, -12, 0, 14, "#fcf4fa", "#dbd5da", "#898294", "#c9c1c7"), dark, 3);
    outline(c, "M31 -9 L97 -8 L121 -1 L33 -1Z", sheen, null);
    outline(c, "M21 -25 Q27 -34 34 -26 L32 25 Q27 33 20 25Z", ramp(c, 20, 0, 34, 0, "#a0682f", "#ffde71", "#bc7b24"), dark, 3);
  }
}
function shield(c, img, wolf, drawHand = glove) {
  if (wolf) {
    drawHand(c);
    c.drawImage(img.shield, -30, -81, 131, 171);
    return;
  }
  disk(c, 22, 1, 43, 69, ramp(c, -14, -53, 54, 77, "#978490", "#fff6f6", "#a398a4", "#635567"), dark, 4);
  disk(c, 17, 1, 34, 58, ramp(c, -12, 1, 43, 6, "#34201e", "#6c463a", "#45271f"), dark, 3);
  for (let i = -1; i <= 1; i++) disk(c, i ? 17 : 37, i * 42 + 1, 5, 7, "#f5ad3f", dark, 2.6);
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
  const parts2 = {};
  for (const [name, base] of Object.entries(short_sleeve_default.parts)) {
    const p = { ...base, ...item.parts?.[name] };
    const [ax, ay] = p.anchor;
    const colors = item.colors?.[name] ?? short_sleeve_default.colors[name];
    if (![p.angle, ax, ay, p.reach].every(Number.isFinite) || p.reach <= 0 || colors.length !== 4) throw Error("Invalid " + name);
    const cut2 = new Path2D(p.cut), mask = new Path2D(p.mask), seam = new Path2D(p.seam);
    const sx = ox + ax / short_sleeve_default.scale, sy = oy + ay / short_sleeve_default.scale;
    parts2[name] = (c, r, lining = false) => {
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
  return Object.freeze({ key: item.key, slot: short_sleeve_default.slot, ...parts2 });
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
    const parts2 = id === "robe" ? {
      chest: { cut: "M422 112 Q544 355 425 540 L411 570 L352 814 L288 1040 H1110 L1030 633 L994 530 Q1062 301 945 112 L914 40 H450Z" }
    } : {};
    result[id] = fit(cv, { key: name, parts: parts2, colors: { left: tones, right: tones, chest: tones } });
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
function cap(c, img, draw) {
  const brim = () => c.drawImage(img["atlas-sky"], 64, 90, 1140, 554, -135, -243, 274, 139);
  brim();
  c.save();
  c.clip(new Path2D("M-123 -115 L-78 -156 L64 -183 L108 -158 L125 -112 L139 56 H-150Z"));
  draw();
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
function book(c, img, b) {
  joint(c, b.hand, () => {
    c.rotate(0.15);
    c.drawImage(img["atlas-focus"], 515, 521, 400, 537, -38, -65, 61, 83);
  });
}
function staff(c, img, b, projection = 1) {
  joint(c, b.hand, () => {
    c.scale(1, projection);
    c.drawImage(img["atlas-focus"], 65, 0, 440, 1536, -51, -165, 101, 355);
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
var glove2 = {
  ink: ["#151830", "#2e3465", "#4d5590", "#2d325e", "#191a35"],
  bark: ["#2b1c1a", "#56362b", "#86523a", "#5c3829", "#301c1a"],
  steel: ["#452220", "#754128", "#ac6b45", "#82452f", "#482122"],
  none: ["#a05a40", "#d18463", "#ffd9b5", "#f7bf9b", "#b77554"]
};
function sleeve(c, b, kind) {
  const { p, g, f, brass } = brush(c), dye = glove2[kind], blue = kind === "ink";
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
  const { p, f, g } = brush(c), dye = glove2[kind];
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
function cradled(c, b, kind) {
  const { p, g, f } = brush(c);
  joint(c, b.hand, () => {
    c.translate(2, 0);
    p("M14 -24 Q29 -27 30 -9 Q30 12 10 17 Q0 21 -15 15 Q-19 11 -15 8 Q-22 5 -16 0 Q-21 -6 -12 -8 L4 -11 Q10 -16 1 -15 Q-9 -18 -1 -22Z", g(20, -22, 16, 20, ...glove2[kind]), ink, 3);
    p("M-14 1 Q-6 3 6 -1 M-14 8 L7 7 M-10 -7 L6 -10", null, ink, 2);
    f("M-1 -19 Q12 -26 21 -21 L9 -20Z", "#fff7f04f");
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
function bow(c, r, upperStringOnly = false) {
  joint(c, r.left.hand, () => {
    const { p, f, g, hide } = brush(c);
    if (r.string) {
      const { top, bottom, x, y } = r.string, d = new Path2D();
      if (upperStringOnly) {
        d.moveTo(top.x, top.y);
        d.lineTo(x, y);
      } else {
        d.moveTo(x, y);
        d.lineTo(bottom.x, bottom.y);
      }
      p(d, null, "#301d1c", upperStringOnly ? 2.45 - 0.8 * Math.min(1, r.string.flex / 12) : 2.45);
    } else p("M-9 -143 L-9 122", null, "#301d1c", 2.45);
    if (upperStringOnly) return;
    for (const sign of [-1, 1]) {
      c.save();
      if (r.string) {
        const y = sign === 1 ? -25 : 21.25;
        c.translate(0, y);
        c.rotate(-sign * r.string.flex * RAD);
        c.translate(0, -y);
      }
      c.transform(1, 0, 0.13, sign === 1 ? 1 : -0.85, 0, 0);
      p("M-2 -25 C-1 -41 23 -45 19 -74 C17 -92 -2 -115 10 -143 L18 -143 C11 -114 46 -96 33 -52 Q11 -38 9 -23Z", g(1, -103, 39, -87, "#824529", "#d1813d", "#ffcc6d", "#f5aa4b", "#934b26"), ink, 3);
      f("M13 -137 C17 -114 40 -90 31 -61 Q38 -86 21 -110Z", "#ffed99");
      f("M8 -34 C12 -51 32 -45 27 -76 Q20 -68 26 -58 Q16 -53 8 -34 M21 -51 Q24 -58 18 -62Z", "#904325");
      p("M5 -139 Q11 -159 22 -158 Q30 -156 20 -147 L17 -137Z", g(7, -148, 22, -142, "#7f3828", "#e29862", "#ffcc82", "#a24d2e"), ink, 2.7);
      p("M-4 -17 L-5 -29 Q0 -34 12 -29 L10 -16Z", hide(-6, -26, 13, -23), ink, 2.7);
      c.restore();
    }
    p("M-7 -27 L8 -25 L7 25 L-8 26Z", hide(-5, -20, 11, -22));
  });
}

// previews/assassin-rig/rig.mjs
var gaitScale = scale;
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
  const phase3 = distance / stride * Math.PI * 2;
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
    const swing2 = Math.cos(phase3 - 0.16);
    const follow = Math.cos(phase3 - 0.53);
    const upperRest = near ? 119 + breath : 67;
    const foreRest = near ? 104 : 58;
    const upper = near ? 112 + 19 * swing2 : 75 - 12 * swing2;
    const fore = near ? 79 + 15 * follow : 48 - 11 * follow;
    const wrist = (near ? 1 : -1) * (breath * (1 - lean) + 8 * lean * Math.cos(phase3 - 0.85));
    r[side] = armPose(shoulder, upperRest + (upper - upperRest) * lean, foreRest + (fore - foreRest) * lean, wrist);
  }
  r.grip = lean;
  r.cape = weight * (-10 + 4 * Math.sin(phase3 - 0.9)) + 0.82 * breath;
  r.fold = weight * 7 * Math.sin(phase3 - 1.15) + 1.5 * breath;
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
      const { p } = brush(c);
      p(key === "right" ? "M-19 -12 L14 16" : "M14 -15 L-9 17", null, "#362022", 9);
      const pivot2 = key === "right" ? 306 : 842;
      detail(c, img, key + "Pommel", pivot2, 976, 0.326);
      detail(c, img, key + "Blade", pivot2, 976, 0.326);
      c.restore();
    }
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
  if (k.gloves !== "assassin") {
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

// previews/priest-a-rig/priest.mjs
var kits = {
  priest: { body: "dawn", cape: "sun", legs: "navy", boots: "chestnut", gloves: "honey", head: "none" },
  warrior: { ...sets.warrior },
  archer: { ...sets.archer },
  mage: { ...sets.mage },
  assassin: { ...sets.assassin }
};
for (const k of Object.values(kits)) {
  delete k.left;
  delete k.right;
}
var arms = { priest: ["sun", "scripture"], warrior: ["blade", "shield"], archer: ["none", "bow"], mage: ["staff", "book"], assassin: ["dagger", "dagger"] };
function outfit(id) {
  return { ...kits[id], right: arms[id][0], left: arms[id][1] };
}
function pose2(id, k, ms, d, amount, lean) {
  const r = pose(ms, d, amount, lean, id === "archer" ? "archer" : "warrior");
  if (id === "assassin") return r;
  const t = 2 * Math.PI * d / stride, breath = Math.sin(ms * 2 * Math.PI / 3700);
  const swing2 = lean * Math.cos(t - 0.16), follow = lean * Math.cos(t - 0.53);
  const bend = (side, a, b, h) => {
    r[side] = armPose(r[side].shoulder, a, b, h);
  };
  if (k.right === "sun") bend("right", 131 + 24 * lean + 5 * swing2 + breath * (1 - lean), 213 - 3 * lean + 4 * follow, -2 - 3 * lean + 2 * follow);
  else if (k.right === "staff") bend("right", 141 + 18 * lean + 6 * swing2 + breath * (1 - lean), 162 + 14 * lean + 5 * follow, -6 + 4 * lean + 2 * follow);
  else if (k.right === "blade") bend("right", 113 + 14 * swing2, 104 + 15 * follow, 34 + 6 * follow);
  if (k.left === "book" || k.left === "scripture") bend("left", 54 - 5 * swing2, 99 - 6 * follow, 2 - 4 * follow);
  if (k.left === "shield") bend("left", 86 - 8 * swing2, 44 - 9 * follow, -5 - 6 * follow);
  if (k.left === "bow") bend("left", 50 - 10 * lean - 4 * swing2, 13 - 24 * lean - 2 * follow, 1 + 1.4 * follow);
  return r;
}
function parts(c, img) {
  return (sx, sy, sw, sh, x, y, w, h) => c.drawImage(img.priest, sx, sy, sw, sh, x, y, w, h);
}
function priestHead(c, cut2, r) {
  cut2(40, 12, 458, 393, -126, -188, 228, 196);
  if (r.blink > 0) {
    const { p, f, g } = brush(c);
    c.save();
    c.globalAlpha *= r.blink;
    f("M-24 -55 Q-3 -56 20 -44 L19 -28 Q-4 -21 -17 -34Z M35 -42 Q42 -51 55 -55 L50 -28 Q43 -23 38 -28Z", g(0, -54, 0, -28, "#fbb98d", "#ffd6b8"));
    p("M-19 -44 Q-4 -30 15 -38 M39 -38 Q45 -32 51 -44", null, "#42271e", 3.5);
    c.restore();
  }
}
function drawArm(c, img, r, k, key, cut2, layer = "both") {
  const b = r[key], near = key === "right";
  if (layer === "both" && k.body !== "dawn" && k.gloves !== "honey") return arm3(c, img, r, key, k);
  if (layer === "forearm") return drawSleeve(c, img, b, k, cut2);
  else if (k.body === "dawn") {
    joint(c, b.shoulder, () => {
      const { p, g } = brush(c);
      const edge = "#36212a";
      p("M-15 4 Q-13 -12 0 -12 Q16 -16 20 4 L22 39 Q2 51 -20 39Z", g(-22, 5, 22, 10, "#b48867", "#f1d9b9", "#fff4df", "#d2ab84"), edge, 3);
      p("M-20 20 Q-8 31 15 25 Q3 33 -18 30Z", "#87513956", null);
      p("M-20 34 Q2 39 22 34 Q25 48 0 48 Q-24 48 -20 34Z", g(-23, 0, 23, 4, "#a45929", "#f6b649", "#ffe8a7", "#c68c3e"), edge, 2.6);
    }, -90);
  } else if (k.body === "assassin") {
    if (layer === "upper") {
      joint(c, b.shoulder, () => {
        c.rotate(-24 * RAD);
        detail(c, img, "sleeve", 407, 680, 0.355);
      }, -90);
    } else arm3(c, img, r, key, { ...k, gloves: "none" });
  } else if (k.body === "armor") upperArm(c, b, false);
  else {
    under(c, b, "upper");
    const top = img.tailor[k.body];
    if (top && near) {
      top.right(c, r, true);
      top.right(c, r);
    } else if (top) farSleeve(c, b, k.body === "forest");
  }
  if (layer === "both") drawSleeve(c, img, b, k, cut2);
}
// Keep the over-sleeve on the upper arm, under the front of the mantle.
// The fitted forearm follows the same elbow and wrist as the dawn robe.
function windForearm(c, b, cut2) {
  joint(c, b.elbow, () => {
    const {p,g}=brush(c);
    p("M-17 22 L-17 0 C-17 -23 17 -23 17 0 L17 22Z",g(-17,0,17,0,"#1a1b34","#4a4981","#272744"),"#291923",3);
    c.clip(new Path2D("M-17 6 Q-6 0 11 6 L17 6 L24 27 L24 60 H-26 V24Z"));
    cut2(547, 788, 154, 190, -27, -6, 56, 66);
  }, -90);
}
function pineSleeve(c,b,part="both"){
   c.save();
   const s=b.shoulder,e=b.elbow,h=b.hand;
   c.lineCap="round";c.lineJoin="round";c.beginPath();if(part==="lower")c.moveTo(e.x,e.y);else {c.moveTo(s.x,s.y);c.lineTo(e.x,e.y);}
   if(part!=="upper")c.lineTo(h.x,h.y);
   for(const [col,w] of [["#301918",40],["#b78459",35],["#ffeacc",30]]){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
   if(part==="upper"){c.restore();return;}
   c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x));
   for(const [col,x,w] of [["#36211b",10,33],["#29442b",13,27],["#ffc766",14,5],["#ffc766",36,4]]){c.fillStyle=col;c.fillRect(x,-18,w,36)}
   c.restore();
 }

 function windSleeve(c, b, cut2, lifted=false) {
  if(!lifted)windForearm(c,b,cut2);
  joint(c, b.shoulder, () => {
    c.rotate(-20*RAD);
    c.scale(.28,.245);
    c.translate(-660,-640);
    c.clip(new Path2D("M555 750 L600 642 H714 V818 H684 C643 770 591 756 570 780 L555 785Z"));
    cut2(552,642,163,179,552,642,163,179);
  }, -90);
}
function eclipseSleeve(c,b){
   const s=b.shoulder,e=b.elbow,h=b.hand;
   function panel(d,col,edge="#39202a",width=2.6){
     const shape=new Path2D(d); c.fillStyle=col;c.fill(shape);
     if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(shape)}
   }
   c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(e.y-s.y,e.x-s.x));
   c.lineJoin="round";c.scale(Math.hypot(e.y-s.y,e.x-s.x)/57,1);
   panel("M-6 -14 Q4 -24 32 -19 L64 -18 Q77 -4 65 15 L24 21 L4 16 Q-14 12 -6 -14Z","#d8ac89");
   panel("M-4 -13 Q12 -23 31 -17 L63 -16 L55 9 L26 13 L35 5 L2 9Z","#fff3dc",null);
   panel("M27 -19 Q22 -2 29 20 L20 18 Q11 3 18 -18Z","#f7b53e","#774125",2);
   panel("M20 -17 Q17 -7 20 5 L23 2 L23 -17Z","#fffcca",null);
   panel("M32 -18 L51 -12 L42 -8 L57 -4 L40 -3 L36 -8Z","#f0d7ba",null);
   c.restore();
   c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x));
   c.scale(Math.max(.9,Math.hypot(e.x-h.x,e.y-h.y)/62),1);
   panel("M9 -24 Q33 -23 60 -17 C69 -15 75 -9 74 1 Q72 14 56 15 Q30 20 12 35 Q4 15 9 -24Z","#ecd2b7");
   panel("M15 -22 Q42 -21 61 -14 Q67 -12 68 -6 L49 1 L56 1 Q31 12 21 22Z","#fff7df",null);
   panel("M7 -24 L25 -23 Q24 5 29 24 L12 36 Q4 5 7 -24Z","#53237a");
   panel("M25 -22 L31 -21 Q27 1 35 20 L28 25 Q21 3 25 -22Z","#fac156","#7b4416",1.7);
   panel("M6 -24 L12 -24 Q9 6 17 32 L11 37 Q3 5 6 -24Z","#ffe590","#854828",1.8);
   c.restore();
 }
 function stormSleeve(c,b,quarry){if(quarry?.jadeSleeve){quarry.jadeSleeve(c,b,b.shoulder.x<0);return;}
   const s=b.shoulder,e=b.elbow,h=b.hand;
   function panel(d,col,edge="#39202a",width=2.6){
     const shape=new Path2D(d); c.fillStyle=col;c.fill(shape);
     if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(shape)}
   }
   c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(e.y-s.y,e.x-s.x));
   c.lineJoin="round";c.scale(Math.hypot(e.y-s.y,e.x-s.x)/57,1);
   panel("M-6 -14 Q4 -24 32 -19 L64 -18 Q77 -4 65 15 L24 21 L4 16 Q-14 12 -6 -14Z","#d8ac89");
   panel("M-4 -13 Q12 -23 31 -17 L63 -16 L55 9 L26 13 L35 5 L2 9Z","#fff3dc",null);
   panel("M27 -19 Q22 -2 29 20 L20 18 Q11 3 18 -18Z","#f7b53e","#774125",2);
   panel("M20 -17 Q17 -7 20 5 L23 2 L23 -17Z","#fffcca",null);
   panel("M32 -18 L51 -12 L42 -8 L57 -4 L40 -3 L36 -8Z","#f0d7ba",null);
   c.restore();
   c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x));
   c.scale(Math.max(.9,Math.hypot(e.x-h.x,e.y-h.y)/62),1);
   panel("M9 -24 Q33 -23 60 -17 C69 -15 75 -9 74 1 Q72 14 56 15 Q30 20 12 35 Q4 15 9 -24Z","#ecd2b7");
   panel("M15 -22 Q42 -21 61 -14 Q67 -12 68 -6 L49 1 L56 1 Q31 12 21 22Z","#fff7df",null);
   panel("M7 -24 L25 -23 Q24 5 29 24 L12 36 Q4 5 7 -24Z",quarry?"#13514c":"#097a87");
   panel("M25 -22 L31 -21 Q27 1 35 20 L28 25 Q21 3 25 -22Z","#fac156","#7b4416",1.7);
   panel("M6 -24 L12 -24 Q9 6 17 32 L11 37 Q3 5 6 -24Z","#ffe590","#854828",1.8);
   c.restore();
 }
 function drawSleeve(c, img, b, k, cut2) {
  if (k.gloves === "honey") {
    joint(c, b.elbow, () => {
      const { p, g } = brush(c);
      p("M-16 7 C-16 -17 16 -17 16 6 L16 36 Q2 42 -16 36Z", g(-16, 4, 16, 4, "#1a1a34", "#484981", "#1a1b3a"), "#2f1e25", 3);
      c.beginPath();
      c.moveTo(-15, -4);
      c.quadraticCurveTo(1, -13, 14, -5);
      c.lineTo(16, 17);
      c.lineTo(25, 28);
      c.lineTo(25, 67);
      c.lineTo(-28, 67);
      c.lineTo(-28, 22);
      c.lineTo(-15, 15);
      c.closePath();
      c.clip();
      cut2(547, 780, 154, 198, -28, -11, 60, 74);
    }, -90);
  } else if (k.gloves === "assassin") bracer(c, img, b);
  else if (k.gloves === "steel") lowerArm(c, b, false);
  else {
    under(c, b, "lower");
    sleeve(c, b, k.gloves);
  }
}
var arc = (a) => Math.atan2(Math.sin(a * RAD), Math.cos(a * RAD));
function boot3(c, b, near, cut2) {
  const { p, g, f } = brush(c);
  joint(c, b.ankle, () => {
    const t = arc(b.knee.a - b.ankle.a - 90);
    const q = (x, y) => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)];
    const shaft = new Path2D();
    shaft.moveTo(...q(-23, -64));
    shaft.bezierCurveTo(...q(-25, -38), -31, -31, -30, 5);
    shaft.lineTo(30, 6);
    shaft.bezierCurveTo(29, -22, ...q(22, -34), ...q(24, -64));
    shaft.closePath();
    p(shaft, g(-25, -26, 25, -26, "#542d26", "#96573f", "#ad6b4e", "#73392a"), "#32191c", 3.2);
    c.save();
    c.clip(shaft);
    c.rotate(t);
    f("M-28 -62 H27 V-39 Q5 -32 -28 -39Z", "#35121c68");
    f("M-32 -34 Q-15 -28 -4 -33 Q-20 -21 -32 -30Z", "#512722a8");
    c.restore();
    c.save();
    c.scale(near ? 1 : 1.08, 1);
    c.clip(new Path2D("M-35 7 L-31 -4 Q-19 -24 -5 -25 Q15 -26 24 -21 L55 -13 L57 27 H-37Z"));
    cut2(1260, 815, 230, 151, -36, -36, 88, 61);
    c.restore();
  });
  joint(c, b.knee, () => {
    const hinge = arc(b.hip.a - b.knee.a), heel = arc(b.ankle.a + 90 - b.knee.a);
    c.translate(0, 5);
    c.rotate(Math.max(-0.52, Math.min(0.52, 0.3 * hinge + 0.14 * heel)));
    if (!near) c.scale(-1, 1);
    p("M-27 -7 Q-2 0 26 -7 Q27 2 32 11 Q25 16 8 18 L4 9 L0 19 Q-22 18 -33 11 Q-28 4 -27 -7Z", g(-31, 2, 32, 8, "#582c25", "#9f5c43", "#b57955", "#995637", "#693426"), "#31191d", 3.4);
    f("M-25 -5 Q-5 1 23 -5 Q4 2 -21 -1 L-29 10Z", "#ffc38e81");
    f("M19 -3 L24 -4 L30 10 L23 13Z", "#52262155");
    f("M-22 11 L-19 -2 Q-3 3 17 0 L14 12 Q-6 16 -22 11Z", g(-20, 4, 15, 5, "#ad6b5100", "#eeab792d", "#69311f00"));
  }, -90);
}
function leg3(c, img, b, k, near, cut2) {
  if (k.legs !== "navy" && k.boots !== "chestnut") return legs(c, img, b, k, near);
  if (k.legs === "navy") {
    joint(c, b.knee, () => {
      const { e, g } = brush(c);
      e(0, -1, 22, 20, g(-23, 0, 23, 0, "#1f1c34", "#353253", "#292538"), "#201623", 2.6);
    }, -90);
    joint(c, b.hip, () => cut2(1264, 401, 193, 289, -32, -13, 66, 97), -90);
  } else if (k.legs === "assassin") assassinThigh(c, img, b);
  else if (k.legs === "linen") thigh(c, b, false, near);
  else trouser(c, b, k.legs);
  if (k.boots === "chestnut") boot3(c, b, near, cut2);
  else if (k.boots === "assassin") boots(c, img, b, near);
  else if (k.boots === "leather") boot(c, b, false, near);
  else boot2(c, b, k.boots, near);
}
function mantle2(c, r, cut2, back, drop=0) {
  joint(c, r.chest, () => {
    c.translate(-96, -125+drop);
    c.scale(193 / 433, 85 / 218);
    c.translate(-527, -109);
    const flap = new Path2D("M515 305 L543 296 C549 266 587 271 607 277 Q683 303 747 247 L754 272 L809 270 L814 241 Q854 292 912 278 Q948 267 950 286 L966 282 V95 H515Z");
    if (back) {
      flap.rect(520, 98, 455, 234);
      c.clip(flap, "evenodd");
    } else c.clip(flap);
    cut2(527, 109, 433, 218, 527, 109, 433, 218);
  });
}
function neck(c, r, k) {
  if (k.cape !== "sun" && k.body !== "dawn") return;
  joint(c, r.chest, () => {
    const { p, g } = brush(c);
    p("M-24 -136 H19 L18 -112 L15 -108 L9 -107 Q-8 -108 -24 -117Z", g(0, -121, 0, -104, "#793a28", "#bd6746", "#e99563"), null);
  });
}
function tunic(c, cut2, back) {
  c.save();
  c.translate(-97, -122);
  c.scale(198 / 449, 185 / 577);
  c.translate(-47, -417);
  const front = "M36 414 H510 V670 L382 686 L467 924 L326 992 L305 867 L294 960 L265 960 L262 996 L130 954 L140 931 L50 901 L36 719Z";
  const panel = new Path2D(front);
  if (back) {
    panel.rect(35, 414, 470, 590);
    c.clip(panel, "evenodd");
  } else c.clip(panel);
  cut2(47, 417, 449, 577, 47, 417, 449, 577);
  c.restore();
}
function hold(c, img, r, k, key, cut2) {
  const item = k[key], b = r[key], near = key === "right";
  if (item === "dagger") return hand(c, img, r, key, { ...k, gloves: k.gloves === "honey" ? "steel" : k.gloves });
  const custom=near?img.wind?.staff:img.wind?.grimoire;
  if (!custom && item === "staff") staff(c, img, b);
  if (!custom && item === "book") book(c, img, b);
  if (item === "bow") bow(c, r);
  const book2 = item === "book" || item === "scripture";
  joint(c, b.hand, () => {
    if (item === "blade") sword(c, false);
    if (item === "shield") shield(c, img, false);
    if(custom){
      c.save();
      if(near)custom(c);
      else c.drawImage(custom,-45,-81,84,92);
      c.restore();
    } else if (item === "sun") {
      const foot = 224;
      cut2(1021, 5, 242, 993, -60, -192, 120, 192 + foot);
    }
    if (near && custom && img.wind?.paintedGrip) return;
    if (!custom && item === "scripture") cut2(650, 332, 222, 288, -36, -76, 67, 88);
    if (item === "none" && img.wind?.hand) return img.wind.hand(c,key,false);
    if (k.gloves === "honey") {
      if (book2) cut2(1296, 263, 169, 123, -20, -13, 54, 39);
      else if (item === "none") glove(c);
      else {
        if (!near) c.scale(-1, 1);
        cut2(1310, 105, 124, 139, -24, -27, 48, 54);
      }
    } else if (k.gloves === "steel" && !book2 && item !== "sun" && item !== "staff") glove(c);
    else {
      const hand2 = { hand: { x: 0, y: 0, a: 0 } }, glove3 = k.gloves === "assassin" ? "bark" : k.gloves;
      if (book2) cradled(c, hand2, glove3);
      else fist(c, hand2, glove3, ["bow", "staff", "sun"].includes(item), !near);
    }
  });
}
function actor(c, img, id, k, r, x, y, scale2, dir, guide2 = false) {
  const cut2 = parts(c, img);
  c.save();
  c.translate(x, y);
  c.scale(scale2 * dir, scale2);
  c.imageSmoothingQuality = "high";
  c.lineCap = c.lineJoin = "round";
  c.drawImage(img.shadow, -171, -34, 355, 69);
  const gear=img.wind;
  if(gear?.eclipseStaff){
    const a=r.right;
    r={...r,right:{...a,elbow:{...a.elbow,x:a.elbow.x-10},hand:{...a.hand,x:a.hand.x-22}}};
  }

  if(gear?.stormStaff){
    const a=r.right;
    r={...r,right:{...a,elbow:{...a.elbow,x:a.elbow.x-10},hand:{...a.hand,x:a.hand.x-18}}};
  }
  if(gear?.chest)k={...k,body:"fitted",cape:(gear.windClericBack||gear.eclipseMantle||gear.stormMantle)?"sun":"none"};
  gear?.windClericBack?.(c,r);
  if(img.customHead)joint(c,r.neck,()=>img.customHead.back(c));
  else if(gear?.headBack)joint(c,r.neck,()=>gear.headBack(c));
  if(gear?.quarryMantle)gear.quarryMantle.back(c,r);
  else if (k.cape === "sun") mantle2(c, r, cut2, true, gear?.windClericBack ? 4 : 0);
  if(gear?.stormMantle||gear?.eclipseMantle)mantle2(c,r,cut2,false,5);
  if (k.body === "dawn") joint(c, r.chest, () => tunic(c, cut2, true));
  if (k.cape === "wine") joint(c, r.chest, () => {
    c.translate(-15, -91);
    c.rotate((-r.cape - r.chest.a * 0.7) * RAD);
    c.drawImage(img.partsAtlas, 465, 44, 325, 370, -147, -19, 186, 208);
  });
  if (k.cape === "moss") cape(c, r);
  if (k.cape === "indigo") cloak(c, r);
  if(gear?.pineCleric)pineSleeve(c,r.left);
  else if(gear?.stormMantle||gear?.quarryMantle)stormSleeve(c,r.left,gear.quarryMantle);
  else if(gear?.eclipseMantle)eclipseSleeve(c,r.left);
  else if(gear?.windClericBack)windSleeve(c,r.left,cut2);
  else if(gear?.arm)gear.arm(c,r,"left");else drawArm(c, img, r, k, "left", cut2);
  if (id === "assassin") hold(c, img, r, k, "left", cut2);
  if(gear?.legs)gear.legs(c,r);else {
  leg3(c, img, r.far, k, false, cut2);
  leg3(c, img, r.near, k, true, cut2);
  }
  joint(c, r.neck, () => brush(c).p("M-20 -12 H19 L24 36 H-21Z", "#e8ae87", "#44231d", 3));
  joint(c, r.chest, () => {
    if (k.body === "dawn") tunic(c, cut2, false);
    else if (k.body === "armor") torso(c, img, false);
    else if (k.body === "assassin") detail(c, img, "coat", 566, 918, 0.347, 0.326);
  });
  const top = img.tailor[k.body];
  if (top) {
    top.chest(c, r, true);
    top.chest(c, r);
    belt(c, r, k.body === "forest");
  }
  gear?.chest?.(c,r);
  // When the cast crosses the chest, bring only the forearm in front of the book.
  const lifted=gear?.windClericBack && r.cast && r.right.hand.x>r.chest.x-16;
  if(gear?.pineCleric)pineSleeve(c,r.right,lifted?"upper":"both");
  else if(gear?.stormMantle||gear?.quarryMantle)stormSleeve(c,r.right,gear.quarryMantle);
  else if(gear?.eclipseMantle)eclipseSleeve(c,r.right);
  else if(gear?.windClericBack)windSleeve(c,r.right,cut2,lifted);
  else if(gear?.arm)gear.arm(c,r,"right");else drawArm(c, img, r, k, "right", cut2, r.cast ? "upper" : "both");
  if(gear?.quarryMantle)gear.quarryMantle.padFront(c,r);
  else if (k.cape === "sun" && !gear?.eclipseMantle){ if(!gear?.stormMantle)mantle2(c, r, cut2, false, gear?.windClericBack ? 4 : 0);else joint(c,r.chest,()=>{const z=brush(c);z.p("M-13 -80 Q-43 -106 -63 -89 L-82 -68 Q-53 -53 -26 -68Z","#ffe3b2","#3e2630",2.8);z.p("M-14 -82 Q-48 -101 -65 -83 L-74 -73 Q-53 -66 -26 -75Z","#fff9ea","#f1b847",2.4)}); }
  else if (k.cape === "wine") joint(c, r.chest, () => detail(c, img, "scarf", 566, 918, 0.335, 0.325));
  else mantle(c, img, r, k.cape);
  if(!gear?.chest)neck(c, r, k);
  joint(c, r.neck, () => {
    if(img.customHead){img.customHead.front(c);gear?.head?.(c);return;}
    if (id === "priest") c.translate(0, 5);
    const draw = () => id === "priest" ? priestHead(c, cut2, r) : head2(c, img, r, id);
    if (k.head === "atlas") cap(c, img, draw);
    else draw();
    gear?.head?.(c);
  });
  if (id !== "assassin") hold(c, img, r, k, "left", cut2);
  if(lifted && gear?.pineCleric)pineSleeve(c,r.right,"lower");
  else if(lifted)windForearm(c,r.right,cut2);
  else if (r.cast && !gear?.arm) drawArm(c, img, r, k, "right", cut2, "forearm");
  hold(c, img, r, k, "right", cut2);
  if (guide2) guide(c, r);
  c.restore();
}

// previews/priest-a-rig/cast.mjs
var release = 360;
var duration = 960;
var keys2 = [
  [0, 0, -151, 0, 0, 131, 213, -2, 54, 99, 2],
  [100, -4, -146, -2, 4, 123, 230, 0, 51, 105, -4],
  [220, -12, -148, -6, 2, 151, 259, -26, 55, 120, -9],
  [260, -7, -149, -2, 1, 139, 271, -23, 63, 123, -6],
  [300, 6, -146, 7, 3, 88, 295, 5, 80, 117, -1],
  [330, 14, -141, 13, 5, 56, 321, 53, 88, 112, 5],
  [release, 18, -140, 16, 5, 39, 342, 89, 88, 108, 8],
  [395, 19, -139, 17, 6, 31, 349, 93, 86, 110, 10],
  [450, 16, -141, 14, 5, 40, 337, 90, 80, 114, 9],
  [515, 13, -144, 11, 4, 43, 337, 86, 77, 117, 6],
  [590, 9, -147, 8, 3, 68, 313, 71, 75, 112, 3],
  [675, 1, -149, 2, 1, 110, 262, 11, 67, 108, 0],
  [780, -5, -146, -2, 3, 134, 229, -9, 52, 106, -3],
  [860, -2, -149, -1, 1, 135, 217, -4, 51, 102, 1],
  [duration, 0, -151, 0, 0, 131, 213, -2, 54, 99, 2]
].map(([ms, x, y, lean, nod, a, b, h, u, v, w]) => [ms, { x, y, lean, nod, arm: [a, b, h], off: [u, v, w] }]);
var clip = (...rows) => [keys2[0], ...rows.map(([ms, x, y, lean, nod, a, b, h, u, v, w]) => [ms, { x, y, lean, nod, arm: [a, b, h], off: [u, v, w] }]), keys2.at(-1)];
var spells = {
  // Pull to the rear for a straight thrust rather than an overhead blow.
  lance: clip(
    [125, -5, -145, -3, 3, 133, 217, -14, 65, 105, -7],
    [244, -14, -143, -8, 0, 154, 242, -48, 70, 114, -14],
    [295, 0, -143, 3, 1, 93, 295, 14, 90, 116, -5],
    [360, 18, -140, 16, 5, 39, 342, 89, 88, 108, 8],
    [405, 20, -139, 17, 4, 28, 354, 90, 92, 105, 10],
    [535, 13, -143, 12, 2, 48, 338, 83, 83, 114, 5],
    [740, -4, -148, -2, 2, 134, 229, -6, 56, 101, -2]
  ),
  // Read, raise the staff and signal the columns from above.
  verdict: clip(
    [105, -4, -145, 3, 11, 129, 226, 0, 22, 115, -15],
    [230, -9, -151, -7, -8, 171, 254, -32, 21, 124, -22],
    [312, -8, -152, -8, -12, 196, 274, -18, 33, 124, -12],
    [360, -2, -151, -4, -9, 203, 288, -7, 44, 118, -6],
    [455, 1, -149, 0, -6, 192, 287, -6, 51, 115, 1],
    [685, 4, -143, 5, 5, 128, 239, 12, 55, 109, 5]
  ),
  // Hoist a sun, pause, then sweep the sceptre down to command the strikes.
  sun: clip(
    [84, -6, -137, 6, 12, 127, 223, -14, 20, 112, -14],
    [202, -12, -151, -10, -10, 181, 258, -42, 44, 133, -22],
    [275, -11, -152, -11, -15, 211, 287, -16, 31, 128, -21],
    [307, -8, -152, -9, -12, 209, 285, -14, 29, 123, -15],
    [360, 17, -133, 16, 9, 56, 331, 103, 91, 120, 10],
    [422, 19, -132, 17, 12, 54, 345, 114, 90, 117, 12],
    [558, 14, -139, 12, 7, 68, 322, 90, 84, 116, 6],
    [775, -2, -149, -1, 2, 128, 222, 0, 56, 101, 0]
  ),
  // Low outward wave then draw the current back to the chest.
  stream: clip(
    [125, -6, -141, -3, 5, 140, 219, -20, 55, 111, -7],
    [226, -9, -139, -5, 2, 156, 231, -37, 68, 110, -9],
    [360, 14, -143, 11, 4, 65, 326, 74, 74, 120, 4],
    [428, 15, -144, 13, 1, 43, 339, 63, 80, 117, 6],
    [630, -7, -147, -4, 6, 124, 273, -22, 27, 129, -16],
    [762, -5, -148, -3, 5, 130, 244, -11, 32, 120, -13]
  ),
  // Bow to the scripture, then open both arms.
  blessing: clip(
    [168, 0, -140, 6, 14, 119, 239, 4, 25, 131, -19],
    [241, -2, -142, 4, 13, 126, 249, 4, 20, 135, -22],
    [360, -4, -151, -5, -5, 157, 246, -29, 10, 87, -8],
    [480, -5, -152, -6, -7, 167, 249, -32, 6, 85, -7],
    [695, -1, -147, 1, 4, 137, 230, -8, 30, 107, -3]
  ),
  // Gather, lift and fan out into a broad rising tide.
  tide: clip(
    [110, 1, -140, 6, 10, 116, 236, 4, 23, 133, -16],
    [209, 0, -133, 9, 15, 119, 247, -4, 21, 140, -21],
    [290, -3, -143, 2, 2, 147, 248, -19, 17, 120, -18],
    [360, -6, -151, -7, -12, 185, 261, -46, -13, 64, -12],
    [451, -6, -151, -8, -12, 190, 261, -47, -18, 61, -10],
    [603, -4, -149, -4, -6, 161, 245, -36, 3, 81, -8],
    [777, 2, -144, 3, 4, 129, 222, -5, 39, 106, 3]
  ),
  // Drive the ferrule into the ground and rebound.
  rupture: clip(
    [142, -6, -148, -5, -4, 163, 251, -12, 49, 117, -8],
    [251, -9, -152, -8, -6, 192, 270, -6, 42, 119, -9],
    [297, -4, -151, -3, 1, 173, 262, -3, 54, 111, -4],
    [360, 10, -134, 13, 16, 127, 248, 0, 83, 111, 11],
    [430, 12, -133, 14, 16, 128, 249, 0, 87, 111, 13],
    [547, 8, -144, 7, 8, 135, 240, -5, 71, 111, 8],
    [746, 2, -145, 3, 4, 126, 221, 2, 56, 106, 2]
  ),
  // Brace low behind a raised book, ward facing outward.
  shield: clip(
    [170, -6, -144, -4, 7, 131, 236, -15, 55, 122, -14],
    [360, 7, -137, 7, 5, 114, 255, 4, 12, 65, -12],
    [446, 9, -137, 9, 5, 109, 256, 6, 7, 59, -10],
    [608, 6, -141, 6, 4, 118, 240, 4, 18, 75, -7],
    [779, 1, -148, 1, 1, 128, 222, -3, 40, 94, -4]
  ),
  // Trace the arch above the sanctuary, then plant the staff and pray.
  temple: clip(
    [110, -7, -146, -5, -2, 149, 229, -40, 25, 120, -17],
    [210, -8, -152, -7, -9, 183, 273, -22, 13, 97, -12],
    [270, -4, -151, -4, -5, 179, 264, -9, 10, 95, -9],
    [360, 3, -141, 5, 13, 124, 235, 0, 25, 130, -17],
    [480, 3, -141, 6, 15, 124, 235, 0, 22, 134, -18],
    [655, 1, -143, 3, 10, 124, 229, 0, 32, 123, -15],
    [794, 0, -147, 1, 3, 129, 220, -1, 50, 104, -3]
  )
};
function castAt(ms, kit, skill) {
  const t = Math.max(0, Math.min(duration, ms));
  const rest = pose2("priest", kit, t - duration * Math.max(0, (t - 780) / 180), 0, 0, 0);
  const key = track(spells[skill] ?? keys2, t);
  const r = solve(key);
  let blend2 = Math.min(1, t / 100, (duration - t) / 150);
  blend2 = blend2 * blend2 * (3 - 2 * blend2);
  const mix = (a, b) => a + (b - a) * blend2;
  const point = (a, b) => ({ x: mix(a.x, b.x), y: mix(a.y, b.y), a: mix(a.a, b.a) });
  r.chest = point(rest.chest, r.chest);
  r.neck = point(rest.neck, at(r.chest, 0, -119, key.nod - key.lean));
  r.head = at(r.neck, 0, -87);
  for (const side of ["left", "right"]) {
    const a = rest[side], right = side === "right";
    const [u, v, w] = right ? key.arm : key.off;
    const turn = blend2 * Math.max(0, key.lean) / 17;
    const shoulder = at(r.chest, right ? -49 + turn * 26 : 49 - turn * 19, right ? -85 + turn * 6 : -82);
    r[side] = armPose(shoulder, mix(a.shoulder.a, u), mix(a.elbow.a, v), mix(a.hand.a, w));
  }
  r.cast = true;
  r.cape = rest.cape - 0.6 * key.lean;
  r.fold = rest.fold + 0.35 * key.lean;
  r.blink = 0;
  return r;
}
var emitter = (r) => at(r.right.hand, 0, -145);

// packages/shared/src/data/mage.ts
var MAGE_RATE = 1.5;
var MAGE_SPEED = 1100;
var MAGE_RELEASE_MS = 500 / MAGE_RATE;
var MAGE_PERIOD_MS = 1250 / MAGE_RATE;

// previews/priest-field/motion.mjs
var defaults = { priest: outfit("priest") };
var labels = { priest: "Priest", warrior: "Warrior", mage: "Mage", assassin: "Assassin", archer: "Archer" };
var slots = Object.fromEntries(["\u0E40\u0E2A\u0E37\u0E49\u0E2D", "\u0E1C\u0E49\u0E32\u0E04\u0E25\u0E38\u0E21", "\u0E01\u0E32\u0E07\u0E40\u0E01\u0E07", "\u0E23\u0E2D\u0E07\u0E40\u0E17\u0E49\u0E32", "\u0E16\u0E38\u0E07\u0E21\u0E37\u0E2D", "\u0E2B\u0E21\u0E27\u0E01"].map((title, i) => {
  const key = ["body", "cape", "legs", "boots", "gloves", "head"][i];
  const list = Object.entries(kits).map(([id, k]) => [k[key], k[key] === "none" ? "\u0E44\u0E21\u0E48\u0E21\u0E35" : labels[id]]);
  return [key, [title, Object.fromEntries(list)]];
}));
slots.right = ["\u0E21\u0E37\u0E2D\u0E02\u0E27\u0E32", { sun: "\u0E04\u0E17\u0E32\u0E2A\u0E38\u0E23\u0E34\u0E22\u0E31\u0E19", none: "\u0E21\u0E37\u0E2D\u0E40\u0E1B\u0E25\u0E48\u0E32" }];
slots.left = ["\u0E21\u0E37\u0E2D\u0E0B\u0E49\u0E32\u0E22", { scripture: "\u0E04\u0E31\u0E21\u0E20\u0E35\u0E23\u0E4C", none: "\u0E21\u0E37\u0E2D\u0E40\u0E1B\u0E25\u0E48\u0E32" }];
var ease2 = (t) => t * t * (3 - 2 * t);
var phase2 = (s) => s.cast ? Math.max(0, Math.min(duration, s.time - s.cast.start)) : 0;
function skeleton(s, t = phase2(s)) {
  const amount = s.moving ? Math.min(1, (s.time - s.moveStart) / 92) : 0;
  const walk = pose2("priest", s.kit, s.time, 0.47 * stride + s.walked, amount, ease2(s.lean));
  if (!s.cast) return walk;
  const cast = castAt(t, s.kit, s.cast.skill);
  const w = ease2(Math.min(1, t / 135, (duration - t) / 175));
  const mix = (a, b) => a + (b - a) * w;
  const chest = cast.chest;
  const dx = amount * (walk.root.x - cast.root.x * 0.38), dy = amount * (walk.root.y + 151);
  const joint2 = (a, b) => ({ x: mix(a.x, b.x + dx), y: mix(a.y, b.y + dy), a: mix(a.a, b.a) });
  const r = { ...cast, chest: joint2(walk.chest, chest), neck: joint2(walk.neck, cast.neck) };
  r.head = at(r.neck, 0, -87);
  for (const side of ["left", "right"]) {
    const a = walk[side], b = cast[side];
    r[side] = armPose(
      joint2(a.shoulder, b.shoulder),
      mix(a.shoulder.a, b.shoulder.a),
      mix(a.elbow.a, b.elbow.a),
      mix(a.hand.a, b.hand.a)
    );
  }
  if (s.moving) {
    r.root = walk.root;
    r.near = walk.near;
    r.far = walk.far;
  }
  const angle = s.cast.aim || 0;
  const aimWeight = ease2(Math.max(0, Math.min(1, (t - 245) / 115, (650 - t) / 145)));
  r.right.hand.a += angle * aimWeight;
  return r;
}

// previews/priest-a-rig/sunlight.mjs
var clamp = (x) => Math.max(0, Math.min(1, x));
var smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
var tau = Math.PI * 2;
var impactDuration = 260;
var speed2 = MAGE_SPEED / gaitScale / 1e3;
function oval(c, x, y, w, h, fill, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, tau);
  c.fillStyle = fill;
  c.fill();
}
function glow(c, x, y, r, color, alpha = 1) {
  if (r <= 0 || alpha <= 0) return;
  const light = c.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, "rgba(" + color + "," + alpha + ")");
  light.addColorStop(0.44, "rgba(" + color + "," + alpha * 0.43 + ")");
  light.addColorStop(1, "rgba(" + color + ",0)");
  c.fillStyle = light;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function star(c, x, y, r, rot = 0, slim = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(1, slim);
  c.beginPath();
  c.moveTo(0, -r);
  for (let i = 0; i < 4; i++) {
    c.quadraticCurveTo(0.075 * r, -0.075 * r, r, 0);
    c.rotate(Math.PI / 2);
  }
  c.fillStyle = "#fffff7";
  c.fill();
  c.restore();
}
function gather(c, t, tip, calm) {
  const f = clamp((t - 152) / (release - 152));
  c.save();
  c.translate(tip.x, tip.y);
  c.globalAlpha *= smooth(f * 2.7);
  const narrow = 1 - 0.57 * smooth((t - 270) / 28) * (1 - smooth((t - 312) / 23));
  glow(c, 0, 0, (38 + 55 * f) * narrow, "255,153,0", 0.71);
  c.globalCompositeOperation = "lighter";
  glow(c, 0, 0, (19 + 32 * f) * narrow, "255,196,48", 0.92);
  if (!calm) {
    c.lineWidth = 2.1;
    c.lineCap = "round";
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4 + 1.7 * f, u = (1.85 * f + i * 0.37) % 1;
      const d = (79 - 66 * u) * narrow, x = Math.cos(a) * d, y = Math.sin(a) * d;
      c.save();
      c.globalAlpha *= Math.sin(u * Math.PI);
      glow(c, x, y, 8, "255,169,21");
      if (i % 3 === 0) star(c, x, y, 5 + 3 * u, a);
      else oval(c, x, y, 5, 1.7, "#ffdc6e", a);
      c.restore();
    }
    for (let i = 0; i < 2; i++) {
      const a = t / 53 + i * Math.PI;
      c.beginPath();
      c.ellipse(0, 0, (60 - f * 29) * narrow, (49 - f * 24) * narrow, -0.6, a, a + 1.55);
      c.strokeStyle = "#ffc23e";
      c.stroke();
    }
  }
  star(c, 0, 0, (9 + 34 * f) * narrow, 0.1 * f);
  c.restore();
}
function comet(c, t, b, calm) {
  c.save();
  c.translate(b.x, b.y);
  c.rotate(b.angle);
  const d = b.travel;
  c.save();
  c.beginPath();
  c.rect(-d - 2, -112, d + 125, 224);
  c.clip();
  c.save();
  c.scale(1, 0.36);
  glow(c, -81, 0, 169, "255,151,0", 0.77);
  c.restore();
  const tail = c.createLinearGradient(-245, 0, 28, 0);
  for (const [p, color] of [[0, "#e2850000"], [0.35, "#ff990876"], [0.68, "#ffc22d"], [0.94, "#fff6b3"], [1, "#ffffff"]]) tail.addColorStop(p, color);
  const w = calm ? 0 : Math.sin(t * 0.049) * 6;
  c.fillStyle = tail;
  c.beginPath();
  c.moveTo(-250, w);
  c.quadraticCurveTo(-151, -9 - w, -48, -29);
  c.bezierCurveTo(42, -66, 65, 48, -24, 35);
  c.quadraticCurveTo(-111, 9 - w, -250, w);
  c.fill();
  c.fillStyle = "#ffed92";
  c.fill(new Path2D("M-186 4 Q-85 -6 -43 -20 Q9 -42 31 0 Q15 32 -44 18 L-112 5 L-93 12Z"));
  c.fillStyle = "#fffefa";
  c.fill(new Path2D("M-139 0 Q-56 -7 -20 -16 L-8 14 Q-82 2 -139 0Z"));
  if (!calm) {
    for (let i = 0; i < 3; i++) {
      const side = i === 1 ? -1 : 1, osc = w * (i === 2 ? -1 : 1);
      c.beginPath();
      c.moveTo(-8, side * (30 + i * 4));
      c.bezierCurveTo(-66, side * 52, -112, side * 7 + osc, -187 - i * 24, side * 15 - osc);
      c.lineWidth = i === 2 ? 1.6 : 3;
      c.strokeStyle = i === 2 ? "#fffdf5" : tail;
      c.stroke();
    }
    for (let i = 0; i < 19; i++) {
      const f = (i * 0.382 + t * 4e-3) % 1, x = -30 - f * 213, y = Math.sin(i * 7.73) * (32 + 19 * f) + w;
      c.save();
      c.globalAlpha *= 1 - f;
      glow(c, x, y, 10, "255,175,13", 0.9);
      if (i % 4 === 0) star(c, x, y, 9 - f * 5, 0.3);
      else oval(c, x, y, 3 + 8 * f, 1.8, "#fff1a3", y * 3e-3);
      c.restore();
    }
  }
  c.restore();
  const s = 1 / gaitScale;
  glow(c, 0, 0, 28 * s, "255,164,2", 0.85);
  const body = c.createLinearGradient(-52, 0, 46, 0);
  body.addColorStop(0, "#ffc1186e");
  body.addColorStop(0.52, "#ffe15a");
  body.addColorStop(1, "#fffef9");
  oval(c, -s, 0, 14 * s, 10.5 * s, body);
  c.lineWidth = 4;
  c.strokeStyle = "#fffff9";
  c.beginPath();
  c.arc(3, 0, 36, -1.8, 1.48);
  c.stroke();
  c.globalCompositeOperation = "lighter";
  glow(c, 0, 0, 46, "255,187,49", 0.8);
  oval(c, 5, -2, 28, 20, "#ffffff");
  if (!calm) star(c, 12, -2, 49, 0.02, 0.76);
  c.restore();
}
function contact(c, b, calm) {
  const f = b.progress, fade = 1 - f * f;
  c.save();
  c.translate(b.x, b.y);
  c.globalAlpha *= fade * (calm ? 0.65 : 1);
  glow(c, 0, 0, 132, "255,132,0", 1 - f);
  c.globalCompositeOperation = "lighter";
  glow(c, 0, 0, 90, "255,222,88", 1 - f);
  star(c, 0, 0, (calm ? 53 : 91) * (1 - f) ** 2, 0, 1.13);
  for (let i = 0; i < (calm ? 5 : 15); i++) {
    const a = i * 2.4, r = 25 + Math.sqrt(f) * (64 + i % 4 * 20);
    const x = Math.cos(a) * r, y = Math.sin(a) * r * 0.86 + 19 * f * f;
    glow(c, x, y, 16, "255,163,10", 0.86);
    if (i % 3 === 0) star(c, x, y, 15 * (1 - f), 0.15 + i);
    else oval(c, x, y, (6 + 13 * (1 - f)) * fade, 2.6, "#ffdd66", a);
  }
  c.restore();
}
function paintLight(c, b, t, tip, calm) {
  if (b.phase === "charge") gather(c, t, tip, calm);
  if (b.phase === "flight") {
    if (b.flash > 0) {
      c.save();
      c.translate(b.origin.x, b.origin.y);
      c.globalAlpha *= b.flash;
      glow(c, 0, 0, 88, "255,175,14", 0.95);
      star(c, 0, 0, calm ? 33 : 77, 0, 1.06);
      c.restore();
    }
    comet(c, t, b, calm);
  } else if (b.phase === "impact") {
    if (!calm && b.progress < 0.23) {
      c.save();
      c.translate(b.x, b.y);
      c.rotate(b.angle);
      const f = 1 - b.progress / 0.23;
      c.globalAlpha *= f * 0.8;
      const g = c.createLinearGradient(-211 * f, 0, 0, 0);
      g.addColorStop(0, "#ffb30000");
      g.addColorStop(1, "#fff6ba");
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-215 * f, 0);
      c.lineTo(0, -25 * f);
      c.lineTo(0, 25 * f);
      c.fill();
      c.restore();
    }
    contact(c, b, calm);
  }
}
export {
  actor,
  emitter,
  impactDuration,
  release as launch,
  load,
  outfit,
  paintLight,
  duration as period,
  gaitScale as scale,
  skeleton
};
