import test from "node:test";
import assert from "node:assert/strict";
import { MONSTER_TYPES } from "../../src/data/slime.ts";
import { PINE_TYPES } from "../../src/data/pine-monsters.ts";
import { SHIELD_FLOW } from "../../src/data/group-combat.ts";
import { applyShieldHit } from "../../src/rules/monster-shield.ts";

test("Bell Pines · split damage, interrupt and exact end of the bonus for every level", () => {
  assert.equal(PINE_TYPES.length, 13);
  assert.equal(SHIELD_FLOW.refillAfterStunMs, 5000);
  for (const def of PINE_TYPES) {
    const shield = MONSTER_TYPES[def.typeId]!.shield!;
    const lv = def.level!;
    const target = { hp: def.maxHp, shield: shield.max, stunUntil: 0 };
    const a = applyShieldHit(target, shield, 100, 1000);
    assert.deepEqual([a.absorbed, a.dealt], [65, 35], def.typeId);
    const b = applyShieldHit({ hp: a.hpAfter, shield: a.shieldAfter, stunUntil: 0 },
      shield, Math.ceil(a.shieldAfter / 0.65), 1500);
    assert.ok(b.broke && !b.killed, def.typeId);
    assert.equal(b.stunUntil, 1500 + 950 - 8 * (lv - 1), def.typeId);
    const broken = { hp: b.hpAfter, shield: 0, stunUntil: b.stunUntil };
    assert.equal(applyShieldHit(broken, shield, 100, b.stunUntil - 1).dealt, 124 - Math.floor(lv / 5), def.typeId);
    assert.equal(applyShieldHit(broken, shield, 100, b.stunUntil).dealt, 100, def.typeId);
  }
});
