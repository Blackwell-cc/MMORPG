// Use monotonic seconds supplied by the caller. Keep a stable phase per placement.
// A frame is returned for optional dirty-region invalidation.
export function npcPhase(x, y) {
  let n = Math.imul(Math.round(x), 73856093) ^ Math.imul(Math.round(y), 19349663);
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
export function frameAt(t, s, phase = 0) {
  const ms = s.durationS * 1000;
  let local = (((t * 1000 + phase * ms) % ms) + ms) % ms;
  for (let i = 0; i < s.frames; i++) {
    if (local < s.frameMs[i]) return i;
    local -= s.frameMs[i];
  }
  return 0;
}
export function paintNpc(
  ctx,
  t,
  { image, sprite: s, x = 0, y = 0, flip = false, phase = 0, scale = 1, index },
  calm = false,
) {
  const frame = calm ? 0 : (index ?? frameAt(t, s, phase));
  const [w, h] = s.cell,
    k = (scale * s.worldHeight) / h;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.drawImage(
    image,
    (frame % s.columns) * w,
    Math.floor(frame / s.columns) * h,
    w,
    h,
    -s.anchor[0] * k,
    -s.anchor[1] * k,
    w * k,
    h * k,
  );
  ctx.restore();
  return frame;
}
