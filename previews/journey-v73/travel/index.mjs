// V73 is a viewer. Only the walking scene can change the area or the player position.
const areas = { 'town-01': 'หมู่บ้านนักผจญภัย', 'meadow-01': 'ทุ่งใบอ่อน' };
const exits = new Set(['gate', 'city', 'cave']);
const below = new Set(['city', 'gate', 'store', 'bridge', 'stable', 'garden', 'well', 'south', 'camp']);

function position(node, point, map) {
  node.style.left = (100 * point.x / map.worldWidth) + '%';
  node.style.top = (100 * point.y / map.worldHeight) + '%';
}

// Prefer the V71 side, then try nearby alternatives. Never move the world anchor.
function placeLabel(port, taken, anchor, label, preferBelow) {
  const { width: w, height: h } = label.getBoundingClientRect();
  const cx = anchor.left + anchor.width / 2;
  const cy = anchor.top + anchor.height / 2;
  // A player standing on a landmark can be larger than the underlying symbol.
  const self = taken[0];
  const covered = cx >= self.left && cx <= self.right && cy >= self.top && cy <= self.bottom;
  const gap = Math.max(12, anchor.width / 2 + 3, covered ? self.width / 2 + 4 : 0);
  const pad = port.width < 300 ? 1 : port.width < 400 ? 2 : 3;
  const candidates = [];
  for (const offset of [0, 8, 16, 24, 32, 40, 48]) {
    const above = cy - gap - h - offset, bottom = cy + gap + offset;
    for (const y of preferBelow ? [bottom, above] : [above, bottom]) {
      candidates.push([cx - w / 2, y]);
      if (label.parentNode.disabled) candidates.push([cx + gap, y]);
    }
    for (const y of [cy - h / 2, bottom, above]) {
      candidates.push([cx + gap + offset, y], [cx - gap - w - offset, y]);
    }
  }
  // On narrow screens the lock can follow the cave name if the player is directly below.
  if (label.classList.contains('badge')) {
    const name = taken.at(-1);
    candidates.push([name.right + 3, name.top], [name.left, name.bottom + 3]);
  }
  // If the player blocks the normal layout, try the nearest gaps around the other pins.
  if (port.width < 400 && label.parentNode.classList.contains('exit')) {
    const gaps = [];
    for (const r of taken) {
      const xs = [cx - w / 2, r.left - w - pad, r.right + pad];
      const ys = [cy - h / 2, r.top - h - pad, r.bottom + pad, port.top + 5];
      for (const x of xs) for (const y of ys) {
        gaps.push([x, y, Math.hypot(x + w / 2 - cx, y + h / 2 - cy)]);
      }
    }
    candidates.push(...gaps.sort((a, b) => a[2] - b[2]));
  }
  for (const [x, y] of candidates) {
    if (Math.abs(x + w / 2 - cx) > 112 || Math.abs(y + h / 2 - cy) > 66) continue;
    const left = Math.max(port.left + 5, Math.min(x, port.right - w - 5));
    const top = Math.max(port.top + 5, Math.min(y, port.bottom - h - 5));
    const right = left + w, bottom = top + h;
    if (right > port.right - 5 || bottom > port.bottom - 5) continue;
    if (taken.some(r => r.right > left - pad && r.left < right + pad &&
                        r.bottom > top - pad && r.top < bottom + pad)) continue;
    taken.push({ left, top, right, bottom });
    return {
      left: `calc(50% + ${left - cx}px)`,
      top: `calc(50% + ${top - cy}px)`,
      visibility: 'visible',
    };
  }
  return { visibility: 'hidden' };
}

function layout(port) {
  const rect = port.getBoundingClientRect();
  for (const tag of port.querySelectorAll('[data-short]')) {
    const text = rect.width < 600 ? tag.dataset.short : tag.parentNode.getAttribute('aria-label');
    if (tag.textContent !== text) tag.textContent = text;
  }
  const taken = [port.querySelector('#self').getBoundingClientRect()];
  const places = [...port.querySelectorAll('.place')].map(button => {
    const anchor = button.querySelector('.pin').getBoundingClientRect();
    taken.push(anchor);
    return { button, anchor, exit: button.classList.contains('exit') };
  });
  // Measure first and apply the offsets together. Keep both cave labels ahead of ordinary names.
  const updates = [];
  for (const { button, anchor, exit } of places.sort((a, b) => b.exit - a.exit)) {
    const compact = rect.width < 600 && !exit && !button.matches(':hover, :focus-visible');
    for (const label of button.querySelectorAll('.tag,.badge')) {
      const lower = below.has(button.dataset.id) || label.classList.contains('badge');
      const style = compact ? { visibility: 'hidden' } : placeLabel(rect, taken, anchor, label, lower);
      updates.push([label, style]);
    }
  }
  for (const [label, style] of updates) Object.assign(label.style, style);
}

export async function mountTravel({ onOpen, onClose, onPick }) {
  const host = document.createElement('div');
  host.id = 'travel';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `
    <dialog id="panel" aria-labelledby="title" aria-describedby="hint">
      <header>
        <div class="head"><img id="compass" alt=""><span>แผนที่</span><i></i><h1 id="title"></h1></div>
        <div class="keys"><kbd>M</kbd> หรือ <kbd>Esc</kbd> ปิด
          <button id="close" type="button" autofocus aria-label="ปิดแผนที่"><img alt=""></button>
        </div>
      </header>
      <div id="port"><div id="shade"></div><div id="places"></div></div>
      <footer>
        <div class="legend"></div>
        <span id="hint">เลือกหมุดเพื่อดูพื้นที่</span>
      </footer>
    </dialog>
    <dialog id="card" aria-labelledby="phase destination">
      <div id="travelText" role="status" aria-atomic="true">
        <div id="phase"></div><div id="destination"></div>
      </div>
    </dialog>`;
  const $ = selector => root.querySelector(selector);
  const panel = $('#panel'), port = $('#port'), card = $('#card');
  const sheet = document.createElement('link');
  sheet.rel = 'stylesheet';
  sheet.href = new URL('./travel.css', import.meta.url).href;
  const styled = new Promise((resolve, reject) => {
    sheet.onload = resolve;
    sheet.onerror = () => reject(new Error('Cannot load travel.css'));
  });
  root.prepend(sheet);
  document.body.append(host);

  const response = await fetch('/map-art/manifest.json');
  if (!response.ok) throw new Error('Cannot load map artwork: ' + response.status);
  const { maps, sprites } = await response.json();
  const url = asset => '/map-art/' + asset.file;
  const image = (asset, alt = '') => Object.assign(new Image(), { src: url(asset), alt, draggable: false });
  for (const id of ['frame', 'viewport', 'mark-label', 'exit-label', 'closed-label', 'transfer']) {
    host.style.setProperty('--' + id, 'url(' + url(sprites[id]) + ')');
  }
  $('#compass').src = url(sprites.compass);
  $('#close img').src = url(sprites.close);
  for (const [id, name] of [['self', 'ตัวเรา'], ['landmark', 'จุดสำคัญ'], ['exit', 'ทางไปแมพอื่น']]) {
    const key = document.createElement('span');
    key.append(image(sprites[id]), name);
    $('.legend').append(key);
  }

  const backgrounds = {}, badges = {};
  for (const [area, name] of Object.entries(areas)) {
    backgrounds[area] = image(maps[area], 'แผนที่' + name);
    backgrounds[area].id = 'map';
    badges[area] = image(sprites[area + '-badge']);
    badges[area].id = 'badge';
  }
  await Promise.all([styled, document.fonts.load('600 15px Prompt', 'แผนที่'),
    ...Object.values(backgrounds).map(img => img.decode()),
    ...Object.values(badges).map(img => img.decode())]);

  function close() {
    if (!panel.open) return;
    panel.close();
    onClose?.();
  }

  function marker(point, map) {
    const button = document.createElement('button');
    const exit = exits.has(point.id);
    button.type = 'button';
    button.className = exit ? 'place exit' : 'place';
    button.dataset.id = point.id;
    button.disabled = point.id === 'cave' || !!point.closed;
    button.setAttribute('aria-label', point.name + (button.disabled ? ' ยังไม่เปิด' : ''));
    position(button, point, map);
    const pin = image(exit ? sprites.exit : sprites.landmark);
    pin.className = 'pin';
    const tag = document.createElement('span');
    tag.className = 'tag';
    tag.textContent = point.name;
    if (point.id === 'city') tag.dataset.short = 'ประตูเมือง';
    if (point.id === 'gate') tag.dataset.short = 'ทุ่งใบอ่อน';
    button.append(pin, tag);
    if (button.disabled) {
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.append(image(sprites.lock), 'ยังไม่เปิด');
      button.append(badge);
    } else {
      button.addEventListener('click', () => {
        if (!panel.open) return;
        close();
        onPick?.(point);
      });
    }
    return button;
  }

  function openMap({ area, x, y, points }) {
    if (card.open) return;
    const map = maps[area];
    panel.dataset.area = area;
    $('#title').textContent = areas[area];
    $('#map')?.remove();
    port.prepend(backgrounds[area]);
    const self = image(sprites.self, 'ตัวเรา');
    self.id = 'self';
    position(self, { x, y }, map);
    $('#places').replaceChildren(...points.map(point => marker(point, map)), self);
    const opening = !panel.open;
    if (opening) panel.showModal();
    layout(port);
    if (opening) onOpen?.();
  }

  $('#close').addEventListener('click', close);
  panel.addEventListener('cancel', event => {
    event.preventDefault();
    close();
  });
  panel.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.code !== 'KeyM' || event.altKey || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    if (!event.repeat) close();
  });
  const resize = new ResizeObserver(() => {
    if (panel.open) layout(port);
  });
  resize.observe(port);
  resize.observe(panel);
  for (const type of ['pointerover', 'pointerout', 'focusin', 'focusout']) {
    $('#places').addEventListener(type, () => {
      if (panel.open && port.clientWidth < 600) layout(port);
    });
  }

  // The scene supplies both transitions. Escape cannot skip an in-progress transfer.
  card.addEventListener('cancel', event => event.preventDefault());
  card.addEventListener('keydown', event => event.stopPropagation());
  function showTransfer({ area, arrived }) {
    $('#badge')?.remove();
    card.prepend(badges[area]);
    $('#destination').textContent = areas[area];
    $('#phase').textContent = arrived ? 'มาถึง' : 'กำลังเดินทางไป';
    if (!arrived) {
      for (let i = 0; i < 3; i++) $('#phase').append(document.createElement('span'));
    }
    if (!card.open) card.showModal();
  }

  return { openMap, close, showTransfer, hideTransfer: () => card.close() };
}
