// Generated with node tools/archer-art.mjs from Archer G5.30. Edit the rig source, then rebuild.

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
  const bend3 = Math.acos(Math.min(1, Math.max(-1, (d * d + a * a - b * b) / (2 * d * a)))) / RAD;
  const thigh2 = { ...hip, a: bearing(hip, { x, y }) - bend3 };
  const knee = at(thigh2, a, 0);
  knee.a = bearing(knee, { x, y });
  const ankle = { ...at(knee, b, 0), a: angle };
  return { hip: thigh2, knee, ankle };
}
function arm(torso2, x, y, [angle, bend3, wrist]) {
  const shoulder = at(torso2, x, y, angle), elbow = at(shoulder, sizes.upper, 0, bend3);
  const hand = at(elbow, sizes.fore, 0, wrist - angle - bend3);
  return { shoulder, elbow, hand };
}
function solve(pose2 = {}) {
  const p = { ...REST, ...pose2 }, root = { x: p.x, y: p.y, a: 0 }, chest = { ...root, a: p.lean };
  const neck = at(chest, 0, -119, p.nod), head2 = at(neck, 0, -87);
  const right = arm(chest, -49, -85, p.arm), left = arm(chest, 49, -82, p.off);
  return { root, chest, neck, head: head2, right, left, near: leg(at(root, -29, 0), p.near), far: leg(at(root, 30, -1), p.far) };
}
function blend(a, b, t) {
  const r = {};
  for (const k in REST) {
    const v2 = a[k] ?? REST[k], w = b[k] ?? REST[k];
    r[k] = Array.isArray(v2) ? v2.map((n, i) => n + (w[i] - n) * t) : v2 + (w - v2) * t;
  }
  return r;
}
function track(keys4, ms) {
  let k = 0;
  while (k < keys4.length - 2 && ms > keys4[k + 1][0]) k++;
  const [t0, p] = keys4[k], [t1, q] = keys4[k + 1];
  const t = Math.max(0, Math.min(1, (ms - t0) / (t1 - t0)));
  function value(i, name, j) {
    const v2 = keys4[i][1][name] ?? REST[name];
    return j == null ? v2 : v2[j];
  }
  function slope(i, name, j) {
    if (i === 0 || i === keys4.length - 1) return 0;
    const s = (value(i, name, j) - value(i - 1, name, j)) / (keys4[i][0] - keys4[i - 1][0]);
    const h = (value(i + 1, name, j) - value(i, name, j)) / (keys4[i + 1][0] - keys4[i][0]);
    return s * h <= 0 ? 0 : 2 * s * h / (s + h);
  }
  const pose2 = blend(p, q, t * t * (3 - 2 * t));
  for (const key2 of Object.keys(pose2)) {
    const d = (j) => t * (1 - t) * (t1 - t0) * ((1 - t) * slope(k, key2, j) - t * slope(k + 1, key2, j));
    if (Array.isArray(pose2[key2])) pose2[key2] = pose2[key2].map((v2, j) => v2 + d(j));
    else pose2[key2] += d(null);
  }
  return pose2;
}

// previews/warrior-gait-v99c/gait.mjs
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
    const a = i * step * RAD;
    let high = -Infinity;
    for (let k = 0; k <= 160; k++) {
      const t = k / 160, u = 1 - t;
      const x = -30 * u ** 3 - 60 * t * u * u + 3 * (width - 16) * t * t * u + (width - 1) * t ** 3;
      high = Math.max(high, x * Math.sin(a) + (16 + 18 * t * u) * Math.cos(a));
    }
    const depth2 = high + 1.95;
    if (table.length) arc2 += 0.5 * (depth2 + table.at(-1).depth) * step * RAD;
    table.push({ depth: depth2, arc: arc2 });
  }
  return (angle) => {
    const k = angle / step + 80, i = Math.floor(k), t = k - i, a = table[i], b = table[i + 1];
    return [a.arc + (b.arc - a.arc) * t - table[80].arc, a.depth + (b.depth - a.depth) * t];
  };
}
var support = [sole(54), sole(63)];
function swing(g, side) {
  const start = g.lead - g.stride * g.contact + support[side](g.toe)[0];
  const end3 = g.lead + support[side](g.heel)[0];
  const keys4 = g === profiles.walk ? [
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
  keys4.unshift([g.contact, start, 0, g.toe, -g.stride, 0, 0]);
  keys4.push([1, end3, 0, g.heel, -g.stride, 0, 0]);
  return (p) => {
    let i = 0;
    while (p > keys4[i + 1][0]) i++;
    const a = keys4[i], b = keys4[i + 1], span = b[0] - a[0], t = (p - a[0]) / span;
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
  const leg2 = solve({ x: x + 29, y, near: target(name, p, side) }).near;
  if (leg2.knee.a < 0) leg2.knee.a += 360;
  return leg2;
}
function locomotion(name, distance3) {
  const g = profiles[name], run = name === "jog", p = phase(distance3 / (g.stride * scale));
  const t = TAU * p, weight = Math.cos(2 * t - (run ? 1.34 : 1.23));
  const bob = (run ? 9 : 5.8) * weight;
  const lean = (run ? 6 : 1.8) + (run ? 1.6 : 1.05) * Math.sin(2 * t - 0.8) + 0.6 * Math.cos(t);
  const swing2 = Math.cos(t - 0.14), follow = Math.cos(t - 0.48);
  const r = solve({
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
    const v2 = track(arcKeys, ms + (i - 4) * t), w = weights[i];
    total += w;
    r = i ? blend(r, v2, w / total) : v2;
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

// previews/mage-b-fit/motion.mjs
var stride = profiles.walk.stride * scale;
var period = profiles.walk.period / 1e3;
var speed = stride / period;
var screen = scale * 0.805;
var tau = 2 * Math.PI;

// previews/mage-prism/motion.mjs
var release = 500;
var cancel = 300;
var end = 1250;
var fraction = 98 / 245;
var rest = [0, -151, 0, 0, 130, 175, -15.2, 79, 61, -3];
var keys2 = [
  [0, ...rest],
  [85, -6, -147, -4, 2, 139, 176, -18, 73, 57, -9],
  [222, -4, -144, -2, 1, 113, 119, 60, 69, 58, -4],
  [305, 0, -147, 1, -1, 85, 70, 66, 62, 54, -5],
  [398, 4, -151, 1, -3, 60, 4, 49, 65, 61, 1],
  [447, 8, -150, 4, -5, 48, -23, 52, 74, 68, 9],
  [release, 14, -145, 9, -8, 30, -12, 81, 76, 67, 14],
  [560, 16, -142, 10, -8, 31, -3, 88, 86, 73, 17],
  [660, 10, -146, 7, -6, 40, -11, 79, 79, 69, 13],
  [745, 6, -147, 4, -4, 48, -6, 74, 76, 72, 9],
  [850, 1, -146, 1, -1, 69, 58, 69, 72, 65, 5],
  [956, -4, -145, -2, 1, 109, 117, 62, 73, 57, -1],
  [993, -5, -146, -2, 1, 115, 121, 55, 74, 58, -2],
  [1130, -3, -149, -2, 1, 135, 179, -16, 77, 60, -5],
  [1200, 0, -151, 0, 0, 129, 175, -14.9, 79, 61, -3],
  [end, ...rest]
].map(([t, x, y, lean, nod, a, b, yaw, u, v2, w]) => [t, { x, y, lean, nod, arm: [a - lean, b - a, yaw - lean], off: [u - lean, v2 - u, w - lean] }]);
var interval = 350;
function duration(count = 1) {
  return end + interval * (count - 1);
}
function sequence(count) {
  const take = keys2.filter(([ms]) => ms < 660);
  for (let i = 1; i < count; i++) {
    take.push(...keys2.filter(([ms]) => ms >= 398 && ms <= 560).map(([ms, p]) => [ms + i * interval, p]));
  }
  return take.concat(keys2.filter(([ms]) => ms >= 660).map(([ms, p]) => [ms + (count - 1) * interval, p]));
}
var burst = sequence(3);
function frame(t, aborted = false, count = 1) {
  const action = count === 3 ? burst : keys2;
  let ms = Math.max(0, Math.min(duration(count), t));
  if (aborted && ms >= cancel) {
    const f = Math.min(1, (ms - cancel) / 540);
    ms = cancel * (1 - f * f * (3 - 2 * f));
  }
  const r = solve(track(action, ms)), h = r.right.hand;
  r.blink = Math.max(0, 1 - Math.abs(ms - (1080 + (count - 1) * interval)) / 52);
  const sweep = (center, width) => Math.cos(Math.min(1, Math.abs(ms - center) / width) * Math.PI / 2) ** 2;
  const projection = Math.cos(0.65 * (sweep(186, 104) + sweep(1026 + (count - 1) * interval, 110)));
  r.projection = projection;
  r.crystal = at(h, 0, -158 * projection);
  r.tip = at(r.crystal, 0, -31 * projection);
  r.butt = at(h, 0, 151 * projection);
  r.cape = track(action, Math.max(0, ms - 86)).lean - r.chest.a;
  return r;
}
var origin = frame(release).tip;
var aim = (origin.a - 90) * Math.PI / 180;
var distance = 776;
var destination = at({ ...origin, a: origin.a }, 0, -distance);

// previews/mage-folio/motion.mjs
var tau2 = 2 * Math.PI;
var smooth = (v2) => {
  const t = Math.max(0, Math.min(1, v2));
  return t * t * (3 - 2 * t);
};
function bend(s, a, b, u) {
  const shoulder = { ...s, a }, elbow = at(shoulder, sizes.upper, 0, b - a);
  return { shoulder, elbow, hand: at(elbow, sizes.fore, 0, u - b) };
}
function reach(s, x, y, w) {
  const { upper: a, fore: b } = sizes, d = Math.hypot(x, y), dir = Math.atan2(y, x);
  const u = dir - Math.acos(Math.min(1, (a * a + d * d - b * b) / (2 * a * d)));
  const v2 = Math.atan2(y - a * Math.sin(u), x - a * Math.cos(u));
  return bend(s, u / RAD, v2 / RAD, w);
}
function pose(kit, { mode = "idle", ms = 0, distance: distance3 = 0, count = 1 } = {}) {
  const walk = mode === "walk", cast = mode === "cast";
  const t = ms / 3700 * tau2, step = distance3 / stride * tau2;
  const end3 = duration(count);
  const r = cast ? frame(ms, false, count) : walk ? locomotion("walk", distance3) : evaluate("idle", ms);
  const bob = walk ? Math.cos(step - 0.3) : cast ? Math.sin(t) * Math.min(1, (end3 - ms) / 190) : Math.sin(t);
  const ease3 = cast ? smooth(Math.min(ms / 106, (end3 - ms) / 107)) : 0;
  r.focus = cast ? smooth(Math.min((ms - 96) / 280, (end3 - 130 - ms) / 260)) : 0;
  if (!cast) {
    r.cape = walk ? -3.7 + 2 * Math.sin(step - 0.8) : 0.44 * bob;
    r.blink = Math.max(0, 1 - Math.abs(ms % 3700 - 2480) / 71);
    if (!walk) {
      r.neck.a += 0.66 * bob;
      r.head = at(r.neck, 0, -87);
    }
  }
  const h = r.right.shoulder, b = r.left.shoulder;
  if (kit["right-hand"] === "staff") {
    if (ease3 < 1) {
      const rest3 = walk ? reach(h, -83 + 3 * bob, 35 - 3 * bob, -10.5 - 1.6 * bob) : bend(h, 135 + 1.1 * bob, 161 - 0.8 * bob, -12.5 + 0.38 * bob);
      const mix2 = (a, b2) => a + (b2 - a) * ease3;
      r.right = bend(h, mix2(rest3.shoulder.a, r.right.shoulder.a), mix2(rest3.elbow.a, r.right.elbow.a), mix2(rest3.hand.a, r.right.hand.a));
      const hand = r.right.hand;
      r.projection ??= 1;
      r.crystal = at(hand, 0, -158 * r.projection);
      r.tip = at(hand, 0, -189 * r.projection);
      r.butt = at(hand, 0, 151 * r.projection);
    }
  } else if (cast) {
    const m = r.right;
    r.right = bend(h, 113 + (m.shoulder.a - 113) * ease3, 104 + (m.elbow.a - 104) * ease3, 34 + (m.hand.a - 34) * ease3);
    delete r.tip;
    delete r.crystal;
    delete r.butt;
  }
  if (kit["left-hand"] === "book") {
    const lean = r.chest.a;
    r.left = reach(b, 35 - lean * 0.28 + 1.3 * bob, 66 + 0.48 * lean + (walk ? 2 : 0.7) * bob, 7 + 0.5 * lean + 1.2 * bob);
  } else if (cast) {
    const m = r.left;
    r.left = bend(b, 86 + (m.shoulder.a - 86) * ease3, 44 + (m.elbow.a - 44) * ease3, -5 + (m.hand.a + 5) * ease3);
  }
  return r;
}

// previews/archer-a-rig/stride.mjs
var speed2 = stride / period;
var tau3 = 2 * Math.PI;
function bend2(arm2, upper, fore, roll) {
  const shoulder = { ...arm2.shoulder, a: upper };
  const elbow = at(shoulder, sizes.upper, 0, fore - upper);
  return { shoulder, elbow, hand: at(elbow, sizes.fore, 0, roll - fore) };
}
function frame2(kit, walk, ms, distance3) {
  const r = pose(kit, { mode: walk ? "walk" : "idle", ms, distance: distance3 });
  const t = distance3 / stride * tau3, breathe = Math.sin(ms / 3700 * tau3);
  const swing2 = walk ? Math.cos(t - 0.14) : 0, follow = walk ? Math.cos(t - 0.48) : 0;
  r.fold = walk ? 6.8 * Math.cos(t - 1.35) + 1.1 * Math.cos(2 * t - 0.5) : 1.8 * breathe;
  if (kit["left-hand"] === "bow") {
    const roll = walk ? 1.45 * Math.cos(t - 0.52) : 0.66 * breathe;
    r.left = walk ? bend2(r.left, 40 - 4.5 * swing2, -11 - 1.2 * follow, 1.1 + roll) : bend2(r.left, 50.25, 12.75, -0.8 + roll);
  }
  if (kit["right-hand"] === "none")
    r.right = bend2(r.right, (walk ? 109 : 117) + 15 * swing2, 99 + 13 * follow, 8.75 + 5 * follow);
  if (kit["right-hand"] === "staff") {
    const clearHeel = walk ? 4.1 * Math.max(0, Math.cos(t - 0.623 * tau3)) ** 4 : 0;
    r.right = walk ? bend2(r.right, 163 + 1.5 * swing2, 179 + 2 * follow, -1.9 - 1.4 * follow + clearHeel) : bend2(r.right, 138, 161, -9.5 + 0.32 * breathe);
  }
  return r;
}
function launch(a, b, u) {
  const f = u * u * (3 - 2 * u), mix2 = (x, y) => x + f * (y - x);
  const pt = (x, y) => ({ x: mix2(x.x, y.x), y: mix2(x.y, y.y), a: mix2(x.a, y.a) });
  for (const j of ["root", "chest", "neck", "head"]) b[j] = pt(a[j], b[j]);
  for (const j of ["left", "right"]) {
    const x = a[j], y = b[j], arm2 = { shoulder: pt(x.shoulder, y.shoulder) };
    b[j] = bend2(arm2, arm2.shoulder.a, mix2(x.elbow.a, y.elbow.a), mix2(x.hand.a, y.hand.a));
  }
  for (const j of ["near", "far"]) {
    const hip = pt(a[j].hip, b[j].hip), foot = pt(a[j].ankle, b[j].ankle);
    b[j] = solve({ x: hip.x + 29, y: hip.y, near: [foot.x, foot.y, foot.a] }).near;
  }
  for (const j of ["cape", "fold", "blink"]) b[j] = mix2(a[j], b[j]);
  return b;
}
function rig(kit, m = {}) {
  const { walk = false, ms = 0, distance: distance3 = 0, age = 1e3 } = m;
  const r = frame2(kit, walk, ms, distance3);
  if (walk && age < 92) launch(frame2(kit, false, ms - age, 0), r, age / 92);
  if (!walk && m.release && m.release.age < 145) {
    const { age: age2, span } = m.release;
    const from = frame2(kit, true, ms - age2, distance3);
    if (span < 92) launch(frame2(kit, false, ms - age2 - span, 0), from, span / 92);
    const u = age2 / 145, f = u * u * (3 - 2 * u), mix2 = (a, b) => a + (b - a) * f;
    for (const key2 of ["left", "right"]) {
      const a = from[key2], b = r[key2];
      r[key2] = bend2(b, mix2(a.shoulder.a, b.shoulder.a), mix2(a.elbow.a, b.elbow.a), mix2(a.hand.a, b.hand.a));
    }
    r.fold = mix2(from.fold, r.fold);
    r.cape = mix2(from.cape, r.cape);
  }
  if (kit["right-hand"] === "staff") {
    r.crystal = at(r.right.hand, 0, -111);
    r.butt = at(r.right.hand, 0, 185);
  }
  if (kit["left-hand"] === "bow") {
    r.nock = at(r.left.hand, -9, -143);
    r.tail = at(r.left.hand, -9, 122);
  }
  return r;
}
function guide(c, r) {
  function chain(col, ...pts) {
    c.beginPath();
    for (const a of pts) c.lineTo(a.x, a.y);
    c.strokeStyle = "#1b2436ca";
    c.lineWidth = 6;
    c.stroke();
    c.strokeStyle = col;
    c.lineWidth = 2.7;
    c.stroke();
    for (const a of pts) {
      c.beginPath();
      c.arc(a.x, a.y, 5.2, 0, tau3);
      c.fillStyle = col;
      c.fill();
      c.strokeStyle = "#1c2434";
      c.lineWidth = 2;
      c.stroke();
    }
  }
  const { root, neck, right, left, near, far } = r;
  chain("#f7cf69", neck, root);
  chain("#eafffa", near.hip, root, far.hip);
  for (const [arm2, leg2, col] of [[left, far, "#ffb784"], [right, near, "#59ffdb"]]) {
    chain(col, neck, arm2.shoulder, arm2.elbow, arm2.hand);
    chain(col, leg2.hip, leg2.knee, leg2.ankle);
  }
  if (r.nock) chain("#f9a3d5", r.nock, left.hand, r.tail);
  if (r.crystal) chain("#93ddff", r.crystal, right.hand, r.butt);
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

// previews/mage-b-fit/cutouts.mjs
function joint(c, j, paint, angle = 0) {
  c.save();
  c.translate(j.x, j.y);
  c.rotate((j.a + angle) * RAD);
  paint();
  c.restore();
}
function gradient(c, x, y, u, v2, ...cols) {
  const g = c.createLinearGradient(x, y, u, v2);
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
  function p(path, fill2 = null, line = ink, width = 3.6) {
    let a = path;
    if (typeof path === "string") {
      if (!cache.has(path)) cache.set(path, new Path2D(path));
      a = cache.get(path);
    }
    if (fill2) {
      c.fillStyle = fill2;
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
  const ramp3 = (...col) => (...coords) => g(...coords, ...col);
  const brass = ramp3("#96613c", "#e4ac62", "#ffe8a0", "#ecc17c", "#9f643e");
  const navy = ramp3("#22213e", "#464c86", "#353b73", "#252449");
  const ivory = ramp3("#a47767", "#f5d9ba", "#fff8e5", "#f7dab9", "#ae7b66");
  const hide = ramp3("#482a2a", "#8b5037", "#ae6a46", "#824531", "#522c28");
  return { p, f, e, g, brass, navy, ivory, hide };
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
    for (const key2 of ["capped", "bare"]) {
      const canvas = document.createElement("canvas");
      canvas.width = 320;
      canvas.height = 300;
      const ctx = canvas.getContext("2d");
      ctx.translate(160, 256);
      ctx.imageSmoothingQuality = "high";
      if (key2 === "capped") cap(ctx, img, () => scholar(ctx, img));
      else scholar(ctx, img);
      result[key2] = canvas;
    }
  }
  return result;
}
function mantle(c, img, r, key2) {
  joint(c, r.chest, () => {
    if (key2 === "moss") c.drawImage(img.mantles, 60, 682, 905, 294, -89, -127, 168, 57);
    if (key2 === "indigo") c.drawImage(img["atlas-sky"], 147, 720, 960, 397, -94, -131, 183, 73);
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
var leather = {
  trail: ["#402421", "#70402a", "#9c5d37", "#74402c", "#4a2821"],
  inkboot: ["#251c28", "#56342f", "#89503b", "#61382e", "#38222a"],
  plain: ["#33232c", "#554045", "#735455", "#4b3741", "#30212a"]
};
function boot(c, b, kind, near) {
  const { p, g, f, e } = brush(c), tone = leather[kind] || leather.plain;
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
function fist(c,b,kind,gripping=false,mirror=false,robeDye){
  const { p, f, g } = brush(c), dye = robeDye ?? glove[kind];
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
    p("M14 -24 Q29 -27 30 -9 Q30 12 10 17 Q0 21 -15 15 Q-19 11 -15 8 Q-22 5 -16 0 Q-21 -6 -12 -8 L4 -11 Q10 -16 1 -15 Q-9 -18 -1 -22Z", g(20, -22, 16, 20, ...glove[kind]), ink, 3);
    p("M-14 1 Q-6 3 6 -1 M-14 8 L7 7 M-10 -7 L6 -10", null, ink, 2);
    f("M-1 -19 Q12 -26 21 -21 L9 -20Z", "#fff7f04f");
  });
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
function ramp(c, x, y, u, v2, ...cols) {
  const g = c.createLinearGradient(x, y, u, v2);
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
function collar(c, [x, y, u, v2, amount], band2) {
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
  c.rotate(Math.atan2(v2 - y, u - x));
  const len = Math.hypot(u - x, v2 - y);
  c.scale(len / 100, Math.max(0.52, amount));
  outline(c, "M-20 8 Q-16 -6 -3 -6 L-9 -11 Q7 -12 22 -6 Q43 5 67 2 Q78 1 84 -6 Q94 -9 103 -5 L100 -1 Q113 1 117 14 L106 10 L109 23 L91 15 L86 22 L76 15 L68 21 Q60 18 54 13 L56 20 Q44 19 32 12 L35 19 Q18 16 11 9 L9 13 L1 7 L-11 13 L-8 7Z", cream(c), "#412e28", 2.7);
  outline(c, "M-16 5 Q-10 -6 4 -3 L0 -8 Q17 -6 26 -1 L19 -1 L35 8 L14 3 L14 7 L3 2Z M32 1 Q59 8 71 3 L62 9 L49 6 L53 11Z M91 -3 L101 -3 L97 1 L108 6 L94 4Z", "#fffbed", null);
  outline(c, "M10 4 L20 10 L16 6 L35 14 L32 10 L54 17 L51 11 L43 9 L46 13 L27 6 L28 10Z M92 6 L106 16 L103 10 L97 7Z", "#dfb69c", null);
  c.restore();
  if (amount > 0.27) clasp(c, u - (u - x) * 0.15, v2 + 12, Math.min(0.9, amount * 0.87));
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
var leather2 = (c) => ramp(c, -22, -12, 33, 8, "#5e3427", "#ad6645", "#89472f", "#4c2a22");
function torso(c, img, wolf) {
  if (!wolf) {
    c.drawImage(img.parts, 872, 0, 346, 415, -80, -137, 171, 188);
    return;
  }
  outline(c, "M-45 -109 Q4 -139 50 -108 L55 -66 L48 -22 L76 19 Q47 39 12 38 L8 23 L5 41 Q-44 35 -70 16 L-47 -24 L-54 -57Z", tea(c, -64, 56), dark, 4);
  outline(c, "M-61 9 Q-28 24 -3 24 L-1 -12 L9 -14 L5 38 Q-43 33 -68 16Z M12 -16 L22 -13 L25 24 Q47 22 67 11 L73 18 Q52 31 13 36Z", "#f1d5b1", dark, 2);
  outline(c, "M-17 -40 L-32 19 L-48 14 L-29 -28Z M33 -26 L51 20 L37 24Z", "#203942", null);
  outline(c, "M-45 -81 L-29 -110 L36 -100 L48 -62 L42 -24 Q8 -15 -39 -27Z", ramp(c, 0, -92, 0, -26, "#22404b", "#487f78", "#193544"));
  outline(c, "M-41 -31 Q2 -19 48 -30 L54 -10 Q14 1 -48 -10Z", leather2(c), dark, 4);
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
function boot2(c, b, wolf, near) {
  const a = b.ankle;
  pivot(c, a, () => {
    const t = (b.knee.a - 90 - a.a) * RAD;
    const cs = Math.cos(t), sn = Math.sin(t);
    const to = (x, y) => [x * cs - y * sn, x * sn + y * cs];
    const tilt = Math.min(0.82, Math.max(-0.65, Math.atan2(sn, cs)));
    const W2 = near ? 54 : 63;
    const [lx, ly] = to(-26, -62), [rx, ry] = to(26, -62);
    const [ox, oy] = to(-23, -42), [ix, iy] = to(23, -42);
    const seam = 26 + tilt * 12;
    const path = new Path2D();
    path.moveTo(lx, ly);
    path.bezierCurveTo(ox, oy, -28 + tilt * 7, -31, -29, -5);
    path.quadraticCurveTo(-31, 6, -30, 16);
    path.bezierCurveTo(-20, 22, W2 - 16, 22, W2 - 1, 16);
    path.bezierCurveTo(W2 + 4, 2, W2 - 1, -14, W2 - 11, -19);
    path.bezierCurveTo(W2 - 18, -23, seam + 2, -21, seam, -26);
    path.bezierCurveTo(seam, -30, ix, iy, rx, ry);
    path.quadraticCurveTo(...to(0, -66), lx, ly);
    path.closePath();
    c.save();
    c.clip(path);
    c.fillStyle = ramp(c, -28, -20, W2, -29, "#452627", "#84503c", "#ac6746", "#8e4e35", "#623426");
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
    cap2.quadraticCurveTo(W2 + 7, -23, W2 + 5, 13);
    cap2.closePath();
    outline(c, cap2, ramp(c, 0, -25, 0, 12, "#b77150", "#a55d40", "#75402e"), null);
    outline(c, "M-15 8 Q-14 -10 2 -17 Q11 -21 17 -20", null, "#693723", 2.3);
    outline(c, "M-9 5 Q-4 -11 16 -14 Q3 -10 -3 6Z", "#c67b54", null);
    outline(c, "M-3 -10 Q4 -17 13 -17 Q2 -13 -3 -5Z", "#e39662", null);
    disk(c, W2 - 20, -12, 8, 3, "#e6a066");
    outline(
      c,
      "M-33 0 Q-23 7 1 6 Q39 9 69 2 L67 28 L-34 26Z",
      ramp(c, -23, 0, W2, 0, "#502927", "#945038", "#623626"),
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
      outline(c, "M-30 -9 Q-5 -5 29 -10 L35 12 L18 20 L12 7 L9 22 Q-21 23 -35 11Z", leather2(c), dark, 3.8);
      outline(c, "M-24 -5 L-5 -4 L-20 -1 L-27 9Z", "#d18b64", null);
    }
  }, -90);
}
function glove2(c) {
  outline(c, "M-23 2 Q-22 -20 -8 -22 Q7 -26 18 -14 L21 8 Q15 23 0 22 Q-22 20 -23 2Z", leather2(c), dark, 3.4);
  outline(c, "M-11 18 Q-15 10 -11 5 M-2 21 Q-7 13 -3 8 M8 20 Q2 12 8 7", null, "#482921", 2.5);
  outline(c, "M-18 -3 Q-13 -16 -2 -17 Q11 -18 17 -9 L11 3 Q-7 6 -18 -3Z", "#965437", "#573225", 2.3);
  outline(c, "M-14 -8 Q-5 -17 9 -11 L1 -10 L-6 -8Z", "#c57c55", null);
}
function sword(c, wolf, drawHand = glove2) {
  disk(c, -32, 0, 11, 13, wolf ? bright(c) : "#efb444", dark, 3.4);
  outline(c, "M-27 -8 H34 V9 H-27Z", "#66372b", dark, 3);
  if (wolf) blade(c, [28, 0, 127, 0, 13]);
  else {
    outline(c, "M25 -13 L99 -11 L132 0 L99 12 L25 14Z", ramp(c, 0, -12, 0, 14, "#fcf4fa", "#dbd5da", "#898294", "#c9c1c7"), dark, 3);
    outline(c, "M31 -9 L97 -8 L121 -1 L33 -1Z", sheen, null);
    outline(c, "M21 -25 Q27 -34 34 -26 L32 25 Q27 33 20 25Z", ramp(c, 20, 0, 34, 0, "#a0682f", "#ffde71", "#bc7b24"), dark, 3);
  }
}
function shield(c, img, wolf, drawHand = glove2) {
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
    outline(c, "M-22 18 Q-7 9 22 17 L19 45 L-19 45Z", leather2(c), dark, 3.6);
  }, -90);
}

// previews/archer-a-rig/kit.mjs
var masks = /* @__PURE__ */ new Map();
function contour(key2) {
  if (!masks.has(key2)) masks.set(key2, new Path2D(key2));
  return masks.get(key2);
}
function texture(c, img, outline2, x, y, unit2 = 0.35, details) {
  c.save();
  c.scale(unit2, unit2);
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

// previews/archer-a-rig/slots.mjs
var defaults = {
  archer: { head: "none", body: "forest", legs: "grove", feet: "trail", wrists: "bark", "right-hand": "none", "left-hand": "bow", shoulders: "moss", back: "arrows", fashion: "none" },
  warrior: { head: "none", body: "armor", legs: "linen", feet: "leather", wrists: "steel", "right-hand": "blade", "left-hand": "shield", shoulders: "none", back: "none", fashion: "none" },
  mage: { head: "atlas", body: "robe", legs: "dusk", feet: "inkboot", wrists: "ink", "right-hand": "staff", "left-hand": "book", shoulders: "indigo", back: "none", fashion: "none" }
};

// previews/archer-a-rig/rig.mjs
function portrait(c, img, id, k, r) {
  const draw = () => img.customHead ? img.customHead.front(c) : id === "mage" ? scholar(c, img) : id === "archer" ? hunter(c, img, r) : head(c, img);
  const capped = k.head === "atlas" && !img.outfit03?.head;
  const face2 = !img.customHead && id === "mage" && img.tailor[capped ? "capped" : "bare"];
  if (face2) c.drawImage(face2, -160, -256);
  else if (capped) cap(c, img, draw);
  else draw();
  if (k.fashion === "glass") {
    const { p, e } = brush(c);
    p("M-36 -39 L-4 -32 M30 -33 Q40 -38 49 -32", null, ink, 2.5);
    for (const [x, v2] of [[12, 18], [61, 12]]) {
      e(x, -29, v2, 16, "#7ce5ff30", ink, 3.8);
      e(x, -29, v2, 16, null, "#deb169", 1.8);
    }
  }
}
function actor(c, img, id, k, x, y, size, side = 1, shadow = true, motion2) {
  const pose0 = motion2?.pose ?? rig(k, motion2),r=(img.outfit03?.stormBow||img.outfit03?.eclipseBow)&&!(img.outfit03?.pollenBow&&pose0.string)?{...pose0,left:{...pose0.left,elbow:{...pose0.left.elbow,x:pose0.left.elbow.x+17},hand:{...pose0.left.hand,x:pose0.left.hand.x+(img.outfit03.eclipseBow?41:30)}}}:img.outfit03?.solarMage?{...pose0}:pose0, top = img.tailor[k.body];
  if(id==="mage" && img.outfit03?.solarMage && img.outfit03.staff)r.right={...r.right,hand:{...r.right.hand,a:r.right.hand.a+(img.outfit03.solarRod?0:-.75),x:r.right.hand.x-(img.outfit03.pollenRod?3:img.outfit03.solarRod?9:5)}};function projected(p, q, len, draw) {
    const t = p.a * RAD;
    c.save();
    c.translate(p.x, p.y);
    c.rotate(t);
    c.scale(Math.min(1, Math.max(0.24, Math.hypot(q.x - p.x, q.y - p.y) / len)), 1);
    c.rotate(-t);
    c.translate(-p.x, -p.y);
    draw();
    c.restore();
  }
  const layers = img.outfit03;
  const drawing = !layers?.arm && r.shot > 0 && r.shot < 800 && k.body === "forest";
  function arm2(j) {
    if (layers?.arm) return layers.arm(c, r, j);
    const b = r[j];
    if (j === "right" && drawing) {
      projected(b.shoulder, b.elbow, 50, () => {
        under(c, b, "upper");
        top.right(c, r, true);
        top.right(c, r);
      });
      return;
    }
    if (k.body === "armor" || k.body === "wolf") upperArm(c, b, k.body === "wolf");
    else {
      under(c, b);
      if (top && j === "left") farSleeve(c, b, k.body === "forest");
      else if (top) {
        top[j](c, r, true);
        top[j](c, r);
      }
    }
    if (k.wrists === "steel") lowerArm(c, b, k.body === "wolf");
    else sleeve(c, b, k.wrists);
  }
  function leg2(b, near) {
    if (k.legs === "linen" || k.legs === "wolf") thigh(c, b, k.legs === "wolf", near);
    else trouser(c, b, k.legs);
    if (k.feet === "leather" || k.feet === "wolf") boot2(c, b, k.feet === "wolf", near);
    else boot(c, b, k.feet, near);
  }
  function glove3(b, grip = false, mirror = false) {
    if (!grip && layers?.hand && !motion2?.drawHand) return joint(c, b.hand, () => layers.hand(c, mirror ? "left" : "right", false));
    if (k.wrists === "steel" && !grip) joint(c, b.hand, () => glove2(c));
    else fist(c, b, layers?.pineMage ? "bark" : k.wrists, grip, mirror, layers?.robeDye);
  }
  c.save();
  c.translate(x, y);
  c.scale(size * side, size);
  c.lineJoin = c.lineCap = "round";
  c.imageSmoothingQuality = "high";
  if (shadow) c.drawImage(img.shadow, -171, -34, 355, 69);
  if(layers?.eclipseCape)joint(c,r.chest,()=>layers.eclipseCape(c));if(layers?.stormCape)joint(c,r.chest,()=>layers.stormCape(c));if (!layers?.chest && k.shoulders === "moss") cape(c, r);
  if (!layers?.chest && k.shoulders === "indigo") cloak(c, r);
  if (k.back === "arrows" && layers?.quiver) {
    joint(c, r.chest, () => {
      if(layers.windQuiver)return layers.windQuiver(c);
      c.save();
      if (layers.wardenQuiver) c.translate(-104, -90);
      else c.translate(layers.stairsQuiver ? -92 : -79, layers.stairsQuiver ? -78 : -74);
      c.rotate(0.08 + 0.12 * r.cape * RAD);
      if (!layers.wardenQuiver) c.scale(-1, 1);
      if (layers.wardenQuiver) c.drawImage(layers.quiver, -117, -114, 230, 230);
      else if (layers.stairsQuiver) c.drawImage(layers.quiver, -100, -108, 214, 214);
      else c.drawImage(layers.quiver, -86, -97, 188, 188);
      c.restore();
    });
  }
  if (img.customHead) joint(c, r.neck, () => img.customHead.back(c));
  if (layers?.legs) layers.legs(c, r);
  else {
    leg2(r.far, false);
    leg2(r.near, true);
  }
  arm2("left");
  if (layers?.chest) layers.chest(c, r);
  else if (top) {
    top.chest(c, r, true);
    joint(c, r.chest, () => {
      const { p, g } = brush(c);
      p("M-27 -101 L-19 -130 L24 -124 L35 -97 L24 -73 L-25 -77Z", g(1, -120, 1, -91, "#a55a45", "#e79768", "#ffcb9f"));
    });
    top.chest(c, r);
    belt(c, r, k.body === "forest");
  } else if (k.body === "armor" || k.body === "wolf") joint(c, r.chest, () => torso(c, img, k.body === "wolf"));
  else joint(c, r.chest, () => brush(c).p("M-51 -88 Q-22 -123 42 -99 L58 12 Q12 31 -56 14Z", "#e4c3a2"));
  arm2("right");
  if (!layers?.chest) mantle(c, img, r, k.shoulders);
  joint(c, r.neck, () => {
    c.save();
    if(img.outfit03?.pollenHood)c.clip(new Path2D("M-57 -93 Q-4 -152 54 -122 Q99 -96 90 -38 Q82 12 53 18 L-16 17L-55 -14Z"));
    portrait(c, img, id, k, r);
    c.restore();
    layers?.head?.(c);
  });
  if (r.string) {
    c.save();
    c.globalAlpha *= 1 - 0.64 * Math.min(1, r.string.flex / 18);
    if (!layers?.bow) bow(c, r, true);
    c.restore();
  }
  if (drawing) projected(r.right.elbow, r.right.hand, 47, () => {
    under(c, r.right, "lower");
    sleeve(c, r.right, k.wrists);
  });
  if (drawing && r.shot > 280 && r.shot < 555) {
    joint(c, r.right.elbow, () => {
      const { p, hide } = brush(c);
      c.globalAlpha *= Math.min(1, (r.shot - 280) / 36, (555 - r.shot) / 42);
      p("M-10 -17 C-29 -14 -30 14 -10 17 Q-5 0 -10 -17Z", hide(-18, -14, -12, 16), ink, 2.8);
    });
  }
  const left = k["left-hand"], right = k["right-hand"];
  if (left === "bow") {
    if (layers?.bow) joint(c, r.left.hand, () => layers.bow(c, r));
    else bow(c, r);
    glove3(r.left, true, true);
  } else if (left === "book" && layers?.book && r.left.cover) layers.book(c, r.left);
  else if (left === "book") {
    book(c, img, r.left);
    cradled(c, r.left, k.wrists);
  } else {
    if (left === "shield" || left === "wolf") joint(c, r.left.hand, () => shield(c, img, left === "wolf"));
    glove3(r.left, false, true);
  }
  if (motion2?.arrow) motion2.arrow(c, r);
  if (motion2?.drawHand) motion2.drawHand(c, r, k.wrists, glove3);
  else if (right === "staff") {
    if (layers?.staff) joint(c, r.right.hand, () => {
      c.scale(1, r.projection ?? 1);
      layers.staff(c);
    });
    else staff(c, img, r.right, r.projection);
    if (!layers?.paintedGrip) glove3(r.right, true);
  } else {
    if (right === "blade" || right === "wolf") joint(c, r.right.hand, () => sword(c, right === "wolf"));
    glove3(r.right);
  }
  if (motion2?.guide) guide(c, r);
  c.restore();
  return r;
}

// previews/archer-a-rig/shot.mjs
var loose = 400;
var free = 444;
var end2 = 800;
var shaft = 211;
var ranges = { near: 706, far: 1030, field: 1830 };
var unit = (x) => Math.max(0, Math.min(1, x));
var ease2 = (x) => {
  const t = unit(x);
  return t * t * (3 - 2 * t);
};
var ramp2 = (ms, a, b) => ease2((ms - a) / (b - a));
var mix = (x, y, t) => x + (y - x) * t;
var distance2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
var bearing2 = (a, b) => Math.atan2(b.y - a.y, b.x - a.x) / RAD;
function key(t, x, y, lean, nod, upper, lower, roll) {
  return [t, { x, y, lean, nod, off: [upper - lean, lower - upper, roll - lean] }];
}
var rest2 = (t) => key(t, 0, -151, 0, 0, 50.25, 12.75, -0.8);
var keys3 = [
  rest2(0),
  key(52, -3, -147, -2, 2, 34, -58, 7),
  key(95, -5, -143, -4, 5, 53, -70, 26),
  key(139, 0, -137, 1, 3, 85, -56, 32),
  key(195, 6, -138, 5, -2, 101, -52, 34),
  key(245, 3, -145, 2, 0, 71, -50, 27),
  key(330, -5, -145, -3, 4, 6, -11, -2.2),
  key(382, -6, -145, -3.3, 4.1, 3, -10, -1.6),
  key(444, -6, -145, -3.3, 4.1, 3, -10, -1.6),
  key(485, 2, -143, 0.7, -0.5, 1, -9, -6),
  key(554, 5, -142, 2.5, -1, 8, -11, -0.2),
  key(669, -2, -147, -1, 2, 40, 4, 4),
  rest2(end2)
];
function ends(flex) {
  return [at({ x: 0, y: -25, a: -flex }, -9, -118), at({ x: 0, y: 21.25, a: flex }, -9, 100.75)];
}
function tension(d) {
  const n = { x: -d, y: -24 };
  let low = 0, high = 69;
  for (let j = 0; j < 18; j++) {
    const a = (low + high) * 0.5, [top, bottom] = ends(a);
    if (distance2(n, top) + distance2(n, bottom) > 265) low = a;
    else high = a;
  }
  return (low + high) * 0.5;
}
var full = 148;
var drawDepth = (t) => 9 + 25 * ramp2(t, 160, 195) + (full - 34) * ramp2(t, 195, 334);
function depth(t) {
  if (t < loose) return drawDepth(t);
  if (t < free) return 9 + (full - 9) * Math.cos((t - loose) / (free - loose) * Math.PI / 2);
  const age = t - free;
  return 9 - 10 * Math.sin(age * 0.119) * Math.exp(-age / 26) * (1 - ramp2(age, 80, 130));
}
function bowPose(t) {
  const r = solve(track(keys3, t)), grip = r.left.hand;
  const brace = ramp2(t, 200, 338) * (1 - ramp2(t, 415, 555));
  r.neck.x -= 18 * brace;
  r.neck.a += 2 * brace;
  r.right.shoulder.x += 7 * ramp2(t, 150, 192) * (1 - ramp2(t, 222, 270));
  r.left.shoulder.x += 8 * brace;
  r.left.elbow.x += 8 * brace;
  r.left.hand.x += 8 * brace;
  const d = depth(t), flex = tension(d), [top, bottom] = ends(flex);
  r.string = { top, bottom, x: -d, y: -24, flex };
  r.nock = at(grip, top.x, top.y);
  r.tail = at(grip, bottom.x, bottom.y);
  r.serving = at(grip, -d, -24);
  return r;
}
var contact = bowPose(195).serving;
var anchor = bowPose(loose).serving;
var launch2 = bowPose(free).serving;
var v = (full - 9) * Math.PI / (2 * (free - loose));
var vx = v * Math.cos(launch2.a * RAD);
var vy = v * Math.sin(launch2.a * RAD);
var gravity = 75e-5;
function impact(range) {
  let dt = (range - launch2.x - shaft) / vx;
  for (let i = 0; i < 3; i++) dt = (range - launch2.x - shaft * vx / Math.hypot(vx, vy + gravity * dt)) / vx;
  return free + dt;
}
function flight(t, range) {
  const hit = impact(range), dt = Math.max(0, Math.min(t, hit) - free);
  const a = Math.atan2(vy + gravity * dt, vx) / RAD;
  return { x: launch2.x + vx * dt, y: launch2.y + vy * dt + 0.5 * gravity * dt * dt, a, hit: t >= hit };
}
function loc(x, y, a = 0) {
  return { x, y, a };
}
function between(a, b, f) {
  return loc(mix(a.x, b.x, f), mix(a.y, b.y, f), mix(a.a, b.a, f));
}
var handAt = (n) => at(n, -13, 4, -n.a);
function drawArm(r, t) {
  const s = r.right.shoulder;
  const idle = at(at({ ...s, a: 117 }, sizes.upper, 0, -18), sizes.fore, 0, 8.75 - 99);
  let h;
  if (t <= 110) {
    const u = ramp2(t, 0, 80), w = ramp2(t, 80, 110);
    const shoulder = { ...s, a: 117 + 73 * u - 16 * w };
    const elbow = at(shoulder, 50, 0, 99 + 170 * u - 31 * w - shoulder.a);
    r.right = { shoulder, elbow, hand: at(elbow, 47, 0, 8.75 - 51.75 * u + 25 * w - elbow.a) };
    return;
  }
  if (t < 195) {
    const pull = loc(-130, -256, -18), pass = loc(-34, -176, 22);
    if (t < 154) h = between(pull, pass, ramp2(t, 110, 154));
    else h = between(pass, handAt(contact), ramp2(t, 154, 195));
  } else if (t <= loose) h = handAt(r.serving);
  else {
    const back = loc(-69, -253, -13), drop = loc(-106, -197, -9);
    if (t < 475) h = between(handAt(anchor), back, ramp2(t, loose, 475));
    else if (t < 590) h = between(back, drop, ramp2(t, 475, 590));
    else h = between(drop, idle, ramp2(t, 590, end2));
  }
  const d = distance2(s, h), base = bearing2(s, h);
  const plus = Math.acos(Math.min(1, (d * d + sizes.upper ** 2 - sizes.fore ** 2) / (2 * d * sizes.upper))) / RAD;
  const natural = at({ ...s, a: base + plus }, sizes.upper, 0);
  let e = natural;
  if (t < 154) e = between(at({ ...s, a: 174 - 34 * ramp2(t, 110, 142) }, 50, 0), natural, ramp2(t, 136, 154));
  if (t >= 245 && t < 665) {
    const lift = ramp2(t, 245, 335), returning = ramp2(t, 475, 665);
    const angle = mix(29, 197, lift) - 67 * returning + 41 * ramp2(t, 470, 540) * (1 - ramp2(t, 555, 655));
    const reach2 = 50 - 17 * Math.sin(lift * Math.PI);
    e = between(natural, at({ ...s, a: angle }, reach2, 0), ramp2(t, 245, 279));
    if (t >= 535) e = between(e, natural, ramp2(t, 535, 665));
  }
  if (distance2(h, e) > 47) e = at({ ...h, a: bearing2(h, e) }, 47, 0);
  if (distance2(s, e) > 50.000001) e = natural;
  e.a = bearing2(e, h);
  r.right = { shoulder: { ...s, a: bearing2(s, e) }, elbow: e, hand: h };
}
function shot(ms, range = ranges.far) {
  const t = Math.max(0, Math.min(end2, ms)), r = bowPose(t);
  drawArm(r, t);
  r.fold = 7 * Math.sin((t - 65) / 50) * ramp2(t, 0, 95) * (1 - ramp2(t, 535, end2));
  r.cape = -4 * ramp2(t, 0, 124) + 5 * ramp2(t, 128, 335) - 6 * ramp2(t, 400, 490) + 5 * ramp2(t, 492, end2);
  r.blink = 0;
  r.shot = t;
  r.open = ramp2(t, loose, 433) * (1 - ramp2(t, 510, 670));
  r.loaded = t >= 80 && t < 733;
  if (t >= free) r.arrow = flight(ms, range);
  else if (t >= 195) r.arrow = { ...r.serving };
  else if (t >= 80) {
    const n = at({ ...r.right.hand, a: 0 }, 13, -4);
    r.arrow = { ...between(n, contact, ramp2(t, 174, 195)), a: mix(61, contact.a, ramp2(t, 93, 195)), projection: mix(0.29, 1, ramp2(t, 89, 186)) };
  }
  return r;
}

// previews/archer-a-rig/archery.mjs
function fingers(c, r, kind, glove3) {
  if (r.shot < 63 || r.shot > 662) return glove3(r.right);
  joint(c, r.right.hand, () => {
    const { p, g, f } = brush(c), open = r.open;
    const leather3 = () => g(-9, -16, 3, 17, "#a06543", "#7d4932", "#532f26", "#342020");
    p("M-20 -9 Q-14 -20 4 -16 Q13 -15 14 -8 L14 9 Q12 19 -4 17 Q-18 17 -20 10Z", leather3(), ink, 3.1);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(4, -10 + i * 9);
      c.rotate(open * (i - 1) * 0.27);
      c.scale(1 + open * (i === 1 ? 0.9 : 0.63), 1);
      p("M-4 -4 L9 -5 Q17 -4 14 2 Q11 5 -4 4", g(-1, -5, 1, 5, "#c3875c", "#8f5538", "#553128"), ink, 2.1);
      c.restore();
    }
    p("M-15 -8 Q-10 -18 0 -19 Q10 -19 13 -12 Q14 -5 4 -7 L-3 -9", leather3(), ink, 2.6);
    f("M-12 -12 Q-5 -20 6 -16 L-6 -13Z", "#ffd79191");
  });
}
function arrow(c, r, white) {
  if (!r.arrow) return;
  const light = white && r.shot >= free, hit = r.arrow.hit;
  joint(c, r.arrow, () => {
    const { p, f, g, brass } = brush(c);
    if (r.arrow.projection) c.scale(r.arrow.projection, 1);
    if (light) {
      c.save();
      c.globalAlpha = hit ? 0.45 : 1;
      c.scale(1, 0.22);
      const halo = c.createRadialGradient(159, 0, 1, 159, 0, 109);
      halo.addColorStop(0, "#ffffffea");
      halo.addColorStop(0.42, "#e8fbff94");
      halo.addColorStop(1, "#c0e9ff00");
      c.fillStyle = halo;
      c.fillRect(45, -118, 230, 236);
      c.restore();
      c.save();
      c.shadowColor = "white";
      c.shadowBlur = 12;
      p("M10 0 H194", null, "#fffdf9", 10);
      c.restore();
    }
    p("M-2 0 H194", null, "#311e21", 7.4);
    p("M-1 0 H196", null, light ? "#ffffff" : "#d89a51", 3.1);
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(1, sign);
      p("M7 2 L-1 11 L31 11 L44 2Z", g(8, 0, 16, 13, "#9e805c", "#fff4d9", "#fff9f0"), ink, 2.1);
      p("M14 3 L8 10 M23 3 L18 10 M32 3 L27 10", null, "#b18866", 1.4);
      c.restore();
    }
    p("M180 -4 H192 V4 H180Z", brass(179, -4, 185, 4), ink, 1.8);
    p("M187 0 L181 -12 L211 0 L181 12Z", light ? "#fff" : "#bcc9cc", ink, 2.8);
    f("M186 0 H208 L183 -9Z", "#ffffff");
    f("M186 0 H208 L184 8Z", light ? "#d2f1ff" : "#53667c");
    if (light) {
      c.shadowBlur = 8;
      c.shadowColor = "#fff";
      p("M28 0 H207", null, "white", 3);
      p("M184 -10 L210 0 L184 10", null, "#fff", 3);
    }
  });
}
function player(c, img, { time = 0, range = ranges.far, x = 0, y = 0, k = 1, side = 1, white = false, gear = {}, pose: pose2 }) {
  const r = pose2 ?? shot(time, range);
  return actor(
    c,
    img,
    "archer",
    { ...defaults.archer, ...gear },
    x,
    y,
    k,
    side,
    true,
    { pose: r, drawHand: fingers, arrow: (ctx, r2) => arrow(ctx, r2, white) }
  );
}

// previews/archer-a-rig/white-arrow.mjs
var clamp = (t) => Math.max(0, Math.min(1, t));
var smooth2 = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t));
var travel2 = (t) => 1 - (1 - clamp(t)) ** 3;
function bloom(c, x, y, w, h, alpha) {
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  c.globalAlpha *= alpha;
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.24, "#ecfbffd9");
  g.addColorStop(0.59, "#cbeeff59");
  g.addColorStop(1, "#99e3ff00");
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
function fill(c, color = "#fff", edge = 1.2) {
  if (edge) {
    c.lineWidth = edge;
    c.strokeStyle = "#43717b72";
    c.stroke();
  }
  c.fillStyle = color;
  c.fill();
}
function gleam(c, x, y, r, angle = 0, aspect = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.scale(aspect, 1);
  c.beginPath();
  c.moveTo(0, -r);
  for (let j = 0; j < 4; j++) {
    c.quadraticCurveTo(r * 0.07, -r * 0.07, r, 0);
    c.rotate(Math.PI / 2);
  }
  c.closePath();
  fill(c);
  c.restore();
}
function ray(c, angle, start, length, width, color) {
  c.save();
  c.rotate(angle);
  c.translate(start, 0);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(length * 0.68, -width);
  c.lineTo(length, 0);
  c.lineTo(length * 0.68, width);
  c.closePath();
  fill(c, color, 0.9);
  c.restore();
}
function arc(c, r, width, a, b, aspect) {
  c.save();
  c.scale(aspect, 1);
  c.beginPath();
  c.arc(0, 0, r, a, b);
  const m = (a + b) / 2, h = (b - a) / 2, dist = 2 * (r - width) - r * Math.cos(h);
  c.quadraticCurveTo(Math.cos(m) * dist, Math.sin(m) * dist, r * Math.cos(a), r * Math.sin(a));
  c.closePath();
  fill(c, "#f7ffff", 1);
  c.restore();
}
function release2(c, ms, reduced, anchor2 = launch2) {
  const u = ms / 135, p = travel2(u);
  c.save();
  c.translate(anchor2.x, anchor2.y);
  c.rotate(anchor2.a * RAD);
  c.globalAlpha = 1 - smooth2(u);
  bloom(c, 7, 0, 55, 37, 0.88);
  if (!reduced) {
    c.translate(9 + 33 * p, 0);
    for (const sign of [1, -1]) {
      c.save();
      c.scale(1, sign);
      arc(c, 19 + 51 * p, 8 - 5 * u, 0.18, 1.61, 0.49);
      arc(c, 21 + 34 * p, 5 - 3 * u, 1.7, 2.73, 0.47);
      ray(c, -0.33, 9 + 72 * p, 74 - 43 * p, 2.5, "#e6fbff");
      ray(c, -0.74, 14 + 44 * p, 41 - 25 * p, 2, "white");
      gleam(c, 27 + 33 * p, 20 + 30 * p, (1 - u) * 8, 0.25);
      c.restore();
    }
  }
  gleam(c, 0, 0, (reduced ? 14 : 24) * (1 - u), 0, 1.48);
  c.restore();
}
function wake(c, f, pointAt = (t) => flight(t, 1e6), origin2 = launch2) {
  const age = Math.max(f.age, 0), now = free + f.elapsed - age;
  c.save();
  c.globalAlpha = 1 - smooth2(age / 85);
  const tail = pointAt(now);
  c.translate(tail.x, tail.y);
  c.rotate(tail.a * RAD);
  const length = Math.min(tail.x - origin2.x, 264) * (1 - smooth2(age / 85));
  const g = c.createLinearGradient(-length, 0, 32, 0);
  g.addColorStop(0, "#e9faff00");
  g.addColorStop(0.72, "#ddf8ffb0");
  g.addColorStop(1, "#ffffff");
  bloom(c, 0, 0, 125, 19, 0.6);
  for (const [w, y, l] of [[4, 0, 1], [1.4, -11, 0.57], [1.1, 13, 0.79]]) {
    c.beginPath();
    c.moveTo(-length * l, y * 0.42);
    c.quadraticCurveTo(-length * 0.23, y - w, 33, y - w);
    c.lineTo(34, y + w);
    c.closePath();
    fill(c, g, 0);
  }
  c.restore();
  for (const [gap, y, r] of [[12, 17, 4], [22, -14, 6], [30, 7, 3], [45, 22, 5], [51, -8, 4], [66, -20, 3]]) {
    if (now - gap <= free) continue;
    const q = pointAt(now - gap);
    c.save();
    c.globalAlpha = (1 - smooth2(age / 85)) * (1 - gap / 95);
    gleam(c, q.x, q.y + y, r, 0.12);
    c.restore();
  }
}
var splinters = [
  [-163, 177, 4, 203],
  [-148, 121, 3, 171],
  [-125, 216, 5, 245],
  [-99, 110, 3, 139],
  [-66, 163, 4, 179],
  [-31, 97, 3, 230],
  [24, 134, 4, 188],
  [55, 87, 3, 224],
  [81, 164, 4, 152],
  [115, 115, 4, 243],
  [136, 185, 5, 187],
  [159, 123, 3, 215]
];
function strike(c, f, reduced, tip = at(f.bolt, shaft, 0)) {
  const ms = f.age;
  c.save();
  c.translate(tip.x, tip.y);
  c.rotate(tip.a * RAD);
  if (reduced) {
    c.globalAlpha = 0.87 * (1 - smooth2(ms / 112));
    bloom(c, 0, 0, 36, 36, 0.8);
    gleam(c, 0, 0, 23, 0.25);
    c.restore();
    return;
  }
  if (ms < 178) {
    const u = ms / 178, p = travel2(u);
    c.save();
    c.globalAlpha = 1 - smooth2(u);
    bloom(c, 0, 0, 124, 114, 1 - p * 0.65);
    for (const a of [-1.46, 0.16, 1.65, 3.27]) arc(c, 13 + 94 * p, 10 - 8 * u, a, a + 1.26, 0.84);
    c.restore();
  }
  for (const [deg, reach2, w, life] of splinters) {
    const u = ms / life;
    if (u >= 1) continue;
    const outer = reach2 * (0.29 + 0.71 * travel2(u * 1.45)), size = reach2 * (0.24 + 0.22 * Math.sin(5 * Math.min(u, 0.63))) * (1 - u);
    c.save();
    c.globalAlpha = 1 - smooth2(u);
    c.translate(0, 26 * u * u);
    ray(c, deg * RAD, outer - size, size, w * (1 - u * 0.67), deg % 2 ? "white" : "#fff4d5");
    c.restore();
  }
  if (ms < 115) {
    const strength = 1 - smooth2(ms / 115);
    c.save();
    c.globalAlpha = strength;
    bloom(c, 0, 0, 166, 24, 0.88);
    gleam(c, 0, 0, 67 * strength, -0.37, 0.87);
    gleam(c, 0, 0, 44 * strength, 0.08, 2.6);
    bloom(c, 0, 0, 34, 34, 1);
    c.restore();
  }
  for (const [i, deg] of [-158, -109, -41, 47, 110, 151].entries()) {
    const u = clamp((ms - 42 - i * 5) / 240), d = (95 + i % 3 * 20) * (1 + 0.2 * travel2(u));
    if (!u || u === 1) continue;
    c.save();
    c.globalAlpha = Math.sin(Math.PI * u);
    gleam(c, d * Math.cos(deg * RAD), d * Math.sin(deg * RAD) + 37 * u * u, 10 - i % 3 * 2, u * 0.6);
    c.restore();
  }
  c.restore();
}

// previews/archer-field/motion.mjs
var phase3 = (s) => s.cast ? Math.min(end2, s.time - s.cast.start) : 0;
var arrowLength = shaft * scale;
var smooth3 = (t) => {
  const x = Math.max(0, Math.min(t, 1));
  return x * x * (3 - 2 * x);
};
var aimY = { "leaf-slime": 24, puffcap: 31, "sprout-bun": 32, "pebble-crab": 28, "acorn-beetle": 31, "rookie-goblin": 44 };
function aimPoint(s) {
  if (s.targets) return s.targets.find((t) => t.id === s.cast.target);
  const mob = s.living(s.cast.target);
  return mob && { x: mob.state.x, cy: mob.state.y - aimY[mob.def.codexKey] };
}
function skeleton(s, ms = phase3(s)) {
  const stride2 = s.walked * profiles.walk.stride / profiles[s.gait].stride;
  const r = s.cast ? shot(ms) : rig(s.kit, { walk: s.moving, ms: s.time, distance: stride2 });
  if (s.moving) {
    const gait = locomotion(s.gait, s.walked);
    const dx = gait.root.x - r.root.x, dy = gait.root.y - r.root.y;
    for (const j of /* @__PURE__ */ new Set([r.root, r.neck, r.head, r.chest, ...Object.values(r.left), ...Object.values(r.right), r.arrow, r.serving, r.tail, r.nock])) {
      if (j) {
        j.x += dx;
        j.y += dy;
      }
    }
    r.near = gait.near;
    r.far = gait.far;
    if (s.cast) r.fold += 4 * Math.sin(2 * Math.PI * stride2 / (profiles.walk.stride * scale));
  }
  if (!s.cast) return r;
  const h = s.hero, hand = r.left.hand;
  const target2 = aimPoint(s);
  let angle = s.cast.angle;
  if (angle == null && target2) {
    const dx = (target2.x - h.x) * h.side / scale - hand.x, dy = (target2.cy - h.y) / scale - hand.y + 24;
    angle = Math.atan2(dy, Math.max(18, dx)) / RAD;
  }
  r.elevation = angle ?? 0;
  const tilt = r.elevation * smooth3((ms - loose) / (free - loose)) * (1 - smooth3((ms - free) / 108));
  hand.a += tilt * 0.65;
  r.nock = at(hand, r.string.top.x, r.string.top.y);
  r.tail = at(hand, r.string.bottom.x, r.string.bottom.y);
  r.serving = at(hand, r.string.x, r.string.y);
  if (ms >= free) r.arrow = null;
  else if (ms > loose) r.arrow = { ...r.serving, a: r.serving.a + tilt * 0.35 };
  return r;
}
export {
  actor,
  arrow,
  defaults,
  player,
  prepare2 as prepare,
  release2 as release,
  rig,
  skeleton,
  strike,
  wake
};

export {joint,brush,under,sleeve,trouser,boot,cloth,leather,glove,solve,track,shot,at,fingers,ends,tension};
