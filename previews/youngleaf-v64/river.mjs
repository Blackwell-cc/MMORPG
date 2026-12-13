// Extend the v63 hand-authored stream treatment over one continuous surface, then split at exact rows.
import { createCanvas } from '@napi-rs/canvas';
import { random, stream as riverX, radius as riverR, crossings, H } from './world.mjs';
const rand = random(873);
const oval = (c, x, y, w, h, color, a = 0) => {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, a, 0, Math.PI * 2);
  c.fill();
};
const stone = (c, x, y, w, h, col) => {
  c.beginPath();
  for (let i = 0; i < 7; i++) {
    const k = 1 + rand() * 0.28,
      a = (i * Math.PI * 2) / 7;
    c.lineTo(x + Math.cos(a) * w * k, y + Math.sin(a) * h * k);
  }
  c.closePath();
  c.fillStyle = col;
  c.fill();
};

export function renderRiver(register, place) {
  const brook = createCanvas(2560, H * 2),
    water = brook.getContext('2d');
  water.scale(2, 2);
  water.translate(-3900, 0);
  const banks = [];
  for (let y = 0; y <= H; y++) banks.push([riverX(y), riverR(y) + Math.sin(y / 8) * 2.5 + rand() * 2]);
  for (const [offset, fill] of [
    [18, '#253e41aa'],
    [13, '#44554a'],
    [9, '#5f6460'],
    [4, '#283e46'],
    [0, '#29575c'],
    [-6, '#397978'],
    [-11, '#36757a'],
    [-21, '#306877'],
  ]) {
    water.beginPath();
    for (let y = 0; y <= H; y++) water.lineTo(banks[y][0] - banks[y][1] - offset, y);
    for (let y = H; y >= 0; y--) water.lineTo(banks[y][0] + banks[y][1] + offset, y);
    water.closePath();
    water.fillStyle = fill;
    water.fill();
  }
  for (let i = 0; i < 12400; i++) {
    const y = rand() * H,
      s = rand() < 0.5 ? -1 : 1,
      dx = riverR(y),
      x = riverX(y);
    if (i % 3 === 0) {
      const w = 1 + rand() ** 2 * 8;
      stone(
        water,
        x + s * (dx + rand() * 19),
        y,
        w,
        w * 0.59,
        ['#63786b', '#465d57', '#3d5b50', '#233f44', '#657467'][i % 5],
      );
    } else {
      const edge = i % 4 === 0;
      oval(
        water,
        x + s * (edge ? dx - 6 : rand() * (dx - 10)),
        y,
        1 + rand() ** 2 * 9,
        rand() * 1.6 + 0.3,
        edge ? '#9acbb8a6' : i % 2 ? '#9bcbb82e' : '#1e435a38',
        -0.3 * rand(),
      );
    }
  }
  // Soft reflected canopy patches, shallow pebble bars and little leaf fans on the bank.
  water.save();
  water.globalCompositeOperation = 'source-atop';
  for (let j = 0; j < 320; j++) {
    const y = rand() * H,
      x = riverX(y) + rand() * 100 - 50;
    const g = water.createRadialGradient(x, y, 0, x, y, 24 + rand() * 58);
    g.addColorStop(0, j % 3 ? '#16395554' : '#90b69a47');
    g.addColorStop(1, '#34667600');
    water.fillStyle = g;
    water.fillRect(x - 85, y - 85, 170, 170);
  }
  water.restore();
  for (let j = 0; j < 350; j++) {
    const y = rand() * H,
      dir = j % 2 ? 1 : -1,
      x = riverX(y) + dir * (riverR(y) + 12 + rand() * 7);
    for (let b = 0; b < 10; b++) {
      const u = x + rand() * 20 - 10,
        v = y + rand() * 16 - 8;
      const tilt = rand() * 2.5 - 1.25;
      oval(water, u, v + 1, 5.4, 2.6, '#173f43aa', tilt);
      oval(water, u, v, 5, 2.2, ['#2d5652', '#3d695c', '#417161', '#668570'][b % 4], tilt);
    }
    if (j % 3 === 0) {
      const a = x - dir * (25 + rand() * 16),
        b = y + 4,
        r = 4 + rand() * 8;
      oval(water, a, b + 2, r + 4, r * 0.62 + 2, '#9ec5ba86');
      stone(water, a, b, r, r * 0.65, '#25434a');
      stone(water, a, b - 2, r * 0.9, r * 0.5, '#577072');
      oval(water, a - 2, b - 4, r * 0.56, 1.5, '#9fa98d77', -0.21);
    }
  }

  for (let part = 0; part < 3; part++) {
    const cut = createCanvas(2560, 2880),
      y0 = part * 1440;
    cut.getContext('2d').drawImage(brook, 0, y0 * 2, 2560, 2880, 0, 0, 2560, 2880);
    const collision = [];
    for (let y = y0; y < y0 + 1440; y += 16) {
      if (crossings.some(([, Y]) => y >= Y - 80 && y < Y + 80)) continue;
      const a = riverX(y),
        b = riverX(y + 16);
      collision.push({
        shape: 'rect',
        x: Math.round((a + b) / 2 - 4540),
        y: y + 8 - y0 - 1440,
        width: Math.ceil(2 * riverR(y + 8) + Math.abs(b - a) + 6),
        height: 16,
      });
    }
    register('stream-' + part, cut, [1280, 2880], 1440, collision, 'water');
    place('stream-' + part, 4540, y0 + 1440);
  }
  for (const [x, y] of crossings) place('bridge', x, y + 95);
}
