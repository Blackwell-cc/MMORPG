// Persistent route overlay. Animation-free for both normal and reduced-motion mode.
// No clock, DOM or movement control. Paths are supplied in world coordinates.
import { sample, distance } from './trail.mjs';
import { zoom } from './view.mjs';
export const durationS = 0;
// A single pointer, even through a bend. Leave the ground beyond it unobstructed.
export function paintGuide(ctx, t, { path, arrow, goal, short }, calm) {
  if (path.length < 2) return;
  const origin = path[0];
  const probe = sample(path, 82) ?? path.at(-1);
  const up = Math.max(0, (origin.y - probe.y) / Math.max(distance(origin, probe), 1));
  const reach = short ? 74 + up * 58 : 100 + up * 68;
  const tip = sample(path, Math.min(reach, distance(origin, goal) - 28));
  if (!tip) return;
  const size = (short ? 30 : 36) / zoom;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.shadowColor = '#35230898';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 2;
  ctx.translate(tip.x, tip.y);
  ctx.rotate(Math.atan2(tip.y - origin.y, tip.x - origin.x) + Math.PI / 2);
  ctx.drawImage(arrow, -size / 2, -size / 2, size, size);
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
  ctx.strokeStyle = '#fff1aa';
  ctx.lineWidth = mini ? 3 : 4;
  ctx.stroke();
  if (mini && distance(goal, path[0]) * x > 24) ctx.drawImage(pin, goal.x * x - 20, goal.y * y - 43, 40, 47);
  ctx.restore();
}
