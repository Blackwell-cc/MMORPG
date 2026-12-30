import {readFileSync as read,writeFileSync as write,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {noviceCombat} from '../../packages/shared/src/rules/novice.ts';
import {QUEEN_GEAR,QUEEN_LOOT,QUEEN_ITEMS} from '../../packages/shared/src/data/queen.ts';
import {FIELD_GEAR} from '../../packages/shared/src/data/field-catalog.ts';
import {OPTIONS,CAPS,rollForestQuality} from '../../packages/shared/src/data/meadow-quality.ts';
import {HAND_RULES} from '../../packages/shared/src/data/equipment.ts';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const d=JSON.parse(read('loot.json')), I=d.items;
const png=f=>'data:image/png;base64,'+read(f).toString('base64');
assert.equal(new Set(I.map(x=>x.id)).size,16);
assert.equal(new Set(I.map(x=>x.icon)).size,16);
const stats=rows=>{
 const g={stats:{}};
 for(const row of rows)for(const [src,dst] of [[row.stats,g.stats],[row.bonus,g]])
 for(const [k,v] of Object.entries(src))dst[k]=(dst[k]??0)+v;
 return g;
};
const all=I.filter(i=>i.role==='all' && !i.dropOnly);
const may=(i,job)=>i.role?.split(' ').includes(job);
const p=(rows,n=1)=>100*(1-rows.reduce((v,i)=>v*(1-i.chancePct/100),1)**n);
d.balance=[];
for(const job of ['warrior','mage','cleric','archer','assassin']){
 const hands=I.filter(i=>may(i,job)),parts=[...all,...hands];
 assert.deepEqual(hands.map(i=>[i.slot,i.chancePct]),[['right-hand',4.5],['left-hand',2.5]]);
 assert.deepEqual(parts.filter(i=>d.set.slots.includes(i.slot)).map(i=>i.slot),d.set.slots);
 assert.equal(parts.reduce((s,i)=>s+i.exchangeCost,0),40);
 assert.equal(parts.slice(0,-1).reduce((s,i)=>s+i.exchangeCost,0),34);
 const k=['mage','cleric'].includes(job)?'matk':'atk';
 const calc=rows=>noviceCombat(35,job,{},stats(rows))[k]-noviceCombat(35,job,{})[k];
 const queen=QUEEN_GEAR.filter(i=>all.some(v=>v.slot===i.slot)||i.kind===hands[0].kind);
 const mill=FIELD_GEAR.filter(i=>['wb-crest','wb-coat','wb-legs'].includes(i.id)||(i.id.startsWith('wb-') && hands[0].kind===i.kind));
 assert.equal(mill.length,4);assert.equal(queen.length,4);
 const b={job,k,queen:calc(queen),mill:calc(mill),set:calc(parts.slice(0,4)),both:calc(parts),main:calc([hands[0]])};
 assert(b.set>b.mill && b.set>b.queen);
 d.balance.push(b);
}
console.table(d.balance);
const sale=rows=>rows.reduce((s,i)=>s+i.qty*i.sell*i.chancePct/100,0);
const before=sale(QUEEN_LOOT.map(i=>({...i,sell:QUEEN_ITEMS.find(j=>j.id===i.id).sell})));
console.log({before,now:sale(I),increase:sale(I)/before,wearable:p(I.filter(i=>i.role==='all'||may(i,'mage'))),any:p(I.filter(i=>i.slot)),main10:p([I[8]],10),blue10:p([{chancePct:.675}],10),ring10:p([I[7]],10)});
for(const i of I){
 const f=read(i.icon);assert(f[25]===6&&f.readUInt32BE(16)===256&&f.readUInt32BE(20)===256);
 assert(i.chancePct>0&&i.chancePct<=100);
 if(i.kind)assert.equal(i.slot,HAND_RULES[i.kind].slot);
 if(i.slot)assert.equal(i.level,35);
 i.image=png(i.icon);
}
assert.equal(I[7].exchangeCost,null);
assert(!d.set.slots.includes(I[7].slot));
for(const a of [d.tierPct,d.gradePct])assert.equal(a.reduce((s,x)=>s+x,0),100);
const samples={head:'fsq-crown',body:'fsq-cuirass',legs:'fsq-legs','right-hand':'fsq-sword','left-hand':'fsq-dagger-off','accessory-1':'fsq-ring'};
d.rolls={};
for(const [slot,id] of Object.entries(samples)){
 // Sample all outcomes of existing slot tables at the 1% granularity of the weights.
 const pool={};
 for(let n=0;n<100;n++){
   const rng=[.65,(n+.5)/100,0];
   const o=rollForestQuality(id,'preview',()=>rng.shift()).options[0];
   pool[o.id]=(pool[o.id]||0)+1;
 }
 d.rolls[slot]=pool;
 for(const [r,count] of [[0,0],[.6,1],[.85,2]]){
   const rng=[r,0,.8,.3,.2];
   assert.equal(rollForestQuality(id,'preview',()=>rng.shift()).options.length,count);
 }
}
d.options=Object.fromEntries(Object.entries(OPTIONS).map(([k,v])=>[k,{...v,values:v.values.map(n=>Math.round(1.5*n))}]));
d.caps=CAPS;
for(const t of d.set.tiers)for(const [k,v] of Object.entries(t.bonus))assert(v<=CAPS[k]);
if(existsSync('template.html')){
 const boss=png('../../data/Monster/bosses/watchtower-01/C.png');
 write('index.html',read('template.html','utf8').replace('/*LOOT*/',()=>JSON.stringify(d)).replace('BOSS_IMAGE',()=>boss));
}
