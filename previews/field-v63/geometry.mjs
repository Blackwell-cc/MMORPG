// All authored geometry is in world pixels. Cubics include control handles.
export const routes = [
  [
    [200, 1040],
    [400, 1080, 440, 710, 760, 665],
    [1100, 576, 1210, 674, 1420, 660],
    [1580, 651, 1520, 944, 1700, 944],
    [1870, 944, 1960, 944, 2020, 944],
    [2200, 944, 2110, 635, 2180, 444],
  ],
  [
    [540, 757],
    [646, 550, 465, 492, 510, 266],
  ],
  [
    [1430, 660],
    [1640, 592, 1470, 378, 1570, 216],
  ],
  [
    [630, 707],
    [822, 746, 698, 1090, 930, 1188],
    [1090, 1250, 1340, 1110, 1480, 1348],
  ],
];
export function samples(route) {
  const points = [route[0]];
  for (const [x1, y1, x2, y2, x3, y3] of route.slice(1)) {
    const [x, y] = points.at(-1);
    for (let i = 1; i <= 120; i++) {
      const t = i / 120,
        u = 1 - t;
      points.push([
        u ** 3 * x + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3,
        u ** 3 * y + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3,
      ]);
    }
  }
  return points;
}
export const paths = routes.map(samples);
export const riverX = (y) =>
  1860 +
  (y < 800
    ? 89 * Math.sin((800 - y) / 155) * Math.min(1, (800 - y) / 144)
    : y > 1088
      ? -116 * Math.sin((y - 1088) / 182) * Math.min(1, (y - 1088) / 124)
      : 0);
export const riverR = (y) => 65 + 6 * Math.sin(y / 56) + 4 * Math.cos(y / 110);
export function collisionDistance(x, y, b) {
  if (b.shape === 'circle') return Math.hypot(x - b.x, y - b.y) - b.radius;
  return Math.hypot(
    Math.max(0, Math.abs(x - b.x) - b.width / 2),
    Math.max(0, Math.abs(y - b.y) - b.height / 2),
  );
}
export const absolute = (item, spec) =>
  spec.collision.map((b) => ({ ...b, x: item.x + (item.flip ? -b.x : b.x), y: item.y + b.y }));
export const signposts = [
  [685, 560],
  [1490, 878],
  [2065, 1060],
];
