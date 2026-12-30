// Reuse the validated lock, payment, bar and attack envelope on this isolated server.
export function sub(s,a,b){
  if(s.split(a).length!==2)throw Error('Review trial adapter: '+a)
  return s.replace(a,()=>b)
}
export function profile(s){
  for(const [a,b] of [
    ['startRank: 0, maxRank: 10, needs: null, mpCost: 6','startRank: 5, maxRank: 10, needs: null, mpCost: 6'],
    ['name: "ศรผ่าแนว"', 'name: "ศรเขี้ยวมังกร"'],
    ['startRank: 0, maxRank: 10, needs: {skillId: VOLLEY.id, rank: SKILL_STEP_RANK}, mpCost: 10','startRank: 1, maxRank: 10, needs: {skillId: VOLLEY.id, rank: SKILL_STEP_RANK}, mpCost: 13'],
    // Tempest inherits the Archer timing. Only the trial Fang gets a longer draw.
    ['export const ARCHER_PIERCE = {','const BASE_WIND_SHOT = {'],
    ['...ARCHER_PIERCE, moveId:TEMPEST.id','...BASE_WIND_SHOT, moveId:TEMPEST.id'],
    ['export const PIERCE_PATH =',`export const ARCHER_PIERCE = {
      ...BASE_WIND_SHOT, durationMs:845, cooldownMs:1500,
      beats:[{...BASE_WIND_SHOT.beats[0],atMs:550}]
    } as const satisfies MoveDef;
    export const PIERCE_PATH =`],
    ['speed: 1770, halfWidth: 72, nose: 32, targets: 4','speed: 1310, halfWidth: 48, nose: 32, targets: 7'],
    ['130 + 14 * Math.max','165 + 15 * Math.max']
  ])s=sub(s,a,b)
  return s
}
export function room(s){
  const a=s.indexOf('for (const {m} of pierceContacts(flight')
  const b=s.indexOf('this.finishArrowBeat(rt,h);',a)
  if(a<0||b<0||b-a>500)throw Error('Review pierce sweep')
  s=s.slice(0,a)+`const targets=this.targets(rt), level=h.fangLevel
      const direct=pierceContacts(flight,this.now,targets.values(),this.cfg.sight)
      Fang.fan(flight,direct,[...targets.values()],level,(a,b)=>lineOfSight(this.cfg.sight,a,b),
        (m,hitIndex,pct,wing)=>this.hitMonster(rt,m,{...h,hitIndex,targetId:m.id,wing,baseDamage:ARCHER_BASIC.beats[0].damage*pct/100}))
      `+s.slice(b)
  for(const [from,to] of [
    ['this.runtimes.set(rt.sessionId, rt);',`if(!this.runtimes.size && rt.state.archerTrial){
      for(let i=1;i<=7;i++){
        const dummy=this.monsterBrains.get("slime-"+i)
        if(dummy?.def.maxHp===1250){dummy.spawnSeq++;dummy.reset(this)}
      }
    }
    this.runtimes.set(rt.sessionId, rt);`],
    ['SLIME_LEAF, home, this, giveUp, stream','i<7 ? {...SLIME_LEAF,maxHp:1250,chaseSpeed:25,idleMaxMs:3600000,idleMinMs:3600000} : SLIME_LEAF, home, this, giveUp, stream'],
    ['{ baseDamage: pierceDamage(rank) }','{ fangLevel:rank, baseDamage: pierceDamage(rank) }'],
    ['flight.pierced.size < PIERCE_PATH.targets','flight.pierced.size < Fang.stats(level).limit'],
    ['return novice ? novice.mpCost : skillMpCost(moveId);','if(rt.state.archerTrial && moveId===PIERCE.id)return Fang.stats(this.skillRank(rt,moveId)).mp; return novice ? novice.mpCost : skillMpCost(moveId);'],
    ['Math.round(basePower * factor *','Math.round(basePower * (1+.04*Fang.stacks(rt,m,this.now)) * factor *'],
    ['if (emberPct && hit.damage>0)',`if (h.fangLevel && hit.damage>0 && !group && !killed && !immune && !hit.dodged) {
      hit.drakeFang={...Fang.mark(rt,m,this.now),wing:h.wing,level:h.fangLevel}
    }
    if (emberPct && hit.damage>0)`]
  ])s=sub(s,from,to)
  return 'import * as Fang from '+JSON.stringify(new URL('./rules.mjs',import.meta.url).href)+';\n'+s
}
