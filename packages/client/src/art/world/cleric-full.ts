import type { LightFx, LightPoint as P } from "@upclass/shared/data/cleric.ts";
import { byId, keyOf } from "@upclass/shared/data/cleric-plan.ts";
import {
  type C,
  type Tone,
  tau,
  out,
  clamp,
  palette,
  glow,
  star,
  flare,
  feather,
  seal,
  dust,
  ribbon,
  wave,
  path,
  ring,
  line,
} from "./cleric-runes.ts";
import { flash, verdict } from "./cleric-solar.ts";

export function duration(e: LightFx) {
  if (e.kind === "cast") return e.ms + 490;
  if (e.kind === "aid" && e.seconds) return e.seconds * 1000;
  if (e.kind === "pulse" && e.id === "cleric.temple") return 6000;
  if (e.kind === "pulse" && e.index < 0) return 5000;
  return e.kind === "aid" ? 1230 : 1100;
}
function wings(c: C, tone: Tone, k: number, spread: number) {
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side * k, k);
    c.translate(10, 0);
    for (let i = 0; i < 6; i++)
      feather(c, 3, -2 + i * 2, (81 - i * 7) * spread, 19 - i * 0.88, -0.39 + i * 0.162, tone);
    for (let i = 0; i < 4; i++) feather(c, 0, 1 + i * 2, (49 - i * 6) * spread, 12, -0.29 + i * 0.19, tone);
    c.restore();
  }
}
function droplet(c: C, x: number, y: number, r: number, tone: Tone) {
  const [dark, mid, light, hot] = palette[tone];
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.beginPath();
  c.moveTo(0, -1.8);
  c.bezierCurveTo(-0.2, -1, -1.1, -0.6, -1, 0);
  c.bezierCurveTo(-0.9, 1.36, 0.9, 1.36, 1, 0);
  c.bezierCurveTo(1.1, -0.6, 0.2, -1, 0, -1.8);
  const g = c.createLinearGradient(0, -1.5, 0.4, 1);
  g.addColorStop(0, light);
  g.addColorStop(0.55, dark);
  g.addColorStop(1, mid);
  c.fillStyle = g;
  c.fill();
  line(c, hot, 0.12);
  star(c, -0.36, -0.36, 0.26, hot);
  c.restore();
}
function stone(c: C, x: number, y: number, w: number, h: number, angle: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  const ridge = c.createLinearGradient(0, 0, 0, -h);
  ridge.addColorStop(0, "#6f2512");
  ridge.addColorStop(0.42, "#bc531b");
  ridge.addColorStop(0.78, "#ffae35");
  ridge.addColorStop(1, "#fff3ac");
  c.beginPath();
  c.moveTo(-w * 0.84, 0);
  c.lineTo(-w, -h * 0.69);
  c.lineTo(0.24 * w, -h);
  c.lineTo(w, -h * 0.58);
  c.lineTo(0.62 * w, 0);
  c.closePath();
  c.fillStyle = ridge;
  c.fill();
  line(c, "#70301e", 2.3);
  path(c, "#5b1c19aa", 0, 0, 0.24 * w, -h, w, -h * 0.58, 0.62 * w, 0);
  path(c, "#ffa437", 0.24 * w, -h, w, -h * 0.58, 0.06 * w, -h * 0.48);
  path(c, "#fff7c8", 0.24 * w, -h, 0.06 * w, -h * 0.48, -w, -h * 0.69);
  path(c, "#ffe175", -0.8 * w, 0, -w, -h * 0.69, -0.65 * w, -h * 0.59);
  c.beginPath();
  c.moveTo(-w * 0.8, 0);
  c.lineTo(-w, -h * 0.69);
  c.lineTo(0.24 * w, -h);
  c.lineTo(w, -h * 0.58);
  line(c, "#fff7d3", 1.8);
  c.restore();
}
function shatter(c: C, t: number, r: number, tone: Tone, low: boolean) {
  if (low) return;
  const [, mid, light, hot] = palette[tone],
    v = out(t);
  for (let i = 0; i < 18; i++) {
    const a = i * 2.4,
      dist = r * (0.42 + (0.58 * ((i * 7) % 13)) / 13) * v;
    const x = Math.cos(a) * dist,
      y = Math.sin(a) * dist * 0.75 - 45 * Math.sin(Math.PI * t);
    c.save();
    c.translate(x, y);
    c.rotate(a + t * 3);
    c.scale(1 - t, 1 - t);
    if (tone === "earth" && !(i % 3)) stone(c, 0, 0, 5, 13, a);
    else if (tone === "water" && i % 2) droplet(c, 0, 0, 4, tone);
    else {
      path(c, i % 3 ? light : mid, -12, 0, 0, -2, 6, 0, 0, 2);
      star(c, 0, 0, 3, hot);
    }
    c.restore();
  }
}
function solar(c: C, t: number, r: number, index: number, low: boolean, front: boolean) {
  const last = index === 2,
    u = clamp(t / (last ? 0.96 : 0.61)),
    v = out(u);
  c.globalAlpha *= 1 - u * u;
  if (front) {
    shatter(c, u, r * 0.78, "light", low);
    return;
  }
  glow(c, 0, 0, r, "#ff9b0a", r * 0.6);
  wave(c, "light", r * (low ? 0.75 : 0.18 + 0.86 * v), u, 12 - 7 * u, 7);
  if (last) seal(c, "light", r * 0.66, v, true);
  const beam = last ? 67 : 42,
    size = (last ? 54 : 38) * (low ? 0.84 : 1);
  c.save();
  c.globalAlpha *= 0.68;
  const shaft = c.createLinearGradient(-beam, 0, beam, 0);
  for (const [a, s] of [
    [0, "#ff710000"],
    [0.23, "#ff94185e"],
    [0.42, "#fff6acf2"],
    [0.5, "#ffffff"],
    [0.58, "#fff6acf2"],
    [0.77, "#ff94185e"],
    [1, "#ff710000"],
  ] as const)
    shaft.addColorStop(a, s);
  c.fillStyle = shaft;
  c.fillRect(-beam, -1000, beam * 2, 1000);
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    ribbon(c, "light", 6, (q) => [(0.25 + 0.66 * q) * beam + Math.sin(q * 13 + u * 3) * 21, -q * 350]);
    for (let j = 0; j < 10; j++) {
      const y = (j * 0.618 + t * 1.6) % 1;
      star(c, beam + 16 + Math.sin(j * 537) * 35, -y * 320, Math.sin(y * 3.14) * 5, "#fff8ca", 3);
    }
    c.restore();
  }
  c.restore();
  c.translate(0, -96 - (low ? 0 : 94 * (1 - out(t * 4))));
  if (last) wings(c, "light", 1.22, 1.54);
  glow(c, 0, 0, size * 2.6, "#ff7e08");
  glow(c, 0, 0, size * 1.8, "#ffec67");
  c.rotate(low ? 0 : v * 0.84);
  for (let i = 0; i < 12; i++) {
    c.rotate(tau / 12);
    const l = size * (i % 3 === 0 ? 2.28 : 1.52);
    path(c, "#ff9813", size * 0.8, -7, l, 0, size * 0.8, 7);
    path(c, "#ffffbd", size * 0.8, -3, l * 0.96, 0, size * 0.8, 3);
  }
  ring(c, size, 7, "#ffae12");
  ring(c, size + 5, 2, "#ffffcb");
  ring(c, size * 0.8, 2, "#ffffff");
  flare(c, 0, 0, size * 0.72, "light");
  star(c, 0, 0, size * 0.42, "#ffffff", 1.8);
}
function flood(c: C, t: number, r: number, front: boolean, low: boolean) {
  const v = out(t);
  if (!front) {
    wave(c, "water", r * (0.16 + 0.84 * (low ? 0.8 : v)), t, 14 - 8 * t, 5);
    return;
  }
  if (low) return;
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5 + t * 0.55,
      dist = r * (0.28 + 0.72 * v);
    c.save();
    c.translate(Math.cos(a) * dist, Math.sin(a) * dist * 0.5);
    c.scale(Math.cos(a) > 0 ? 1 : -1, 1);
    c.globalAlpha *= Math.sin(Math.PI * t) ** 0.6;
    ribbon(c, "water", 10, (u) => [-58 + u * 83 - 32 * u ** 5, -(25 + 38 * v) * Math.sin(1.94 * u)], 18);
    for (let j = 0; j < 7; j++)
      star(c, -20 + 11 * j, -62 * v + Math.sin(j * 8 + t * 5) * 19, 2 + (j % 3), "#e2ffff");
    c.restore();
  }
}
// Open nave with pointed arches. Towers stay in the rear half of the world
// layer so they can never hide the player or monster silhouettes.
function sanctuary(c: C, age: number, r: number, low: boolean, front: boolean) {
  const open = low ? 1 : out(age / 490),
    phase = low ? 0.23 : age / 1000;
  if (!front) {
    c.save();
    c.globalAlpha *= 0.73;
    seal(c, "earth", r * 0.84 * open, phase * 0.15, true);
    c.scale(open, open);
    for (let j = -1; j <= 1; j++) {
      c.save();
      c.translate(j * r * 0.48, -r * (j ? 0.22 : 0.36));
      const h = j ? 106 : 146,
        w = r * 0.22;
      const g = c.createLinearGradient(0, -h, 0, 15);
      g.addColorStop(0, "#fffab2aa");
      g.addColorStop(0.26, "#ffc9536a");
      g.addColorStop(1, "#ff771300");
      c.beginPath();
      c.moveTo(-w, 9);
      c.lineTo(-w, -h * 0.46);
      c.quadraticCurveTo(-w, -h * 0.79, 0, -h);
      c.quadraticCurveTo(w, -h * 0.79, w, -h * 0.46);
      c.lineTo(w, 9);
      c.fillStyle = g;
      c.fill();
      line(c, "#a95518", 6);
      line(c, "#ffe481", 3.5);
      line(c, "#fffceb", 1.2);
      c.translate(0, -h * 0.55);
      for (let i = 0; i < 8; i++) {
        c.rotate(tau / 8);
        ring(c, 23, 1.2, "#ffe776");
        path(c, "#ffdf7888", 0, 1, -5, -10, 0, -22, 5, -10);
      }
      star(c, 0, 0, 14, "#fffee3");
      flare(c, 0, -h * 0.45, 12, "earth");
      for (const side of [-1, 1]) stone(c, side * w, h * 0.55, 7, h * 0.64, 0);
      c.restore();
    }
    c.restore();
  }
  dust(c, "earth", phase * 0.53, r * 0.87, 123, 34, front);
}
function shield(c: C, t: number, phase: number, front: boolean, low: boolean) {
  const r = 65 * (low ? 1 : 0.42 + 0.58 * out(t * 5));
  c.translate(0, -56);
  if (!front) {
    const g = c.createRadialGradient(0, 0, r * 0.45, 0, 0, r);
    g.addColorStop(0, "#ffbc1700");
    g.addColorStop(0.8, "#ffb71b4d");
    g.addColorStop(1, "#ffe590da");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, r, 0, tau);
    c.fill();
    ring(c, r, 1.8, "#fffacd");
  }
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3 + phase * 1.6;
    const x = (u: number) => a - 1.55 * u;
    if (Math.sin(a) >= 0 !== front) continue;
    ribbon(c, "earth", 3, (u) => [Math.cos(x(u)) * r * 1.05, Math.sin(x(u)) * r * 0.39 + u * 4 + 19], 16);
    const y = Math.sin(a) * r * 0.39 + 19;
    stone(c, Math.cos(a) * r * 1.05, y + 11, 6, 19, 0.2 * Math.cos(a));
  }
  if (front) {
    c.save();
    c.translate(0, 42);
    c.scale(0.72, 0.72);
    c.beginPath();
    c.moveTo(0, -18);
    c.quadraticCurveTo(9, -9, 22, -10);
    c.quadraticCurveTo(22, 12, 0, 26);
    c.quadraticCurveTo(-22, 12, -22, -10);
    c.quadraticCurveTo(-9, -9, 0, -18);
    c.fillStyle = "#73371bd1";
    c.fill();
    line(c, "#ff9709", 6);
    line(c, "#fff8bf", 2);
    star(c, 0, 3, 12, "#ffed92");
    c.restore();
  }
}
function label(c: C, text: string, x: number, y: number, color: string) {
  c.font = "bold 16px Prompt,sans-serif";
  c.textAlign = "center";
  c.strokeStyle = "#152539";
  c.lineWidth = 4;
  c.strokeText(text, x, y);
  c.fillStyle = color;
  c.fillText(text, x, y);
}
// Healing has its own silhouette. The outline keeps the cross legible on grass and snow.
function cross(c: C, x: number, y: number, r: number) {
  c.save();
  c.translate(x, y);
  glow(c, 0, 0, r * 2.35, "#24ffd2");
  glow(c, 0, 0, r * 1.45, "#3ceeff");
  c.scale(r / 10, r / 10);
  c.lineJoin = "round";
  path(c, "#efffff", -3, -10, 3, -10, 3, -3, 10, -3, 10, 3, 3, 3, 3, 10, -3, 10, -3, 3, -10, 3, -10, -3, -3, -3);
  line(c, "#07526e", 2.7);
  line(c, "#65ffdc", 1.6);
  c.restore();
}
function healing(c: C, age: number, low: boolean, front: boolean) {
  const t = clamp(age / 1180);
  if (!front) {
    c.save();
    c.globalAlpha *= 0.74 * Math.sin(Math.PI * t) ** 0.55;
    glow(c, 0, -47, 74, "#0bbf9c", 110);
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      ribbon(c, "water", 4, (u) => [35 + Math.sin(u * 5 + t * 3) * 14, 6 - 117 * u], 19);
      c.restore();
    }
    c.restore();
    return;
  }
  const drops = low ? 3 : 8;
  for (let i = 0; i < drops; i++) {
    const u = clamp((age - (i % 4) * 92) / (795 + 42 * (i % 4)));
    if (u <= 0 || u >= 1) continue;
    const dir = i % 2 ? 1 : -1;
    const x = dir * (38 + ((i * 29) % 31) + (low ? 0 : Math.sin(u * 5 + i) * 7));
    const y = (low ? -44 : -7 - 111 * u) + 5 * Math.cos(i * 3);
    c.save();
    c.globalAlpha *= Math.sin(u * Math.PI) ** 0.52;
    cross(c, x, y, (i % 3 === 0 ? 12 : 7) * (0.65 + 0.35 * Math.sin(Math.PI * u)));
    if (!low) star(c, x - dir * 10, y + 13, 3, "#f0ffff");
    c.restore();
  }
}
// Keep the departure point at the actual hit, follow the recipient as they move.
function siphon(c: C, e: Extract<LightFx, { kind: "drain" }>, dest: P, age: number, low: boolean) {
  const many = e.sources.length > 3;
  const t = age - 138;
  for (let i = 0; i < e.sources.length; i++) {
    const source = e.sources[i]!,
      dx = source.x - dest.x,
      dy = source.y - dest.y + 46;
    const delay = i * 28;
    const u = clamp((t - delay) / (many ? 566 : 604));
    if (u <= 0 || u >= 1) continue;
    const side = i % 2 === 0 ? 1 : -1;
    const distance = Math.hypot(dx, dy);
    const bend = distance < 115 ? 65 + 13 * (i % 3) : Math.min(96, 34 + distance * 0.13);
    const trail = (v: number): [number, number] => {
      const wave = Math.sin(Math.PI * v);
      return [
        dx * (1 - v) + wave * side * (distance < 115 ? bend : bend * 0.6),
        dy * (1 - v) - 46 - wave * (bend * 0.67 + (i % 3) * 9) + Math.sin(v * 6.28) * side * 10,
      ];
    };
    c.save();
    c.globalAlpha *= Math.min(1, 8 * u, 6 * (1 - u)) * (low ? 0.58 : 1);
    const head = low ? 0.82 : u * u * (3 - 2 * u),
      tail = Math.max(0, head - 0.56);
    ribbon(c, "water", many ? 4.6 : 6.2, (v) => trail(tail + v * (head - tail)), 22);
    c.beginPath();
    for (let j = 0; j < 21; j++) {
      const [x, y] = trail(tail + ((head - tail) * j) / 20);
      c.lineTo(x, y);
    }
    line(c, "#53ffc9b7", 3.6);
    line(c, "#efffff", 1.45);
    const [x, y] = trail(head);
    glow(c, x, y, 26, "#0affb2");
    star(c, x, y, 9, "#f4ffed");
    if (!low)
      for (let j = 1; j <= 5; j++) {
        const [px, py] = trail(Math.max(0, head - 0.066 * j));
        star(c, px + 4 * Math.sin(j * 8), py - 5 * Math.cos(i + j), 4 - j * 0.42, j % 2 ? "#95ffce" : "#ffffff");
      }
    c.restore();
  }
  const arrive = clamp((age - 606) / 387);
  if (arrive > 0 && arrive < 1) {
    c.save();
    c.globalAlpha *= Math.sin(Math.PI * arrive);
    glow(c, 0, -42, 46, "#40ffe3");
    cross(c, 30, -44 - arrive * 34, 9);
    c.restore();
  }
}
export function slowBadge(c: C, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.lineCap = "round";
  c.lineJoin = "round";
  c.beginPath();
  c.arc(0, 0, 13, 0, tau);
  c.fillStyle = "#281811";
  c.fill();
  line(c, "#381931", 4);
  line(c, "#ffc96c", 1.65);
  // Boot profile, speed lines and a descending arrow.
  path(c, "#fff5c5", -7, -7, -1, -7, -1, 0, 3, 3, 3, 6, -9, 6, -9, 2, -7, 0);
  c.beginPath();
  c.moveTo(-8, 3.6);
  c.lineTo(2, 3.6);
  line(c, "#8b4717", 1.3);
  c.beginPath();
  c.moveTo(6, -7);
  c.lineTo(6, 2);
  c.moveTo(3, -1);
  c.lineTo(6, 2);
  c.lineTo(9, -1);
  line(c, "#ff825a", 2.5);
  c.restore();
}
export function clericArt(
  c: C,
  e: LightFx,
  age: number,
  low: boolean,
  actor: P | undefined,
  target: P | undefined,
  front: boolean,
  faith: boolean,
  spring: boolean,
) {
  const key = keyOf(e.id),
    tone = byId[key].element;
  const t = clamp(age / 1000),
    phase = low ? 0.25 : age / 780,
    span = duration(e);
  if (e.kind === "faith" || e.kind === "ray" || e.kind === "end" || e.kind === "slow") return;
  const p = e.kind === "cast" ? actor : e.kind === "aid" || e.kind === "drain" ? (target ?? e.point) : e.point;
  if (!p) return;
  c.save();
  c.translate(p.x, p.y);
  c.lineJoin = "round";
  c.lineCap = "round";
  c.globalAlpha *= (low ? 0.65 : 1) * clamp((span - age) / Math.min(390, span * 0.43));
  if (e.kind === "cast") {
    const big = key === "temple" || key === "sun" || key === "tide";
    const pos = clamp(age / Math.max(260, e.ms)),
      pulse = Math.sin(pos * Math.PI);
    const scale = low ? 1 : 0.42 + 0.58 * out(age / 185) + 0.085 * pulse;
    const r = (big ? 114 : 88) * scale;
    c.globalAlpha *= clamp(age / 80) * clamp((span - age) / 440);
    if (!front) seal(c, tone, r, phase * 1.02, faith);
    if (!low) dust(c, tone, phase, r, 102, big ? 30 : 21, front);
    if (!front && age < e.ms + 210) {
      c.globalAlpha *= 0.7;
      for (const side of [-1, 1]) {
        const a = side > 0 ? 0 : Math.PI;
        ribbon(
          c,
          tone,
          3.4,
          (u) => [
            Math.cos(a + u * 1.56 + phase * 1.7) * r * (1 - 0.45 * u),
            Math.sin(a + u * 1.56 + phase * 1.7) * r * 0.35 - u * 58,
          ],
          16,
        );
      }
    }
  } else if (e.kind === "drain") {
    if (front) siphon(c, e, p, age, low);
  } else if (e.kind === "pulse") {
    if (key === "sun") solar(c, t, e.size, e.index, low, front);
    if (key === "temple") sanctuary(c, age, e.size, low, front);
    if (key === "tide") {
      if (e.index < 0) {
        if (!front) {
          c.save();
          c.globalAlpha *= 0.64;
          seal(c, "water", e.size * 0.78 * (low ? 1 : out(age / 500)), phase * 0.28, true);
          c.restore();
        }
        dust(c, "water", phase * 0.66, e.size * 0.85, 92, 40, front);
      } else flood(c, t, e.size, front, low);
    }
    if (key === "heart" && !front) {
      seal(c, "earth", 78, phase);
      wave(c, "earth", e.size * out(t), t, 9);
    }
    if (key === "rupture" && !front) {
      c.globalAlpha *= 1 - t;
      for (let i = 0; i < 9; i++) {
        c.save();
        c.scale(1, 0.65);
        c.rotate((i * tau) / 9);
        c.scale(out(t * 4), 1);
        c.beginPath();
        c.moveTo(0, 0);
        for (let k = 1; k < 10; k++) {
          const x = (e.size * (0.55 + 0.11 * (i % 4)) * k) / 9,
            y = Math.sin(k * 9.25 + i * 13) * 9 + Math.sin(k * 1.69 + i * 5) * 7;
          c.lineTo(x, y);
          if (k === 4 || k === 7) {
            const a = k === 4 ? 1 : -1;
            c.lineTo(x - 4, y + a * 12);
            c.lineTo(x + 17, y + a * 23);
            c.moveTo(x, y);
          }
        }
        line(c, "#48201999", 9);
        line(c, "#ef6b0777", 6);
        line(c, "#ffad22", 3);
        line(c, "#ffffb2", 1.15);
        c.restore();
      }
    }
  } else if (e.kind === "strike") {
    if (key === "sun" && front) {
      if (e.combo) verdict(c, { x: 0, y: 0 }, age, true, low);
      else flash(c, { x: 0, y: 0 }, age, low);
    }
    if (tone === "earth") {
      if (front) {
        shatter(c, t, 84, tone, low);
        glow(c, 0, 0, 32 * (1 - t), "#fff5ab");
      } else {
        c.translate(0, 32);
        glow(c, 0, 0, 89, "#ff9c0b", 33);
        const k = (low ? 1 : out(t * 6)) * (1 - clamp((t - 0.52) * 2.1));
        for (const j of [-2, 2, -1, 1, 0]) stone(c, j * 14, 0, 15 * k, (100 - 19 * Math.abs(j)) * k, j * 0.44);
      }
    }
    if (tone === "water" && age < 420) {
      const q = age / 420;
      c.globalAlpha *= (1 - q * q) * (key === "stream" ? 0.92 : 0.72);
      if (!front) {
        c.translate(0, 23);
        wave(c, tone, 14 + 48 * out(q), q, 4.4, 3);
      } else {
        glow(c, 0, 0, 47, "#27e5ff");
        if (!low) {
          for (const side of [-1, 1]) {
            c.save();
            c.scale(side, 1);
            ribbon(
              c,
              tone,
              4.5,
              (u) => [5 + Math.sin(2.7 * u) * 29 * out(q * 2), 13 - u * (24 + 28 * out(q * 2))],
              16,
            );
            for (let j = 0; j < 4; j++)
              droplet(c, 14 + j * 8, -9 - (28 + 13 * Math.sin(7 * j)) * Math.sin(Math.PI * q), 3.5, tone);
            c.restore();
          }
        }
      }
    }
  } else if (e.kind === "aid") {
    if (key === "shield" && e.seconds) shield(c, t, phase, front, low);
    if (key === "heart" && front) {
      c.translate(0, -52);
      shatter(c, t, 138, tone, low);
    }
    if (age < 1190 && key !== "heart") {
      c.globalAlpha *= clamp((1180 - age) / 350);
      const water = tone === "water";
      if (!front && key !== "shield" && (key !== "tide" || (target && actor && target !== actor))) {
        c.globalAlpha *= 0.8;
        seal(c, tone, 63 * (0.7 + 0.3 * out(t * 4)), -phase);
      }
      if (water && spring && (e.value || e.bonus)) {
        for (let i = 0; i < (e.bonus ? 7 : 4); i++) {
          const a = (tau * i) / (e.bonus ? 7 : 4) + phase * 1.3;
          if (Math.sin(a) >= 0 === front)
            droplet(c, Math.cos(a) * 52, Math.sin(a) * 18 - 78 * t, 4 + 2 * Math.sin(t * Math.PI), tone);
        }
      }
      if (key === "blessing") healing(c, age, low, front);
      if (!front && (key === "mercy" || key === "seal")) {
        c.save();
        c.translate(0, -50 - 12 * out(t));
        wings(c, tone, low ? 1 : out(t * 4), 1.02);
        glow(c, 0, 0, 62, palette[tone][1]);
        c.restore();
      }
      if (front) {
        const x = 79,
          y = -54 - 30 * out(t);
        if (e.value)
          label(c, (key === "shield" ? "โล่ +" : "+") + e.value, x, y, key === "shield" ? "#ffdc73" : "#86ffce");
        if (e.bonus && e.bonus !== "ตราลงทัณฑ์") label(c, e.bonus, 111, -96 - 14 * t, "#fff1bb");
        else if (key === "blessing" && !e.value) label(c, "HP เต็ม", x, y, "#95ffe7");
      }
    }
  }
  c.restore();
}
