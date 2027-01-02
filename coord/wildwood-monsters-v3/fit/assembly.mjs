import { fitSpec } from './bindings.mjs';
export const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// Assign each pixel once, including partially transparent outlines. Sampling independently
// antialiased clips at different zooms produced gaps even when both curves were identical.
export function split(source, spec) {
  const { width: w, height: h } = source,
    buffer = canvas(w, h),
    c = buffer.getContext('2d', { willReadFrequently: true });
  c.drawImage(source, 0, 0);
  const src = c.getImageData(0, 0, w, h).data;
  const owner = new Uint8Array(w * h),
    keys = ['robe', ...Object.keys(spec.masks)];
  for (const [j, key] of keys.entries()) {
    if (!j) continue;
    c.clearRect(0, 0, w, h);
    c.fill(new Path2D(spec.masks[key]));
    const m = c.getImageData(0, 0, w, h).data;
    for (let k = 0; k < owner.length; k++) if (m[k * 4 + 3] >= 128) owner[k] = j;
  }
  return Object.fromEntries(
    keys.map((key, j) => {
      let x = w,
        y = h,
        r = 0,
        b = 0,
        n = 0;
      for (let k = 0; k < owner.length; k++)
        if (owner[k] === j && src[4 * k + 3]) {
          const u = k % w,
            v = Math.floor(k / w);
          x = Math.min(x, u);
          r = Math.max(r, u);
          y = Math.min(y, v);
          b = Math.max(b, v);
          n++;
        }
      if (!n) throw Error('Missing part ' + key);
      const tile = canvas(r - x + 1, b - y + 1),
        t = tile.getContext('2d'),
        pixels = t.createImageData(tile.width, tile.height);
      for (let v = y; v <= b; v++)
        for (let u = x; u <= r; u++) {
          const k = v * w + u;
          if (owner[k] !== j) continue;
          const d = ((v - y) * tile.width + u - x) * 4;
          for (let ch = 0; ch < 4; ch++) pixels.data[d + ch] = src[4 * k + ch];
        }
      t.putImageData(pixels, 0, 0);
      return [key, { tile, x, y, n }];
    }),
  );
}

function lining(c, i, mask, held) {
  const body = !!(mask & 2),
    legs = !!(mask & 4);
  const paint = (path, color, edge = 0) => {
    const p = new Path2D(path);
    c.fillStyle = color;
    c.fill(p);
    if (edge) {
      c.strokeStyle = '#25161c';
      c.lineWidth = edge;
      c.stroke(p);
    }
  };
  // Underlaps are revealed by switching a slot. Never leave the shaft printed on the cloak.
  if (!(held & 1) || !(mask & 8) || !body) {
    if (i) {
      paint('M312 911Q374 822 451 784L431 947 379 1018 352 1031 351 950Z', body ? '#681829' : '#6b1830');
      paint('M329 915L380 871 389 912 343 981 358 922Z', '#902039');
    } else {
      paint('M362 864L457 789 466 968 420 989 383 1024 365 984Z', body ? '#253e25' : '#e9c8a0');
      paint('M365 866L448 797 444 811 360 882Z', '#f8b942');
    }
  }
  if (!(held & 2) || !(mask & 16) || !body) {
    const fabric = i ? '#422734' : body ? '#21432c' : '#3b396c';
    paint(
      i
        ? 'M774 573L893 540 924 581 956 699 922 797 865 809 794 778Z'
        : 'M776 561L887 550 921 629 932 748 888 780 808 747Z',
      fabric,
      7,
    );
    paint(
      i ? 'M795 596L856 549 884 554 803 622Z' : 'M795 579L872 550 886 560 802 603Z',
      i ? '#c78556' : '#eca631',
    );
    paint(
      i ? 'M813 592L875 640 891 735 842 788 792 747Z' : 'M805 612L864 643 873 726 830 753 792 698Z',
      i ? '#331d26' : body ? '#143327' : '#2f2a4d',
    );
  }
  if (!body)
    paint(
      i ? 'M765 598L889 597 941 747 972 868 827 812Z' : 'M786 601L893 603 935 757 963 878 798 817Z',
      i ? '#391526' : '#2b255e',
      6,
    );
  if (body !== legs || !body) {
    for (const x of [565, 809]) {
      c.save();
      c.translate(x, 0);
      const cloth = c.createLinearGradient(-84, 940, 75, 998);
      const colors = legs
        ? i
          ? ['#261923', '#553946', '#24151b']
          : ['#14281f', '#305237', '#0e251b']
        : ['#30191d', '#805145', '#452428'];
      colors.forEach((v, j) => cloth.addColorStop(j / 2, v));
      paint(
        'M-72 864Q0 836 71 897L78 972Q87 995 68 1016L55 1067 -56 1067 -70 1022Q-92 996 -76 971Z',
        cloth,
        8,
      );
      paint('M-76 982Q-58 1015 28 991Q-44 1020 -54 1016L-42 1040 -67 1025Z', '#1e101a8a');
      paint('M-61 1035Q-41 1009 -5 1017L54 1032 58 1062Q-7 1024 -58 1051Z', legs ? colors[2] : '#633932', 4);
      c.restore();
    }
  }
  if (!!(mask & 1) !== body || !body)
    paint(
      i ? 'M573 404L788 430 827 507 646 544 578 496Z' : 'M636 417L776 422 771 515 667 520Z',
      i ? '#351a29' : '#3c3326',
    );
}

export function assemble(i, mask, held, parts, original, out) {
  const spec = fitSpec[i],
    c = out.getContext('2d', { willReadFrequently: true });
  c.clearRect(0, 0, out.width, out.height);
  const put = (key) => {
    const t = parts[key];
    if (t) c.drawImage(t.tile, t.x, t.y);
  };
  const old = (key) => {
    const [path, x, y, u, v, k] = spec.old[key];
    c.save();
    c.translate(u, v);
    c.scale(k, k);
    c.translate(-x, -y);
    c.clip(new Path2D(path));
    if (key === 'body') {
      const region = new Path2D();
      region.rect(0, 0, original.width, original.height);
      // Cut out only the old pole where it crosses the old cloak.
      region.addPath(
        new Path2D(
          i
            ? 'M167 329L193 325 211 488 218 513 209 536 210 566 185 564 188 538 178 511 182 487Z'
            : 'M202 318L227 316 230 373 238 387 231 401 236 520 214 520 206 400 198 387 206 374Z',
        ),
      );
      c.clip(region, 'evenodd');
    }
    c.drawImage(original, 0, 0);
    c.restore();
  };
  lining(c, i, mask, held);
  if (mask & 2) put('cape');
  else {
    c.fillStyle = i ? '#6d1626' : '#f2d295';
    c.fill(new Path2D(i ? 'M317 846L415 772 439 976 350 1017Z' : 'M348 887L445 820 452 1035 356 989Z'));
  }
  if (!(mask & 2)) {
    c.fillStyle = i ? '#5d1320' : '#af8268';
    c.fill(
      new Path2D(
        i
          ? 'M450 796L872 801 918 976 759 1038 637 1022 419 1009Z'
          : 'M488 822L885 818 950 990 850 1005 751 1091 708 1070 511 1020Z',
      ),
    );
  }
  if (!(mask & 4))
    for (const x of [565, 809]) {
      c.fillStyle = '#533031';
      c.strokeStyle = '#21141a';
      c.lineWidth = 6;
      c.beginPath();
      c.roundRect(x - 51, 974, 102, 145, 27);
      c.fill();
      c.stroke();
    }
  for (const k of ['near', 'far']) (mask & 4 ? put : old)(k);
  if (mask & 2 && !(mask & 4)) {
    for (const x of [565, 809]) {
      c.save();
      c.translate(x, 0);
      const leather = c.createLinearGradient(-70, 0, 66, 0);
      ['#301620', '#965f49', '#502927'].forEach((v, j) => leather.addColorStop(j / 2, v));
      c.fillStyle = leather;
      c.strokeStyle = '#251218';
      c.lineWidth = 7;
      const rim = new Path2D('M-68 1013Q-7 992 62 1014L55 1069Q0 1042 -59 1064Z');
      c.fill(rim);
      c.stroke(rim);
      c.strokeStyle = '#b87148';
      c.lineWidth = 3;
      c.stroke(new Path2D('M-64 1021Q0 1002 57 1022'));
      c.restore();
    }
  }
  if (mask & 2) {
    put('robe');
    put('sleeve');
    put('collar');
  } else old('body');
  if (!(held & 2)) {
    const silk = c.createLinearGradient(791, 587, 947, 731);
    (i
      ? ['#1e101c', '#683949', '#3a2330', '#20111a']
      : mask & 2
        ? ['#b57a3b', '#fff4d9', '#eed3ab', '#b17e4c']
        : ['#926344', '#fff4e2', '#e6b38b', '#9b6b47']
    ).forEach((v, j) => silk.addColorStop(j / 3, v));
    const path = (d, f, w = 6, stroke = '#24131a') => {
      c.fillStyle = f;
      c.strokeStyle = stroke;
      c.lineWidth = w;
      const p = new Path2D(d);
      c.fill(p);
      if (w) c.stroke(p);
    };
    path('M803 582Q884 544 914 594Q949 652 950 727L908 798Q855 811 807 753Q854 682 803 582Z', silk);
    path('M813 594Q872 549 909 592L913 613Q870 578 816 617Z', i ? '#d7935e' : '#f3b745', 4);
    path('M847 678Q865 637 932 665Q966 680 948 756L910 793Q872 794 840 754Z', i ? '#cc855c' : '#edaa32');
    path(
      'M856 682Q878 646 929 677Q954 690 944 741L909 778Q885 781 850 748Z',
      i ? '#311b26' : mask & 2 ? '#24422d' : '#302644',
      4,
    );
  }
  (mask & 1 ? put : old)('head');
  put('face');
  if (held & 1) {
    if (mask & 8) {
      put('main');
      put('lamp');
    } else old('main');
  }
  if (held & 2) (mask & 16 ? put : old)('off');
  put('glove');
  if (held & 2) put('fingers');
  else {
    c.save();
    c.translate(889, 718);
    c.rotate(-0.68);
    c.translate(-spec.grip[0], -spec.grip[1]);
    put('glove');
    c.restore();
  }
  return out;
}
