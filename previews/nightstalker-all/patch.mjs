import * as first from '../nightstalker-volley-01/patch.mjs'
import {ids,keys,names,mp,caps} from './book.mjs'
export const sub=first.sub
export const elementProfile=s=>sub(first.elementProfile(s),'"archer.nightVolley": "wind"', '"archer.nightVolley":"wind","archer.nightExecution":"wind","archer.nightFlame":"fire","archer.nightEclipse":"fire","archer.nightTrap":"plant","archer.nightGarden":"plant"')
export function monster(s){
 s=first.monster(s).replaceAll('==="slime.leaf"?4:1','==="slime.leaf"?12:1')
 return sub(s,'private frostSpeed(now:number) {',`nightSlow(until,pct){this.nightSlowUntil=until;this.nightSlowPct=pct;this.nightSlowSpawn=this.spawnSeq}
 private frostSpeed(now:number) {
   if(this.nightSlowSpawn===this.spawnSeq && this.nightSlowUntil>now)return 1-this.nightSlowPct/100;`)
}
export function profile(s){
 s=first.profile(s.replaceAll('\r\n','\n'))
 const edit=(a,b)=>s=sub(s,a,b)
 for(const [j,code] of ['VOLLEY','TEMPEST','BRAND','RAIN','SEED','THORNS','WING'].entries()){
   const i=keys[j],start=s.indexOf('export const '+code+' = {'),end=s.indexOf('} as const satisfies SkillDef;',start)
   if(start<0||end-start>450||end<start)throw Error('Review skill '+code)
   const face=s.slice(start,end)
   edit(face,face.replace(/id:\s*"[^"]+"/,'id:"'+ids[i]+'"').replace(/name:\s*"[^"]+"/,'name:"'+names[i]+'"')
     .replace(/startRank:\s*\d+/,'startRank:0').replace(/maxRank:\s*\d+/,'maxRank:'+caps[i]).replace(/mpCost:\s*\d+/,'mpCost:'+mp(i,caps[i])))
 }
 for(const [a,b] of [['TEMPEST.name, cooldownMs:8000','TEMPEST.name, cooldownMs:11000'],['BRAND.name, durationMs:600, cooldownMs:2000','BRAND.name, durationMs:600, cooldownMs:2200'],['RAIN.name, cooldownMs:1200','RAIN.name, cooldownMs:14000'],['SEED.name, cooldownMs:0','SEED.name, cooldownMs:3000'],['THORNS.name, cooldownMs:1200','THORNS.name, cooldownMs:15000'],['durationMs:60_000, cooldownMs:60_000','durationMs:12000, cooldownMs:30000'],['[...MARK.mastery.skillIds, PIERCE.id, RAIN.id, THORNS.id]','[...MARK.mastery.skillIds, TEMPEST.id, RAIN.id, THORNS.id]']])edit(a,b)
 return s.replace(/return \(p.wingUntil \?\? 0\) > now \? 1 \+ wingPercent.+/,'return 1;')
}
export function room(text){
 let s=first.room(text)
 const edit=(a,b)=>s=sub(s,a,b)
 edit('nightstalker-volley-01/rules.mjs','nightstalker-all/combat.mjs')
 edit('rt.growth.record.skillsLearned["archer.volley"]=5;', 'Moon.setup(rt);')
 const begin=s.indexOf('nightRank:(client'),end=s.indexOf('sendGrowth(client,rt.growth,rt.state.level)',begin)
 if(begin<0||end<begin)throw Error('trial rank hook')
 s=s.slice(0,begin)+`nightRank:(client:Client,update:any)=>{
    const rt=this.runtimes.get(client.sessionId)
    if(!rt?.night||this.duels.get(rt)||rt.state.hp<=0)return
    if(update==='restore'){this.restoreMp(rt,rt.growth.maxMp);rt.state.hp=rt.state.maxHp}
    else if(update!=='sync')Moon.setup(rt,update)
    Moon.fx(this,rt,'ranks',{ranks:rt.night})
    `+s.slice(end)
 edit('if(rt.state.archerTrial&&moveId===VOLLEY.id)return Moon.cost(this.skillRank(rt,moveId));', 'if(rt.night&&Moon.ids.includes(moveId))return Moon.mp(Moon.ids.indexOf(moveId),this.skillRank(rt,moveId));')
 edit('p.wingUntil = this.now + WING_TIME.durationMs;',`p.wingUntil=this.now+7000+1000*rank;rt.extraShots=0;Moon.fx(this,rt,'night',{duration:7000+1000*rank});`)
 edit('const speed = attackRate(speedStats) * stepFactor(p,this.now);','const speed = attackRate(speedStats) * stepFactor(p,this.now) * Moon.speed(rt,this.now);')
 edit('private resolveHit(h: PendingHit) {','nightSight(a,b){return lineOfSight(this.cfg.sight,a,b)}\n  private resolveHit(h: PendingHit) {')
 edit('if (h.mage541) return this.resolveMage541(rt,h,h.mage541);',`if(h.nightTask){
     if(!p.disconnected&&!duel&&!this.exits.isFrozen(rt.playerId,this.now))h.nightTask()
     return
    }
    if (h.mage541) return this.resolveMage541(rt,h,h.mage541);`)
 edit('if (PULSE_MOVES.has(move.moveId)) cast.pulse',`const lunarIndex=Moon.ids.indexOf(move.moveId)
      if (PULSE_MOVES.has(move.moveId)) cast.pulse`)
 edit('move.beats.forEach((beat, hitIndex) => this.pendingHits.push({\n        at: startAt + beat.atMs*haste/rate',`if(rt.night && lunarIndex>0){
        const h={sessionId:rt.sessionId,move,beat:move.beats[0],cast,actionId,angle:p.facing}
        Moon.launch(this,rt,h,m,lunarIndex,rt.night[lunarIndex])
      }else move.beats.forEach((beat, hitIndex) => this.pendingHits.push({
        at: startAt + beat.atMs*haste/rate`)
 edit('const roll = rollPlayerDamage({','const nightRoll=Moon.roll(rt,h,this.now); const roll = rollPlayerDamage({')
 edit('criticalChance: (rt.state.archerTrial ? Moon.crit','criticalChance: nightRoll.extra + (rt.state.archerTrial ? Moon.crit')
 edit('criticalMultiplier: rt.growth.noviceProfile ?', 'criticalMultiplier: nightRoll.mult+(rt.growth.noviceProfile ?')
 edit(' / 100 : WARRIOR_COMBAT.criticalMultiplier,',' / 100 : WARRIOR_COMBAT.criticalMultiplier),')
 edit('if (h.thornRank && h.thornOrigin) {','if(h.executeNight)damage+=Math.round(ARCHER_BASIC.beats[0].damage*power*h.executeNight/100); if (h.thornRank && h.thornOrigin) {')
 edit('const change=Moon.mark(rt,m,h.cast,this.now,!group&&(main||h.move.moveId===ARCHER_BASIC.moveId),killed,close)',`Moon.contact(this,rt,m,h,hit,killed)
      const ordinary=!group&&h.move.moveId===ARCHER_BASIC.moveId
      const eligible=main||ordinary||h.lunarPrimary
      const held=h.lunarSkill===2&&!h.lunarFinal&&Moon.stacks(rt,m,this.now)===3
      let change=Moon.mark(rt,m,h.cast,this.now,!group&&eligible&&!held,killed,close)
      if(h.lunarFinal&&!change&&Moon.stacks(rt,m,this.now)===3)change=Moon.mark(rt,m,{},this.now,true,killed,close)
      if(ordinary&&rt.state.wingUntil>this.now&&++rt.extraShots%3===0&&!killed&&!change?.burst&&change?.count<3)
       change=Moon.mark(rt,m,{},this.now,true,false,close)`)
 edit('...h,moonVictims:undefined,hitIndex:i','...h,sideFx:true,lunarSkill:undefined,lunarPrimary:false,lunarFinal:false,executeNight:0,moonBonus:true,moonVictims:undefined,hitIndex:i')
 edit('if (h.sessionId !== rt.sessionId || h.toxin', 'if (h.nightTask || h.sessionId !== rt.sessionId || h.toxin')
 return s
}
