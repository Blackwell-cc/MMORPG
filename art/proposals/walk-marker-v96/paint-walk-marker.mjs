// V96 • World-space feedback for a single right click. Coordinates are supplied
// by the caller after path selection. No simulation, input or time source here.
export const durationS = 0.56;

function line(ctx, ink, width) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = width;
  ctx.stroke();
}

function shape(ctx, points, fill, rim, width) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i++) {
    const [x, y] = points[i];
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (width) line(ctx, rim, width);
}

function rim(ctx, radius, denied) {
  const dark = denied ? '#57221f' : '#18382f';
  const rim = denied ? '#ef6539' : '#d58a2b';
  const light = denied ? '#ffca94' : '#fff1a6';
  ctx.save();
  ctx.scale(1, 0.58);
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = denied ? '#57102275' : '#0b473a75';
  ctx.fill();
  // Two halves leave a gap at the sides for the enamel points.
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0.21, Math.PI - 0.21);
    line(ctx, dark, 8);
    line(ctx, rim, 4.7);
    line(ctx, light, 2.55);
    ctx.rotate(Math.PI);
  }
  ctx.restore();
  for (let i = 0; i < 2; i++) {
    ctx.save();
    if (i) ctx.scale(-1, 1);
    ctx.translate(radius, 0);
    shape(ctx, [[-6.5, 0], [1, -4.4], [5, 0], [1, 4.4]], rim, dark, 2);
    shape(ctx, [[-5, 0], [1, -3.1], [2, 0]], light);
    ctx.restore();
  }
}

function pointer(ctx, offset) {
  // A folded gold leaf with a dark green reverse, tip on the destination.
  ctx.save();
  ctx.translate(0, -offset);
  shape(ctx, [[-13,-18],[0,-13],[13,-18],[0,0]], '#287050', '#102e29', 4.8);
  shape(ctx, [[-13,-18],[0,-13],[13,-18],[0,0]], '#277359', '#ffda72', 2.2);
  shape(ctx, [[0,-12],[10,-15],[0,-3]], '#56b993');
  shape(ctx, [[-12,-18],[0,-14],[0,-11]], '#fff6b2');
  ctx.restore();
}

function redirect(ctx) {
  // Same endpoint. The bend indicates a nearby point was chosen.
  ctx.beginPath();
  ctx.moveTo(-15, -19);
  ctx.bezierCurveTo(-5, -19, 0, -18, 0, -7);
  line(ctx, '#15332a', 8);
  line(ctx, '#ffe998', 4);
  shape(ctx, [[-9,-10],[0,2],[9,-10]], '#ffd069', '#15332a', 2.5);
  shape(ctx, [[-6.5,-8.5],[0,-.5],[0,-8.5]], '#fff5ba');
}

function cross(ctx) {
  ctx.beginPath();
  ctx.moveTo(-9, -18);
  ctx.lineTo(9, 1);
  ctx.moveTo(9, -18);
  ctx.lineTo(-9, 1);
  line(ctx, '#4e1e19', 11);
  line(ctx, '#fff0bb', 7.2);
  line(ctx, '#d83b2b', 4.4);
}

/**
 * Draw above terrain/decks but below danger warnings and actors.
 * t is elapsed seconds. x,y are world pixels, before any demo-unit scale.
 * result = direct | adjusted | no-route | blocked. Missing result = no hint.
 */
export function paintWalkMarker(ctx, t, params, calm = false) {
  if (!Number.isFinite(t) || t < 0 || t >= durationS || !params) return;
  const { x, y, result } = params;
  const denied = result === 'no-route' || result === 'blocked';
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  if (!denied && result !== 'direct' && result !== 'adjusted') return;

  const enter = calm ? 0 : (1 - Math.min(1, t / 0.19)) ** 3;
  const fade = Math.min(1, (durationS - t) / 0.20);
  const radius = 27 + 9 * enter;
  ctx.save();
  try {
    ctx.translate(x, y);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.globalAlpha *= fade * fade * (3 - 2 * fade);
    rim(ctx, radius, denied);
    if (denied) cross(ctx);
    else if (result === 'adjusted') redirect(ctx);
    else pointer(ctx, 7 * enter);
  } finally {
    ctx.restore();
  }
}
paintWalkMarker.durationS = durationS;
