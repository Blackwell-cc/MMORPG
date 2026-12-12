// Persistent route overlay. Animation-free for both normal and reduced-motion mode.
// No clock, DOM or movement control. Paths are supplied in world coordinates.
import { sample, distance } from './trail.mjs';
export const durationS = 0;
function seed(ctx, p, a, scale) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(a);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.quadraticCurveTo(6, -1, 0, 6);
  ctx.quadraticCurveTo(-6, -1, 0, -8);
  ctx.closePath();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#553211';
  ctx.stroke();
  ctx.fillStyle = '#ffdf7d';
  ctx.fill();
  ctx.fillStyle = '#fff5bd';
  ctx.beginPath();
  ctx.ellipse(-0.7, -2, 0.95, 3, 0.1, 0, 2 * Math.PI);
  ctx.fill();
  ctx.restore();
}
export function paintGuide(ctx, t, { path, arrow, goal, short }, calm) {
  if (path.length < 2) return;
  const origin = path[0];
  const probe = sample(path, 82) ?? path.at(-1);
  const up = Math.max(0, (origin.y - probe.y) / Math.max(distance(origin, probe), 1));
  const d = short ? 74 + up * 58 : 100 + up * 68;
  const tip = sample(path, d);
  const size = short ? 34 : 42;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.shadowColor = '#35230898';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 2;
  if (tip && distance(tip, goal) > 26) {
    // A short dotted lane makes the immediate turn visible without obscuring the terrain.
    const angle = Math.atan2(tip.y - origin.y, tip.x - origin.x) + Math.PI / 2;
    for (let j = 1; j <= 7; j++) {
      const p = sample(path, d + j * 44);
      if (!p || distance(p, goal) < 44) break;
      const q = sample(path, d + j * 44 + 18) ?? path.at(-1);
      ctx.globalAlpha = 1 - j * 0.115;
      seed(ctx, p, Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2, 1.12 - j * 0.055);
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.translate(tip.x, tip.y);
    ctx.rotate(angle);
    ctx.drawImage(arrow, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
  ctx.restore();
}
export function paintMapGuide(ctx, t, { path, goal, pin, w, h, worldWidth, worldHeight, mini }, calm) {
  if (!path.length) return;
  const x = w / worldWidth,
    y = h / worldHeight;
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const p of path) ctx.lineTo(p.x * x, p.y * y);
  ctx.lineWidth = mini ? 8 : 10;
  ctx.strokeStyle = '#2f200ede';
  ctx.stroke();
  ctx.strokeStyle = '#cb8133';
  ctx.lineWidth = mini ? 5 : 7;
  ctx.stroke();
  ctx.setLineDash(mini ? [5, 7] : [10, 10]);
  ctx.strokeStyle = '#fff1aa';
  ctx.lineWidth = mini ? 3 : 4;
  ctx.stroke();
  if (mini && distance(goal, path[0]) * x > 24) ctx.drawImage(pin, goal.x * x - 20, goal.y * y - 43, 40, 47);
  ctx.restore();
}
