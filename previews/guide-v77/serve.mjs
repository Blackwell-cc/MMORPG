// Separate entry point for a visual proposal. Leave the accepted V73/V76 page intact.
import { start } from '../journey-v73/serve.mjs';
import { entries, types } from '../village-v69/serve.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bake } from './bake.mjs';
const base = fileURLToPath(new URL('.', import.meta.url));
bake();
types['.bin'] = 'application/octet-stream';
for (const name of ['guide.mjs', 'view.mjs', 'trail.mjs', 'paint-guide.mjs', 'guide.css'])
  entries.set('/' + name, base + name);
for (const file of ['arrow.png', 'pin.png'])
  entries.set('/guide/' + file, base + '../../art/final/guide-v77/' + file);
for (const area of ['town-01', 'meadow-01'])
  entries.set('/guide/' + area + '.bin', base + 'dist/' + area + '.bin');
// Check each insertion so a future change to the base preview fails visibly.
function extend(url, before, changes) {
  let source = readFileSync(entries.get(url), 'utf8').replaceAll('\r\n', '\n');
  for (const [a, b] of changes) {
    if (source.split(a).length !== 2) throw Error('Review the V73 adapter near ' + a);
    source = source.replace(a, () => b);
  }
  const path = base + 'dist/' + url.slice(1);
  writeFileSync(path, before + source);
  entries.set(url, path);
}
extend('/index.html', '', [
  ['ก้าวแรกของนักผจญภัย · หมู่บ้านและทุ่งใบอ่อน', 'เส้นทางสู่กิลด์ · ทุ่งใบอ่อนและหมู่บ้านนักผจญภัย'],
  ['</head>', '<link rel="stylesheet" href="/guide.css" /></head>'],
  ['กำลังเปิดหมู่บ้านนักผจญภัย', 'กำลังเปิดทุ่งใบอ่อน'],
  [
    '<div id="hud" hidden>',
    `<div id="hud" hidden>
      <div id="zoomHint" class="plate" hidden>
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
          <circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>
        </svg>
        <output id="zoomLevel" aria-label="ระดับซูม">100%</output>
        <span><kbd>0</kbd> คืนค่า</span>
      </div>`,
  ],
  [
    '<div id="trackerHost"></div>',
    '<div id="trackerHost"><button id="guide" hidden type="button" aria-pressed="false" aria-keyshortcuts="G"><img src="/guide/pin.png" alt=""><span></span><b></b><kbd>G</kbd></button></div>',
  ],
]);
entries.set('/', entries.get('/index.html'));
// Adapt the accepted renderer for this preview only. No gameplay units or anchors change.
extend('/draw.mjs', "import { snap, slimeScale } from './view.mjs';\n", [
  ['c.translate(Math.round(x), Math.round(y))', 'c.translate(snap(x), snap(y))'],
  ['c.scale(x < player.x ? -1 : 1, 1);', 'c.scale(x < player.x ? -slimeScale : slimeScale, slimeScale);'],
]);
extend('/scene.mjs', "import { zoom, snap, tileRect } from './view.mjs';\n", [
  ['function look(x, y, w, h) {', 'function look(x, y, w, h) {\n    w /= zoom;\n    h /= zoom;'],
  ['Math.round(x - w / 2)', 'snap(x - w / 2)'],
  ['Math.round(y - h / 2)', 'snap(y - h / 2)'],
  ['c.translate(-camera.x, -camera.y);', 'c.scale(zoom, zoom);\n    c.translate(-camera.x, -camera.y);'],
  [
    'if (entry.image) c.drawImage(entry.image, x, y, w, h);',
    'const rect = tileRect(camera, x, y, w, h);\n      if (entry.image) c.drawImage(entry.image, ...rect);',
  ],
  ['w / 4, h / 4, x, y, w, h);', 'w / 4, h / 4, ...rect);'],
  ['function draw(t, calm) {', 'function draw(t, calm, paintTrail) {'],
  ['const people = [{ y: player.y', 'paintTrail(c);\n    const people = [{ y: player.y'],
]);
extend(
  '/main.mjs',
  "import { makeGuide } from './guide.mjs';\nimport { zoom, bindZoom } from './view.mjs';\nlet guide, lens;\n",
  [
    [
      'const { x, y, w, h } = scene.camera;',
      'const { x, y } = scene.camera, { width: w, height: h } = world;',
    ],
    ['    scene.camera.x,', '    zoom,\n    scene.camera.x,'],
    ['  if (dirty) draw();', '  if (lens.advance(dt, reduced.matches)) dirty = true;\n  if (dirty) draw();'],
    ['atX = m.x - x,', 'atX = (m.x - x) * zoom,'],
    ['atY = m.y - y - m.offsetY;', 'atY = (m.y - y - m.offsetY) * zoom;'],
    ['if (world.width < 600) {', 'if (world.width <= 600) {'],
    ['e.clientX + scene.camera.x', 'e.clientX / zoom + scene.camera.x'],
    ['e.clientY + scene.camera.y', 'e.clientY / zoom + scene.camera.y'],
    [
      'if (!talking && world.height > 600) y -= clamp(414 - world.height / 2, 0, 68);',
      `if (!talking) {
      // Keep a zoomed-in character below the map and above the quest controls.
      const half = world.height / 2;
      const short = world.height <= 540;
      const nearNpc = nearest ? clamp((202 - distance(player, nearest)) / 70, 0, 1) : 0;
      const minFeet = short ? 124 + zoom * (126 + 28 * nearNpc) : Math.max(414, 248 + zoom * 154);
      const roomBelow = short ? 178 - 38 * nearNpc : 175;
      y -= clamp(minFeet - half, 0, Math.max(0, half - roomBelow)) / zoom;
    }`,
    ],
    [
      'clamp(player.y - 56 - world.height / 2, 0, world.height / 2 - 175)',
      'clamp(y * zoom - 56 - world.height / 2, 0, world.height / 2 - 175 - (player.y - y) * zoom) / zoom',
    ],
    ['Math.max(0, 237 - world.height / 2)', 'Math.max(0, 237 - world.height / 2) / zoom'],
    ["? 'ไปทุ่งใบอ่อน'", "? 'กลับทุ่งใบอ่อน'"],
    [
      'const pending = scene.draw(clock, reduced.matches);',
      "guide.update(scene,player,walking() && !hidden,body.dataset.quest==='done');\n  const pending = scene.draw(clock, reduced.matches,guide.ground);",
    ],
    ['ctx.drawImage(pin, player.x', 'guide.mini(ctx,w,h);\n  ctx.drawImage(pin, player.x'],
    ['points: scene.labels });', 'points: guide.labels(scene.labels) });\n  guide.map();'],
    [
      "if (e.code === 'KeyM') mapOpen();",
      "if (e.code === 'Digit0' || e.code === 'Numpad0') lens.reset();\n    if (e.code === 'KeyG') guide.toggle();\n    if (e.code === 'KeyM') mapOpen();",
    ],
    [
      '    updateScene(cacheTown);\n    visit(0);',
      '    lens.reset(false);\n    guide.reset();\n    updateScene(startScene);\n    visit(1);',
    ],
    [
      '  updateScene(cacheTown);\n  const [conversation]',
      `  $('trackerHost').append($('guide'));\n  const [startScene,guideUI]=await Promise.all([getScene(meadow),makeGuide(()=>{lastView='';repaint()})]);
  guide=guideUI;
  updateScene(startScene);
  place(scene.map.spawn.x,scene.map.spawn.y)
  const [conversation]`,
    ],
    ['initPanel({ ...scene, redraw: repaint })', 'initPanel({ ...cacheTown, redraw: repaint })'],
    ['function bind() {', "function bind(startScene) {\n  lens = bindZoom(world, $('zoomHint'), walking);"],
    ['  bind();', '  bind(startScene);'],
  ],
);
export { start };
if (process.argv[1] === fileURLToPath(import.meta.url))
  start(5277).on('listening', () => console.log('http://127.0.0.1:5277/'));
