import * as Phaser from 'phaser';
import { FIRST_MAP } from '../../packages/shared/src/constants.ts';
import { paintHud } from './hud.js';
import { progress, warning, trail } from './effects.mjs';

const $ = (id) => document.getElementById(id);
const W = 1920,
  H = 1080,
  X = 1200,
  Y = 800;
const mobs = [
  [1344, 798],
  [695, 904],
  [870, 612],
  [1015, 963],
  [1496, 535],
  [1585, 890],
  [1397, 1065],
  [798, 978],
  [1676, 719],
  [1088, 503],
  [1675, 954],
];
/** @type {import('../../packages/shared/src/protocol.ts').ActionEvent} */
const slam = {
  actionId: 'demo-1',
  actorId: 'leaf',
  actorKind: 'monster',
  moveId: 'slime.slam',
  startedAt: 400,
  resolvesAt: 2000,
  area: { shape: 'circle', x: 1344, y: 798, radius: 156 },
};
// Visual timing only. No hit, damage, reward or collision is inferred.
const sweep = { startedAt: 1230, resolvesAt: 1560 };
const sample = { idle: 0, warn: 1720, strike: 1380 };
let now = sample.strike,
  playing = false;
const source = (s, key) => s.textures.get(key).getSourceImage();
function texture(s, key, w, h, paint) {
  const t = s.textures.createCanvas(key, w, h);
  const c = t.getContext();
  c.imageSmoothingQuality = 'high';
  paint?.(c);
  t.refresh();
  return t;
}
function field(s) {
  const { width, height } = FIRST_MAP;
  texture(s, 'ground', width, height, (c) => {
    c.filter = 'saturate(65%) brightness(95%)';
    c.drawImage(source(s, 'meadow'), 0, 0, width, height);
    c.filter = 'none';
    const shade = c.createRadialGradient(X, Y, 260, X, Y, 1400);
    shade.addColorStop(0, '#fff0a000');
    shade.addColorStop(1, '#11352f52');
    c.fillStyle = shade;
    c.fillRect(0, 0, width, height);
  });
  s.add.image(0, 0, 'ground').setOrigin(0);
  texture(s, 'tuft', 32, 32, (c) => {
    c.translate(16, 24);
    c.fillStyle = '#56752b70';
    c.fill(new Path2D('M-5 1 Q-7 -6 -11 -8 Q-4 -7 -2 -3 Q-2 -11 2 -14 L2 -3 Q5 -8 10 -8 Q6 -4 5 1Z'));
  });
  texture(s, 'flower', 32, 32, (c) => {
    c.drawImage(source(s, 'tuft'), 0, 0);
    for (let i = 0; i <= 5; i++) {
      c.fillStyle = i === 5 ? '#e59723' : '#fffbe4';
      c.beginPath();
      c.arc(
        16 + (i === 5 ? 0 : 4 * Math.cos(i * 1.257)),
        15 + (i === 5 ? 0 : 4 * Math.sin(i * 1.257)),
        3,
        0,
        7,
      );
      c.fill();
    }
  });
  for (let i = 1; i < 145; i++) {
    const x = 400 + 1530 * Math.abs((Math.sin(i * 71.27) * 43758) % 1),
      y = 360 + 960 * Math.abs((Math.sin(i * 17.73) * 31827) % 1);
    if (Math.abs(y - (710 - 0.19 * (x - 950))) > 94 && Math.hypot(x - X, y - Y) > 190)
      s.add.image(x, y, i % 4 ? 'tuft' : 'flower').setScale(0.65 + (i % 6) * 0.12);
  }
}
function label(s, x, y, name, hp, player = false) {
  const w = player ? 104 : 66;
  if (name)
    s.add
      .text(x, y - 24, name, {
        fontFamily: 'Prompt',
        fontStyle: '600',
        fontSize: '18px',
        stroke: '#302128',
        strokeThickness: 5,
      })
      .setOrigin(0.5);
  function bar(d, f, color) {
    s.add.rectangle(x, y + d, w, 10, 0x37252a);
    s.add.rectangle(x - w / 2 + 2, y + d, (w - 4) * f, 6, color).setOrigin(0, 0.5);
  }
  bar(0, hp, player ? 0x75e877 : 0xff6964);
  if (player) bar(12, 0.7, 0x55baff);
}
class Overlay extends Phaser.Scene {
  constructor() {
    super('overlay');
  }
  create() {
    texture(this, 'panel', W, H, (c) =>
      paintHud(c, source(this, 'idle'), source(this, 'icons'), source(this, 'ground'), mobs),
    );
    const panel = this.add.image(0, 0, 'panel').setOrigin(0);
    $('hud').onclick = () => {
      $('hud').textContent = panel.visible ? 'แสดง HUD' : 'ซ่อน HUD';
      panel.setVisible(!panel.visible);
    };
    document.body.dataset.ready = Phaser.VERSION;
  }
}
class Field extends Phaser.Scene {
  constructor() {
    super('field');
  }
  preload() {
    for (const k of ['meadow', 'idle', 'combo', 'slime', 'icons']) this.load.image(k, './' + k + '.png');
  }
  create() {
    field(this);
    const cam = this.cameras.main.setBounds(0, 0, FIRST_MAP.width, FIRST_MAP.height).centerOn(X, Y);
    this.ring = texture(this, 'ring', 320, 320);
    const a = slam.area;
    this.disk = this.add.image(a.x, a.y, 'ring').setScale(a.radius / 150);
    this.add.ellipse(X, Y, 93, 23, 0x25322c, 0.38);
    const poses = this.textures.get('combo');
    poses.add('wind', 0, 0, 0, 418, 418);
    poses.add('reach', 0, 440, 10, 399, 379);
    poses.add('finish', 0, 836, 0, 418, 418);
    this.hero = this.add.image(X, Y, 'idle');
    label(this, X, Y - 146, 'Lv. 12   Aster', 0.82, true);
    mobs.forEach(([x, y], i) => {
      this.add.ellipse(x, y, 70, 18, 0x203321, 0.35);
      const body = this.add
        .image(x, y + 2, 'slime')
        .setOrigin(0.5, 1)
        .setDisplaySize(92, 83)
        .setFlipX(x > X);
      if (!i) this.leaf = body;
      label(this, x, y - 96, i ? '' : 'สไลม์ใบอ่อน Lv. 10', i ? 1 : 0.46);
    });
    this.fx = texture(this, 'trail', 256, 192);
    this.arc = this.add
      .image(X + 42, Y - 55, 'trail')
      .setOrigin(32 / 256, 112 / 192)
      .setAngle(9);
    this.input.on('pointermove', (p) => {
      if (p.isDown) {
        cam.scrollX -= (p.x - p.prevPosition.x) / cam.zoom;
        cam.scrollY -= (p.y - p.prevPosition.y) / cam.zoom;
      }
    });
    const zoom = (z) => {
      cam.setZoom(z);
      $('zoom').textContent = z === 1.5 ? 'ย่อ 1×' : 'ขยาย 1.5×';
    };
    $('zoom').onclick = () => zoom(cam.zoom === 1.5 ? 1 : 1);
    $('wide').onclick = () => {
      zoom(0.8);
      cam.centerOn(X, Y);
    };
    $('home').onclick = () => {
      zoom(1);
      cam.centerOn(X, Y);
    };
    const setPlay = (v) => {
      playing = v;
      $('play').textContent = v ? 'หยุด' : 'เล่นวน';
    };
    for (const [id, t] of Object.entries(sample))
      $(id).onclick = () => {
        setPlay(false);
        now = t;
      };
    $('time').oninput = (e) => {
      setPlay(false);
      now = Number(e.target.value);
    };
    $('play').onclick = () => setPlay(!playing);
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setPlay(!playing);
      }
    });
    this.scene.launch('overlay');
  }
  update(_, dt) {
    if (playing) now = (now + dt) % 3200;
    if (now === this.last) return;
    this.last = now;
    $('time').value = String(now);
    for (const [id, t] of Object.entries(sample)) $(id).setAttribute('aria-pressed', String(now === t));
    const p = progress(now, slam),
      q = progress(now, sweep);
    this.disk.setVisible(p !== null);
    this.arc.setVisible(q !== null);
    if (p !== null) {
      warning(this.ring.getContext(), p);
      this.ring.refresh();
    }
    if (q !== null) {
      trail(this.fx.getContext(), q);
      this.fx.refresh();
    }
    const squash = p === null ? 0 : p * 0.22;
    this.leaf.setDisplaySize(92 * (1 + squash), 83 * (1 - squash));
    if (now >= 1080 && now < sweep.startedAt)
      this.hero.setTexture('combo', 'wind').setOrigin(0.52, 0.91).setDisplaySize(146, 146);
    else if (now >= 1440 && now < 1640)
      this.hero.setTexture('combo', 'finish').setOrigin(0.5, 0.91).setDisplaySize(146, 146);
    else if (q !== null)
      this.hero.setTexture('combo', 'reach').setOrigin(0.36, 0.93).setDisplaySize(140, 133);
    else
      this.hero
        .setTexture('idle')
        .setOrigin(0.5, 460 / 512)
        .setDisplaySize(99, 144);
  }
}
await Promise.all([500, 600].map((w) => document.fonts.load(w + ' 18px Prompt', 'ทุ่ง Aster 123')));
new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#193634',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, width: W, height: H },
  scene: [Field, Overlay],
});
