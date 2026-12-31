import {change,room as firstRoom,skills as firstMoves} from '../lion-fang-01/adapter.mjs'
import {ids,names,limits,initial,costs,moves,needs,leap} from './kit.mjs'
export {change}
export function growth(s){
 const skills=ids.map((id,i)=>({
  id,codexId:i===0?'sweep':id.slice(8),name:names[i],kind:i===3?'buff':i>=4&&i<=6?'passive':'active',
  startRank:initial[i],maxRank:limits[i],needs:needs[i]?{skillId:ids[needs[i][0]],rank:needs[i][1]}:null,mpCost:costs[i],inGame:true
 }))
 const part=s.match(/export const SKILLS: readonly SkillDef\[\] = \[[\s\S]*?\n\];/)?.[0]
 return change(s,part,'export const SKILLS: readonly SkillDef[] = '+JSON.stringify(skills)+';')
}
export function skills(s){
 s=firstMoves(s)
 for(const [key,m] of Object.entries(moves)){
  const prefix='export const WARRIOR_'+key+': MoveDef = '
  const old=s.slice(s.indexOf(prefix),s.indexOf('\n};',s.indexOf(prefix))+3)
  s=change(s,old,prefix+JSON.stringify(m)+';')
 }
 s=change(s,'heart: ["เพิ่ม HP สูงสุด", 3, 1','heart: ["เพิ่ม HP สูงสุด", 4, 2')
 s=change(s,'return WARRIOR_GUARD_BUFF[Math.min(WARRIOR_GUARD_BUFF.length, Math.floor(rank)) - 1]!;', 'return {defPct:10+3*rank,durationMs:10000};')
 return change(s,'distance:118, stopGap:96, fromMs:116, toMs:302',`distance:198, stopGap:76, fromMs:${leap.start}, toMs:${leap.land}`)
}
export function room(raw){
 let s=firstRoom(raw)
 const edit=(a,b)=>s=change(s,a,b)
 edit('this.runtimes.set(rt.sessionId, rt);','rt.growth.mp=rt.growth.maxMp=240;rt.growth.markDirty();this.runtimes.set(rt.sessionId, rt);')
 edit('maxHp:1160,chaseSpeed:34','maxHp:1830,chaseSpeed:52')
 edit('m?.def.maxHp===1160','m?.def.maxHp===1830')
 edit('if(msg.kind==="skill"&&(!msg.skillId',`if(msg.kind==="skill" && msg.skillId){
    const k=msg.skillId
    if(![Kit.fang,Kit.bash,Kit.roar,Kit.guard,Kit.king].includes(k))return this.reject(client,msg.requestId,"not-learned")
    if([Kit.guard,Kit.bash].includes(k)&&!rt.state.gear.get("left-hand")||k===Kit.king&&!rt.state.gear.get("right-hand"))return this.reject(client,msg.requestId,"class-locked")
   }
   if(msg.kind==="skill"&&(!msg.skillId`)
 edit('const cast = new CastProgress(starter||lion ? 0 : bonusTier(rank));',`const royal=Kit.isCast(base.moveId)
      const cast = new CastProgress(royal||starter||lion ? 0 : bonusTier(rank));
      if(royal){
       const state=Lion.power(rt),stacks=state.n
       if(base.moveId===Kit.king)state.n=0
       cast.lionRank=rank
       cast.coeff=Kit.values(base.moveId,rank,stacks)
       event.lion={owner:rt.sessionId,n:state.n,used:stacks-state.n,rank}
      }`)
 edit('const move = lion ? base','const move = royal||lion ? base')
 edit('baseDamage: wave && hitIndex === 1 ?',`baseDamage: royal ? Math.round(cast.coeff[move.moveId===Kit.king?hitIndex:0]/2) : wave && hitIndex === 1 ?`)
 edit('if (h.move.guard) return this.startGuard(rt, h);',`if (h.move.guard) return this.startGuard(rt,h);
    if(Kit.isCast(h.move.moveId)){
      const id=h.move.moveId,area=skillArea(h.move,p,h.angle)
      const near=Kit.select(this.targets(rt).values(),p,m=>
       isInArea(area,m.state.x,m.state.y,m.def.bodyRadius)&&lineOfSight(this.cfg.sight,p,m.state),id===Kit.king?10:8)
      const pack=Kit.locked(h.cast,near,id===Kit.king?10:8)
      if(id===Kit.roar && !h.hitIndex){
       pack.forEach((m,i)=>{
        m.taunt(rt.sessionId,h.at+4000,1)
        Kit.pull(m,p,h.angle,i,this.cfg.collision,this.now)
       })
       return
      }
      for(const m of pack)if(m.alive)this.hitMonster(rt,m,h)
      return
    }`)
 edit('const attackElement = h.move.moveId===Lion.id?"light":','const attackElement = h.lionElement??Kit.elements[Kit.ids.indexOf(h.move.moveId)]??')
 edit('if (!(m instanceof DuelTarget) && (rt.growth.noviceProfile || m instanceof OakBrain) && damage > 0)',`const fracturePct=Kit.broken(m,h.at)
    if (!(m instanceof DuelTarget) && (rt.growth.noviceProfile || m instanceof OakBrain || fracturePct) && damage > 0)`)
 edit('const armor = monsterArmorFactor(m.def.level ?? 1, pen,','const armor = monsterArmorFactor(m.def.level ?? 1, pen+(100-pen)*fracturePct/100,')
 edit('const b = h.beat;\n    if (h.move.moveId === WARRIOR_QUAKE.moveId)',`const b = h.beat;
    if(h.move.moveId===Kit.bash&&hit.damage){
      hit.lionBreak=Kit.mark(m,h.cast.lionRank,h.at)
      if(!m.def.boss){
       m.interrupt()
       hit.stunUntil=Math.max(m.state.stunUntil,h.at+700)
       m.stun(hit.stunUntil)
      }
      return
    }
    if (h.move.moveId === WARRIOR_QUAKE.moveId)`)
 // The other two passives emit their own confirmed hit events, separate from the basic splash.
 edit('if (h.mage541?.pillar?.center)',`if(h.lionProc)hit.lionProc=h.lionProc
    if (h.mage541?.pillar?.center)`)
 const old=s.slice(s.indexOf('const edge = basic &&'),s.indexOf('\n  }',s.indexOf('const edge = basic &&')))
 edit(old,`if(basic&&hit.damage&&h.lionFinal){
     const rank=this.skillRank(rt,Kit.edge)
     if(rank)this.lionArc(rt,Kit.edge,rank,h.at,angleTo(rt.state,s))
    }`)
 edit('private applyHitEffects(rt:',`private lionArc(rt,id,rank,at,angle){
    const p=rt.state,ray=id===Kit.edge
    const pack=Kit.select(this.targets(rt).values(),p,m=>{
     if(!lineOfSight(this.cfg.sight,p,m.state))return false
     if(!ray)return distance(p,m.state)<=262+m.def.bodyRadius
     return inCorridor(p,angle,0,364,112,m.state)!==undefined
    },ray?Infinity:5)
    const actionId=this.newActionId(),cast=new CastProgress(0)
    const beat={...WARRIOR_SKILL1.beats[0],push:0}
    const lionProc={id,owner:rt.sessionId,x:p.x,y:p.y,angle,actionId}
    for(const m of pack){
     const pct=Kit.values(id,rank)[ray&&Kit.broken(m,at)?1:0]
     this.hitMonster(rt,m,{actionId,sessionId:rt.sessionId,at,angle,cast,beat,move:WARRIOR_SKILL1,
       targetId:m.id,hitIndex:0,baseDamage:Math.round(pct/2),lionProc,lionElement:ray?'light':'lightning'},1,true)
    }
  }
  private applyHitEffects(rt:`)
 edit('rt.state.guardDefPct = buff.defPct;',`rt.state.guardDefPct = buff.defPct;
    rt.state.rallyShield=Math.ceil(rt.state.maxHp*Kit.values(Kit.guard,this.skillRank(rt,Kit.guard))[1]/100)
    rt.rallyUntil=h.at+10000`)
 edit('const heart = bonusTier(this.skillRank(rt, "warrior.heart"));','const heart = 0;')
 edit('const def = (guarded ? p.guardDefPct : 0) + bonusDef + Lion.power(rt).n*3;', 'const def=Lion.power(rt).n*3;')
 edit('guardedDamage(raw, def) * (1 - resistance / 100)','guardedDamage(raw, def) * (guarded?1-p.guardDefPct/100:1)')
 edit('const {guarded,amount,absorbed}=this.defend(rt,damage,p.hp);',`if(by?.def.maxHp===1830&&damage>0)damage=Math.max(1,Math.round(damage*.4))
    const {guarded,amount,absorbed}=this.defend(rt,damage,p.hp);
    if(guarded&&!by?.def.boss)this.grovePush.delete(rt)`)
 edit('this.sendPlayerHit(sid, rt, from, by, hit);',`const hpRank=this.skillRank(rt,Kit.heart),mirrorRank=this.skillRank(rt,Kit.reflect)
    const pulse=Kit.trigger(rt,Kit.heart,this.now,hpRank,!killed&&dealt>0&&p.hp*10<p.maxHp*3)
    if(pulse){
     p.rootShield=Math.ceil(p.maxHp*Kit.values(Kit.heart,hpRank)[1]/100)
     p.rootShieldUntil=this.now+5000
     hit.lionHeart=p.rootShield
    }
    const answer=Kit.trigger(rt,Kit.reflect,this.now,mirrorRank,!killed&&guarded)
    if(answer)hit.lionAnswer=true
    this.sendPlayerHit(sid, rt, from, by, hit);
    if(answer)this.lionArc(rt,Kit.reflect,mirrorRank,this.now,0)`)
 return 'import * as Kit from "'+new URL('./kit.mjs',import.meta.url).href+'";\n'+s
}
