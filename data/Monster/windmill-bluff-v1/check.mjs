// G6.66. Deterministic contact model, not a room or a player save.
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
process.env.UPCLASS_HOLLOWWOOD='1';
process.env.UPCLASS_CARAVAN_CAMP='1';
process.env.UPCLASS_WEST_FIELDS='1';
const root=process.env.UPCLASS_GAME_ROOT||process.cwd();
const load=f=>import(pathToFileURL(resolve(root,'packages/shared/src/'+f+'.ts')));
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const {OPENING,basicCycle,basicPower,openingFactor}=await load('rules/class-opening');
const {progressionCombat,defenseFactor}=await load('rules/derived-stats');
const {TRAINEE_JOB_ID}=await load('data/combat-stats');
const {jobExpFromBaseExp}=await load('rules/growth');
const {rollPlayerDamage}=await load('rules/combat');
const {applyShieldHit}=await load('rules/monster-shield');
const {activeGearTotals,gearCombat,emptyGearTotals}=await load('rules/gear-stats');
const {rollForestQuality}=await load('data/meadow-quality');
const {equipmentOf,activeEquipment}=await load('data/equipment');
const {CAMP_SPECIES}=await load('data/camp.generated');
const {GearFractions}=await import(pathToFileURL(resolve(root,'packages/server/src/growth/combat-stats.ts')));
const {species,proposedExpToNext}=read('levels.json'),sites=read('field-review/sizes.json');
const roles=['warrior','mage','archer'];
const kits={
 caravan:[['cc-crest','cc-coat','cc-legs'],['cc-saber','cc-wall'],['cc-staff','cc-book'],['cc-bow']],
 pennant:[['wt-crest','wt-coat','wt-legs'],['wt-saber','wt-wall'],['wt-staff','wt-book'],['wt-bow']],
 bare:[[],[],[],[]],
 maple:[['fs-maple-band','hw-scarlet-mantle','fs-maple-legs'],['fs-ember-blade','fs-tide-wall'],['fs-ember-staff','fs-tide-book'],['fs-ember-bow']],
 slate:[['fs-slate-helm','fs-slate-vest','fs-slate-legs'],['fs-solar-blade','fs-tide-wall'],['fs-solar-staff','fs-tide-book'],['fs-solar-bow']]
};
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length, round=x=>+x.toFixed(3);
const bison=CAMP_SPECIES.find(s=>s.key==='camp-red-bluff-bison');
const [level,maxHp,maxShield,basicDamage,followupDamage,exp]=bison.profiles.at(-1);
assert.deepEqual([level,maxHp,maxShield,basicDamage,exp],[32,1553,499,72,125]);
const anchor={name:bison.name,key:bison.key,combat:{windupMs:bison.wind,attackPeriodMs:bison.period,shield:{stunMs:bison.stun,bonusPct:bison.bonus}},ability:bison.ability,levels:[{level,maxHp,maxShield,basicDamage,followupDamage,exp}]};
function gear(kit,role,pl){
 const k=kits[kit];
 const items=[...k[0],...k[roles.indexOf(role)+1]].map(itemTypeId=>{
   const {slot,minLevel}=equipmentOf(itemTypeId);
   assert.ok(pl>=minLevel && activeEquipment(slot,itemTypeId,role));
   const quality=rollForestQuality(itemTypeId,itemTypeId,()=>0.01);
   assert.equal(quality.options.length,0);
   return {itemTypeId,slot,quality};
 });
 const worn=activeGearTotals(items,role);
 if(kit==='caravan')assert.deepEqual([worn.bonus.break,worn.bonus.damage,worn.bonus.hp,worn.bonus.mp],[150,150,15,10]);
 if(kit==='pennant')assert.deepEqual([worn.bonus.break,worn.bonus.damage,worn.bonus.guard],[200,125,75]);
 if(kit==='maple')assert.equal(worn.bonus.damage,100);
 if(kit==='slate')assert.equal(worn.bonus.hp,18);
 while(items.length){items.pop();activeGearTotals(items,role)}
 assert.deepEqual(activeGearTotals(items,role),emptyGearTotals());
 return worn;
}
function outcome({ability:a},row,landed,interrupt=false){
 const hit=landed&&!interrupt, miss=!landed&&!interrupt;
 return {
  followup:hit&&a.requiresFirstHit?row.followupDamage:0,
  slow:hit?a.slowPct||0:0,retreat:hit?a.retreatOnHit||0:0,
  delay:miss?a.missDelayMs||0:0,expose:miss?a.missShieldBonusPct||0:0
 };
}
function fight(s,row,role,pl,kit){
 const c=s.combat,worn=gear(kit,role,pl),stats={...OPENING[role]};
 for(const k of Object.keys(stats))stats[k]+=worn.stats[k];
 const actor=progressionCombat({level:pl,jobId:TRAINEE_JOB_ID,stats,skillRanks:{},gear:gearCombat(worn)},'level');
 const factor=openingFactor(role,pl,actor),{moves}=basicCycle(role);
 const fractions=new GearFractions(),bonus=worn.bonus||{},shield={max:row.maxShield,...c.shield};
 let target={hp:row.maxHp,shield:row.maxShield,stunUntil:0},elapsed=0,taken=0;
 let next=c.windupMs,second=Infinity,breakHit=0,breakAt=0,boostedHits=0,extra=0;
 function take(dmg){
   dmg-=fractions.take('defense',dmg,Math.round((1-defenseFactor(actor.def))*1e4));
   taken+=Math.max(1,dmg-fractions.take('guard',dmg,bonus.guard||0));
 }
 for(let i=0;i<100;i++){
   const m=moves[i%moves.length],beat=m.beats[0],t=elapsed+beat.atMs;
   while(Math.min(next,second)<t){
     if(second<next){take(row.followupDamage);second=Infinity;extra++}
     else{
       take(row.basicDamage);
       if(outcome(s,row,true).followup)second=next+s.ability.followupAfterMs;
       next+=c.attackPeriodMs;
     }
   }
   let {damage}=rollPlayerDamage({level:pl,baseDamage:basicPower(role,m.moveId,beat.damage),attackFactor:factor,criticalChance:0,criticalMultiplier:1,rng:()=>.9});
   damage+=fractions.take('damage',damage,bonus.damage||0);
   const add=target.shield>0?fractions.take('break',damage,bonus.break||0):0;
   const h=applyShieldHit(target,shield,damage,t,add/damage);
   if(h.bonusPct>0)boostedHits++;
   if(h.broke){breakAt=t;breakHit=i+1;second=Infinity;next=h.stunUntil+c.windupMs}
   if(h.killed)return {pl,seconds:round(t/1000),hits:i+1,breakHit,breakSeconds:round(breakAt/1000),boostedHits,extra,maxHp:actor.maxHp,hpLeft:actor.maxHp-taken};
   target={hp:h.hpAfter,shield:h.shieldAfter,stunUntil:h.stunUntil};
   elapsed+=m.durationMs;
 }
 throw Error('no kill');
}
assert.equal(new Set(species.map(s=>s.key)).size,6);
const roster=read('roster.json');
const {EXP_TO_NEXT}=await load('data/progression');
assert.equal(EXP_TO_NEXT[30],5410);
assert.deepEqual(Object.values(proposedExpToNext),[5750,6100,6460,6830,7210]);
assert.equal(new Set(species.map(s=>s.move.id)).size,6);
const results=[],modes=['caravan','pennant','slate','maple','bare','fixed32','entry32'];
assert.equal(roster.approval.scale,'approved');
for(const [i,s] of species.entries()){
 const {key,element,min:lo,max:hi}=roster.species[i];
 assert.equal(s.habitat,sites[i].zone);assert.equal(s.key,key);assert.equal(s.key,sites[i].key);assert.equal(s.move.name,roster.species[i].move);assert.equal(sites[i].element,element);assert.equal(sites[i].level,lo+'–'+hi);
 const site=sites[i],a=s.ability,c=s.combat;
 assert.equal(s.name,site.name);assert.equal(s.combat.aggroRadius,0);assert.equal(s.combat.respawnMs,8000);assert.equal(s.visual.heightVsWarrior,site.size/100);
 assert.equal(s.visual.lift,site.lift);
 assert.equal(s.element,['normal','earth','plant','wind','water','wind'][i]);
 const [min,max]=site.level.split('–').map(Number);
 assert.deepEqual(s.levels.map(x=>x.level),Array.from({length:max-min+1},(_,j)=>min+j));
 assert.ok(a.lockDirection&&s.move.reach>0&&(s.move.shape==='rect'?s.move.width>0:s.move.spreadDeg>0));
 assert.ok(c.windupMs+(a.followupAfterMs||0)<c.attackPeriodMs);
 for(const [j,row] of s.levels.entries()){
  assert.equal(row.jobExp,jobExpFromBaseExp(row.exp));
  for(const k of ['maxHp','maxShield','exp','basicDamage','jobExp'])assert.ok(row[k]>(s.levels[j-1]?.[k]||0));
  assert.deepEqual(Object.keys(row.stats),['str','agi','vit','int','dex','luk']);
  assert.ok(Object.values(row.stats).every(x=>Number.isInteger(x)&&x>0));
  assert.deepEqual(outcome(s,row,true),{followup:i===4?row.followupDamage:0,slow:i===2?18:0,retreat:0,delay:0,expose:0});
  assert.deepEqual(outcome(s,row,false),{followup:0,slow:0,retreat:0,delay:i===0?650:i===3?550:0,expose:i===1?25:0});
  assert.deepEqual(outcome(s,row,true,true),{followup:0,slow:0,retreat:0,delay:0,expose:0});
  if(i===2)assert.ok(!a.stackable&&a.slowMs===1250);
  if(i===5)assert.equal(row.maxShield,Math.round((row.level*12)*a.shieldScaleIncluded));
  const def={max:row.maxShield,...c.shield},t={hp:row.maxHp,shield:50,stunUntil:0};
  const h=applyShieldHit(t,def,50,100);
  assert.ok(h.broke&&h.stunUntil===100+c.shield.stunMs&&h.hpAfter===row.maxHp);
  const stunned={...t,shield:0,stunUntil:h.stunUntil};
  assert.equal(applyShieldHit(stunned,def,100,h.stunUntil-1).dealt,100+c.shield.bonusPct);
  assert.equal(applyShieldHit(stunned,def,100,h.stunUntil).dealt,100);
  const overflow=applyShieldHit(t,def,80,100);
  assert.equal(overflow.dealt,30);
  assert.ok(!applyShieldHit(stunned,def,1,h.stunUntil+1).broke);
  if(i===1){
    assert.equal(a.missRecoveryMs,1200);
    const exposed=applyShieldHit({...t,shield:63},def,Math.min(63,Math.round(50*(1+a.missShieldBonusPct/100))),100);
    assert.ok(exposed.broke && exposed.hpAfter===row.maxHp);
  }
  assert.equal(row.followupDamage>0,i===4);
  if(i===4)assert.equal(a.followupAfterMs,600);
  if(i===3)assert.ok(a.lockDirection && a.chargeMs<c.windupMs && a.chargeDistance<=s.move.reach);
 }
}
for(const s of [anchor,...species])for(const row of s.levels){
 const r={key:s.key,level:row.level};
 for(const mode of modes){
   const fixed=mode==='fixed32'||mode==='entry32';
   r[mode]=roles.map(role=>fight(s,row,role,fixed?32:row.level,mode==='entry32'?'caravan':fixed?'bare':mode));
   for(const f of r[mode])assert.ok(f.breakHit>0&&f.breakHit<f.hits&&f.boostedHits>0&&f.breakSeconds<f.seconds&&f.hpLeft>0&&f.seconds>=2.5&&f.seconds<12,JSON.stringify(f));
 }
 results.push(r);
}
const rows=results.slice(1);
assert.equal(rows.length,19);
assert.deepEqual(Object.keys(proposedExpToNext),['32','33','34','35','36']);
assert.ok(rows.filter(r=>r.key==='dew-lynx').every(r=>r.bare.every(f=>f.extra>0)));
assert.ok(rows.every(r=>r.caravan.every(f=>f.breakHit>=2)));
const summary={};
for(const mode of modes){
 const means=roles.map((_,i)=>round(avg(rows.map(r=>r[mode][i].seconds))));
 summary[mode]={means,minRemaining:round(Math.min(...rows.flatMap(r=>r[mode].map(f=>f.hpLeft/f.maxHp))))};
 assert.ok(Math.max(...means)/Math.min(...means)<1.12,JSON.stringify({mode,means}));
}
const fixedMean=r=>avg(r.entry32.map(f=>f.seconds));
for(const r of rows.filter(r=>r.level<=32))assert.ok(Math.abs(fixedMean(r)/fixedMean(results[0])-1)<.18);
const pacing=results.map(r=>{
 const exp=r.key===anchor.key?anchor.levels[0].exp:species.find(s=>s.key===r.key).levels.find(l=>l.level===r.level).exp;
 const time=avg(r.caravan.map(f=>f.seconds));
 return {key:r.key,level:r.level,exp,meanSeconds:round(time),expPerMinute:round(60*exp/(5+time))};
});
for(const r of pacing.slice(1)){
 assert.ok(r.expPerMinute>=pacing[0].expPerMinute*.92 && r.expPerMinute<=pacing[0].expPerMinute*1.16, JSON.stringify(r));
 assert.ok(r.meanSeconds>=5.5&&r.meanSeconds<=7.0);
}
assert.ok(summary.caravan.minRemaining>=.60);
assert.ok(Math.max(...summary.caravan.means)/Math.min(...summary.caravan.means)<1.05);
const farm=[];
let carry=0;
for(const [l,need] of Object.entries(proposedExpToNext)){
 const pool=rows.filter(r=>r.level===+l);
 assert.ok(pool.length>0);
 const rewards=pool.map(r=>species.find(s=>s.key===r.key).levels.find(x=>x.level===+l).exp);
 let kills=0,fightSeconds=0;
 while(carry<need){
   const j=kills%pool.length;
   carry+=rewards[j];fightSeconds+=avg(pool[j].caravan.map(f=>f.seconds));kills++;
 }
 carry-=need;
 farm.push({from:+l,need,kills,carry,fightSeconds:round(fightSeconds),secondsWith5s:round(fightSeconds+5*kills)});
}
assert.ok(farm.every(f=>f.secondsWith5s>=430&&f.secondsWith5s<=630));
const cases=results.length*modes.length*roles.length;
console.log({cases,summary,farm});
writeFileSync(new URL('checks.json',import.meta.url),JSON.stringify({roles,kits,modes,cases,summary,farm,pacing,results},null,2)+'\n');
