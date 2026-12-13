import { createCanvas, Path2D, ImageData } from '@napi-rs/canvas';
import sharp from 'sharp';
import { old, cast, centres } from './source.mjs';
import { rig, eyes } from './rig.mjs';
const lids = await sharp('sources/blink.png')
  .resize(1536, 768, { fit: 'fill' })
  .ensureAlpha()
  .raw()
  .toBuffer();
export const pad = 10,
  top = 20,
  frames = 24,
  columns = 6;
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(x));
const smooth = (x, a, b, c, d) => ease((x - a) / (b - a)) * ease((d - x) / (d - c));
const make = (w, h) => createCanvas(w, h).getContext('2d');
function layer(data, w, h) {
  const c = make(w, h);
  c.putImageData(new ImageData(Uint8ClampedArray.from(data), w, h), 0, 0);
  return c.canvas;
}
function blink(src, i, w) {
  const buf = Buffer.from(src),
    gx = (i % 4) * 384,
    gy = (i >> 2) * 384;
  for (const [x0, y0, x1, y1] of eyes[i]) {
    for (let y = y0; y < y1; y += 2)
      for (let x = x0; x < x1; x += 2) {
        const k =
          (Math.floor((x - gx) / 2) +
            centres[i][0] -
            96 +
            w * (Math.floor((y - gy) / 2) + centres[i][1] - 96)) *
          4;
        const p = 4 * (1536 * y + x);
        const a = ease(Math.min(x - x0, y - y0, x1 - x, y1 - y) / 6);
        for (let j = 0; j < 3; j++)
          buf[k + j] = Math.round(
            src[k + j] * (1 - a) +
              a * 0.25 * (lids[p + j] + lids[p + j + 4] + lids[p + j + 6144] + lids[p + j + 6148]),
          );
      }
  }
  return buf;
}
// Rigid cutouts. Extend the hidden material below an articulation so the neck,
// elbow and belt stay covered at the extremes. No resizing of a pose or character.
function distantEdge(mask, src, w, k) {
  return [k - 24, k + 24, k + 20 * w, k - 20 * w].some((n) => src[n + 3] < 200);
}
function split(src, path, w, h, bleed, exclude = '') {
  const c = make(w, h);
  c.fillStyle = '#fff';
  c.fill(new Path2D(path));
  if (exclude) {
    c.globalCompositeOperation = 'destination-out';
    c.fill(new Path2D(exclude));
  }
  const mask = c.getImageData(0, 0, w, h).data;
  const front = Buffer.alloc(src.length),
    back = Buffer.from(src);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = 4 * (x + w * y);
      if (mask[k + 3] < 128) continue;
      src.copy(front, k, k, k + 4);
      back[k + 3] = 0;
      // Sample inside the occluded seam, never outside the old silhouette.
      if (src[k + 3] < 130 || distantEdge(mask, src, w, k) || x < w * 0.32 || x > w * 0.68) continue;
      if ([k - 12, k + 12, k + 16 * w].some((n) => src[n + 3] < 140)) continue;
      for (let d = 1; d <= bleed; d++) {
        if (y + d >= h) break;
        const m = k + w * d * 4;
        if (mask[m + 3] >= 128) continue;
        if (src[m + 3] > 160 && src[m + 7] > 170 && src[m - 1] > 170) {
          const n = src[m + w * 4 + 3] > 190 ? m + w * 4 : m;
          for (let j = 0; j < 3; j++) back[k + j] = Math.round(src[n + j] * 0.94);
          back[k + 3] = src[m + 3];
        }
        break;
      }
    }
  return { front, back };
}
function draw(c, img, [x, y], dx, dy, a) {
  c.save();
  c.translate(x + dx, y + dy);
  c.rotate((a * Math.PI) / 180);
  c.drawImage(img, -x, -y);
  c.restore();
}
function accent(c, rgba, x, y, r, a) {
  if (a <= 0) return;
  c.save();
  c.globalAlpha = a;
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba);
  g.addColorStop(1, rgba.slice(0, 7) + '00');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.restore();
}
function glint(c, x, y, strength) {
  if (strength <= 0) return;
  c.save();
  c.globalAlpha = strength;
  c.translate(x, y);
  c.fillStyle = '#fff6c7';
  c.beginPath();
  const size = 9 * strength;
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4,
      r = j % 2 ? size * 0.25 : size;
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
  c.fill();
  c.restore();
}
function effect(c, r, k, up, lift, swing) {
  const p = smooth(k, 5, 9, 10, 14);
  if (r.fx === 'lantern' || r.fx === 'potion') {
    c.save();
    c.translate(r.joint[0] + r.offset[0] * up, r.joint[1] + r.offset[1] * up);
    c.rotate((swing * Math.PI) / 180);
    c.translate(-r.joint[0], -r.joint[1]);
    if (r.fx === 'lantern') {
      accent(c, '#ffba34', 41, 332, 49, smooth(k, 0, 6, 17, 24) * (0.42 + 0.14 * Math.sin(k * 1.43)));
      glint(c, 43, 326, p);
    } else {
      accent(c, '#fc7437', 42, 228, 23, up * 0.42);
      for (const [x, shift] of [
        [33, 0],
        [46, 5],
        [53, 9],
      ]) {
        const t = ((k + shift) % 12) / 12;
        c.save();
        c.globalAlpha = up * Math.sin(Math.PI * t);
        c.fillStyle = '#ffe6af';
        c.beginPath();
        c.arc(x + Math.sin(k) * 1.5, 238 - t * 22, 2.45, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
    }
    c.restore();
  } else if (r.fx === 'ruby') {
    accent(c, '#ffb538', 260, 105, 34, 0.58 * up);
    glint(c, 257, 100, up);
  } else if (r.fx === 'seal') glint(c, 176, 210 - lift, p * 0.9);
  else if (r.fx === 'steel') glint(c, 138, 87 - lift, smooth(k, 4, 6, 6, 10) * 0.83);
  else if (r.fx === 'buckle') glint(c, 134, 228 - lift, p * 0.88);
  else if (r.fx === 'goggles') glint(c, 159, 45 - lift, p);
  else if (r.fx === 'clasp') glint(c, 168, 215 - lift, p * 0.55);
}
export async function poses(i) {
  const s = cast[i],
    r = rig[i],
    [w, h] = s.cell;
  const src = await sharp(old + s.file)
    .ensureAlpha()
    .raw()
    .toBuffer();
  const alternate = blink(src, i, w);
  const head = split(src, r.head, w, h, 14);
  const shut = split(alternate, r.head, w, h, 14);
  const arm = r.part ? split(head.back, r.part, w, h, 8) : { back: head.back };
  const seam = r.seam + ' V0 H' + (i === 3 ? 75 : 0) + ' Z';
  const fixed =
    i === 3
      ? 'M0 0H78V500H0Z M205 185H320V500H205Z'
      : i === 4
        ? 'M230 0H315V500H230Z'
        : i === 7
          ? 'M233 0H330V500H233Z'
          : '';
  const body = split(arm.back, seam, w, h, 6, fixed);
  const lower = layer(body.back, w, h),
    chest = layer(body.front, w, h);
  const look = [head.front, shut.front].map((b) => layer(b, w, h));
  const hand = arm.front && layer(arm.front, w, h);
  const W = w + pad * 2,
    H = h + top;
  const neutral = Buffer.alloc(W * H * 4);
  function pin(buf, start) {
    for (let y = start; y < h; y++) src.copy(buf, 4 * (pad + (y + top) * W), y * w * 4, (y + 1) * w * 4);
  }
  pin(neutral, 0);
  // Holds use long exposures. The nod has stronger, more closely spaced keys.
  const timing = [
    315, 245, 218, 183, 162, 134, 112, 97, 88, 95, 105, 123, 132, 148, 180, 211, 234, 234, 220, 190, 171, 175,
    226, 253,
  ];
  const frameMs = timing.map((t) => Math.round((t * 1000 * r.beat) / timing.reduce((a, b) => a + b, 0)));
  const blinkAt = [9, 11, 10, 14, 7, 10, 7, 12][i];
  if (i !== 4) {
    frameMs[0] += frameMs[blinkAt] - 114;
    frameMs[blinkAt] = 114;
  }
  function frame(k) {
    if (k === 0) return neutral;
    const rest = i === 4 ? k >= 5 && k <= 16 : k === blinkAt;
    const up = smooth(k, 3, 9, 10, 17);
    const breath = smooth(k, 0, 5, 6, 13) + 0.78 * smooth(k, 13, 18, 19, 24);
    const tilt = smooth(k, 3, 5, 5, 8);
    const weight = up - 0.19 * tilt - 0.125 * smooth(k, 14, 17, 17, 20);
    const lift = r.lift * breath * 0.78;
    const lean = r.turn * (0.72 * weight + 0.25 * breath);
    const shift = Math.sin((lean * Math.PI) / 180) * 110;
    const nod = (r.degree > 0 ? 1 : -1) * weight * 2.3;
    const flick = smooth(k, 4, 10, 11, 19);
    const swing = r.swing * (r.fx === 'lantern' ? 0.85 * flick - 0.58 * smooth(k, 11, 16, 17, 23) : up);
    const c = make(W, H);
    c.save();
    c.translate(pad, top);
    backing(c, i, lift);
    under(c, i, lift);
    c.drawImage(lower, 0, 0);
    draw(c, chest, [w * 0.55, 270], 0, -lift, lean);
    draw(
      c,
      look[rest ? 1 : 0],
      r.pivot,
      shift + weight * (i === 2 ? -2 : 2),
      -lift + nod,
      lean + r.degree * weight - 1.1 * breath,
    );
    if (hand) draw(c, hand, r.joint, r.offset[0] * up, r.offset[1] * up - lift * 0.62, swing + lean);
    effect(c, r, k, up, lift, swing);
    c.restore();
    const data = Buffer.from(c.getImageData(0, 0, W, H).data);
    mend(data, src, w, h, W);
    pin(data, 394);
    return data;
  }
  return { frame, frameMs, blinkAt, W, H };
}
// Underpainting along interior seams follows the same material as the adjoining cutouts.
function backing(c, i, lift) {
  const bounds = [
    [104, 267, 124, 37],
    [97, 262, 131, 31],
    [75, 249, 107, 37],
    [109, 240, 84, 48],
    [97, 232, 100, 33],
    [90, 233, 115, 40],
    [84, 227, 141, 50],
    [124, 236, 92, 48],
  ][i];
  c.fillStyle = ['#41251c', '#482415', '#422033', '#453022', '#8a4d2f', '#573422', '#452518', '#42321b'][i];
  c.fillRect(...bounds);
}
function under(c, i, lift) {
  const [x, y, rx, ry, col] = [
    [148, 183, 40, 14, '#281912'],
    [161, 174, 48, 20, '#43332b'],
    [148, 182, 48, 17, '#542e59'],
    [148, 168, 42, 18, '#493420'],
    [144, 159, 43, 18, '#583121'],
    [152, 152, 36, 22, '#3f221b'],
    [149, 153, 42, 20, '#2a2224'],
    [174, 166, 49, 16, '#30221a'],
  ][i];
  c.fillStyle = col;
  c.beginPath();
  c.ellipse(x, y - lift, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  if (i === 2) {
    c.fillStyle = '#6b4c77';
    c.beginPath();
    c.ellipse(205, 176 - lift, 13, 16, 0, 0, Math.PI * 2);
    c.fill();
  }
}
// Fill tiny internal pinholes where two independently drawn seams abut. No new silhouette.
function mend(data, src, w, h, W) {
  for (let y = 128; y < 357; y++)
    for (let x = 4; x < w - 5; x++) {
      const a = (y * w + x) * 4,
        b = ((y + top) * W + x + pad) * 4;
      if (src[a + 3] < 190 || data[b + 3] > 200) continue;
      if (src[a - 1] < 120 || src[a + 7] < 120) continue;
      let above = false,
        below = false;
      for (let j = 1; j <= 13; j++) {
        if (data[b - 4 * W * j + 3] > 200) above = true;
        if (data[b + 4 * W * j + 3] > 200) below = true;
      }
      if (above && below) {
        for (let j = 0; j < 3; j++) data[b + j] = Math.round(src[a + j] * 0.8);
        data[b + 3] = src[a + 3];
      }
    }
}
