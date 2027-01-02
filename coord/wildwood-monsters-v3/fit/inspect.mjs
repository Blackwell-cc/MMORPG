import { canvas } from './assembly.mjs';
export function verify(sources, fitted, compose, errors) {
  const checks = [];
  for (const [i, source] of sources.entries()) {
    const { width: w, height: h } = source,
      ref = canvas(w, h),
      c = ref.getContext('2d', { willReadFrequently: true });
    c.drawImage(source, 0, 0);
    const target = c.getImageData(0, 0, w, h).data;
    const pixels = (mask, held) => compose(i, mask, held).getContext('2d').getImageData(0, 0, w, h).data;
    const actual = pixels(31, 3);
    let lost = 0,
      extra = 0,
      diff = 0,
      total = 0;
    for (let j = 0; j < target.length; j += 4) {
      if (target[j + 3] > 0) total++;
      if (actual[j + 3] < target[j + 3]) lost++;
      if (actual[j + 3] > target[j + 3]) extra++;
      if (target[j + 3] === 255 && [0, 1, 2].some((k) => target[j + k] !== actual[j + k])) diff++;
    }
    const noStaff = pixels(31, 2),
      noBook = pixels(31, 1);
    const probes = (points, frame) => points.map(([x, y]) => frame[4 * (y * w + x) + 3]);
    const lining = probes(
      i
        ? [
            [370, 862],
            [377, 908],
            [382, 935],
          ]
        : [
            [405, 861],
            [409, 917],
            [411, 975],
          ],
      noStaff,
    );
    const wrist = probes(
      i
        ? [
            [815, 679],
            [854, 703],
            [888, 716],
          ]
        : [
            [809, 670],
            [840, 688],
            [875, 717],
          ],
      noBook,
    );
    const clear = probes(
      i
        ? [
            [322, 490],
            [395, 335],
            [398, 1141],
          ]
        : [
            [398, 485],
            [399, 202],
            [409, 1134],
          ],
      noStaff,
    );
    const layerPixels = Object.fromEntries(Object.entries(fitted[i]).map(([k, t]) => [k, t.n]));
    const record = { i, lost, extra, diff, total, layerPixels, lining, wrist, clear };
    if (
      lost ||
      extra ||
      diff ||
      lining.concat(wrist).some((v) => v < 250) ||
      clear.some((v) => v > 0) ||
      Object.values(layerPixels).reduce((a, b) => a + b, 0) !== total
    )
      errors.push(record);
    checks.push(record);
  }
  return checks;
}
