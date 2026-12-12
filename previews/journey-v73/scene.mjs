import { blocksOf, gap } from './world.mjs';
import { villageDraw } from './draw.mjs';
import { paintNpc, npcPhase } from './paint-npc.mjs';
export const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
export async function bitmap(url, opts) {
  // Decode outside the first walking frame, including tiles just beyond the camera.
  if (typeof createImageBitmap === 'function') {
    const r = await fetch(url);
    if (!r.ok) throw Error(url);
    const data = await r.blob();
    try {
      return await createImageBitmap(data, opts);
    } catch {
      /* Older decoders may only support HTMLImageElement. */
    }
  }
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}
export const json = async (path) => {
  const r = await fetch(path);
  if (!r.ok) throw Error(path);
  return r.json();
};
// The stride is spatial. Animation and the view share one unrounded position.
const unit = 1.23;
function drawHero(c, player, art) {
  const { x, y, face, distance, running } = player;
  c.save();
  c.translate(x, y);
  c.drawImage(art.shadow, -71, -18, 142, 36);
  const k = 0.228 * unit;
  c.scale(face * k, k);
  if (running) {
    const i = Math.floor((distance * art.frames) / art.cycleWorld) % art.frames;
    const pose = art.frames === 8 ? art.legacy : art.run;
    const w = pose.width / 4,
      h = (pose.height * 4) / art.frames;
    c.drawImage(pose, (i % 4) * w, Math.floor(i / 4) * h, w, h, -212, -460, 424, 512);
  } else c.drawImage(art.idle, -176, -460);
  c.restore();
}
export async function createScene({ area, player, c, redraw, heroArt }) {
  const town = area === 'town-01';
  const dir = town ? '/village/' : '/meadow/';
  const map = await json(dir + 'manifest.json');
  const [placements, defs, groundShade, minimap] = await Promise.all([
    json(dir + map.placement),
    json(dir + map.definitions),
    bitmap(dir + map.shadow.file),
    bitmap('/map-art/' + area + '.webp'),
  ]);
  const images = {};
  const names = new Set(Object.values({ ...map.sprites, ...map.cast }).map((s) => s.file));
  await Promise.all(
    Array.from(names, async (file) => {
      images[file] = await bitmap(dir + file);
    }),
  );
  const blocks = blocksOf(placements, defs);
  const safe = (x, y) =>
    x >= 16 &&
    y >= 16 &&
    x <= map.width - 16 &&
    y <= map.height - 16 &&
    !blocks.some((b) => gap(x, y, b) < 16);
  const camera = { x: 0, y: 0, w: 0, h: 0 };
  const inFrame = (x, y, w, h, pad = 0) =>
    x + w + pad > camera.x &&
    y + h + pad > camera.y &&
    x - pad < camera.x + camera.w &&
    y - pad < camera.y + camera.h;
  const painter = villageDraw({
    c,
    defsArt: map.sprites,
    inFrame,
    player,
    images,
    groundShade,
    slime: heroArt.slime,
    town,
  });
  const actors = map.actors || [];
  const markers = town
    ? map.markers
    : [{ id: 'city', kind: 'exit', x: 6620, y: 560, offsetY: 228, label: 'กลับหมู่บ้านนักผจญภัย' }];
  const gate = markers.find((m) => m.kind === 'exit');
  const here = town ? map.links[0].arrive : { x: 6620, y: 720 };
  // Map pins mark the portal itself. Picking one goes to its safe approach, not inside the portal.
  const labels = map.landmarks.map((p) => {
    if (p.id === gate.id) return { ...p, x: gate.x, y: gate.y, exit: true };
    if (p.id === 'cave') return { ...p, x: 960, y: 762, closed: true, exit: true };
    return { ...p };
  });
  const props = ['water', 'deck', 'depth'].map((kind) =>
    placements.filter((p) => map.sprites[p.id].layer === kind).sort((a, b) => a.y - b.y),
  );
  const cache = new Map();
  function look(x, y, w, h) {
    camera.x = clamp(x - w / 2, 0, map.width - w);
    camera.y = clamp(y - h / 2, 0, map.height - h);
    camera.w = w;
    camera.h = h;
  }
  // Composite tiles on integer boundaries once, then scroll a continuous image.
  // The extra border gives new tiles time to decode off-screen.
  const margin = 128,
    ground = document.createElement('canvas');
  let gx = 0,
    gy = 0,
    tiles = [],
    rebuild = true;
  function loadGround() {
    const visible = map.tiles.filter((t) => inFrame(t.x, t.y, t.worldWidth, t.worldHeight, margin * 2));
    for (const key of cache.keys())
      if (!visible.some((t) => t.file === key)) {
        cache.get(key).image?.close?.();
        cache.delete(key);
      }
    for (const tile of visible)
      if (!cache.has(tile.file)) {
        const entry = {};
        entry.wait = bitmap(dir + tile.file)
          .then((image) => {
            if (cache.get(tile.file) !== entry) {
              image.close?.();
              return;
            }
            entry.image = image;
            if (tiles.includes(tile)) rebuild = true;
            redraw();
          })
          .catch(() => {
            entry.failed = true;
            document.body.dataset.missing = tile.file;
            redraw();
          });
        cache.set(tile.file, entry);
      }
    return visible;
  }
  async function readyAt({ x, y }, w, h) {
    look(x, y, w, h);
    await Promise.all(loadGround().map((t) => cache.get(t.file).wait));
  }
  function release() {
    for (const entry of cache.values()) entry.image?.close?.();
    cache.clear();
    ground.width = ground.height = 0;
    tiles = [];
    rebuild = true;
  }
  const sorted = actors.map((a) => ({ ...a, phase: npcPhase(a.x, a.y), sprite: map.cast[a.sprite] }));
  function drawNpc(a, t, calm) {
    c.drawImage(groundShade, a.x - 48, a.y - 12, 96, 24);
    paintNpc(c, t, { image: images[a.sprite.file], ...a }, calm);
  }
  function drawGround() {
    const { x, y, w, h } = camera;
    if (
      rebuild ||
      ground.width !== w + 2 * margin ||
      ground.height !== h + 2 * margin ||
      x < gx + 2 ||
      y < gy + 2 ||
      x + w > gx + ground.width - 2 ||
      y + h > gy + ground.height - 2
    ) {
      if (ground.width !== w + 2 * margin || ground.height !== h + 2 * margin) {
        ground.width = w + 2 * margin;
        ground.height = h + 2 * margin;
      }
      gx = Math.floor(x) - margin;
      gy = Math.floor(y) - margin;
      const surface = ground.getContext('2d', { alpha: false });
      surface.setTransform(1, 0, 0, 1, -gx, -gy);
      tiles = loadGround().filter((t) => inFrame(t.x, t.y, t.worldWidth, t.worldHeight, margin + 1));
      for (const tile of tiles) {
        const { x, y, worldWidth: w, worldHeight: h } = tile;
        const entry = cache.get(tile.file);
        if (entry.image) surface.drawImage(entry.image, x, y, w, h);
        else surface.drawImage(minimap, x / 4, y / 4, w / 4, h / 4, x, y, w, h);
      }
      rebuild = false;
    }
    c.drawImage(ground, gx, gy);
    let pending = 0;
    for (const t of tiles) {
      const entry = cache.get(t.file);
      if (!entry.image && !entry.failed && inFrame(t.x, t.y, t.worldWidth, t.worldHeight)) pending++;
    }
    return pending;
  }
  function draw(t, calm) {
    c.save();
    c.translate(-camera.x, -camera.y);
    const pending = drawGround();
    for (const layer of props.slice(0, 2)) for (const p of layer) painter.drawProp(p);
    const people = [{ y: player.y, draw: () => drawHero(c, player, heroArt) }];
    for (const a of sorted)
      if (inFrame(a.x - 60, a.y - 135, 120, 145)) people.push({ y: a.y, draw: () => drawNpc(a, t, calm) });
    for (const [x, y] of painter.dots)
      if (inFrame(x - 55, y - 95, 110, 105)) people.push({ y, draw: () => painter.mob(x, y) });
    people.sort((a, b) => a.y - b.y);
    let i = 0;
    for (const p of props[2]) {
      while (i < people.length && people[i].y <= p.y) people[i++].draw();
      painter.drawProp(p);
    }
    while (i < people.length) people[i++].draw();
    c.restore();
    return pending;
  }
  return {
    map,
    area,
    town,
    words: painter.words,
    cast: map.cast,
    images,
    actors,
    markers,
    labels,
    gate,
    here,
    camera,
    safe,
    look,
    readyAt,
    release,
    draw,
    minimap,
  };
}
