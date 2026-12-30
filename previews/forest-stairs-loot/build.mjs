import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {noviceCombat} from '../../packages/shared/src/rules/novice.ts';
import {GUARDIAN_GEAR} from '../../packages/shared/src/data/guardian.ts';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const d=JSON.parse(read('loot.json')), items=d.items;
const png=f=>'data:image/png;base64,'+read(f).toString('base64');
assert.equal(new Set(items.map(x=>x.key)).size,13);
for(const i of items) {
 const f=read(i.icon);
 assert.equal(f.readUInt32BE(16),256);
 assert.equal(f.readUInt32BE(20),256);
 assert.equal(f[25],6);
 assert(i.chancePct>0&&i.chancePct<=100);
 if(i.slot)assert.equal(i.level,d.gearLevel);
 i.image=png(i.icon);
}
for(const a of [d.gradePct,d.tierPct,...Object.values(d.pools)])assert.equal(Object.values(a).reduce((a,b)=>a+b,0),100);
const gear=items.filter(x=>x.slot),set=gear.filter(x=>d.set.members.includes(x.key));
const weapon=set.filter(x=>x.slot==='right-hand');
assert.equal(weapon.length,4);
assert.equal(set.length,7);
const total=rows=>{
 const g={stats:{}};
 for(const i of rows)for(const [src,dst] of [[i.stats,g.stats],[i.bonus,g]])
 for(const [k,v] of Object.entries(src))dst[k]=(dst[k]||0)+v;
 return g;
};
const chance=(rows,n=1)=>100*(1-rows.reduce((v,i)=>v*(1-i.chancePct/100),1)**n);

assert.equal(new Set(items.map(i=>i.id)).size,13);
const blades=gear.filter(i=>i.role==='Assassin');
assert.deepEqual(blades.map(i=>[i.id,i.slot,i.kind,i.chancePct,i.exchangeCost]),[
 ['fsq-dagger','right-hand','dagger',2.5,5],['fsq-dagger-off','left-hand','offDagger',2.5,5]
]);
assert(d.personal.independent);
assert.deepEqual(total([blades[0]]),{stats:{agi:9,dex:2,luk:1},atk:27});
assert.deepEqual(total([blades[1]]),{stats:{vit:3,luk:3},def:10});
assert.equal(blades[0].sell+blades[1].sell,1050);
assert.notEqual(blades[0].image,blades[1].image);
assert(blades.every(i=>d.pools[i.slot]));
console.log('Assassin any knife',chance(blades),'wearable',chance([...set.slice(0,3),...blades]));
assert.equal(items[7].dropOnly,true);
assert(!set.includes(items[7]));
for(const job of ['warrior','mage','cleric','archer','assassin']){
 const matched=weapon.filter(w=>w.role.toLowerCase().split(' / ').includes(job));
 assert.equal(matched.length,1);
 const w=matched[0],stat=['mage','cleric'].includes(job)?'matk':'atk';
 const hands=job==='assassin'?blades:[w];
 const equipped=[...set.filter(i=>i.role==='all'),...hands];
 assert.equal(equipped.filter(i=>set.includes(i)).length,4);
 assert.equal(new Set(equipped.map(i=>i.slot)).size,equipped.length);
 assert.equal(equipped.reduce((n,i)=>n+i.exchangeCost,0),34);
 assert.equal(hands.reduce((n,i)=>n+i.chancePct,0),5);
 const calc=rows=>noviceCombat(30,job,{},total(rows))[stat]-noviceCombat(30,job,{})[stat];
 const old=GUARDIAN_GEAR.filter(i=>['head','body','legs'].includes(i.slot)||i.kind===w.key);
 const gain=calc(equipped);
 console.log(job,stat,'guardian',calc(old),'queen',gain);
 assert.equal(calc([w]),job==='archer'?35:36);
 assert.equal(gain,job==='assassin'?40:36);
 if(job==='assassin')assert.equal(calc([w]),calc(hands));
}
console.log('any gear',chance(gear),'wearable set piece',chance([...set.slice(0,3),weapon[0]]),'in ten kills weapon',chance([weapon[0]],10),'blue weapon',chance([{chancePct:.75}],10),'ring',chance([items[7]],10));
console.log('gross sell all',items.reduce((n,i)=>n+i.sell*i.qty*i.chancePct/100,0));
const boss=png('../forest-stairs-boss/queen.png');
write('index.html',read('template.html','utf8').replace('/*DATA*/',()=>JSON.stringify(d)).replace('BOSS_IMAGE',()=>boss));
