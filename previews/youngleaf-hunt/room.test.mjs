import test from 'node:test';
import assert from 'node:assert/strict';
import {Meadow} from './room.mjs';
import {records} from '../youngleaf-break/rules.mjs';

function setup(){
  const log=[];
  const s=new Meadow((kind,e)=>log.push({kind,...e}));
  let at=s.now();
  s.now=()=>at;
  const tick=ms=>{while(ms>0){const step=Math.min(10,ms);at+=step;s.tick(step);ms-=step}};
  return {s,log,tick};
}
for(const [i,r] of records.entries())test(r.key+' chase, interrupt, recovery, death and fresh shield',()=>{
  const {s,tick,log}=setup();
  const id='m'+(i+1),m=s.monsters.get(id),c=r.design.combat;
  const strike=(n,h)=>s.damageMonster(m,h,false,'player-self','trial'+n,0);
  assert.equal(m.typeId,r.key);
  assert.equal(m.shield,c.shield.max);
  const {x,y}=m;
  Object.assign(s.player,{x:x-40,y});
  strike(0,1);tick(30);
  assert(m.attackAt>s.now());
  strike(1,m.shield);
  assert.equal(m.hp,c.maxHp);assert.equal(m.attackAt,0);assert.equal(m.shield,0);
  strike(1,100);
  assert.equal(m.hp,c.maxHp);
  tick(c.shield.stunMs-10);strike(2,10);
  assert.equal(m.hp,c.maxHp-Math.round(10*(100+c.shield.bonusPct)/100));
  assert.equal(s.player.hp,100);assert.equal(m.x,x);assert.equal(m.y,y);
  tick(10);strike(3,10);
  assert.equal(log.at(-1).bonus,0);assert.equal(m.attackAt,s.now()+c.windupMs);
  tick(c.windupMs);
  assert.equal(s.player.hp,100-c.basicDamage);
  strike(4,500);strike(5,500);
  assert.equal(log.filter(e=>e.kind==='reward').length,1);
  assert.equal(s.player.exp,c.exp);
  tick(900);assert(!s.monsters.has(id));
  tick(7200);
  const next=s.monsters.get(id);
  assert.notEqual(next,m);assert.equal(next.hp,c.maxHp);assert.equal(next.shield,c.shield.max);
  assert.equal(next.until,0);
});
test('real input, out-of-reach swings, chase, escape and reset',()=>{
  const {s,tick}=setup(),m=s.monsters.get('m1');
  const attack=requestId=>s.attack({kind:'basic',aimX:m.x,aimY:m.y,requestId,targetId:m.id});
  Object.assign(s.player,{x:m.x-134,y:m.y});
  const original=m.x;
  attack('a');tick(220);
  assert(m.x<original);assert(m.shield<42);
  s.setIntent({moveX:-1,moveY:0});tick(900);
  const left=m.shield;
  attack('b');tick(180);assert.equal(m.shield,left);
  s.setIntent({moveX:0,moveY:0});tick(21000);
  assert.equal(s.monsters.get('m1').shield,42);
});
