// Separate entry point for a visual proposal. Leave the accepted V73/V76 page intact.
import { start } from '../journey-v73/serve.mjs';
import { entries, types } from '../village-v69/serve.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { bake } from './bake.mjs';
const base = fileURLToPath(new URL('.', import.meta.url));
bake();
types['.bin'] = 'application/octet-stream';
for (const name of ['guide.mjs', 'trail.mjs', 'paint-guide.mjs', 'guide.css'])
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
    '<div id="trackerHost"></div>',
    '<div id="trackerHost"></div><button id="guide" hidden type="button" aria-pressed="true" aria-keyshortcuts="G"><img src="/guide/pin.png" alt=""><span></span><b></b><kbd>G</kbd></button>',
  ],
]);
entries.set('/', entries.get('/index.html'));
extend('/scene.mjs', '', [
  ['function draw(t, calm) {', 'function draw(t, calm, paintTrail) {'],
  ['const people = [{ y: player.y', 'paintTrail(c);\n    const people = [{ y: player.y'],
]);
extend('/main.mjs', "import { makeGuide } from './guide.mjs'\nlet guide\n", [
  ["? 'ไปทุ่งใบอ่อน'", "? 'กลับทุ่งใบอ่อน'"],
  [
    'const pending = scene.draw(clock, reduced.matches);',
    "guide.update(scene,player,walking() && !hidden,body.dataset.quest==='done');\n  const pending = scene.draw(clock, reduced.matches,guide.ground);",
  ],
  ['ctx.drawImage(pin, player.x', 'guide.mini(ctx,w,h);\n  ctx.drawImage(pin, player.x'],
  ['points: scene.labels });', 'points: guide.labels(scene.labels) });\n  guide.map();'],
  [
    "if (e.code === 'KeyM') mapOpen();",
    "if (e.code === 'KeyG') guide.toggle();\n    if (e.code === 'KeyM') mapOpen();",
  ],
  [
    '    updateScene(cacheTown);\n    visit(0);',
    '    guide.reset();\n    updateScene(startScene);\n    visit(1);',
  ],
  [
    '  updateScene(cacheTown);\n  const [conversation]',
    `  const [startScene,guideUI]=await Promise.all([getScene(meadow),makeGuide(()=>{lastView='';repaint()})]);
  guide=guideUI;
  updateScene(startScene);
  place(scene.map.spawn.x,scene.map.spawn.y)
  const [conversation]`,
  ],
  ['initPanel({ ...scene, redraw: repaint })', 'initPanel({ ...cacheTown, redraw: repaint })'],
  ['function bind() {', 'function bind(startScene) {'],
  ['  bind();', '  bind(startScene);'],
]);
export { start };
if (process.argv[1] === fileURLToPath(import.meta.url))
  start(5277).on('listening', () => console.log('http://127.0.0.1:5277/'));
