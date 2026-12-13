import { bake, inputs } from './bake.mjs';
import { connect, trace, distance, cell } from './trail.mjs';
import { gap } from '../village-v69/world.mjs';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
bake();
for (const town of [false, true]) {
  const { map, goal, blocks } = inputs(town);
  const area = town ? 'town-01' : 'meadow-01';
  const f = readFileSync(new URL('dist/' + area + '.bin', import.meta.url));
  const safe = (x, y) => !blocks.some((b) => gap(x, y, b) < 16);
  const test = town ? { ...map.links[0].arrive, id: 'arrival' } : { ...map.spawn, id: 'spawn' };
  const points = [test, ...map.landmarks.filter((p) => p.id !== 'cave')];
  let min = Infinity,
    checks = 0;
  for (const p of points) {
    const key = connect(f, p, safe);
    assert.ok(key >= 0, p.id);
    const list = [p, ...trace(f, key).slice(f[cell(p.x, p.y)] ? 1 : 0), goal];
    const bridge = [];
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1],
        b = list[i],
        n = Math.ceil(distance(a, b) / 4);
      const near = blocks.filter((o) => gap(a.x, a.y, o) < distance(a, b) + 72);
      for (let j = 0; j <= n; j++) {
        const x = a.x + ((b.x - a.x) * j) / n,
          y = a.y + ((b.y - a.y) * j) / n;
        for (const o of near) {
          const d = gap(x, y, o);
          min = Math.min(min, d);
          assert.ok(d >= 16, [area, p.id, x, y, o.id, d].join('/'));
        }
        if (!town && Math.abs(x - 4500) <= 12 && Math.abs(y - 2304) < 100) bridge.push(y);
        checks++;
      }
    }
    if (p.id === 'spawn') assert.ok(bridge.length > 0, 'bridge');
    if (p === test)
      console.log(
        area,
        list.map((p) => [p.x, p.y]),
      );
  }
  console.log('Checked', points.length, 'starts,', checks, 'samples, min clearance', min);
}
