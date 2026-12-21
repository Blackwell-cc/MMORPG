// Node 24. Load the beta rules directly without starting a room or changing a save.
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const read = f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const save = (f,v)=>writeFileSync(new URL(f,import.meta.url),v);
const root = process.env.UPCLASS_GAME_ROOT || process.cwd();
process.env.UPCLASS_HOLLOWWOOD='1';
const shared = f=>import(pathToFileURL(resolve(root,'packages/shared/src/'+f+'.ts')));
const {OPENING,basicCycle,basicPower,openingFactor}=await shared('rules/class-opening');
const {progressionCombat}=await shared('rules/derived-stats');
const {TRAINEE_JOB_ID}=await shared('data/combat-stats');
const {jobExpFromBaseExp}=await shared('rules/growth');
const {rollPlayerDamage}=await shared('rules/combat');
const {applyShieldHit}=await shared('rules/monster-shield');
const {gearStatTotals,gearCombat}=await shared('rules/gear-stats');
const {rollForestQuality}=await shared('data/meadow-quality');
const kits={warrior:['maple-saber','shale-wall'],mage:['maple-staff','slate-book'],archer:['maple-bow']};
const {FOREST_SPECIES}=await shared('data/forest-loot.generated');
const {species}=read('levels.json');
const sites=read('field-review/sizes.json');
const roles=['warrior','mage','archer'];
const anchors=FOREST_SPECIES.slice(-2).map(s=>{
  const [level,maxHp,maxShield,basicDamage,followupDamage,exp]=s.profiles.at(-1);
  return {key:s.key,name:s.name,combat:{windupMs:s.wind,attackPeriodMs:s.period,shield:{stunMs:s.stun,bonusPct:s.bonus}},
    ability:followupDamage?{requiresFirstHit:true,followupAfterMs:705}: {},levels:[{level,maxHp,maxShield,basicDamage,followupDamage,exp,jobExp:jobExpFromBaseExp(exp)}]};
});
assert.deepEqual(anchors.map(a=>a.key),['slate-pangolin','maple-fang']);
// Snapshot immediately after the primary strike. BREAK always clears a queued second strike.
function resolveMove(s,row,attempt,hit,broken=false){
  const a=s.ability;
  const repeat=hit && a.requiresFirstHit && attempt%(a.everyNthAttack??1)===0;
  return {
    followup:!broken && repeat?row.followupDamage:0,
    retreat:!broken && hit?a.retreatOnHit??0:0,
    recover:!broken && !hit?a.missRecoveryMs??0:0,
    expose:!broken && !hit?a.missShieldBonusPct??0:0
  };
}
for(const [i,s] of species.entries())for(const row of s.levels){
  const hit=resolveMove(s,row,1,true), miss=resolveMove(s,row,1,false);
  assert.equal(hit.followup,i===2?row.followupDamage:0);
  assert.equal(resolveMove(s,row,2,true).followup,row.followupDamage);
  assert.equal(resolveMove(s,row,2,true,true).followup,0);
  assert.equal(hit.retreat,i===1?55:0);
  assert.deepEqual(miss,{followup:0,retreat:0,recover:[800,0,0,1000,0,1200][i],expose:i===5?30:0});
  if(i===5){
    const t={hp:row.maxHp,shield:55,stunUntil:0};
    const def={max:row.maxShield,...s.combat.shield};
    const h=applyShieldHit(t,def,50,100,miss.expose/100);
    assert.equal(h.hpAfter,t.hp);
    assert.equal(h.broke,true);
    assert.equal(h.stunUntil,1450);
    const after={hp:t.hp,shield:0,stunUntil:h.stunUntil};
    assert.equal(applyShieldHit(after,def,100,1449).dealt,145);
    assert.equal(applyShieldHit(after,def,100,1450).dealt,100);
  }
}
// Fixed targets at contact. No crit, dodge, regen, random affixes, stat points, active skills, travel or pauses.
// Both sides continuously attack. Compare time from first input to kill with break interrupts.
function fight(s,row,role,pl,geared=false) {
  const c=s.combat, a=s.ability;
  const stats={...OPENING[role]};
  const worn=gearStatTotals((geared?['moss-crown','scarlet-mantle','silk-knot',...kits[role]]:[]).map(id=>{
    const itemTypeId='hw-'+id, quality=rollForestQuality(itemTypeId,id,()=>.01);
    assert.equal(quality.grade,'common');
    return {itemTypeId,quality};
  }));
  if(geared)assert.ok(worn.atk+worn.matk>=11);
  for(const k of Object.keys(stats))stats[k]+=worn.stats[k];
  const actor=progressionCombat({level:pl,jobId:TRAINEE_JOB_ID,stats,skillRanks:{},gear:gearCombat(worn)},'level');
  const {moves}=basicCycle(role);
  const factor=openingFactor(role,pl,actor);
  let target={hp:row.maxHp,shield:row.maxShield,stunUntil:0}, start=0, taken=0;
  let next=c.windupMs, secondary=Infinity, counter=0, broken=0, extra=0;
  for(let i=0;i<100;i++) {
    const m=moves[i%moves.length], beat=m.beats[0], time=start+beat.atMs;
    while(Math.min(next,secondary)<time){
      if(secondary<next){
        taken+=row.followupDamage; extra++;
        secondary=Infinity;
      }else{
        counter++;
        taken+=row.basicDamage;
        if(resolveMove(s,row,counter,true).followup)secondary=next+a.followupAfterMs;
        next+=c.attackPeriodMs+(s.key==='maple-fang'?c.windupMs+320:0);
      }
    }
    const {damage}=rollPlayerDamage({level:pl,baseDamage:basicPower(role,m.moveId,beat.damage),
      attackFactor:factor,criticalChance:0,criticalMultiplier:1,rng:()=>.9});
    const incoming=s.key==='slate-pangolin' && target.shield>0 && next-time<=c.windupMs ? Math.round(damage*.8) : damage;
    const h=applyShieldHit(target,{max:row.maxShield,...c.shield},incoming,time);
    if(h.broke){
      broken=i+1;
      secondary=Infinity;
      if(a.resetCounterOnBreak)counter=0;
      next=h.stunUntil+c.windupMs;
    }
    if(h.killed) return {pl,extra,breakHit:broken,hits:i+1,seconds:+(time/1000).toFixed(2),hpLeft:actor.maxHp-taken,hp:actor.maxHp};
    target={hp:h.hpAfter,shield:h.shieldAfter,stunUntil:h.stunUntil};
    start+=m.durationMs;
  }
  throw Error('too many hits');
}
const result=[];
assert.equal(new Set(species.map(s=>s.key)).size,6);
assert.equal(species.length,6);
const elements=['plant','normal','water','wind','fire','earth'];
for(const [i,s] of species.entries()){
  const site=sites[i];
  assert.equal(s.name,site.name);
  assert.equal(s.element,elements[i]);
  assert.equal(site.size,[60,68,78,86,80,98][i]);
  assert.equal(s.visual.heightVsWarrior,site.size/100);
  const [min,max]=site.level.split('–').map(Number);
  assert.deepEqual(s.levels.map(x=>x.level),[min,min+1,max]);
  assert.ok(s.combat.windupMs+(s.ability.followupAfterMs||0)<s.combat.attackPeriodMs);
  for(const [j,row] of s.levels.entries()){
    assert.equal(jobExpFromBaseExp(row.exp),row.jobExp);
    assert.equal(!!row.followupDamage,!!s.ability.followupAfterMs);
    assert.equal(Object.keys(row.stats).length,6);
    for(const k of ['maxHp','maxShield','basicDamage','exp','jobExp'])
      assert.ok(Number.isInteger(row[k]) && row[k]>(j?s.levels[j-1][k]:0));
    if(s.ability.shieldScaleIncluded)assert.equal(row.maxShield,Math.round((row.level*10+26)*s.ability.shieldScaleIncluded));
  }
}
for(const s of [...anchors,...species]){
  for(const row of s.levels){
    const perClass=pl=>roles.map(role=>fight(s,row,role,pl));
    const same=perClass(row.level), fixed=perClass(17), geared=roles.map(role=>fight(s,row,role,row.level,true));
    result.push({key:s.key,level:row.level,same,fixed,geared});
    console.log(s.key,row.level,same.map(x=>x.seconds).join('/'),same.map(x=>x.extra).join("/"),geared.map(x=>x.seconds).join('/'));
    for(const x of [...same,...fixed,...geared]){
      assert.ok(x.breakHit>0 && x.breakHit<x.hits && x.hpLeft>0 && x.seconds>2.5 && x.seconds<10);
    }
  }
}
const avg=arr=>arr.reduce((a,b)=>a+b,0)/arr.length;
const gearedMeans=roles.map((_,i)=>avg(result.slice(2).map(r=>r.geared[i].seconds)));
console.log("geared",gearedMeans);
assert.ok(Math.max(...gearedMeans)/Math.min(...gearedMeans)<1.12);
assert.ok(result.some(r=>r.key==='ember-squirrel' && r.same.some(x=>x.extra>0)));
const means=roles.map((_,i)=>avg(result.slice(2).map(r=>r.same[i].seconds)));
console.log('mean',means,'min remaining',Math.min(...result.slice(2).flatMap(r=>r.same.map(x=>x.hpLeft/x.hp))));
assert.ok(Math.max(...means)/Math.min(...means)<1.12);
for(const r of result.slice(2,8)){
  const atLevel=result.find(x=>x.key==='maple-fang');
  assert.ok(Math.abs(avg(r.fixed.map(x=>x.seconds))/avg(atLevel.fixed.map(x=>x.seconds))-1)<.19);
}
save('checks.json',JSON.stringify({roles,kits,gearedMeans:gearedMeans.map(v=>+v.toFixed(2)),result,meanSeconds:means.map(v=>+v.toFixed(2))},null,2)+'\n');
