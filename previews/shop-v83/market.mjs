import { bitmap, createScene } from './scene.mjs';
import { paintPortrait } from './paint-portrait.mjs';
import { zoom, bindZoom } from './view.mjs';
import { buyer } from './samples.mjs';

// The visit is staged for the review. Use the actual town actor, portrait crop and V80 camera.
export async function market() {
  const $ = (id) => document.getElementById(id);
  const world = $('world'),
    store = $('store'),
    calm = matchMedia('(prefers-reduced-motion: reduce)');
  const heroArt = Object.fromEntries(
    await Promise.all(
      ['idle', 'run', 'shadow', 'slime'].map(async (key) => [key, await bitmap('/hero/' + key + '.png')]),
    ),
  );
  const player = { x: buyer.x + 112, y: buyer.y + 34, face: -1, distance: 0, running: false };
  let dirty = true;
  const scene = await createScene({
    area: 'town-01',
    player,
    c: world.getContext('2d', { alpha: false }),
    redraw: () => {
      dirty = true;
    },
    heroArt,
  });
  const actor = scene.actors.find((a) => a.sprite === 'merchant' && a.x === buyer.x && a.y === buyer.y);
  if (
    !actor ||
    !scene.safe(player.x, player.y) ||
    Math.hypot(player.x - buyer.x, player.y - buyer.y) > buyer.range
  )
    throw Error('Check the merchant location');
  const ok = paintPortrait($('portrait').getContext('2d'), {
    id: actor.sprite,
    image: scene.images[scene.cast[actor.sprite].file],
    flip: actor.flip,
  });
  if (!ok) throw Error('Merchant portrait unavailable');
  const lens = bindZoom(world, $('zoom'), () => !store.open);
  function compose() {
    const w = innerWidth,
      h = innerHeight;
    if (world.width !== w || world.height !== h) {
      world.width = w;
      world.height = h;
    }
    const top = store.open ? store.getBoundingClientRect().top : h;
    // Preserve at least one line of dialogue above the seller at every V80 zoom.
    const roomNeeded = 181 * zoom + 56;
    const compact = h <= 555 || top < roomNeeded + 10;
    if (compact !== store.hasAttribute('data-compact')) store.toggleAttribute('data-compact', compact);
    const desired = top - Math.min(120, Math.max(36, top - 244));
    const feet = store.open
      ? Math.max(compact ? Math.min(191, h * 0.6) : roomNeeded, desired)
      : Math.max(h * 0.57, roomNeeded);
    const center = { x: (actor.x + player.x) / 2, y: player.y + (h / 2 - feet) / zoom };
    scene.look(center.x, center.y, w, h);
    const side = store.open ? Math.min(w / 2, $('speech').offsetWidth / 2 + 12) : 92;
    const x = Math.max(side, Math.min(w - side, (actor.x - scene.camera.x) * zoom));
    const y = (actor.y - scene.camera.y - 141) * zoom;
    const anchorX = x + 'px',
      anchorY = Math.max(52, y) + 'px';
    const style = document.body.style;
    if (style.getPropertyValue('--npc-x') !== anchorX) style.setProperty('--npc-x', anchorX);
    if (style.getPropertyValue('--npc-y') !== anchorY) style.setProperty('--npc-y', anchorY);
    return center;
  }
  const refresh = () => {
    dirty = true;
  };
  const ro = new ResizeObserver(refresh);
  ro.observe(store);
  ro.observe($('speech'));
  window.addEventListener('resize', refresh);
  window.addEventListener('keydown', (e) => {
    if (!store.open && (e.code === 'Digit0' || e.code === 'Numpad0')) lens.reset();
  });
  let prev = 0,
    painted = 0;
  function draw(t) {
    const moved = lens.advance(Math.min(100, t - prev), calm.matches);
    prev = t;
    if (moved || dirty || (!calm.matches && t - painted > 1000 / 24)) {
      compose();
      const pending = scene.draw(t / 1000, calm.matches, () => {});
      if (document.body.dataset.pending !== String(pending)) document.body.dataset.pending = String(pending);
      painted = t;
      dirty = false;
    }
    requestAnimationFrame(draw);
  }
  await scene.readyAt(compose(), world.width, world.height);
  draw(performance.now());
  return refresh;
}
