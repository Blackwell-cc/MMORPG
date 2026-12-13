import { cell, connect, trace, distance, width, height } from './trail.mjs';
import { paintGuide, paintMapGuide } from './paint-guide.mjs';
async function load(area) {
  const response = await fetch('/guide/' + area + '.bin');
  const data = new Uint8Array(await response.arrayBuffer());
  if (!response.ok || data.length !== width * height) throw Error('Guide grid ' + area);
  return data;
}
async function icon(id) {
  const image = new Image();
  image.src = '/guide/' + id + '.png';
  await image.decode();
  return image;
}
export async function makeGuide(redraw) {
  const [meadow, town, arrow, pin] = await Promise.all([
    load('meadow-01'),
    load('town-01'),
    icon('arrow'),
    icon('pin'),
  ]);
  const button = document.getElementById('guide');
  let enabled = false,
    active = false,
    arrived = false,
    goal,
    scene,
    currentPlayer,
    path = [],
    chain = [],
    oldKey;
  button.setAttribute('aria-pressed', 'false');
  function reset() {
    enabled = active = false;
    oldKey = null;
    path = [];
    chain = [];
    button.setAttribute('aria-pressed', 'false');
    redraw();
  }
  function available() {
    const { mode, quest } = document.body.dataset;
    return mode === 'walk' && quest !== 'done' && !document.getElementById('hud').hidden;
  }
  function toggle() {
    if (!available()) return;
    enabled = !enabled;
    button.setAttribute('aria-pressed', String(enabled));
    // G can follow closing the map and precede reopening it within one animation frame.
    if (scene) update(scene, currentPlayer, true, false);
    redraw();
  }
  button.onclick = toggle;
  function update(next, player, walk, done) {
    currentPlayer = player;
    if (scene !== next) {
      scene = next;
      goal = scene.town ? scene.markers.find((m) => m.id === 'guild-clerk') : scene.gate;
      oldKey = null;
    }
    arrived = distance(goal, player) <= (scene.town ? 128 : 260);
    const visible = walk && !done;
    if (button.hidden === visible) button.hidden = !visible;
    active = visible && enabled;
    if (!visible) return;
    const field = scene.town ? town : meadow;
    const id = cell(player.x, player.y);
    if (enabled && !arrived) {
      if (oldKey !== id) {
        oldKey = id;
        chain = trace(field, connect(field, player, scene.safe));
      }
      path = chain.length > 0 ? [{ x: player.x, y: player.y }, ...chain.slice(field[id] ? 1 : 0), goal] : [];
    } else path = [];
    const label = arrived
      ? scene.town
        ? 'ถึงกิลด์แล้ว'
        : 'ถึงประตูเมืองแล้ว'
      : enabled && !path.length
        ? 'ออกสู่ทางโล่ง'
        : scene.town
          ? 'พบเจ้าหน้าที่กิลด์'
          : 'ไปประตูเมือง';
    const state = enabled ? 'ปิดนำทาง' : 'นำทาง';
    const title = state + ' · ' + label;
    if (button.title !== title) {
      button.title = title;
      button.querySelector('span').textContent = label;
      button.querySelector('b').textContent = state;
      button.setAttribute('aria-label', title);
      button.dataset.arrived = String(arrived);
    }
  }
  function ground(c) {
    if (!active || arrived || !path.length) return;
    paintGuide(c, 0, { path, goal, arrow, short: innerWidth < 600 || innerHeight < 540 }, true);
  }
  function drawMap(ctx, w, h, mini) {
    if (active && !arrived)
      paintMapGuide(
        ctx,
        0,
        { path, goal, pin, w, h, mini, worldWidth: scene.map.width, worldHeight: scene.map.height },
        true,
      );
  }
  function labels(points) {
    // Opening the map can precede the first walk frame after closing a dialog.
    if (scene && available()) update(scene, currentPlayer, true, false);
    if (!active || !scene.town) return points;
    return points.map((p) => (p.id === 'guild' ? { ...p, x: goal.x, y: goal.y, name: goal.label } : p));
  }
  function map() {
    // The map dialog is already open by the time this hook runs. Use the last walking route.
    const root = document.getElementById('travel').shadowRoot;
    root.getElementById('guideLine')?.remove();
    if (!active) return;
    const canvas = document.createElement('canvas');
    canvas.id = 'guideLine';
    canvas.width = 1920;
    canvas.height = 1080;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    root.getElementById('places').before(canvas);
    drawMap(canvas.getContext('2d'), canvas.width, canvas.height, false);
    const icon = root.querySelector('[data-id="' + (scene.town ? 'guild' : 'city') + '"] .pin');
    if (icon && !arrived) {
      icon.src = pin.src;
      icon.style.cssText = 'width:clamp(20px,5cqw,34px);height:auto;transform:translateY(-20%)';
    }
  }
  return { update, ground, mini: (ctx, w, h) => drawMap(ctx, w, h, true), map, labels, toggle, reset };
}
