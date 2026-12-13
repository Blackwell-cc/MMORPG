// The approved V79 opening frame is both the default and the widest allowed view.
const baseZoom = 0.805;
const entryPercent = 100;
export let zoom = baseZoom;
export const slimeScale = 0.8;
export const snap = (position) => Math.round(position * zoom) / zoom;

// Round shared ground edges once in screen space, including at fractional zoom.
export function tileRect(camera, x, y, w, h) {
  const left = snap(x - camera.x),
    top = snap(y - camera.y);
  return [camera.x + left, camera.y + top, snap(x + w - camera.x) - left, snap(y + h - camera.y) - top];
}

export function bindZoom(world, hint, walking) {
  const label = hint.querySelector('output');
  let percent = entryPercent,
    from = baseZoom,
    target = baseZoom,
    elapsed = 0;
  let remainder = 0,
    lastWheel = 0,
    hideHint;

  function setLevel(value, announce = true) {
    percent = Math.max(entryPercent, Math.min(150, value));
    from = zoom;
    target = baseZoom * (percent / 100);
    elapsed = 0;
    label.value = percent + '%';
    clearTimeout(hideHint);
    hint.hidden = !announce;
    if (announce)
      hideHint = setTimeout(() => {
        hint.hidden = true;
      }, 1600);
  }

  function wheel(e) {
    if (!walking() || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const unit = e.deltaMode;
    if (!e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    e.preventDefault();
    // One mouse detent normally sends 100 pixels or three lines. Accumulate fine trackpad deltas.
    const delta = unit === 1 ? 32 * e.deltaY : unit === 2 ? 100 * e.deltaY : e.deltaY;
    if (e.timeStamp - lastWheel > 220 || delta * remainder < 0) remainder = 0;
    lastWheel = e.timeStamp;
    let steps;
    if (Math.abs(delta) >= 32) {
      steps = Math.sign(delta) * Math.max(1, Math.round(Math.abs(delta) / 100));
      remainder = 0;
    } else {
      remainder += delta;
      steps = Math.trunc(remainder / 64);
      remainder -= steps * 64;
    }
    if (steps) setLevel(percent - steps * 5);
  }
  world.addEventListener('wheel', wheel, { passive: false });

  // Share the preview's animation frame and draw the exact final scale once.
  function advance(dt, calm) {
    if (zoom === target) return false;
    elapsed += dt;
    const t = calm ? 1 : Math.min(1, elapsed / 160);
    zoom = t === 1 ? target : target + (from - target) * (1 - t) ** 3;
    return true;
  }
  function reset(announce = true) {
    remainder = 0;
    setLevel(entryPercent, announce);
    if (!announce) zoom = target;
  }
  return { advance, reset };
}
