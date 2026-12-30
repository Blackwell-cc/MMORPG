import { ribbon, feather, flare, wave, star } from "./cleric-runes.ts";
import { SOLAR_PATH } from "@upclass/shared/data/cleric.ts";
type C = CanvasRenderingContext2D;
type P = { x: number; y: number };
const tau = Math.PI * 2,
  white = "#fffef1",
  gold = "#ffca48";
function glow(c: C, r: number) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, "#fffccbfa");
  g.addColorStop(0.32, "#ffc42da8");
  g.addColorStop(1, "#ff780000");
  c.fillStyle = g;
  c.fillRect(-r, -r, 2 * r, 2 * r);
}
function ring(c: C, r: number, w: number, color: string) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.arc(0, 0, r, 0, tau);
  c.stroke();
}
function diamond(c: C, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x - w, y);
  c.lineTo(x, y - h);
  c.lineTo(x + w, y);
  c.lineTo(x, y + h);
  c.fill();
}
export function arrow(c: C, b: P & { angle: number; d: number; origin: P }, age: number, calm: boolean) {
  c.save();
  c.translate(b.x, b.y);
  c.rotate(b.d > 0 ? Math.atan2(b.y - b.origin.y, b.x - b.origin.x) : b.angle);
  const len = Math.min(255, b.d);
  c.scale(Math.min(1, (len + 14) / 97), 1);
  if (!calm) {
    for (const side of [-1, 1]) {
      ribbon(c, "light", 5.5, (u) => [
        -len * u,
        side * (6 + 17 * Math.sin(Math.PI * u)) * Math.cos(age * 0.013 - u * 7),
      ]);
    }
  }
  const tail = c.createLinearGradient(-len, 0, 10, 0);
  tail.addColorStop(0, "#ffac1000");
  tail.addColorStop(0.64, "#ffac10c9");
  tail.addColorStop(1, "#fff9bd");
  c.fillStyle = tail;
  c.beginPath();
  c.moveTo(-len, -5);
  c.lineTo(-20, -18);
  c.lineTo(14, 0);
  c.lineTo(-20, 18);
  c.lineTo(-len, 5);
  c.fill();
  c.save();
  c.scale(1.85, 1);
  glow(c, 44);
  c.restore();
  for (const side of [-1, 1]) {
    c.strokeStyle = white;
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(-len, side * 4);
    c.quadraticCurveTo(-len * 0.44, side * (calm ? 9 : 12 + 6 * Math.sin(age * 0.03)), -12, 0);
    c.stroke();
    c.beginPath();
    c.moveTo(17, 0);
    c.lineTo(-38, side * 27);
    c.lineTo(-21, side * 6);
    c.lineTo(-67, 0);
    c.fillStyle = side === 1 ? "#ffb21a" : white;
    c.fill();
    c.strokeStyle = gold;
    c.stroke();
  }
  for (const side of [-1, 1]) {
    c.save();
    c.scale(-1, side);
    for (let i = 0; i < 3; i++) feather(c, 24 + i * 9, side + 5, 46 - 7 * i, 10, 0.36 - i * 0.15, "light");
    c.restore();
  }
  flare(c, -9, 0, 14, "light");
  diamond(c, -38, 0, 60, 7, white);
  diamond(c, -12, 0, 6, 32, "#fffbd6");
  if (!calm)
    for (let i = 0; i < 21; i++) {
      const t = (i * 0.618 + age / 400) % 1;
      diamond(
        c,
        -len * t,
        Math.sin(i * 12.73 + age * 0.006) * (10 + 26 * t),
        1 + 6 * (1 - t),
        1.7,
        i % 3 ? gold : white,
      );
    }
  c.restore();
}
export function flash(c: C, p: P, age: number, calm: boolean) {
  if (age > 410) return;
  const t = age / 410,
    k = 1 - (1 - t) ** 3;
  c.save();
  c.translate(p.x, p.y);
  c.globalAlpha *= (1 - t) * (calm ? 0.55 : 1);
  glow(c, calm ? 31 : 68);
  if (!calm) {
    wave(c, "light", 54 * k, t, 5);
    for (let i = 0; i < 6; i++) {
      c.rotate(tau / 6);
      star(c, 41 * k, 22 * k, 4, "#fff6b4");
    }
  }
  c.rotate(0.23);
  for (let i = 0; i < 8; i++) {
    c.rotate(tau / 8);
    diamond(c, 0, 0, 6 * (1 - t), (i % 2 ? 28 : 55) * (0.65 + k * 0.35), i % 2 ? gold : white);
    if (!calm) diamond(c, 0, 55 * k, 3, 10 * (1 - t), white);
  }
  c.restore();
}
export function stamp(c: C, p: P & { cy: number }, left: number, calm: boolean) {
  c.save();
  c.translate(p.x + 25, p.cy - 44 + (calm ? 0 : Math.sin(left * 0.005) * 2));
  c.globalAlpha *= Math.min(1, left / 350);
  c.beginPath();
  c.arc(0, 0, 12, 0, tau);
  c.fillStyle = "#633012";
  c.fill();
  ring(c, 11, 1.8, gold);
  c.strokeStyle = white;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(0, 0, 13, -Math.PI / 2, (tau * left) / SOLAR_PATH.markMs - Math.PI / 2);
  c.stroke();
  c.rotate(Math.PI * 0.25);
  diamond(c, 0, 0, 8, 8, gold);
  c.rotate(-Math.PI * 0.25);
  diamond(c, 0, 0, 3, 10, white);
  diamond(c, 0, 0, 10, 3, white);
  c.restore();
}

// White core / gold penumbra. On detonation the eight-pointed seal expands,
// splits into separate pieces and falls away after the column has narrowed.
export function verdict(c: C, p: P, age: number, combo: boolean, calm: boolean) {
  if (age < 0 || age > 960) return;
  c.save();
  c.translate(p.x, p.y);
  const t = Math.min(1, age / 610),
    hot = Math.min(1, age / 65) * Math.pow(1 - t * t, 2);
  const a = calm ? 0.56 : 1;
  if (hot > 0) {
    c.save();
    c.globalAlpha *= a * hot;
    const w = (combo ? 42 : 30) * (0.45 + 0.55 * hot);
    const shaft = c.createLinearGradient(-w, 0, w, 0);
    for (const [u, color] of [
      [0, "#ff840000"],
      [0.19, "#ffaf2459"],
      [0.32, "#ffd143d9"],
      [0.41, "#fff78b"],
      [0.47, "#fff"],
      [0.53, "#fff"],
      [0.59, "#fff78b"],
      [0.68, "#ffd143d9"],
      [0.81, "#ffaf2459"],
      [1, "#ff840000"],
    ] as const)
      shaft.addColorStop(u, color);
    c.fillStyle = shaft;
    c.fillRect(-w, -2500, w * 2, 2505);
    for (const side of [-1, 1]) {
      diamond(c, side * w * 0.65, -270, 1.5, 281, white);
      diamond(c, side * w * 0.89, -110, 1, 125, gold);
      if (!calm)
        for (let i = 0; i < 6; i++) {
          const k = (i * 0.317 + age / 400) % 1;
          diamond(
            c,
            side * w * (0.8 + 0.45 * Math.sin(i * 3.6)),
            -540 * (1 - k),
            1.8,
            12 + 25 * k,
            i % 2 ? gold : white,
          );
        }
    }
    if (!calm)
      for (const side of [-1, 1]) {
        c.save();
        c.scale(side, 1);
        ribbon(c, "light", 5, (u) => [Math.sin(age * 0.012 + 12 * u) * (w + 9), -u * 245]);
        c.restore();
      }
    glow(c, combo ? 108 : 72);
    diamond(c, 0, 0, combo ? 86 : 58, 4, white);
    diamond(c, 0, 0, 7, 67, white);
    c.restore();
  }
  const progress = Math.min(1, age / 630),
    rad = 1 - (1 - progress) ** 3;
  c.save();
  c.translate(0, 24);
  c.scale(1, 0.39);
  c.globalAlpha *= a * (1 - progress);
  const reach = (combo ? 86 : 58) * rad;
  ring(c, reach, 7, "#e68c21ad");
  ring(c, reach, 2.5, white);
  for (let i = 0; i < 12; i++) {
    c.rotate(tau / 12);
    diamond(c, 0, reach, 3, 13, gold);
  }
  c.restore();
  if (!calm)
    for (let i = 0; i < 15; i++) {
      const k = Math.min(1, age / (470 + (i % 5) * 80)),
        theta = i * 2.4;
      c.save();
      c.globalAlpha *= 1 - k;
      c.translate(Math.sin(theta) * (combo ? 97 : 58) * k, -(64 + (i % 4) * 24) * k * (2 - k) + k * k * 81);
      c.rotate(theta * 0.15);
      diamond(c, 0, 0, 2, 8, i % 3 ? white : gold);
      c.restore();
    }
  if (combo) {
    const k = Math.min(1, Math.max(0, (age - 108) / 690)),
      ease = 1 - (1 - k) ** 4;
    c.save();
    c.translate(0, -36);
    c.rotate(0.14 + ease * 0.38);
    c.globalAlpha *= a * (1 - k * k);
    if (!k) {
      ring(c, 20, 4, gold);
      ring(c, 20, 1.6, white);
    }
    for (let i = 0; i < 8; i++) {
      c.rotate(tau / 8);
      c.save();
      c.translate(0, -14 - (i % 2 ? 52 : 36) * ease);
      c.rotate(k * (i % 2 ? 2 : -2));
      c.beginPath();
      c.arc(0, 15, 15, -1.89, -1.25);
      c.strokeStyle = "#b6530e";
      c.lineWidth = 5;
      c.stroke();
      c.strokeStyle = "#ffe468";
      c.lineWidth = 3;
      c.stroke();
      diamond(c, 0, -6, 5, 16, "#ff9326");
      diamond(c, 0, -6, 3, 12, white);
      c.restore();
    }
    c.restore();
    if (age > 110 && age < 460) flash(c, { x: 0, y: -32 }, age - 110, calm);
  }
  c.restore();
}

export function descending(c: C, p: P, t: number, calm: boolean) {
  c.save();
  c.translate(p.x, p.y - 26);
  c.globalAlpha *= Math.min(1, t * 4) * (calm ? 0.4 : 0.85);
  c.save();
  c.translate(0, 24);
  c.scale(1, 0.37);
  c.rotate(t * 0.8);
  ring(c, 43 - 12 * t, 2, gold);
  for (let i = 0; i < 8; i++) {
    c.rotate(tau / 8);
    diamond(c, 0, 43 - 12 * t, 2, 9, white);
  }
  c.restore();
  if (!calm) {
    const h = -Math.pow(1 - t, 1.55) * 640;
    c.translate(0, h);
    const tail = c.createLinearGradient(0, -540, 0, 0);
    tail.addColorStop(0, "#ffba2000");
    tail.addColorStop(0.65, "#ffbf3488");
    tail.addColorStop(1, "#fff9cb");
    c.fillStyle = tail;
    c.fillRect(-11, -540, 22, 540);
    diamond(c, 0, -148, 4, 160, white);
    diamond(c, 0, 0, 26, 3, gold);
    glow(c, 36);
    diamond(c, 0, -4, 5, 23, white);
  }
  c.restore();
}
