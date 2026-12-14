import test from 'node:test';
import assert from 'node:assert/strict';
import {records,validate,trial,Guard,Fight,moves,start} from './rules.mjs';
import {readdirSync,readFileSync} from 'node:fs';

test('every monster file, including future entries, has a full combat profile',()=>{
  const dir=new URL('../../data/Monster/',import.meta.url);
  for(const name of readdirSync(dir).filter(f=>f.endsWith('.json'))){
    const entry=JSON.parse(readFileSync(new URL(name,dir)));
    assert.equal(entry.key+'.json',name);
    validate(entry);
  }
});

test('Warrior trial baseline reflects shared data',()=>{
  assert.deepEqual([start.hp,start.mp,start.mpCost,start.points,start.formula],[100,120,8,5,'off']);
  assert.deepEqual(moves.map(m=>m.beats[0].damage),[18,24,36,74]);
});
test('validate required profile and reject invalid stats or shield timing',()=>{
  for(const change of [c=>delete c.stats.vit,c=>c.shield.max=0,c=>c.shield.bonusPct=-1,
    c=>c.shield.stunMs=0,c=>c.windupMs=c.attackPeriodMs]){
    const copy=structuredClone(records[0]);change(copy.design.combat);
    assert.throws(()=>validate(copy));
  }
  assert.equal(new Set(records.map(r=>JSON.stringify(r.design.combat.stats))).size,6);
});
test('first 42 damage exactly depletes shield, duplicate contacts ignored, exclusive expiry',()=>{
  const g=new Guard(records[0].design.combat);
  for(const value of [0,-1,1.1,Infinity])assert.equal(g.impact(0,value,0),null);
  assert.equal(g.impact('a1',18,0).shield,24);
  assert.equal(g.impact('a1',18,1),null);
  const h=g.impact('a2',24,220);
  assert(h.broke);assert.equal(h.hp,120);assert.equal(h.until,1370);
  assert.equal(g.impact('b1',10,220).dealt,14);
  assert.equal(g.impact('b2',36,1369).dealt,49);
  assert.equal(g.impact('b3',36,1370).dealt,36);
  assert.equal(g.until,1370);
  assert.equal(g.impact('b4',99,1400).dealt,21);
  assert.equal(g.impact('b5',18,1500),null);
  g.reset();assert.equal(g.shield,42);assert.equal(g.hp,120);assert(!g.stunned(0));
  assert.equal(g.impact('a1',74,0).dealt,32);
});
test('lethal overflow ends stun and never triggers another break',()=>{
  const g=new Guard(records[0].design.combat);
  const h=g.impact(1,500,100);
  assert(h.broke);assert.equal(h.dealt,120);assert.equal(h.bonus,0);
  assert.equal(h.until,0);assert.equal(g.impact(2,1,100),null);
});
test('on tied contact the interrupted attack never lands, recovery needs fresh windup',()=>{
  const f=new Fight(0,1,()=>1);
  f.input('basic',0);f.input('basic',330);f.advance(435);
  assert.equal(f.events.at(-1).kind,'cancel');
  f.advance(1585);assert.equal(f.events.at(-1).kind,'windup');
  f.advance(1914);assert.equal(f.playerHp,100);
  f.advance(1915);assert.equal(f.playerHp,94);
  f.advance(50000);assert.equal(f.playerHp,0);assert(!f.input('basic',51000));
});
test('crit before absorption, Q cooldown, MP and server clock enforced',()=>{
  const f=new Fight(0,1,()=>0);
  assert(!f.input('break',0));assert(f.input('skill',0));assert(!f.input('skill',20));
  f.advance(258);
  const h=f.events.find(e=>e.kind==='hit');
  assert(h.critical);assert.equal(h.damage,111);assert.equal(h.dealt,69);assert.equal(f.mp,112);
  assert(!f.input('skill',600));assert.throws(()=>f.advance(300));
  f.mp=0;assert(!f.input('skill',1600));
});
for(const [i,r] of records.entries())test(r.key+' / solo balance and break window',()=>{
  for(const level of [1,r.design.level]){
    for(const mode of ['basic','slow','burst']){
      const f=trial(i,level,mode);
      const hits=f.events.filter(e=>e.kind==='hit');
      const broken=hits.filter(h=>h.broke);
      assert.equal(broken.length,1);const b=broken[0];
      assert.equal(b.bonus,0);assert.equal(b.until-b.at,r.design.combat.shield.stunMs);
      assert(hits.some(h=>h.bonus===r.design.combat.shield.bonusPct));
      assert(!f.events.some(e=>['counter','windup'].includes(e.kind)&&e.at>=b.at&&e.at<b.until));
      assert(f.playerHp>0);assert.equal(f.guard.hp,0);
      if(mode==='burst'){
        assert(f.events.some(e=>e.kind==='swing'&&e.n===3&&e.at>=b.at&&e.at<b.until));
        assert(hits.length<trial(i,level).events.filter(e=>e.kind==='hit').length);
      }
      if(mode==='basic'){
        const pair=[hits.indexOf(b)+1,hits.length];
        assert.deepEqual(pair,(level===1?[[2,6],[3,8],[3,7],[5,11],[4,10],[5,12]]:
          [[2,6],[3,7],[3,6],[4,9],[3,8],[3,9]])[i]);
      }
    }
  }
});
