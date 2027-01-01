import test from 'node:test';
import assert from 'node:assert/strict';
import { MONSTER_TYPES, QUEEN_BOSS, withLevelBreak } from '../../src/data/slime.ts';
import { applyShieldHit, levelBreak } from '../../src/rules/monster-shield.ts';
import { meadowVariants } from '../../src/data/meadow-levels.ts';

test("G6.190 · no jump up at a new tier and room for both rings", () => {
  for (let lv=1; lv<=100; lv++) {
    const {stunMs,bonusPct}=levelBreak(lv);
    assert.ok(stunMs<=levelBreak(lv-1).stunMs && stunMs>=400);
    assert.ok(bonusPct<=levelBreak(lv-1).bonusPct && bonusPct>=14);
    assert.ok(bonusPct+6<=30);
  }
  assert.deepEqual(levelBreak(1),{stunMs:950,bonusPct:24});
  assert.deepEqual(levelBreak(47),{stunMs:582,bonusPct:15});
  assert.deepEqual(levelBreak(80),{stunMs:400,bonusPct:14});
});

test("G6.190 · all active types, bosses, closed Queen and scaled meadow sites", () => {
  const active=Object.values(MONSTER_TYPES);
  assert.ok(active.length>=249 && active.some(d=>d.boss));
  for (const d of active) assert.equal(withLevelBreak(d),d);
  for (const d of [...active,QUEEN_BOSS,...meadowVariants().map(x=>x.def)]) {
    const adjusted=withLevelBreak(d);
    const shield=adjusted.shield!;
    assert.equal(shield.max,d.shield!.max);
    assert.equal(adjusted.skillStunMs,d.skillStunMs??d.shield!.stunMs);
    assert.deepEqual(shield,{...d.shield!,...levelBreak(d.level)});
    const t={hp:5000,shield:1,stunUntil:0};
    const h=applyShieldHit(t,shield,100,500);
    assert.equal(h.bonusPct,0);
    assert.equal(h.stunUntil,500+shield.stunMs);
    const broken={hp:h.hpAfter,shield:0,stunUntil:h.stunUntil};
    assert.equal(applyShieldHit(broken,shield,100,h.stunUntil-1).dealt,100+shield.bonusPct);
    assert.equal(applyShieldHit(broken,shield,100,h.stunUntil).dealt,100);
  }
});
