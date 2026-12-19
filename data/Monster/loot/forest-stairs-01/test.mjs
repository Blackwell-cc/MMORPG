import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pickDrop,equipSets} from './engine.mjs';
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const c=read('catalog.json'), r=read('report.json'), old=read('../hollowwood-01/review-v2/catalog.json');
const {items,tables}=c;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' vs '+b);
assert.equal(Object.keys(items).length,41);
assert.equal(tables.length,6);
assert.equal(c.recipes.length,13);
assert.equal(new Set(Object.values(items).filter(i=>i.icon!=null).map(i=>i.icon)).size,15);
assert.equal(Object.keys(c.legacy).length,6);
for(const i of [...Object.values(c.legacy),...Object.values(items).filter(x=>x.reuse)]){
  const prior=old.items[i.id];
  assert.equal(prior.name,i.name);
  assert.equal(prior.sellPrice,i.sellPrice);
  assert.equal(prior.slot,i.slot);
}
for(const t of tables){
  let free=1, prior=0, relic=0;
  const unique=new Set();
  for(const row of t.rows){
    const id=row.itemTypeId, i=items[id];
    assert.ok(!unique.has(id) && i.sellPrice>0 && row.chance>0 && row.chance<=1);
    unique.add(id);
    if(row.pool==='mapRare'){near(row.winnerChance,row.chance);relic+=row.chance}
    else{near(row.winnerChance,row.chance*free);assert.ok(row.chance>=prior);prior=row.chance}
    assert.equal(pickDrop(t,()=>1-free+row.winnerChance/2),id);
    free-=row.winnerChance;
  }
  near(relic,.0006);near(free,t.none);
  assert.ok(free>.1 && free<.18);
  assert.equal(pickDrop(t,()=>.999999),null);
}
assert.ok(r.predictedXp>=r.spentXp && r.predictedXp-r.spentXp<85);
for(const [k,p] of Object.entries(r.current.roles)){
  near(p.primary,r.current.roles.warrior.primary);
  near(p.bluePrimary,r.current.roles.warrior.bluePrimary);
  assert.ok(Math.abs(p.primary-r.prior.roles[k].primary)<.001);
}
for(const x of c.recipes){
  assert.equal(x.grade,'common');assert.equal(x.options.length,0);
  assert.ok(x.fee>=0&&x.ingredients.every(z=>items[z.id].pool==='material'&&z.qty>0));
  assert.ok(x.fee+x.ingredients.reduce((a,v)=>a+items[v.id].sellPrice*v.qty,0)>=items[x.output].sellPrice+20);
}
const worn=(ids,role='warrior',level=20,pref,mods)=>equipSets(c,ids.split(' '),role,level,pref,mods);
assert.deepEqual(worn('hw-maple-saber hw-scarlet-mantle', 'warrior',15).bonus,{damage:100});
assert.deepEqual(worn('hw-maple-bow hw-scarlet-mantle fs-maple-band','archer').bonus,{damage:100,crit:75,break:150});
assert.equal(worn('hw-maple-staff fs-maple-band','mage',14).active,null);
assert.equal(worn('hw-shale-wall fs-slate-vest','archer').active,null);
assert.equal(worn('hw-slate-book fs-slate-vest','mage').active,'slate');
assert.equal(worn('hw-shale-wall fs-solar-blade').active,null);
assert.equal(worn('hw-shale-wall fs-solar-blade fs-slate-legs').counts.slate,2);
assert.throws(()=>worn('fs-maple-legs fs-slate-legs'));
assert.equal(worn('hw-maple-saber').active,null);
assert.equal(worn('hw-maple-saber fs-maple-band hw-shale-wall fs-slate-legs','warrior',20,'slate').active,'slate');
assert.equal(worn('hw-maple-saber fs-maple-band','warrior',20,'maple',{damage:480}).bonus.damage,20);
for(const role of Object.keys(r.current.roles))assert.deepEqual(worn('fs-slate-helm fs-slate-vest fs-slate-legs',role).bonus,{hp:18,guard:125,break:150});
// Seeded hunt. Spend only vendor proceeds from items outside the target kit,
// keep required mats, sell excess, use direct drops first. No travel or consumable cost.
let seed=653;const rng=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const targets=[['maple-band','maple-legs'],['maple-band','maple-legs','ember-blade'],['slate-vest','slate-legs'],['slate-helm','slate-vest','slate-legs']].map(x=>x.map(k=>'fs-'+k));
function canMake(target,bag,value){
  const need={};
  for(const id of target){
    if(bag[id]){value-=items[id].sellPrice;continue}
    const x=c.recipes.find(x=>x.output===id);
    value-=x.fee;
    for(const a of x.ingredients)need[a.id]=(need[a.id]??0)+a.qty;
  }
  for(const [id,qty] of Object.entries(need)){
    if((bag[id]??0)<qty)return false;
    value-=qty*items[id].sellPrice;
  }
  return value>=0;
}
const n=20000,totals=targets.map(()=>0);let coins=0;
for(let k=0;k<n;k++){
  const bag={};let value=0;
  for(const t of tables)for(let z=0;z<t.kills;z++){
    const id=pickDrop(t,rng);
    if(id){bag[id]=(bag[id]??0)+1;value+=items[id].sellPrice}
  }
  coins+=value;
  targets.forEach((kit,i)=>{if(canMake(kit,bag,value))totals[i]++});
}
assert.ok(Math.abs(coins/n-r.current.coins)<r.current.coins*.02);
const rates=totals.map(v=>v/n);
assert.ok(rates[0]>.5 && rates[2]>.5);
const test={runs:n,seed:653,meanCoins:coins/n,kits:targets.map((target,i)=>({target,canFinish:rates[i]}))};
writeFileSync(new URL('craft-checks.json',import.meta.url),JSON.stringify(test,null,2)+'\n');
console.log('OK',coins/n,rates);
