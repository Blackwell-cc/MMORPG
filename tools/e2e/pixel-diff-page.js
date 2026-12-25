// (G18.86) สำเนา JS ล้วนของ packages/client/src/art/hud/hotbar-pixels.ts (สาขา claude/lighter-hud) ให้เครื่องมือ e2e ฉีดลงหน้าเกม
// เทียบสีที่เห็นจริง (คูณความทึบแล้ว) · ตารางช่องที่ต่าง · ภาพซูม เดิม | ใหม่ | แผนที่ต่าง
function visibleDiff(a, b, i) {
  const aa = a[i + 3], ba = b[i + 3];
  let m = Math.abs(aa - ba);
  for (let k = 0; k < 3; k++) m = Math.max(m, Math.abs(Math.round((a[i + k] * aa) / 255) - Math.round((b[i + k] * ba) / 255)));
  return m;
}
function diffImages(a, b, width, height, tol = 1, cw = 40, ch = 20) {
  const cols = Math.ceil(width / cw);
  const grid = new Map();
  let any = 0, over = 0, max = 0, rawMax = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      for (let k = 0; k < 4; k++) rawMax = Math.max(rawMax, Math.abs(a[i + k] - b[i + k]));
      const d = visibleDiff(a, b, i);
      if (!d) continue;
      any++;
      if (d > max) max = d;
      if (d <= tol) continue;
      over++;
      const key = Math.floor(y / ch) * cols + Math.floor(x / cw);
      const cell = grid.get(key) ?? grid.set(key, { x: (key % cols) * cw, y: Math.floor(key / cols) * ch, w: cw, h: ch, count: 0, max: 0 }).get(key);
      cell.count++;
      if (d > cell.max) cell.max = d;
    }
  const cells = [...grid.values()].sort((p, q) => q.max - p.max || q.count - p.count).slice(0, 12);
  return { width, height, any, over, max, rawMax, tol, cells };
}
function zoomPair(a, b, width, height, cell, scale = 6, margin = 10, tol = 1) {
  const x0 = Math.max(0, cell.x - margin), y0 = Math.max(0, cell.y - margin);
  const w = Math.min(width, cell.x + cell.w + margin) - x0, h = Math.min(height, cell.y + cell.h + margin) - y0;
  const crop = (src, mark) => {
    const out = new ImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = ((y0 + y) * width + x0 + x) * 4, o = (y * w + x) * 4;
        if (mark) {
          const d = visibleDiff(src, mark, i);
          out.data.set(d > tol ? [230, 30, 30, 255] : d ? [240, 200, 40, 255] : [30, 30, 30, 255], o);
        } else out.data.set(src.subarray(i, i + 4), o);
      }
    return out;
  };
  const gap = 8;
  const zoom = document.createElement("canvas");
  zoom.width = (w * 3 + gap * 2) * scale;
  zoom.height = h * scale;
  const zc = zoom.getContext("2d");
  for (let y = 0; y < zoom.height; y += 12) for (let x = 0; x < zoom.width; x += 12) {
    zc.fillStyle = (x / 12 + y / 12) % 2 ? "#8a8a8a" : "#b8b8b8";
    zc.fillRect(x, y, 12, 12);
  }
  zc.imageSmoothingEnabled = false;
  const tmp = document.createElement("canvas");
  tmp.width = w;
  tmp.height = h;
  const tc = tmp.getContext("2d");
  [crop(a), crop(b), crop(a, b)].forEach((img, k) => {
    tc.clearRect(0, 0, w, h);
    tc.putImageData(img, 0, 0);
    zc.drawImage(tmp, 0, 0, w, h, k * (w + gap) * scale, 0, w * scale, h * scale);
  });
  return zoom.toDataURL("image/png");
}
