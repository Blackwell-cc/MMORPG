import {
  FOREST_GEAR,
  fieldCodes,
  stockOn,
  OUTFIT_03,
  LOOK_BIT,
} from '../../packages/client/src/logic/warrior-look.ts';
import { createRig as native } from '../../packages/client/src/art/world/cleric-ii/rig.mjs';
import { split, canvas } from '../../coord/wildwood-monsters-v3/fit/assembly.mjs';
import { fitSpec } from '../../coord/wildwood-monsters-v3/fit/bindings.mjs';
import dawn from '../../coord/wildwood-monsters-v3/fit/dawn-source.png?url';
import apostate from '../../coord/wildwood-monsters-v3/fit/apostate-source.png?url';
const sets = [],
  rad = Math.PI / 180;
export async function loadSet(id) {
  const image = new Image();
  image.src = [dawn, apostate][id];
  await image.decode();
  const spec = fitSpec[id],
    layers = split(image, spec);
  // Eliminate slivers of adjoining artwork revealed by moving a weapon or leg.
  for (const [key, box] of Object.entries({
    cape: id ? [248, 624, 1008, 1103] : [247, 617, 1015, 1068],
    robe: id ? [442, 491, 922, 1022] : [447, 522, 939, 997],
    sleeve: id ? [358, 548, 630, 752] : [414, 560, 622, 751],
    collar: [416, 444, 934, 656],
    near: [462, 913, 674, 1220],
    far: [691, 923, 925, 1220],
    main: id ? [194, 32, 509, 1208] : [221, 18, 546, 1222],
  })) {
    const t = layers[key],
      ctx = t.tile.getContext('2d');
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillRect(box[0] - t.x, box[1] - t.y, box[2] - box[0], box[3] - box[1]);
    ctx.restore();
  }
  // Join only pieces on the same attachment before scaling. The remaining attachments
  // follow the actual Cleric II gait, cast and equipment state each frame.
  for (const [name, keys] of Object.entries({
    hood: ['head', 'face'],
    coat: ['robe', 'collar'],
    tome: ['off', 'fingers'],
  })) {
    const all = keys.map((key) => layers[key]).filter(Boolean);
    const x = Math.min(...all.map((t) => t.x)),
      y = Math.min(...all.map((t) => t.y));
    const tile = canvas(
      Math.max(...all.map((t) => t.x + t.tile.width)) - x,
      Math.max(...all.map((t) => t.y + t.tile.height)) - y,
    );
    for (const part of all) tile.getContext('2d').drawImage(part.tile, part.x - x, part.y - y);
    layers[name] = { x, y, tile };
  }
  sets[id] = { layers, spec };
  (window.w01Room ??= {}).loaded = true;
}
function place(c, p, a, fn) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(a * rad);
  fn();
  c.restore();
}
function line(c, a, b, width, palette) {
  const d = Math.hypot(a.x - b.x, a.y - b.y);
  place(c, a, Math.atan2(b.y - a.y, b.x - a.x) / rad, () => {
    const fill = c.createLinearGradient(0, -width / 2, 0, width / 2);
    palette.forEach((color, i) => fill.addColorStop(i / (palette.length - 1), color));
    c.lineWidth = 2.2;
    c.fillStyle = fill;
    c.strokeStyle = '#271920';
    c.beginPath();
    c.roundRect(-width * 0.32, -width / 2, d + width * 0.64, width, width * 0.43);
    c.fill();
    c.stroke();
  });
}
export function createRig(images) {
  const rig = native(images),
    stock = rig.draw;
  const rest = [rig.pose(0), rig.pose(1)];
  function paint(c, id, r, opts, selected) {
    const { spec: s, layers } = sets[id],
      base = rest[id],
      k = (-base.anchor.y - (id ? 0 : 2)) / (s.floor - s.neck[1]);
    const pos = ([x, y]) => ({
      x: base.anchor.x + (x - s.neck[0]) * k,
      y: base.anchor.y + (y - s.neck[1]) * k,
    });
    const point = (p, ref, at) => ({ x: p.x + at.x - ref.x, y: p.y + at.y - ref.y });
    const attach = (key, p, origin, angle = 0, scale = 1) => {
      const { tile, x, y } = layers[key];
      place(c, p, angle, () => {
        c.scale(k * scale, k * scale);
        c.drawImage(tile, x - origin[0], y - origin[1]);
      });
    };
    const bodyOrigin = [s.neck[0] + (base.body.x - base.anchor.x) / k, s.floor + base.body.y / k];
    const turn = r.body.a - base.body.a;
    const mounted = (at) => {
      const a = turn * rad,
        x = (at[0] - bodyOrigin[0]) * k,
        y = (at[1] - bodyOrigin[1]) * k;
      return {
        x: r.body.x + x * Math.cos(a) - y * Math.sin(a),
        y: r.body.y + x * Math.sin(a) + y * Math.cos(a),
      };
    };
    const right = point(r.right, base.right, pos(s.grip)),
      left = point(r.left, base.left, pos(s.tome));
    const arm = id ? ['#241921', '#5c3644', '#392334'] : ['#ac7440', '#fff9de', '#d69c58'];
    const pants = id ? ['#22131d', '#50323c', '#2a1926'] : ['#102517', '#38563a', '#17301f'];
    const swivel = turn + r.trail * 0.24;
    const path = (d, f) => {
      c.fillStyle = f;
      c.fill(new Path2D(d));
    };
    const replacePart = (part) => {
      const slot =
        {
          cape: 'body',
          back: 'body',
          collar: 'body',
          near: 'legs',
          far: 'legs',
          staff: 'right-hand',
          book: 'left-hand',
        }[part] ?? part;
      if (!selected.has(slot)) return false;
      if (part === 'cape') {
        place(c, r.body, swivel, () => {
          c.scale(k, k);
          c.translate(-bodyOrigin[0], -bodyOrigin[1]);
          const cape = c.createLinearGradient(330, 750, 904, 996);
          (id
            ? ['#7d1932', '#45101f', '#290e1a', '#571225']
            : ['#446138', '#1a2c20', '#283c21', '#3f5a32']
          ).forEach((v, j) => cape.addColorStop(j / 3, v));
          const under = new Path2D(
            id
              ? 'M307 918Q484 737 572 600L821 588 959 893 919 890 927 1005 865 960 830 1027 750 977 698 1040 690 997 599 1014 556 970 431 1043 449 982 334 1048 377 901Z'
              : 'M325 904Q522 756 561 595L852 597 947 974Q713 1104 410 985L366 1010Z',
          );
          c.strokeStyle = '#21181c';
          c.lineWidth = 7;
          c.stroke(under);
          c.fillStyle = cape;
          c.fill(under);
          path(
            id ? 'M335 905L422 815 388 896 354 944Z' : 'M348 889L453 792 446 811 348 904Z',
            id ? '#8d2537' : '#e7af4e',
          );
        });
        attach('cape', r.body, bodyOrigin, swivel);
      } else if (slot === 'legs') {
        const key = part;
        const leg = r[key],
          ref = base[key].ankle,
          at = leg.ankle;
        const socket = [s.neck[0] + (ref.x - base.anchor.x) / k, s.floor + ref.y / k];
        const boot = pos([key === 'far' ? 812 : 560, id ? 1010 : 1008]);
        const roll = (at.a - ref.a) * rad,
          bx = boot.x - ref.x,
          by = boot.y - ref.y;
        const shin = {
          x: at.x + bx * Math.cos(roll) - by * Math.sin(roll),
          y: at.y + bx * Math.sin(roll) + 5,
        };
        const knee = { x: shin.x * 0.78 + leg.knee.x * 0.22, y: shin.y - 12 };
        line(c, leg.hip, knee, 40, pants);
        line(c, knee, shin, 33, pants);
        attach(key, at, socket, at.a - ref.a);
      } else if (part === 'back') {
        line(c, r.rear, r.crook, 39, arm);
        line(c, r.crook, left, 34, arm);
        place(c, r.body, turn, () => {
          c.scale(k, k);
          c.translate(-bodyOrigin[0], -bodyOrigin[1]);
          path(
            id
              ? 'M581 527L841 523 926 651 887 818 804 730 660 733 501 619Z'
              : 'M535 560L858 548 925 734 834 767 757 671 610 702Z',
            id ? '#452432' : '#284733',
          );
        });
      } else if (part === 'body') {
        line(
          c,
          { x: r.anchor.x, y: r.anchor.y - 9 },
          { x: r.anchor.x, y: r.anchor.y + 14 },
          34,
          id ? ['#371d2c', '#6d4138'] : ['#372c1d', '#c4885e'],
        );
        const shoulder = mounted(id ? [582, 590] : [580, 606]);
        line(c, shoulder, r.elbow, 36, arm);
        line(c, r.elbow, right, 26, arm);
        const angle = Math.atan2(shoulder.y - right.y, shoulder.x - right.x) / rad;
        const neutral = Math.atan2((id ? 590 : 606) - s.grip[1], (id ? 582 : 580) - s.grip[0]) / rad;
        if (r.cast && r.cast.blend > 0.25) {
          const a = Math.atan2(r.elbow.y - right.y, r.elbow.x - right.x) / rad;
          attach('sleeve', right, s.grip, a - neutral, 0.78);
        } else attach('sleeve', right, s.grip, angle - neutral);
        attach('coat', r.body, bodyOrigin, turn);
      } else if (part === 'head') {
        attach('hood', r.anchor, s.neck, r.anchor.a - base.anchor.a);
      } else if (part === 'book') {
        attach('tome', left, s.tome, r.left.a - base.left.a);
      } else if (part === 'staff') {
        const roll = r.right.a - base.right.a;
        attach('main', right, s.grip, roll);
        if (id) {
          const hook = [403, 225],
            x = (hook[0] - s.grip[0]) * k,
            y = (hook[1] - s.grip[1]) * k,
            a = roll * rad;
          const pivot = {
            x: right.x + x * Math.cos(a) - y * Math.sin(a),
            y: right.y + x * Math.sin(a) + y * Math.cos(a),
          };
          const swing = r.cast ? roll + (r.sway - roll) * r.cast.blend : r.sway + roll * 0.65;
          attach('lamp', pivot, hook, swing);
        }
        attach('glove', right, s.grip, r.right.a - base.right.a);
      }
      return true;
    };
    stock(c, id, r, { ...opts, replacePart });
  }
  rig.draw = (c, id, r, opts = {}) => {
    const room = window.w01Room;
    if (!room?.set || !sets[id]) return stock(c, id, r, opts);
    const bits = opts.bits ?? 0;
    const selected = new Set();
    for (const [slot, code] of (room.codes ??= Object.entries(room.set).map(([slot, item]) => [
      slot,
      fieldCodes[FOREST_GEAR.findIndex((g) => g.id === item)],
    ]))) {
      if (code.matches(bits)) selected.add(slot);
    }
    for (const slot of ['body', 'legs'])
      rig.outfit[slot] =
        !selected.has(slot) && !!(stockOn(bits, slot) || bits & (OUTFIT_03[slot] | LOOK_BIT[slot]));
    const render = (ctx, i, pose, o) => paint(ctx, i, pose, o, selected);
    render(c, id, r, opts);
    if (opts.portrait) return;
    room.slots = [...selected];
    room.draws++;
    room.pose = { moving: r.m, cast: !!r.cast, staff: !opts.hideStaff, book: !opts.hideBook };
    if (!room.show) return;
    const v = room.lens,
      t = v.getContext('2d');
    t.clearRect(0, 0, v.width, v.height);
    t.save();
    const sign = c.getTransform().a < 0 ? -1 : 1,
      k = r.cast ? 1.06 : 1.34;
    t.translate(v.width / 2 + (r.cast ? -50 : 35) * sign, 620);
    t.scale(sign * k, k);
    render(t, id, r, opts);
    t.restore();
  };
  return rig;
}
