import {move} from './rules.mjs'
export function change(s,a,b){
 if(!a||s.split(a).length!==2)throw Error('Lion Knight trial hook changed: '+String(a).slice(0,100))
 return s.replace(a,()=>b)
}
export function skills(s){
 const old=s.match(/export const WARRIOR_SKILL1: MoveDef = \{[\s\S]*?\n\};/)?.[0]
 s=change(s,old,'export const WARRIOR_SKILL1: MoveDef = '+JSON.stringify(move)+';')
 return change(s,'"warrior.skill1": { basePct: 120, stepPct: 6 }','"warrior.skill1": { basePct: 205, stepPct: 15 }')
}
export function growth(s){
 s=change(s,'name: "แทงเปิดทาง", kind: "active", startRank: 0','name: "แทงเปิดทาง", kind: "active", startRank: 5')
 s=change(s,'name: "ดาบกวาด", kind: "active", startRank: 0','name: "ดาบเขี้ยวสิงห์", kind: "active", startRank: 1')
 return change(s,'needs: { skillId: "warrior.thrust", rank: SKILL_STEP_RANK }, mpCost: 8','needs: { skillId: "warrior.thrust", rank: SKILL_STEP_RANK }, mpCost: 18')
}
export function room(s){
 const edit=(a,b)=>s=change(s,a,b)
 edit('SLIME_LEAF, home, this, giveUp, stream','i<10?{...SLIME_LEAF,maxHp:1160,chaseSpeed:34,idleMaxMs:3600000,idleMinMs:3600000}:SLIME_LEAF, home, this, giveUp, stream')
 edit('this.runtimes.set(rt.sessionId, rt);',`if(!this.runtimes.size)for(let i=1;i<=10;i++){
  const m=this.monsterBrains.get("slime-"+i)
  if(m?.def.maxHp===1160){m.spawnSeq++;m.reset(this)}
 }
 this.runtimes.set(rt.sessionId, rt);`)
 edit('if (rt.growth.clericTrial && msg.kind !== "basic")',`if(msg.kind==="skill"&&(!msg.skillId||msg.skillId===Lion.id)&&!rt.state.gear.get("right-hand"))return this.reject(client,msg.requestId,"class-locked");
 if (rt.growth.clericTrial && msg.kind !== "basic")`)
 edit('const cast = new CastProgress(starter ? 0 : bonusTier(rank));',`const lion=!starter && base.moveId===Lion.id ? Lion.pay(rt) : undefined;
      if(lion)event.lion=lion;
      const cast = new CastProgress(starter||lion ? 0 : bonusTier(rank));`)
 edit('const move = starter ? moveForClass(base, true) : bonusMove(base, rank, wave);','const move = lion ? base : starter ? moveForClass(base, true) : bonusMove(base, rank, wave);')
 edit('const candidates = bash ? alive.filter','const candidates = lion ? alive.filter(m=>!this.targets(rt).get(m.id)?.shieldedFrom(p)&&lineOfSight(this.cfg.sight,p,m)) : bash ? alive.filter')
 edit('bash ? 0 : WARRIOR_COMBAT.reachTolerance','bash || lion ? 0 : WARRIOR_COMBAT.reachTolerance')
 edit('const baseDamage = novice ? noviceSkillDamage','const baseDamage = lion ? Math.round(Lion.percent(rank,lion.charged)*WARRIOR_SKILL_DAMAGE_BASE.damage/WARRIOR_SKILL_DAMAGE_BASE.pct) : novice ? noviceSkillDamage')
 edit('if (h.move.targeting !== "cone") return this.resolveAreaHit(rt, h);',`if (h.move.targeting !== "cone") return this.resolveAreaHit(rt, h);
    if(h.move.moveId===Lion.id&&!rt.growth.noviceTree){
      const area={shape:"cone",x:p.x,y:p.y,radius:h.beat.reach,angle:h.angle,spread:h.move.spread}
      const pack=Lion.candidates(this.targets(rt).values(),p,m=>isInArea(area,m.state.x,m.state.y,m.def.bodyRadius)&&lineOfSight(this.cfg.sight,p,m.state))
      for(const m of pack)if(m.alive)this.hitMonster(rt,m,h)
      return
    }`)
 edit('const attackElement = attackElementOf({ jobId: rt.growth.jobId, moveId: h.move.moveId, burst: !!h.burstRank });','const attackElement = h.move.moveId===Lion.id?"light":attackElementOf({ jobId: rt.growth.jobId, moveId: h.move.moveId, burst: !!h.burstRank });')
 edit('cast: new CastProgress(0), at: event.resolvesAt, actionId, hitIndex: 0, sessionId: rt.sessionId, move, beat, push: beat.push / speed, targetId: target.id, angle: p.facing,','lionFinal:index===2, cast: new CastProgress(0), at: event.resolvesAt, actionId, hitIndex: 0, sessionId: rt.sessionId, move, beat, push: beat.push / speed, targetId: target.id, angle: p.facing,')
 edit('hit.killed = killed;','hit.killed = killed; if(!immune)hit.lion=Lion.earn(rt,h,hit);')
 edit('rt.state.guardUntil = buff.durationMs > 0','Lion.power(rt).guardStart=h.at;rt.state.guardUntil = buff.durationMs > 0')
 edit('const def = (guarded ? p.guardDefPct : 0) + bonusDef;','const def = (guarded ? p.guardDefPct : 0) + bonusDef + Lion.power(rt).n*3;')
 edit('if (guarded || absorbed) hit.guarded = true;','if(guarded)hit.lion=Lion.block(rt,this.now); if(killed){Lion.power(rt).n=0;hit.lion={owner:sid,n:0}} if (guarded || absorbed) hit.guarded = true;')
 return 'import * as Lion from "'+new URL('./rules.mjs',import.meta.url).href+'";\nimport {WARRIOR_SKILL_DAMAGE_BASE} from "@upclass/shared/data/warrior.ts";\n'+s
}
