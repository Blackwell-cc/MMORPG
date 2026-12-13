// Read-only samples against the project's route planner on Node 24.
// The renderer consumes just the selected point and the result of the plan.
import { registerHooks } from 'node:module';
import assert from 'node:assert/strict';

const shared = new URL('../../packages/shared/src/', import.meta.url);
const alias = '@upclass/shared/';
const hook = registerHooks({
  resolve(id, context, next) {
    if (id.startsWith(alias)) return { shortCircuit: true, url: new URL(id.slice(alias.length), shared).href };
    return next(id, context);
  },
});
const { ClickMover } = await import('../../packages/client/src/logic/click-move.ts');
const { PLAYER } = await import('../../packages/shared/src/data/player.ts');
const { MEADOW_01, TOWN_01 } = await import('../../packages/shared/src/data/maps.ts');
const { compileCollision, isBlocked } = await import('../../packages/shared/src/rules/collision.ts');
hook.deregister();

export const speed = PLAYER.walkSpeed;
const of = ([x, y]) => ({ x, y });
export function samples() {
  const meadow = compileCollision(MEADOW_01);
  const town = compileCollision(TOWN_01);
  const mover = new ClickMover({ radius: PLAYER.bodyRadius });

  function plan(map, start, clicked, expected, result) {
    const origin = of(start);
    const click = of(clicked);
    const world = map === 'town' ? town : meadow;
    mover.setWorld(world);
    assert.equal(isBlocked(world, origin.x, origin.y, PLAYER.bodyRadius), false);
    assert.equal(mover.start(origin, { ...click, kind: 'ground' }, 0), true);
    const grid = mover.grid();
    const end = mover.route.at(-1);
    assert.deepEqual(end, of(expected));
    assert.equal(grid.cellOf(end) === grid.cellOf(click) ? 'direct' : 'adjusted', result);
    assert.equal(isBlocked(world, end.x, end.y, PLAYER.bodyRadius), false);
    // The review clip uses only the two straight paths below.
    assert.equal(mover.route.length, 2);
    assert.equal(end.y, origin.y);
    return { map, origin, click, marker: { ...end, result }, simulated: false };
  }

  const bridge = plan('meadow', [4312,2312], [4568,2312], [4568,2312], 'direct');
  const bank = plan('meadow', [4216,2072], [4500,2110], [4456,2072], 'adjusted');
  const square = plan('town', [3672,1368], [3960,1368], [3960,1368], 'direct');

  // Explicit negative fixture. The real maps often relocate a blocked click.
  // Do not label this as a real obstruction at the illustrated village point.
  const synthetic = { ...town, rects: [{ x0: 3100, x1: 5100, y0: 500, y1: 2300 }], circles: [] };
  mover.setWorld(synthetic);
  const ok = mover.start({ x: 2808, y: 1368 }, { ...square.click, kind: 'ground' }, 0);
  assert.equal(ok, false);
  assert.equal(mover.lastStop, 'no-route');
  const failure = { ...square, marker: { ...square.click, result: mover.lastStop }, simulated: true };
  return { bridge, bank, failure, square };
}
