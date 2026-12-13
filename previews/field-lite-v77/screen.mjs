// Runs inside a local, offline Chrome page. No server or game dependency.
export async function inspectFrames({ s, images }) {
  const pair = await Promise.all(images.map(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    if (img.naturalWidth !== s.size[0] || img.naturalHeight !== s.size[1]) throw Error(s.id + ' size');
    return img;
  }));
  const run = s.id === 'warrior/run';
  const cells = s.cells ?? Array.from({ length: s.frames }, (_, index) => ({
    rect: [run ? (index % 4) * 424 : 0, run ? Math.floor(index / 4) * 512 : 0, ...s.cell],
    anchor: s.anchor,
  }));
  if (cells.length !== s.frames) throw Error(s.id + ' missing cell');
  for (const { rect: [x, y, w, h] } of cells)
    if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > s.size[0] || y + h > s.size[1])
      throw Error(s.id + ' crop out of bounds');
  const hero = s.id.startsWith('warrior/');
  const icon = s.id === 'hud/icons';
  const tests = hero ? [1, -1] : icon ? [24, 52] : [1366, 1920];
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  function draw(c, img, index, opt = 1) {
    const { rect, anchor } = cells[index];
    const [, , w, h] = rect;
    c.save();
    if (hero) {
      c.scale(opt * s.worldScale, s.worldScale);
      c.drawImage(img, ...rect, -anchor[0], -anchor[1], w, h);
    } else if (icon) {
      c.drawImage(img, ...rect, -opt / 2, -opt / 2, opt, opt);
    } else {
      c.filter = 'saturate(65%) brightness(95%)';
      c.drawImage(img, 0, 0, opt, opt === 1366 ? 768 : 1080);
    }
    c.restore();
  }
  // Retain decoded input pairs for the side-by-side evidence sheet.
  globalThis.review ??= {};
  globalThis.review[s.id] = { pair, draw };
  const scores = [];
  for (const opt of tests) {
    const width = canvas.width = hero ? 192 : opt;
    const height = canvas.height = hero ? 192 : icon ? opt : opt === 1366 ? 768 : 1080;
    for (let i = 0; i < cells.length; i++) {
      const [a, b] = pair.map((img) => {
        ctx.clearRect(0, 0, width, height);
        ctx.save();
        if (hero) ctx.translate(96, 148);
        else if (icon) ctx.translate(opt / 2, opt / 2);
        draw(ctx, img, i, opt);
        ctx.restore();
        return ctx.getImageData(0, 0, width, height).data;
      });
      let error = 0, weight = 0;
      for (let p = 0; p < a.length; p += 4) {
        if (a[p + 3] !== b[p + 3]) throw Error(s.id + ' canvas alpha at ' + i);
        const w = (a[p + 3] / 255) ** 2;
        const r = a[p] - b[p], g = a[p + 1] - b[p + 1], blue = a[p + 2] - b[p + 2];
        error += w * (r * r + g * g + blue * blue) / 3;
        weight += w;
      }
      if (!weight) throw Error(s.id + ' empty cell ' + i);
      scores.push({ opt, i, db: +(10 * Math.log10(255 ** 2 * weight / error)).toFixed(2) });
    }
  }
  scores.sort((a, b) => a.db - b.db);
  return {
    cells: cells.length, checks: scores.length, minRgbDb: scores[0].db, lowestCell: scores[0].i,
    cases: tests.map((opt) => ({
      render: hero ? (opt > 0 ? 'right' : 'left') : icon ? opt + 'px' : opt + 'px wide',
      minRgbDb: scores.find((v) => v.opt === opt).db,
    })),
  };
}

export async function comparison(fontData) {
  const face = await new FontFace('PromptReview', 'url(' + fontData + ')').load();
  document.fonts.add(face);
  const canvas = document.createElement('canvas');
  canvas.width = 942;
  canvas.height = 764;
  const c = canvas.getContext('2d');
  c.fillStyle = '#19332e';
  c.fillRect(0, 0, canvas.width, canvas.height);
  const caption = (str, x, y, size, color) => {
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = size + 'px PromptReview';
    c.fillText(str, x, y);
  };
  const { review } = globalThis;
  const hero = ['warrior/run', 'warrior/combo', 'warrior/between'];
  for (let side = 0; side < 2; side++) {
    const left = 18 + side * 462;
    caption(side ? 'WebP  V77' : 'ต้นฉบับ PNG', left + 222, 31, 23, '#f7dd9d');
    function region(y, h, fn) {
      c.save();
      c.translate(left, y);
      c.beginPath();
      c.rect(0, 0, 444, h);
      c.clip();
      c.fillStyle = '#4b634e';
      c.fillRect(0, 0, 444, h);
      fn();
      c.restore();
    }
    region(94, 174, () => {
      c.save();
      c.translate(-735, -365);
      const field = review['hud/meadow'];
      field.draw(c, field.pair[side], 0, 1920);
      c.restore();
      hero.forEach((key, i) => {
        c.save();
        c.translate([81, 218, 348][i], 146);
        review[key].draw(c, review[key].pair[side], [3, 4, 2][i]);
        c.restore();
      });
    });
    region(315, 80, () => {
      const icons = review['hud/icons'];
      [0, 2, 3, 9, 15, 22, 24].forEach((id, i) => {
        c.save();
        c.translate(36 + i * 62, 40);
        icons.draw(c, icons.pair[side], id, 52);
        c.restore();
      });
    });
    region(441, 140, () => {
      hero.forEach((key, i) => {
        const [x, y] = [[141, 63], [553, 462], [214, 93]][i];
        c.drawImage(review[key].pair[side], x, y, 148, 140, i * 148, 0, 148, 140);
      });
    });
    region(629, 112, () => {
      c.drawImage(review['hud/meadow'].pair[side], 21, 34, 444, 112, 0, 0, 444, 112);
    });
  }
  for (const [str, y] of [
    ['วิ่ง  •  คอมโบ  •  ท่าเชื่อม    ที่ขนาดแสดงผลในเกม', 72],
    ['ไอคอน HUD  ขนาด 52 พิกเซล', 292],
    ['ตัวละครจากแผ่นภาพ ขนาดจริง 1:1', 418],
    ['พื้นหลัง HUD รุ่นเดิม ขนาดจริง 1:1', 605],
  ]) caption(str, 471, y, 17, '#efefd9');
  return canvas.toDataURL('image/png');
}
