// Shared drawing primitives for Cleric I. Local coordinates are world pixels.
export type C = CanvasRenderingContext2D;
export const tau = 2 * Math.PI,
  clamp = (x: number) => Math.max(0, Math.min(1, x)),
  out = (t: number) => 1 - (1 - clamp(t)) ** 3;
export const palette = {
  dark: ["#410d68", "#962bff", "#ff3e88", "#fff3fc"],
  light: ["#ed6b11", "#ffc027", "#fff69c", "#ffffed"],
  water: ["#075df7", "#14dfff", "#73ffdf", "#f0ffff"],
  earth: ["#bd4212", "#ff8a24", "#ffcf65", "#fff5c7"],
  shared: ["#8049d9", "#ed9fff", "#ffdb75", "#fffde2"],
} as const;
export type Tone = keyof typeof palette;
export function path(c: C, fill: string, ...xy: number[]) {
  c.beginPath();
  for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i]!, xy[i + 1]!);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
export function line(c: C, color: string, w: number) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
export function ring(c: C, r: number, w: number, color: string, start = 0, end = tau) {
  c.beginPath();
  c.arc(0, 0, r, start, end);
  line(c, color, w);
}
export function star(c: C, x: number, y: number, r: number, col: string, ratio = 1.45) {
  if (r <= 0) return;
  c.beginPath();
  c.moveTo(x - r, y);
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const) {
    c.quadraticCurveTo(
      x + sx * r * 0.09,
      y + sy * r * 0.1,
      sx === sy ? x : x + sx * r,
      sx === sy ? y + sy * r * ratio : y,
    );
  }
  c.fillStyle = col;
  c.fill();
}
// Soft light is cached with transparent falloff so no rectangle is visible at the edges.
const stamps = new Map<string, HTMLCanvasElement>();
function cached(key: string, px: number, paint: (ctx: C) => void) {
  const saved = stamps.get(key);
  if (saved) return saved;
  const tile = document.createElement("canvas");
  tile.width = tile.height = px;
  const ctx = tile.getContext("2d")!;
  ctx.translate(px * 0.5, px * 0.5);
  paint(ctx);
  stamps.set(key, tile);
  return tile;
}
export function glow(c: C, x: number, y: number, w: number, col: string, h = w) {
  if (w <= 0 || h <= 0) return;
  const g = cached(col, 128, (b) => {
    const grad = b.createRadialGradient(0, 0, 0, 0, 0, 64);
    grad.addColorStop(0, col + "ff");
    grad.addColorStop(0.18, col + "bf");
    grad.addColorStop(0.46, col + "56");
    grad.addColorStop(0.8, col + "0c");
    grad.addColorStop(1, col + "00");
    b.fillStyle = grad;
    b.fillRect(-64, -64, 128, 128);
  });
  c.drawImage(g, x - w, y - h, w * 2, h * 2);
}
export function flare(c: C, x: number, y: number, r: number, tone: Tone) {
  const [, mid, , hot] = palette[tone];
  glow(c, x, y, r * 2.2, mid);
  glow(c, x, y, 3 * r, hot, r * 0.17);
  star(c, x, y, r, hot);
}
export function feather(c: C, x: number, y: number, len: number, w: number, a: number, tone: Tone) {
  const [dark, mid, light, hot] = palette[tone];
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.scale(len, w);
  c.beginPath();
  c.moveTo(0, 0);
  c.bezierCurveTo(0.19, -0.82, 0.71, -0.33, 1, -1);
  c.bezierCurveTo(0.76, 0.35, 0.23, 0.6, 0, 0);
  const g = c.createLinearGradient(0, 0, 1, 0);
  g.addColorStop(0, dark + "5a");
  g.addColorStop(0.45, mid);
  g.addColorStop(0.78, light);
  g.addColorStop(1, hot);
  c.fillStyle = g;
  c.fill();
  c.beginPath();
  c.moveTo(0.03, 0.01);
  c.quadraticCurveTo(0.61, -0.05, 1, -1);
  c.quadraticCurveTo(0.6, 0.27, 0.03, 0.01);
  c.fillStyle = hot;
  c.fill();
  c.restore();
}
// A compact magic circle uses an outer engraved rim, an independently
// counter-rotating rosette and the small inner faith seal.
function plate(tone: Tone, outer: boolean) {
  return cached(tone + outer, 640, (b) => {
    const [dark, mid, light, hot] = palette[tone];
    b.scale(2.5, 2.5);
    b.lineJoin = "round";
    b.lineCap = "round";
    if (outer) {
      const g = b.createRadialGradient(0, 0, 0, 0, 0, 127);
      for (const [i, s] of [
        [0, dark + "00"],
        [0.48, dark + "4a"],
        [0.68, dark + "a6"],
        [0.755, mid + "8a"],
        [0.84, dark + "38"],
        [1, dark + "00"],
      ] as const)
        g.addColorStop(i, s);
      b.fillStyle = g;
      b.fillRect(-128, -128, 256, 256);
      for (const [r, w, col] of [
        [96, 9, dark + "b0"],
        [96, 4, mid],
        [96, 1.75, hot],
        [89, 1.3, light],
        [70, 3, dark],
        [70, 1.7, hot],
      ] as const)
        ring(b, r, w, col);
      for (let i = 0; i < 36; i++) {
        b.rotate(tau / 36);
        if (i % 3 === 0) {
          path(b, dark, 0, -114, 8, -94, 0, -74, -8, -94);
          path(b, light, 0, -113, 5, -94, 0, -79, -5, -94);
          path(b, mid, 0, -106, 3, -94, 0, -88, -3, -94);
          star(b, 0, -95, 4, hot);
        } else {
          b.beginPath();
          b.moveTo(-4, -76);
          b.lineTo(0, -85);
          b.lineTo(4, -76);
          b.moveTo(-3, -81);
          b.lineTo(4, -81);
          line(b, light, 1.5);
        }
        ring(b, 101, 1.7, light, 0.012, 0.142);
      }
    } else {
      const n = tone === "earth" ? 6 : tone === "light" ? 8 : 10;
      b.shadowColor = mid;
      b.shadowBlur = 6;
      for (let i = 0; i < n; i++) {
        b.rotate(tau / n);
        b.beginPath();
        b.moveTo(0, -21);
        if (tone === "water") {
          b.bezierCurveTo(-4, -43, 29, -39, 4, -69);
          b.bezierCurveTo(6, -48, -31, -47, 0, -21);
        } else if (tone === "earth") {
          b.lineTo(-21, -49);
          b.lineTo(0, -68);
          b.lineTo(21, -49);
          b.closePath();
        } else {
          b.quadraticCurveTo(11, -35, 0, -71);
          b.quadraticCurveTo(-11, -35, 0, -21);
        }
        b.fillStyle = mid + "38";
        b.fill();
        line(b, light, 1.8);
        if (tone !== "water") path(b, hot, 0, -64, 3, -48, 0, -39, -3, -48);
        else star(b, 0, -48, 3, hot);
      }
      ring(b, 26, 1.9, light);
      ring(b, 30, 1, mid);
      star(b, 0, 0, 21, hot, 1);
    }
  });
}
export function seal(c: C, tone: Tone, r: number, phase: number, faith = false) {
  const [, mid, light, hot] = palette[tone];
  c.save();
  c.scale(r / 100, r / 213);
  c.rotate(phase);
  c.drawImage(plate(tone, true), -128, -128, 256, 256);
  c.rotate(-phase * 1.72);
  c.drawImage(plate(tone, false), -128, -128, 256, 256);
  if (faith) {
    c.rotate(phase * 0.3);
    for (let i = 0; i < 4; i++) {
      c.rotate(tau / 4);
      ring(c, 109, 2, mid, 0.12, 1.45);
      ring(c, 112, 1, light, 0.27, 1.24);
      star(c, 109, 0, 6, hot);
    }
  }
  c.restore();
}
// A continuous, tapered stroke with a hot filament. Used for orbit trails,
// flowing water and the soft, broken fronts of damaging waves.
export function ribbon(c: C, tone: Tone, width: number, fn: (u: number) => [number, number], n = 30) {
  const [dark, mid, light, hot] = palette[tone];
  const pts = [];
  for (let i = 0; i <= n; i++) pts.push(fn(i / n));
  const strip = [];
  for (let i = 0; i <= n; i++) {
    const [x, y] = pts[i]!,
      a = pts[Math.max(i - 1, 0)]!,
      b = pts[Math.min(i + 1, n)]!;
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      w = (width * Math.sin((i / n) * Math.PI) ** 0.76) / (Math.hypot(dx, dy) || 1);
    strip.push({ x, y, nx: -dy * w, ny: dx * w });
  }
  for (const [w, offset, color] of [
    [1.36, 0, dark + "60"],
    [1, 0, mid + "ae"],
    [0.52, -0.24, light + "ee"],
    [0.19, -0.43, hot],
  ] as const) {
    c.beginPath();
    for (const p of strip) c.lineTo(p.x + (offset + w) * p.nx, p.y + (offset + w) * p.ny);
    for (let i = n; i >= 0; i--) {
      const p = strip[i]!;
      c.lineTo(p.x + (offset - w) * p.nx, p.y + (offset - w) * p.ny);
    }
    c.fillStyle = color;
    c.fill();
  }
}
export function wave(c: C, tone: Tone, r: number, t: number, width: number, n = 4) {
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n + t * 0.86;
    ribbon(
      c,
      tone,
      width,
      (u) => {
        const a1 = a + (u * 5.75) / n,
          b = r * (1 + 0.047 * Math.sin(5 * a1 + t * 2));
        return [b * Math.cos(a1), 0.55 * b * Math.sin(a1)];
      },
      19,
    );
  }
}
export function dust(c: C, tone: Tone, t: number, r: number, h: number, count: number, front: boolean) {
  const [, mid, light, hot] = palette[tone];
  for (let i = 0; i < count; i++) {
    const a = i * 2.4 + t * 0.56,
      u = (t + i * 0.618) % 1;
    if (Math.sin(a) >= 0 !== front) continue;
    const x = Math.cos(a) * r * (0.68 + 0.32 * Math.sin(i * 7)),
      y = Math.sin(a) * r * 0.46 - u * h;
    const k = Math.sin(Math.PI * u);
    if (i % 4 === 1) glow(c, x, y, 11 * k, mid);
    star(c, x, y, (2.8 + 2 * Math.sin(i * 8)) * k, i % 3 ? hot : light, 1.5 + (i % 3));
  }
}
