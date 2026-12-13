// Seconds since cue. x and y are world coordinates at the ground contact.
// Supply sheets.slime as the approved v62 full PNG. No persistent state.
export function paintSlimeSpawn(ctx, t, params, calm = false) {
  if (t < 0 || t >= paintSlimeSpawn.durationS) return;
  const { x, y, sheets, facing = 'left', size = 98.4 } = params;
  const p = t / paintSlimeSpawn.durationS;
  const rise = 1 - (1 - Math.min(1, p / 0.75)) ** 3;
  const bounce = calm ? 0 : Math.sin(Math.PI * p) * (1 - p);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 80, size / 80);
  ctx.globalAlpha *= Math.min(1, p * 6);
  ctx.fillStyle = '#10292f75';
  ctx.beginPath();
  ctx.ellipse(0, 0, 28 * rise, 7 * rise, 0, 0, 2 * Math.PI);
  ctx.fill();
  if (!calm) {
    ctx.save();
    ctx.globalAlpha *= 1 - p;
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#a6e1c7';
    ctx.beginPath();
    ctx.ellipse(0, 0, 14 + 29 * p, 4 + 8 * p, 0, 0, 2 * Math.PI);
    ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const dir = i % 2 ? 1 : -1;
      ctx.fillStyle = i % 3 ? '#94c9ac' : '#f6e5ad';
      ctx.beginPath();
      ctx.ellipse(
        dir * (13 + p * (26 + 2 * i)),
        -6 - (11 + i * 3) * Math.sin(Math.PI * p),
        1.8,
        3,
        dir * 0.65,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.translate(0, -bounce * 13);
  ctx.scale((facing === 'right' ? -1 : 1) * (1 + 0.06 * bounce), 0.15 + 0.85 * rise + 0.09 * bounce);
  ctx.drawImage(sheets.slime, -40, -73, 80, 80);
  ctx.restore();
}
paintSlimeSpawn.durationS = 0.4;

export function paintClick(ctx, t, params, calm = false) {
  if (t < 0 || t >= paintClick.durationS) return;
  const { x, y, radius = 25, color = '#ffe6a2' } = params;
  const p = t / paintClick.durationS;
  const r = radius * (calm ? 1 : 1 + 0.32 * (1 - p) ** 3);
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha *= Math.min(1, (1 - p) * 3);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for (const [width, ink] of [
    [5, '#203e42'],
    [2.5, color],
  ]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = ink;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0.25, Math.PI / 2 - 0.25);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r + 2, -3);
      ctx.lineTo(r - 4, 0);
      ctx.lineTo(r + 2, 3);
      ctx.stroke();
      ctx.rotate(Math.PI / 2);
    }
  }
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
paintClick.durationS = 0.56;
