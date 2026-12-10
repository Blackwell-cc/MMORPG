// Adapted from the project V34 canvas components at 603ea44. Review values only.
// Static review. Buff durations and skill cooldowns deliberately use different notation.
function drawHud(
  { c, hero, ink, cream, white, pi, grad, box, oval, txt, num, icon, badge, bar, clip, landscape, mobs },
  review,
) {
  // Anchor each group independently so changing the HUD scale never zooms the map.
  c.save();
  function anchor(x, y) {
    c.restore();
    c.save();
    if (review) {
      c.translate(x, y);
      c.scale(review.scale, review.scale);
      c.translate(-x, -y);
    }
  }
  anchor(24, 24);
  const dark = '#102e32',
    pine = '#1c4544',
    brass = '#e6b865',
    gold = '#ffe1a0',
    mint = '#a0efc6';
  const line = (x, y, X, Y, color, w = 1) => {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.strokeStyle = color;
    c.lineWidth = w;
    c.stroke();
  };
  function shell(x, y, w, h, fill = dark, r = 18) {
    c.save();
    c.shadowColor = '#11241eb0';
    c.shadowBlur = 9;
    c.shadowOffsetY = 4;
    box(x, y, w, h, [r, 7, r, 7], dark, '#172526', 3);
    c.restore();
    box(x + 1, y + 1, w - 2, h - 2, [r, 6, r, 6], grad(y, h, '#ffe5a0', '#a06e36'));
    box(x + 4, y + 4, w - 8, h - 8, [r - 3, 4, r - 3, 4], fill, dark, 1.5);
  }
  function sprig(x, y, side = 1, s = 1) {
    c.save();
    c.translate(x, y);
    c.scale(side * s, s);
    for (const [a, k, color] of [
      [-0.83, 0.8, '#9ece76'],
      [-0.29, 1, '#46aa82'],
      [0.32, 0.68, '#a0d66f'],
    ]) {
      c.save();
      c.rotate(a);
      c.scale(k, k);
      const leaf = new Path2D('M0 0 Q-1 -19 29 -15 Q22 7 0 0');
      c.fillStyle = color;
      c.fill(leaf);
      c.strokeStyle = dark;
      c.lineWidth = 2;
      c.stroke(leaf);
      line(2, -1, 19, -10, '#e7f7a7', 1.5);
      c.restore();
    }
    oval(0, 0, 5, 5, brass, ink, 1.5);
    oval(-1, -1, 2, 2, cream);
    c.restore();
  }
  // Character crest and slim progression panel. No timed effects in this corner.
  shell(28, 27, 346, 170, grad(27, 170, '#275752', '#122e36'), 24);
  oval(76, 78, 56, 56, brass, dark, 3);
  oval(76, 78, 51, 51, '#658c74', dark, 2);
  clip(27, 29, 98, 98, 49, () => c.drawImage(hero, 18, 23, 124, 182));
  sprig(33, 119, 1, 0.86);
  num('Aster', 145, 51, 26, white, 'left');
  num('Lv. 12', 353, 51, 22, gold, 'right');
  txt('Warrior', 145, 79, 15, '#cde6d6', 'left');
  num('Job Lv. 4', 353, 79, 16, '#cde6d6', 'right');
  for (const [i, name, v, p, a, b] of [
    [0, 'HP', '246 / 300', 0.82, '#ff9987', '#d43849'],
    [1, 'MP', '84 / 120', 0.7, '#7edbff', '#2a7ce0'],
  ]) {
    const y = 96 + 24 * i;
    num(name, 153, y + 9, 14, cream);
    bar(172, y, 182, 18, p, a, b);
    num(v, 263, y + 8, 16, white, 'center', 3);
  }
  for (const [i, n, p, a, b] of [
    [0, 'Base EXP', 0.624, '#ffe080', '#e69728'],
    [1, 'Job EXP', 0.38, '#e0b9ff', '#a270e8'],
  ]) {
    const y = 157 + 20 * i;
    num(n, 46, y, 14, cream, 'left');
    bar(121, y - 5, 166, 10, p, a, b);
    num((p * 100).toFixed(1) + '%', 354, y, 15, white, 'right');
  }
  review.wallet();
  anchor(1896, 24);
  // Grow the map inward from its upper right corner. Keep adjacent gaps constant.
  const mapScale = review?.mapScale ?? 1;
  const extraWidth = 260 * (mapScale - 1),
    extraHeight = 202 * (mapScale - 1);
  // A single row of secondary shortcuts leaves the upper field open.
  for (const [i, [id, n, count]] of [
    [10, 'รางวัล', 1],
    [11, 'กิจกรรม'],
    [12, 'อันดับ'],
    [13, 'สมุดล่า'],
    [7, 'ตลาด'],
    [6, 'จดหมาย', 2],
  ].entries()) {
    const x = 1204 - extraWidth + i * 73;
    shell(x - 26, 26, 52, 51, grad(26, 51, '#fff1c6', '#e4c48a'), 16);
    icon(id, x, 51, 37);
    txt(n, x, 94, 15, white, 'center', 4);
    if (count) badge(x + 23, 27, count);
  }
  c.save();
  c.translate(1894, 26);
  c.scale(mapScale, mapScale);
  c.translate(-1894, -26);
  shell(1634, 26, 260, 202, pine, 26);
  txt('ทุ่งใบอ่อน', 1654, 51, 19, cream, 'left');
  num('CH 1', 1873, 50, 17, gold, 'right');
  clip(1642, 72, 244, 148, 12, () => {
    landscape(1642, 72, 244, 148);
    for (const [x, y] of mobs)
      oval(1642 + (x * 244) / 2400, 72 + (y * 148) / 1600, 3.2, 3.2, '#f76651', ink, 1.3);
    const pin = new Path2D('M1774 146 L1755 138 L1759 146 L1755 154Z');
    c.fillStyle = '#ffed69';
    c.fill(pin);
    c.strokeStyle = ink;
    c.lineWidth = 2;
    c.stroke(pin);
  });
  sprig(1639, 218, 1, 0.95);
  for (const [i, n] of ['+', '−'].entries()) {
    oval(1866, 95 + i * 34, 14, 14, cream, dark);
    num(n, 1866, 94 + i * 34, 22, dark);
  }
  c.restore();
  c.translate(0, extraHeight);
  shell(1634, 245, 260, 108, '#fff1d1');
  icon(2, 1660, 272, 28);
  txt('ผู้พิทักษ์ทุ่งใบอ่อน', 1683, 272, 17, dark, 'left');
  num('−', 1872, 271, 21, dark);
  txt('กำจัดสไลม์ใบอ่อน', 1653, 306, 16, ink, 'left', 0, 'Tahoma', 400);
  num('6 / 10', 1875, 306, 18, pine, 'right');
  bar(1653, 327, 221, 10, 0.6, '#a1ed9c', '#30946b');
  anchor(24, 1056);
  // Chat stays quiet and translucent, with a small gold marker on the selected tab.
  box(24, 857, 385, 198, 16, '#10292be8', '#253331', 2);
  for (const [i, n] of ['ทั้งหมด', 'โลก', 'ปาร์ตี้', 'กิลด์', 'ระบบ'].entries())
    txt(n, 68 + i * 74, 880, 15, i ? white : gold);
  line(38, 899, 395, 899, '#73948b');
  line(38, 899, 98, 899, brass, 3);
  for (const [i, [tag, msg, col]] of [
    ['ระบบ', 'เข้าสู่ทุ่งใบอ่อน  •  ช่อง 1', gold],
    ['โลก', 'Mali   มีใครไปล่าสไลม์ด้วยกันไหม', '#8de5ff'],
    ['ได้รับ', 'วุ้นสไลม์ ×1', mint],
    ['ต่อสู้', 'ได้รับ 24 Base EXP และ 12 Job EXP', gold],
  ].entries()) {
    txt('[' + tag + ']', 40, 918 + i * 25, 16, col, 'left');
    txt(msg, 109, 918 + i * 25, 16, white, 'left', 0, 'Tahoma', 400);
  }
  box(35, 1011, 363, 33, 9, '#f4edd8');
  txt('กด Enter เพื่อแชท…', 49, 1027, 15, '#645947', 'left', 0, 'Tahoma', 400);
  anchor(1896, 1056);
  review.menu();
  anchor(960, 1056);
  review.buffs();
  shell(548, 953, 660, 102, grad(953, 102, '#28544e', '#13292e'), 24);
  const slots = [
    [17, 'Q', '#247482'],
    [1, '1', '#755942'],
    [20, '2', '#9c4129'],
    [21, '3', '#187793', 3, 0.53],
    [22, '4', '#3d5683', 8, 0.75],
    [null, '5', '#273638'],
    [15, '6', '#653940'],
    [16, '7', '#294976'],
  ];
  slots.forEach(([id, key, tint, seconds, p], i) => {
    const x = 564 + i * 80,
      y = 970;
    box(x, y, 68, 69, 13, grad(y, 69, tint, '#201e27'), i === 2 ? '#ffe27f' : '#a68e69', i === 2 ? 3 : 1.6);
    if (id !== null) icon(id, x + 35, y + 35, 52);
    else num('+', x + 34, y + 33, 27, '#9ca99b');
    if (seconds) {
      clip(x + 1, y + 1, 66, 67, 12, () => {
        c.fillStyle = '#06151f68';
        c.fillRect(x, y, 68, 69);
        c.beginPath();
        c.moveTo(x + 34, y + 34);
        c.arc(x + 34, y + 34, 54, -pi / 2, -pi / 2 + 2 * pi * p);
        c.fillStyle = '#030812ae';
        c.fill();
      });
      num(String(seconds), x + 34, y + 36, 32, white, 'center', 5);
    }
    box(x - 2, y - 5, 23, 22, 6, cream, ink);
    num(key, x + 9, y + 5, 15, ink);
    if (i > 5) num(i === 6 ? '18' : '12', x + 61, y + 55, 17, white, 'right', 4);
  });
  sprig(554, 1048, 1, 0.87);
  shell(1219, 953, 153, 102, grad(953, 102, '#32875e', '#154739'), 25);
  icon(23, 1248, 991, 36);
  num('AUTO', 1311, 990, 26, '#fff2bf');
  oval(1261, 1024, 4, 4, mint);
  txt('กำลังล่า', 1274, 1024, 16, white, 'left');
  oval(1365, 959, 18, 18, cream, dark);
  icon(8, 1365, 959, 25);
  c.restore();
}

const effects = [
  [22, 'เกราะเหล็ก', 'เพิ่มพลังป้องกัน', '04:18'],
  [17, 'เร่งฝีเท้า', 'เพิ่มความเร็วในการเคลื่อนที่', '01:42'],
  [1, 'พลังโจมตี', 'เพิ่มความเสียหายจากการโจมตี', '00:09'],
];
const menus = [
  [0, 'กระเป๋า', 3],
  [1, 'สกิล', 1],
  [2, 'ภารกิจ'],
  [3, 'แผนที่'],
  [4, 'ปาร์ตี้'],
  [5, 'กิลด์'],
  [14, 'คลัง'],
  [8, 'ตั้งค่า'],
];

export function paintHud(c, hero, icons, field, mobs) {
  const ink = '#36251e',
    cream = '#fff1ce',
    gold = '#edb958',
    green = '#194f45',
    white = '#fffaf0',
    pi = Math.PI;
  c.lineJoin = 'round';
  c.imageSmoothingQuality = 'high';
  function grad(y, h, a, b) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  function box(x, y, w, h, r, fill, edge = '', lw = 2) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = lw;
      c.stroke();
    }
  }
  function oval(x, y, w, h, fill, edge = '', lw = 2) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, pi * 2);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (edge) {
      c.strokeStyle = edge;
      c.lineWidth = lw;
      c.stroke();
    }
  }
  function txt(s, x, y, n = 18, col = ink, align = 'center', stroke = 0, font = 'Tahoma', weight = 700) {
    font = 'Prompt';
    weight = weight === 400 ? 500 : 600;
    c.font = weight + ' ' + n + 'px ' + font + ',Tahoma,sans-serif';
    c.textAlign = align;
    c.textBaseline = 'middle';
    if (stroke) {
      c.lineWidth = stroke;
      c.strokeStyle = '#302128';
      c.strokeText(s, x, y);
    }
    c.fillStyle = col;
    c.fillText(s, x, y);
  }
  const num = (s, x, y, n = 18, col = white, align = 'center', stroke = 0) =>
    txt(s, x, y, n, col, align, stroke, 'Round');
  const xs = [3, 252, 503, 746, 986, 1253],
    ys = [4, 259, 515, 756, 1006, 1253];
  function icon(i, x, y, size) {
    const a = i % 5,
      b = Math.floor(i / 5),
      sx = xs[a],
      sy = ys[b],
      w = xs[a + 1] - sx,
      h = ys[b + 1] - sy;
    c.drawImage(icons, sx, sy, w, h, x - size / 2, y - size / 2, size, size);
  }
  function badge(x, y, s) {
    oval(x, y, 11, 11, '#e44734', ink, 2);
    num(s, x, y - 1, 15);
  }
  function bar(x, y, w, h, p, a, b) {
    box(x, y, w, h, h / 2, '#3a3032', ink, 2);
    const f = (w - 4) * p;
    box(x + 2, y + 2, f, h - 4, h / 2, grad(y, h, a, b));
    box(x + 5, y + 3, Math.max(1, f - 7), Math.max(1, h * 0.18), 4, '#ffffff61');
  }
  function clip(x, y, w, h, r, fn) {
    c.save();
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.clip();
    fn();
    c.restore();
  }
  function wallet() {
    box(29, 205, 158, 37, 12, '#132f32f2', '#6e8274', 1.4);
    icon(9, 50, 223, 24);
    txt('เงิน', 70, 223, 16, '#cde0d6', 'left');
    num('1,248', 171, 223, 20, '#fff5d8', 'right');
  }
  function menu() {
    menus.forEach(([id, n, count], i) => {
      const x = 1896 - 4 * 81 - 3 * 9 + (i % 4) * 90,
        y = 1056 - 2 * 79 - 10 + Math.floor(i / 4) * 89;
      box(x, y + 4, 81, 79, 13, '#102321a8');
      box(x, y, 81, 79, 13, '#153237', '#132426', 2);
      box(x + 3, y + 3, 75, 73, 10, grad(y, 79, '#fff7db', '#ebce94'), '#e8b45c', 1.5);
      icon(id, x + 40.5, y + 28, 42);
      txt(n, x + 40.5, y + 60, 17, ink);
      if (count) badge(x + 74, y + 6, count);
    });
  }
  function buffs() {
    effects.forEach(([id, n, desc, time], i) => {
      const x = 878 - 77 + i * 54,
        y = 894;
      box(x, y, 46, 46, 11, '#132f32', '#152523', 2);
      box(x + 2, y + 2, 42, 42, 9, grad(y, 42, '#427267', '#142c32'), '#f1cc81', 1.8);
      icon(id, x + 23, y + 23, 34);
    });
  }

  const landscape = (...rect) => c.drawImage(field, ...rect);
  drawHud(
    { c, hero, ink, cream, white, pi, grad, box, oval, txt, num, icon, badge, bar, clip, landscape, mobs },
    { scale: 0.85, mapScale: 1.2, wallet, menu, buffs },
  );
}
