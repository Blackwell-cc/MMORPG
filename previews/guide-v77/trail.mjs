// A preview-only layer of directions on top of the published village and meadow.
// The route never changes the avatar, never clicks a target and never crosses a gate.
export const step = 16,
  width = 7680 / step,
  height = 4320 / step;
export const offsets = [1, 1 + width, width, width - 1, -1, -1 - width, -width, 1 - width];
export const cell = (x, y) => Math.floor(x / step) + Math.floor(y / step) * width;
export const centre = (i) => ({ x: ((i % width) + 0.5) * step, y: (Math.floor(i / width) + 0.5) * step });
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function connect(field, point, safe) {
  const key = cell(point.x, point.y);
  if (field[key]) return key;
  // Walkers can stand closer to an obstacle than the inset used for the route.
  // Rejoin only where a straight unobstructed section connects to the lane.
  for (let r = 1; r <= 5; r++) {
    const choices = [];
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const at = key + y * width + x;
        if (!field[at] || Math.max(Math.abs(x), Math.abs(y)) !== r) continue;
        choices.push([at, distance(point, centre(at))]);
      }
    for (const [at, d] of choices.sort((a, b) => a[1] - b[1])) {
      const p = centre(at),
        n = Math.ceil(d / 3);
      let clear = true;
      for (let k = 1; k <= n; k++) {
        if (!safe(point.x + ((p.x - point.x) * k) / n, point.y + ((p.y - point.y) * k) / n)) {
          clear = false;
          break;
        }
      }
      if (clear) return at;
    }
  }
  return -1;
}
function clear(field, a, b) {
  const n = Math.ceil(distance(a, b) / (step / 3));
  for (let j = 1; j < n; j++)
    if (!field[cell(a.x + ((b.x - a.x) * j) / n, a.y + ((b.y - a.y) * j) / n)]) return false;
  return true;
}
export function trace(field, start) {
  if (start < 0 || !field[start]) return [];
  const route = [];
  let k = start;
  while (k >= 0 && field[k] && route.length < field.length) {
    route.push(centre(k));
    if (field[k] === 9) break;
    k += offsets[field[k] - 1];
  }
  if (field[k] !== 9) throw Error('Invalid guide data');
  // Reduce stair-stepping. Retain corners around blocked tiles and bends in the roads.
  const path = [route[0]];
  for (let i = 0; i < route.length - 1; ) {
    let j = Math.min(i + 19, route.length - 1);
    while (j > i + 1 && !clear(field, route[i], route[j])) j--;
    path.push(route[j]);
    i = j;
  }
  return path;
}
export function sample(path, d) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1],
      b = path[i],
      length = distance(a, b);
    if (length >= d && length > 0)
      return { x: a.x + ((b.x - a.x) * d) / length, y: a.y + ((b.y - a.y) * d) / length };
    d -= length;
  }
  return null;
}
