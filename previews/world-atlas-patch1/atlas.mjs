// Visual atlas only. Map identifiers come from the caller, never from the region under the pointer.
const defaultsURL = new URL('../../data/World/default-atlas.json', import.meta.url);
const ns = 'http://www.w3.org/2000/svg';

async function readJSON(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url.pathname} (${response.status})`);
  return response.json();
}

function node(parent, tag, attrs = {}) {
  const element = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, value);
  parent.append(element);
  return element;
}

// Each adjoining pair shares the same curve. Reverse the sequence of coordinate pairs
// (including the cubic control points) when walking it in the opposite direction.
function curve(points, reverse = false, move = true) {
  const xy = [];
  for (let i = 0; i < points.length; i += 2) xy.push(points[i] + ',' + points[i + 1]);
  if (reverse) xy.reverse();
  const start = xy.shift();
  return (move ? 'M' + start : '') + (xy.length === 1 ? 'L' : 'C') + xy.join(' ');
}

export async function mountAtlas(svg, currentMapId) {
  const defaults = await readJSON(defaultsURL);
  const url = new URL(defaults.manifest, defaultsURL);
  const atlas = await readJSON(url);
  const { width, height, edges, zones } = atlas;
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.replaceChildren();
  const terrain = node(svg, 'image', { width, height, href: new URL(atlas.terrain, url) });
  terrain.id = 'terrain';
  const areas = node(svg, 'g', {id: 'zones'});
  const borders = node(svg, 'g', {id: 'borders', fill: 'none', 'pointer-events': 'none'});
  const locks = node(svg, 'g', {id: 'locks', 'pointer-events': 'none'});
  const open = new Map();
  const lock = new URL(atlas.lock, url);
  for (const { id, anchor, ring } of zones) {
    const d = ring.map((k,i) => curve(edges[Math.abs(k) - 1], k < 0, !i)).join('') + 'Z';
    const map = defaults.maps[id];
    const path = node(areas, 'path', {id, d, fill: map ? 'transparent' : '#37425317'});
    node(path, 'title').textContent = (map?.name ?? 'ยังไม่เปิด') + ' · ' + id;
    if (map) {
      path.dataset.mapId = map.mapId;
      open.set(map.mapId, { id, anchor, name: map.name });
    } else {
      const badge = node(locks, 'g', {transform: `translate(${anchor})`, 'data-zone': id});
      node(badge, 'circle', {r: 13.8, cy: 1.4, fill: '#10131ab0'});
      node(badge, 'circle', {r: 12.4, fill: '#301f12', stroke: '#e7be74', 'stroke-width': 1.2});
      node(badge, 'image', {x: -9, y: -10, width: 18, height: 19, href: lock});
    }
  }
  const d = edges.slice(0, atlas.firstFrameEdge - 1).map(e => curve(e)).join('');
  for (const [stroke, weight] of [['#302721b0', 3.8], ['#fff3d8', 2.25]]) {
    node(borders, 'path', {d, stroke, 'stroke-width': weight, 'stroke-dasharray': '6.5 5.5', 'stroke-linecap': 'round'});
  }

  const pin = node(svg, 'g', {id: 'player', 'pointer-events': 'none'});
  const gradient = node(node(pin, 'defs'), 'linearGradient', {id: 'pin-fill', x2: '25%', y2: '100%'});
  for (const [offset, color] of [['0%', '#36c5cc'], ['48%', '#087c94'], ['100%', '#064861']]) {
    node(gradient, 'stop', {offset, 'stop-color': color});
  }
  const body = 'M0 0 C-4 -10 -17 -20 -17 -32 A17 17 0 1 1 17 -32 C17 -20 4 -10 0 0Z';
  node(pin, 'path', {d: body, stroke: '#08282f', 'stroke-width': 4.6, fill: '#073e50'});
  node(pin, 'path', {d: body, stroke: '#fff0bf', 'stroke-width': 1.8, fill: 'url(#pin-fill)'});
  node(pin, 'circle', {cy: -35, r: 6, fill: '#fff3d8'});
  node(pin, 'path', {d: 'M-10 -24 Q-10 -30 0 -30 Q10 -30 10 -24 Q0 -21 -10 -24', fill: '#fff3d8'});

  function setCurrentMap(id) {
    const active = open.get(id);
    pin.setAttribute('visibility', active ? 'visible' : 'hidden');
    if (active) {
      pin.dataset.zone = active.id;
      pin.setAttribute('transform', `translate(${active.anchor[0]} ${active.anchor[1]})`);
    } else {
      delete pin.dataset.zone;
    }
    svg.setAttribute('aria-label', 'แผนที่โลก' + (active ? ' · คุณอยู่ที่' + active.name : ''));
  }
  setCurrentMap(currentMapId === undefined ? defaults.previewMapId : currentMapId);
  return { setCurrentMap };
}
