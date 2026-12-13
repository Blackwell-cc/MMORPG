// V82 · Foot-level slipstream. Paint behind the moving actor in world coordinates.
// No prediction: the last supplied sample is the furthest the wind can travel.
export const durationS = 0.36;

function smooth(x) {
  const n = Math.min(1, Math.max(0, x));
  return n * n * (3 - 2 * n);
}

// Drop repeated samples at a stop, and split sharp turns so a ribbon cannot cut
// across a corner. Offsets are perpendicular to the actual direction of travel.
function measure(path) {
  let length = 0;
  const legs = [];
  const breaks = [0];
  for (let i = 1; i < path.length; i++) {
    const p = path[i - 1], q = path[i];
    const dx = q.x - p.x, dy = q.y - p.y;
    const d = Math.hypot(dx, dy);
    if (!Number.isFinite(d)) break;
    if (d < 0.001) continue;
    const x = dx / d, y = dy / d;
    const prev = legs.at(-1);
    if (prev && prev.x * x + prev.y * y < 0.88) breaks.push(length);
    legs.push({ p, x, y, start: length, end: length + d });
    length += d;
  }
  breaks.push(length);
  // Mirror leftward motion without turning the upper highlight upside down.
  return { legs, breaks, length, side: legs[0]?.x < 0 ? -1 : 1 };
}

// Each stroke is a pair of tapered brush edges. The wider sage underpainting
// keeps the fine cream highlight readable against both grass and warm stone.
function ribbon(ctx, trail, a, b, offset, bow, tilt, width, tint, strength, calm) {
  const span = b - a;
  if (span < 5) return;
  const size = smooth(span / 54);
  const steps = Math.max(8, Math.ceil(span / 5));
  const edges = [];
  let i = 0;
  for (let j = 0; j <= steps; j++) {
    const u = j / steps, s = a + span * u;
    while (i + 1 < trail.legs.length && trail.legs[i].end <= s) i++;
    const leg = trail.legs[i];
    const belly = Math.sin(Math.PI * u);
    const drift = (offset + bow * belly + tilt * (u - 0.5)) * size * trail.side;
    const r = width * (0.56 + 0.64 * u) * belly ** 0.78 * size;
    edges.push({
      x: leg.p.x + leg.x * (s - leg.start) - leg.y * drift,
      y: leg.p.y + leg.y * (s - leg.start) + leg.x * drift,
      rx: -leg.y * r, ry: leg.x * r,
    });
  }
  function brush(lo, hi, color, alpha) {
    ctx.globalAlpha = strength * alpha * size;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(edges[0].x, edges[0].y);
    for (const v of edges) ctx.lineTo(v.x + hi * v.rx, v.y + hi * v.ry);
    for (let j = edges.length - 1; j >= 0; j--) {
      const v = edges[j];
      ctx.lineTo(v.x + lo * v.rx, v.y + lo * v.ry);
    }
    ctx.closePath();
    ctx.fill();
  }
  if (!calm) brush(-1.9, 2.4, '#517963', 0.21);
  brush(-1, 1, tint, 0.66);
  brush(-0.88, -0.15, '#fff3cd', 0.86);
}

// A single low kick of earth at the launch point. No particles along the route.
function kick(ctx, start, age, strength, town, calm) {
  const spread = 1 - (1 - age) ** 3;
  const fade = strength * (1 - smooth((age - 0.12) / 0.88));
  ctx.save();
  ctx.translate(start.p.x, start.p.y);
  ctx.rotate(Math.atan2(start.y, start.x));
  if (start.x < 0) ctx.scale(1, -1);
  function puff(x, y, scale, angle) {
    ctx.save();
    ctx.translate(x * spread, y * spread);
    ctx.rotate(angle);
    const size = (0.3 + 0.85 * spread) * scale;
    ctx.scale(size, size);
    ctx.globalAlpha = 0.49 * fade;
    ctx.fillStyle = town ? '#aa9575' : '#b08c5c';
    ctx.beginPath();
    ctx.moveTo(15, 2);
    ctx.bezierCurveTo(9, 1, 8, -7, 1, -6);
    ctx.bezierCurveTo(-5, -13, -14, -8, -14, -3);
    ctx.bezierCurveTo(-23, 1, -13, 9, -6, 6);
    ctx.quadraticCurveTo(1, 9, 15, 2);
    ctx.fill();
    ctx.fillStyle = town ? '#f1debe' : '#efd4a4';
    ctx.globalAlpha = 0.67 * fade;
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.bezierCurveTo(-13, -10, -4, -11, 1, -5);
    ctx.quadraticCurveTo(6, -6, 9, -1);
    ctx.bezierCurveTo(-3, -5, -4, 4, -15, 0);
    ctx.fill();
    ctx.restore();
  }
  puff(-12, -6, town ? 0.86 : 1.04, 0.26);
  if (!calm) {
    puff(-31, 9, 0.78, -0.35);
    puff(-4, 13, 0.57, -0.47);
    // Angular ochre grains and wind-tossed leaves, each with its own arc.
    for (const [x, y, size, turn, leaf] of debris) {
      if (town && leaf) continue;
      ctx.save();
      ctx.translate(x * spread, y * spread + Math.sin(age * Math.PI) * (y < 0 ? -6 : 4));
      ctx.rotate(turn + Math.sin(age * Math.PI) * 1.5);
      ctx.scale(size, size * (leaf ? 0.74 + 0.25 * Math.cos(8 * age) : 1));
      ctx.globalAlpha = fade * 0.86;
      ctx.fillStyle = leaf ? '#6d8c49' : '#92643a';
      ctx.beginPath();
      ctx.moveTo(-1, 0);
      if (leaf) {
        ctx.quadraticCurveTo(-0.3, -1.1, 1, 0);
        ctx.quadraticCurveTo(-0.25, 1.1, -1, 0);
      } else {
        ctx.lineTo(-0.4, -0.68);
        ctx.lineTo(0.76, -0.34);
        ctx.lineTo(1, 0.38);
        ctx.lineTo(-0.29, 0.61);
      }
      ctx.fill();
      ctx.fillStyle = leaf ? '#c5cf7a' : '#e1b97d';
      ctx.beginPath();
      ctx.moveTo(-1, 0);
      ctx.quadraticCurveTo(-0.3, -1.1, 1, 0);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}
const debris = [
  [-36, -14, 7.6, -0.6, true], [-17, 23, 6.2, 1.1, true],
  [-48, 4, 3.3, 0.3], [-11, -17, 2.4, 0.8], [-28, 18, 2.9, -1.7], [-40, -5, 1.9, 1.6],
];

export function paintDash(ctx, t, { path, moveS = durationS / 2, town = false }, calm = false) {
  if (!(t > 0 && t < durationS) || !path || path.length < 2) return;
  const trail = measure(path);
  if (trail.length < 0.5) return;
  const move = moveS > 0 && moveS < durationS ? moveS : durationS / 2;
  const tail = smooth((t - move) / (durationS - move));
  const strength = ctx.globalAlpha * smooth(t / 0.034) * smooth(trail.length / 24);
  ctx.save();
  kick(ctx, trail.legs[0], t / durationS, strength * (calm ? 0.23 : 1), town, calm);
  const span = Math.min(trail.length, 162);
  const end = trail.length;
  const start = end - span * (1 - 0.68 * tail);
  const opacity = strength * (1 - tail);
  for (let i = 1; i < trail.breaks.length; i++) {
    const a = Math.max(start, trail.breaks[i - 1]);
    const b = Math.min(end, trail.breaks[i]);
    if (b - a < 5) continue;
    const n = b - a;
    ribbon(ctx, trail, a, b - n * 0.05, -10, -9, 8, 3.1, '#c2d6a6', opacity * (calm ? 0.43 : 1), calm);
    if (calm) continue;
    ribbon(ctx, trail, a + n * 0.035, b - n * 0.225, 7, 2, -9, 2.25, '#f1cc86', opacity * 0.82, false);
    ribbon(ctx, trail, a + n * 0.32, b - n * 0.03, -2, -4, 1, 1.35, '#e1e9bb', opacity * 0.71, false);
  }
  ctx.restore();
}
