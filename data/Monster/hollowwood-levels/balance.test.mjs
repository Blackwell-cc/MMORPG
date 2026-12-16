import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {catalog,roster,Encounter,trial,goblin} from './encounter.mjs';
import {validate} from '../../../previews/youngleaf-break/rules.mjs';
import {MAX_LEVEL} from '@upclass/shared/data/progression.ts';
import {applyExpGain} from '@upclass/shared/rules/progression.ts';
const file=f=>readFileSync(new URL(f,import.meta.url));
const field=JSON.parse(file('../hollowwood-shapes/field-review/draft.json'));
test('chosen six, exact relative sizing and atlas cells',()=>{
  assert.equal(new Set(roster.map(r=>r.key)).size,6);
  const a=file('skills.png');
  assert.deepEqual([a.readUInt32BE(16),a.readUInt32BE(20)],[1536,1024]);
  for(const [i,r] of roster.entries()){
    const d=r.design,m=field.options[i];
    assert.equal(m.size,[58.3,52.8,57,65,76,80][i]);
    assert.equal(d.visual.heightVsWarrior,Number((m.size/100).toFixed(3)));
    assert.deepEqual([r.name,d.element,d.lore,d.moves[0].name,d.combat.windupMs],[m.n,m.element,m.story,m.move,Math.round(m.time*1000)]);
    assert.deepEqual(d.moves[0].icon.xywh,[i%3*512,Math.floor(i/3)*512,512,512]);
  }
});
for(const [i,r] of roster.entries())test(r.key+' level rows and combat break windows',()=>{
  const d=r.design,rows=d.levelProfiles,c=d.combat;
  validate(r);
  assert.deepEqual(rows.map(p=>p.level),[10+i,11+i,12+i]);
  assert.deepEqual([d.level,d.levelRange.min,d.levelRange.max],[10+i,10+i,12+i]);
  assert.throws(()=>new Encounter(r,d.level-1));
  assert.throws(()=>new Encounter(r,d.level+3));
  assert.deepEqual([c.maxHp,c.shield.max,c.exp,c.stats,c.basicDamage,c.followupDamage],[rows[0].maxHp,rows[0].maxShield,rows[0].exp,rows[0].stats,rows[0].basicDamage,rows[0].followupDamage]);
  assert.deepEqual([d.moves[0].periodMs,d.moves[0].damage],[c.attackPeriodMs,c.basicDamage]);
  for(const [j,p] of rows.entries()){
    if(j)for(const k of ['maxHp','maxShield','basicDamage','exp'])assert(p[k]>rows[j-1][k]);
    const e=new Encounter(r,p.level);
    assert.deepEqual([e.guard.hp,e.guard.shield,e.c.basicDamage,e.c.followupDamage,e.c.exp],[p.maxHp,p.maxShield,p.basicDamage,p.followupDamage,p.exp]);
    if(i===4)assert.equal(p.maxShield,Math.round(catalog.baseShieldByLevel[p.level]*1.35));
    const hit=e.hit('test',p.maxShield,0);
    assert(hit.broke);assert.equal(e.guard.hp,p.maxHp);
    assert.equal(e.hit('test',99,1),null);
    assert.equal(e.hit('bonus',100,c.shield.stunMs-1).dealt,100+c.shield.bonusPct);
    assert.equal(e.hit('after',100,c.shield.stunMs).dealt,100);
    const normal=trial(r,p.level),skill=trial(r,p.level,{skill:true});
    assert(normal.won&&normal.breakAt>0&&normal.hp>0&&skill.won&&skill.spent);
    assert(trial(r,p.level,{dodgeFirst:true,skill:true,delay:300}).won);
    assert.equal(applyExpGain(MAX_LEVEL,0,p.exp).exp,0);
    assert.equal(applyExpGain(9,0,p.exp).exp,p.exp);
  }
});
test('gate opponents match same-level Meadow goblins with a gradual durability step',()=>{
  for(const row of roster[0].design.levelProfiles){
    const ref=goblin.design.levelProfiles.find(v=>v.level===row.level);
    const ratio=(row.maxHp+row.maxShield)/(ref.maxHp+ref.maxShield);
    assert(ratio>=1&&ratio<=1.05);
    assert.equal(row.basicDamage,ref.basicDamage);assert.equal(row.exp,ref.exp+1);
    assert(Math.abs(trial(goblin,row.level).hits-trial(roster[0],row.level).hits)<=1);
  }
});
const start=i=>{
  const e=new Encounter(roster[i],10+i);
  e.hit('open',1,0);assert(e.begin(0));return e;
};
test('log keeps the same HP, damage and visible name while resting',()=>{
  const e=new Encounter(roster[3],14);
  assert(e.hiddenLegs&&e.ability.keepNameplate);assert(!e.begin(0));
  e.hit(1,10,0);assert(!e.hiddenLegs);e.begin(0);
  assert.equal(e.resolve(880,true).damage,28);
});
test('roll resistance stops on miss and recovery has its own non-stacking rate',()=>{
  const e=start(4);
  assert.equal(e.hit(1,10,449).absorbed,10);
  assert.equal(e.hit(2,100,450).absorbed,80);
  assert.equal(e.resolve(950,false).damage,0);
  assert.equal(e.hit(3,10,950).absorbed,15);
  assert.equal(e.shieldPercent(2149),150);
  assert.equal(e.shieldPercent(2150),100);
  const hit=start(4);assert.equal(hit.resolve(950,true).damage,29);
  assert.equal(hit.shieldPercent(951),100);
});
test('BREAK cancels roll, excess damage uses raw HP and cannot apply twice',()=>{
  const e=start(4);
  e.hit(1,143,200);
  const h=e.hit(2,130,950);
  assert.deepEqual([h.broke,h.absorbed,h.dealt],[true,80,30]);
  assert(!e.resolve(950,true));assert(!e.begin(1000));assert(!e.hit(2,130,1000));
  const miss=start(4);miss.resolve(950,false);
  const over=miss.hit(3,160,1000);
  assert.deepEqual([over.absorbed,over.dealt],[223,11]);
});
test('maple first hit, secondary sweep, miss recovery and BREAK',()=>{
  const miss=start(5);assert.equal(miss.resolve(680,false).damage,0);
  assert.equal(miss.exposedUntil,1680);assert.equal(miss.resolve(1140,true),null);
  for(const interrupt of [true,false]){
    const e=start(5);assert.equal(e.resolve(680,true).damage,22);
    assert.equal(e.resolve(1139,true),null);
    if(interrupt)e.hit(1,175,1140);
    assert.equal(e.resolve(1140,true)?.damage??0,interrupt?0:12);
    assert.equal(e.resolve(1140,true),null);
  }
});
test('upper lane rewards avoiding the first attack and punishes slow trading',()=>{
  const m=roster[5];
  assert(!trial(m,17,{delay:300}).won);
  assert(trial(m,17,{delay:300,skill:true,dodgeFirst:true}).won);
  assert.throws(()=>trial(m,17,{actor:11}));
});
