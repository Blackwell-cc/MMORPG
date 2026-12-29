import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {noviceCombat} from '../../packages/shared/src/rules/novice.ts';
import {OAK_GEAR,OAK_LOOT} from '../../packages/shared/src/data/oakheart.ts';
import assert from 'node:assert/strict';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const d=JSON.parse(read('loot.json')), items=d.items;
const png=f=>'data:image/png;base64,'+read(f).toString('base64');
assert.equal(new Set(items.map(x=>x.key)).size,12);
for(const i of items) {
 const f=read(i.icon);
 assert.equal(f.readUInt32BE(16),256);
 assert.equal(f.readUInt32BE(20),256);
 assert.equal(f[25],6);
 assert(i.chancePct>0&&i.chancePct<=100);
 if(i.slot)assert.equal(i.level,25);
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
const oak=OAK_LOOT.filter(x=>OAK_GEAR.some(g=>x.id===g.id));
console.log('Chance to find gear',chance(oak),chance(gear), 'access to useable set drops per job',chance([...set.slice(0,3),weapon[0]]));
console.log('specific weapon / rare variant / pendant after 10 clears',chance([weapon[0]],10),chance([{chancePct:.75}],10),chance([items[7]],10));
for(const w of weapon){
 const job=w.role.toLowerCase(), stat=job==='mage'?'matk':'atk';
 const equipped=set.filter(x=>x.role==='all'||x.role===w.role);
 assert.equal(new Set(equipped.map(i=>i.slot)).size,4);
 assert.equal(equipped.reduce((n,i)=>n+i.exchangeCost,0),34);
 assert.equal(w.chancePct,5);
 const calc=rows=>noviceCombat(25,job,{},total(rows))[stat]-noviceCombat(25,job,{})[stat];
 const old=OAK_GEAR.filter(i=>['head','body','legs'].includes(i.slot)||i.kind===w.key);
 const gain=calc(equipped);
 assert.equal(gain,30);
 console.log(w.role,'Oak',old.length===4?calc(old):'no dagger','Hollow',gain);
}
const boss=png('../../data/Monster/bosses/hollowwood-01/boss.png');
write('index.html',read('template.html','utf8').replace('/*DATA*/',()=>JSON.stringify(d)).replace('BOSS_IMAGE',()=>boss));
