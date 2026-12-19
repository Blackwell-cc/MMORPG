// Run from a data checkout with UPCLASS_GAME_ROOT pointing to the beta checkout (60d9b85c).
import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {pickDrop,equipSets} from '../forest-stairs-01/engine.mjs';
const file=f=>new URL(f,import.meta.url),read=f=>JSON.parse(readFileSync(file(f),'utf8'));
const c=read('catalog.json'),old=read('../forest-stairs-01/catalog.json'),{species}=read('../../watchtower-v1/levels.json');
const checks=read('../../watchtower-v1/checks.json'),route=c.tables.map(t=>t.kills),roles=checks.roles;
const sum=v=>v.reduce((a,b)=>a+b,0),avg=v=>sum(v)/v.length;
assert.deepEqual(c.stages,checks.farm.map(({from,need,kills,carry})=>({from,need,kills,carry})));
assert.deepEqual(route,[21,31,29,31,42,31]);
assert.equal(Object.keys(c.items).length,36);
const seen=new Set();
for(const [i,t] of c.tables.entries()){
 assert.equal(t.name,species[i].name);
 assert.deepEqual(t.levels,species[i].levels.map(l=>l.level));
 assert.equal(t.rows.length,new Set(t.rows.map(r=>r.itemTypeId)).size);
 const counts={};
 for(let j=0;j<c.unitDenominator;j++){
   const id=pickDrop(t,()=>(j+.5)/c.unitDenominator);
   counts[id]=(counts[id]||0)+1;
 }
 assert.equal(counts.null,Math.round(t.none*c.unitDenominator));
 for(const r of t.rows){
   assert.equal(counts[r.itemTypeId],r.units);
   assert.ok(r.units>0&&r.max===1&&r.min===1);
   const item=c.items[r.itemTypeId];
   assert.equal(item.pool,r.pool);assert.ok(item.sellPrice>0);
   if(item.slot)assert.equal(item.minLevel,25);
   if(item.reuse)assert.equal(item.sellPrice,old.items[item.id].sellPrice);
   seen.add(item.id);
 }
 assert.equal(counts['wt-diadem'],50);assert.equal(counts['wt-bell'],10);
}
assert.equal(seen.size,36);
const ids=role=>Object.values(c.items).filter(i=>i.slot&&(i.classes==='all'||i.classes.includes(role))&&i.pool==='equipment').map(i=>i.id);
for(const role of roles){
 const list=ids(role),set=(items,level=25,options={})=>equipSets(c,items,role,level,'pennant',options);
 assert.equal(set(list,24).active,null);
 assert.equal(set(list).counts.pennant,4);
 assert.deepEqual(set(list).bonus,{break:200,damage:125,guard:75});
 assert.deepEqual(set(list.slice(0,2)).bonus,{break:200});
 assert.equal(set(list.filter(id=>c.items[id].slot.endsWith('-hand'))).active,null);
 assert.equal(set(list.map(id=>id==='wt-crest'?'wt-diadem':id)).counts.pennant,4);
 assert.deepEqual(set(list,25,{break:645,damage:500,guard:250}).bonus,{break:5,damage:0,guard:50});
 for(const i of Object.values(c.items).filter(i=>i.slot&&i.classes!=='all'&&!i.classes.includes(role)))assert.deepEqual(set([i.id]).skipped,[i.id]);
}
assert.equal(c.recipes.length,8);
for(const r of c.recipes){
 const price=sum(r.ingredients.map(x=>x.qty*c.items[x.id].sellPrice));
 assert.ok(r.fee+price>c.items[r.output].sellPrice,r.output);
 assert.ok(r.grade==='common'&&!r.options.length&&!c.items[r.output].pool.includes('Rare'));
}
function economy(db,counts=db.tables.map(t=>t.kills)){
 const kinds=db.tables.map(t=>t.rows.map(r=>[db.items[r.itemTypeId],r.winnerChance]));
 const expected=f=>sum(kinds.map((rows,i)=>counts[i]*sum(rows.map(([it,p])=>p*f(it)))));
 const chance=(f,grade=1)=>1-kinds.reduce((miss,rows,i)=>miss*(1-grade*sum(rows.filter(([it])=>f(it)).map(([,p])=>p)))**counts[i],1);
 const kills=sum(counts),coins=expected(it=>it.sellPrice);
 const roleStats={};
 for(const role of roles){
  const weapon=it=>it.role==='primary'&&it.classes.includes(role);
  roleStats[role]={primary:chance(weapon),bluePrimary:chance(weapon,.15),secondary:chance(it=>it.role==='secondary'&&it.classes.includes(role))};
 }
 return {kills,coins,perKill:coins/kills,nonGearPerKill:expected(i=>i.slot||i.pool==='mapRare'?0:i.sellPrice)/kills,units:expected(()=>1),
 gear:expected(i=>i.slot?1:0),anyGear:chance(i=>i.slot),anyBlue:chance(i=>i.slot,.15),anyRare:chance(i=>i.pool==='mapRare'),
 diadem:chance(i=>i.pool==='mapRare'&&i.slot),relic:chance(i=>i.pool==='mapRare'&&!i.slot),roles:roleStats};
}
// Exact distribution over the four groups: head, body, legs, main/off hand combined.
function setOdds(role){
 let p=Array(16).fill(0);p[0]=1;
 for(const t of c.tables){
  const chances=t.rows.flatMap(r=>{
    const i=c.items[r.itemTypeId];
    if(!i.slot||(i.classes!=='all'&&!i.classes.includes(role)))return [];
    return [[{head:1,body:2,legs:4}[i.slot]??8,r.winnerChance]];
  });
  for(let k=0;k<t.kills;k++){
    const next=p.slice();
    for(let m=0;m<16;m++)for(const [bit,rate] of chances){
      next[m]-=p[m]*rate;next[m|bit]+=p[m]*rate;
    }
    p=next;
  }
 }
 assert.ok(Math.abs(sum(p)-1)<1e-10);
 const atleast=n=>sum(p.filter((v,i)=>i.toString(2).split('1').length>n));
 return {two:atleast(2),three:atleast(3)};
}
const prior=economy(old),current=economy(c),zones=route.map((_,i)=>economy(c,route.map((_,j)=>+(j===i))));
assert.ok(current.perKill>prior.perKill&&current.perKill<prior.perKill*1.25);
assert.ok(current.nonGearPerKill>prior.nonGearPerKill&&current.nonGearPerKill<prior.nonGearPerKill*1.3);
for(const role of roles)assert.ok(Math.abs(current.roles[role].primary-prior.roles[role].primary)<.001);
const odds=Object.fromEntries(roles.map(r=>[r,setOdds(r)]));
const root=process.env.UPCLASS_GAME_ROOT||process.cwd();
const api=f=>import(pathToFileURL(resolve(root,'packages/shared/src/'+f+'.ts')));
const {OPENING,basicCycle,basicPower,openingFactor}=await api('rules/class-opening');
const {progressionCombat}=await api('rules/derived-stats');
const {TRAINEE_JOB_ID}=await api('data/combat-stats');
const {applyShieldHit}=await api('rules/monster-shield');
const {rollPlayerDamage}=await api('rules/combat');
const {CAPS}=await api('data/meadow-quality');
assert.deepEqual(c.caps,CAPS);
function time(role,s,r){
 const list=ids(role);
 const b=equipSets(c,list,role,r.level).bonus;
 const stats={...OPENING[role]},gear={bonus:b};
 for(const id of list)for(const [key,v] of Object.entries(c.items[id].stats)){
  const group=key in stats?stats:gear;group[key]=(group[key]||0)+v;
 }
 const actor=progressionCombat({level:r.level,jobId:TRAINEE_JOB_ID,stats,skillRanks:{},gear},'level');
 const factor=openingFactor(role,r.level,actor),{moves}=basicCycle(role);
 let t={hp:r.maxHp,shield:r.maxShield,stunUntil:0},elapsed=0,rest=0,carry=0;
 for(let n=0;n<100;n++){
   const m=moves[n%moves.length],beat=m.beats[0],at=elapsed+beat.atMs;
   let {damage}=rollPlayerDamage({level:r.level,baseDamage:basicPower(role,m.moveId,beat.damage),attackFactor:factor,criticalChance:0,criticalMultiplier:1,rng:()=>.8});
   rest+=damage*b.damage;damage+=Math.floor(rest/10000);rest%=10000;
   if(t.shield>0)carry+=damage*b.break;
   const h=applyShieldHit(t,{max:r.maxShield,...s.combat.shield},damage,at,Math.floor(carry/10000)/damage);carry%=10000;
   if(h.killed)return at/1000;
   t={hp:h.hpAfter,shield:h.shieldAfter,stunUntil:h.stunUntil};elapsed+=m.durationMs;
 }
 throw Error('combat did not end');
}
const fights=species.flatMap(s=>s.levels.filter(r=>r.level>=25).map(r=>({key:s.key,level:r.level,
 old:checks.results.find(x=>x.key===s.key&&x.level===r.level).slate.map(x=>x.seconds),current:roles.map(role=>time(role,s,r))})));
const means=k=>roles.map((_,i)=>avg(fights.map(f=>f[k][i])));
const times={prior:means('old'),current:means('current')};
assert.ok(Math.max(...times.current)/Math.min(...times.current)<1.08);
const report={route,prior,current,zones,odds,times,fights,short:economy(c,[12,19,17,19,25,19])};
console.log(JSON.stringify({current,odds,times,prior:prior.perKill,oldRoles:prior.roles.warrior}));
writeFileSync(file('report.json'),JSON.stringify(report,null,2)+'\n');
