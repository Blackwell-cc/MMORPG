import {move} from './rules.mjs'
// Trial-only adapters. Fail closed when the team changes a hook.
export function sub(s,a,b){
 if(s.split(a).length!==2)throw Error('Check Fang trial adapter '+a)
 return s.replace(a,()=>b)
}
export function skills(s){
 const a=s.indexOf('export const WARRIOR_SKILL1: MoveDef = {')
 const b=s.indexOf('\n};',a)
 if(a<0||b<0)throw Error('Unknown Warrior skill data')
 return sub(s.slice(0,a)+'export const WARRIOR_SKILL1: MoveDef = '+JSON.stringify(move)+';'+s.slice(b+3),
  '"warrior.skill1": { basePct: 120, stepPct: 6 }','"warrior.skill1": { basePct: 91, stepPct: 6 }')
}
export function growth(s){
 s=sub(s,'name: "ดาบกวาด", kind: "active", startRank: 0','name: "เขี้ยวขย้ำ", kind: "active", startRank: 1')
 s=sub(s,'name: "แทงเปิดทาง", kind: "active", startRank: 0','name: "แทงเปิดทาง", kind: "active", startRank: 5')
 return sub(s,'needs: { skillId: "warrior.thrust", rank: SKILL_STEP_RANK }, mpCost: 8','needs: { skillId: "warrior.thrust", rank: SKILL_STEP_RANK }, mpCost: 16')
}
export function room(s){
 const edit=(a,b)=>s=sub(s,a,b)
 edit('SLIME_LEAF, home, this, giveUp, stream','i<7 ? {...SLIME_LEAF,maxHp:1250,chaseSpeed:32,idleMaxMs:3600000,idleMinMs:3600000} : SLIME_LEAF, home, this, giveUp, stream')
 edit('this.runtimes.set(rt.sessionId, rt);',`if(!this.runtimes.size)for(let i=1;i<=7;i++){
   const m=this.monsterBrains.get('slime-'+i)
   if(m?.def.maxHp===1250){m.spawnSeq++;m.reset(this)}
 }
 this.runtimes.set(rt.sessionId, rt);`)
 edit('if (rt.growth.clericTrial && msg.kind !== "basic")',`if(msg.kind==="skill" && (!msg.skillId||msg.skillId===Fang.id) &&
   (!rt.state.gear.get('right-hand')||!rt.state.gear.get('left-hand')))return this.reject(client,msg.requestId,'class-locked');
 if (rt.growth.clericTrial && msg.kind !== "basic")`)
 edit('const speed = attackRate(speedStats) * stepFactor(p,this.now);','const speed = attackRate(speedStats) * stepFactor(p,this.now)*Fang.fury(rt,this.now).speed;')
 edit('const cast = new CastProgress(starter ? 0 : bonusTier(rank));','const fang=base.moveId===Fang.id&&!starter; const cast = new CastProgress(starter||fang ? 0 : bonusTier(rank));')
 edit('const move = starter ? moveForClass(base, true) : bonusMove(base, rank, wave);',`const move = fang ? Fang.prepare(rt,cast,startAt) : starter ? moveForClass(base, true) : bonusMove(base, rank, wave);
 if(fang)event.fangReach=move.beats[0].reach;`)
 edit('const candidates = bash ? alive.filter','const candidates = bash || fang ? alive.filter')
 edit('bash ? 0 : WARRIOR_COMBAT.reachTolerance','bash || fang ? 0 : WARRIOR_COMBAT.reachTolerance')
 edit('m.alive && isInArea(area, m.state.x, m.state.y, m.def.bodyRadius))\n      .sort((a, b) => distance(p, a.state) - distance(p, b.state))\n      .slice(0, WARRIOR_COMBAT.maxTargetsPerBeat);',
 `m.alive && isInArea(area,m.state.x,m.state.y,m.def.bodyRadius)
    && (h.move.moveId!==Fang.id || (!m.shieldedFrom(p)&&lineOfSight(this.cfg.sight,p,m.state))))
    .sort((a,b)=>distance(p,a.state)-distance(p,b.state));
    if(h.move.moveId===Fang.id){
      for(const m of Fang.targets(h.cast,inside))this.hitMonster(rt,m,h);
      return
    }
    inside.length=Math.min(inside.length,WARRIOR_COMBAT.maxTargetsPerBeat);`)
 edit('Math.round(basePower * factor *','Math.round(basePower * Fang.fury(rt,this.now).atk * factor *')
 edit('const attackElement = attackElementOf({ jobId: rt.growth.jobId, moveId: h.move.moveId, burst: !!h.burstRank });',
      'const attackElement = h.move.moveId===Fang.id?"fire":attackElementOf({ jobId: rt.growth.jobId, moveId: h.move.moveId, burst: !!h.burstRank });')
 edit('hit.killed = killed;','hit.killed = killed; if(!immune)Fang.credit(rt,h,hit,this.now);')
 return 'import * as Fang from "'+new URL('./rules.mjs',import.meta.url).href+'";\n'+s
}
