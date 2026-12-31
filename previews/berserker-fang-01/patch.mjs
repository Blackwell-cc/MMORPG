import * as wrathTrial from './wrath-patch.mjs'
export const wrath=process.env.UPCLASS_BERSERKER_WRATH==='1'
import * as instinctTrial from './instinct-patch.mjs'
export const instinct=process.env.UPCLASS_BERSERKER_INSTINCT==='1'
import * as bloodTrial from './blood-patch.mjs'
export const blood=process.env.UPCLASS_BERSERKER_BLOOD==='1'
import * as boltTrial from './bolt-patch.mjs'
export const bolt=process.env.UPCLASS_BERSERKER_BOLT==='1'
import {howlMove} from './howl.mjs'
export const howl=process.env.UPCLASS_BERSERKER_HOWL==='1'
import {wheelMove,wheelSpeed,wheelPack} from './wheel.mjs'
export const wheel=process.env.UPCLASS_BERSERKER_WHEEL==='1'
import {move} from './rules.mjs'
import {leapMove} from './leap.mjs'
export const leap=process.env.UPCLASS_WOLF_LEAP==='1'
// Trial-only adapters. Fail closed when the team changes a hook.
export function sub(s,a,b){
 if(s.split(a).length!==2)throw Error('Check Fang trial adapter '+a)
 return s.replace(a,()=>b)
}
export function skills(s){
 if(wrath)s=wrathTrial.skills(s,sub)
 if(bolt)s=boltTrial.skills(s,sub)
 if(howl){
  const old=s.match(/export const WARRIOR_VALOR: MoveDef = \{[\s\S]*?\n\};/)?.[0]
  if(!old)throw Error('Check howl move')
  s=sub(s,old,'export const WARRIOR_VALOR: MoveDef = '+JSON.stringify(howlMove)+';')
  s=sub(s,'valor: ["เพิ่มพลังโจมตี", 6, 1, "%"]','valor: ["พลังและความเร็วโจมตี", 7, 2, "%"]')
 }
 if(wheel){
  const old=s.match(/export const WARRIOR_STORM: MoveDef = \{[\s\S]*?\n\};/)?.[0]
  if(!old)throw Error('Check wheel move')
  s=sub(s,old,'export const WARRIOR_STORM: MoveDef = '+JSON.stringify(wheelMove)+';')
  s=sub(s,'"warrior.storm": { basePct: 79, stepPct: 7 }','"warrior.storm": { basePct: 60, stepPct: 5 }')
  s=sub(s,'return id === "warrior.guard" || id === "warrior.bash"','if(id==="warrior.storm")return '+wheelSpeed+';return id === "warrior.guard" || id === "warrior.bash"')
 }
 if(leap){
  const old=s.match(/export const WARRIOR_THRUST: MoveDef = \{[\s\S]+?\n\};/)?.[0]
  if(!old)throw Error('Missing thrust adapter')
  s=sub(s,old,'export const WARRIOR_THRUST: MoveDef = '+JSON.stringify(leapMove)+';')
  s=sub(s,'"warrior.thrust": { basePct: 135, stepPct: 11 }','"warrior.thrust": { basePct: 180, stepPct: 25 }')
 }
 const a=s.indexOf('export const WARRIOR_SKILL1: MoveDef = {')
 const b=s.indexOf('\n};',a)
 if(a<0||b<0)throw Error('Unknown Warrior skill data')
 return sub(s.slice(0,a)+'export const WARRIOR_SKILL1: MoveDef = '+JSON.stringify(move)+';'+s.slice(b+3),
  '"warrior.skill1": { basePct: 120, stepPct: 6 }','"warrior.skill1": { basePct: 91, stepPct: 6 }')
}
export function growth(s){
 if(bolt)s=boltTrial.growth(s,sub)
 s=sub(s,'name: "ดาบกวาด", kind: "active", startRank: 0','name: "เขี้ยวขย้ำ", kind: "active", startRank: 1')
 s=sub(s,'name: "แทงเปิดทาง", kind: "active", startRank: 0','name: "แทงเปิดทาง", kind: "active", startRank: 5')
 if(wheel){
  s=sub(s,'name: "เขี้ยวขย้ำ", kind: "active", startRank: 1','name: "เขี้ยวขย้ำ", kind: "active", startRank: 3')
  s=sub(s,'name: "พายุคมดาบ", kind: "active", startRank: 0, maxRank: 10, needs: { skillId: "warrior.cleave", rank: SKILL_STEP_RANK }, mpCost: 20','name: "กงจักรคลั่ง", kind: "active", startRank: 1, maxRank: 10, needs: { skillId: "warrior.skill1", rank: 3 }, mpCost: 28')
 }
 if(leap){
  s=sub(s,'name: "แทงเปิดทาง", kind: "active", startRank: 5, maxRank: 10, needs: null, mpCost: 12','name: "หมาป่าทะยาน", kind: "active", startRank: 1, maxRank: 5, needs: null, mpCost: 22')
  if(howl){
   s=sub(s,'name: "หมาป่าทะยาน", kind: "active", startRank: 1','name: "หมาป่าทะยาน", kind: "active", startRank: 3')
   s=sub(s,'name: "ธงชัยนักรบ", kind: "buff", startRank: 0, maxRank: 10, needs: { skillId: "warrior.hunt", rank: SKILL_STEP_RANK }, mpCost: 20','name: "หอนปลุกคลั่ง", kind: "buff", startRank: 1, maxRank: 5, needs: { skillId: "warrior.thrust", rank: 3 }, mpCost: 32')
  }
  if(blood)s=bloodTrial.growth(s,sub)
  if(instinct)s=instinctTrial.growth(s,sub)
  if(wrath)s=wrathTrial.growth(s,sub)
  return sub(s,'needs: { skillId: "warrior.thrust", rank: SKILL_STEP_RANK }, mpCost: 8','needs: null, mpCost: 16')
 }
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
 if(leap){
  edit('maxHp:1250,chaseSpeed:32','maxHp:i===0?70:1250,chaseSpeed:32')
  edit('m?.def.maxHp===1250','m&&(m.def.maxHp===1250||m.def.maxHp===70)')
  edit('!msg.skillId||msg.skillId===Fang.id','!msg.skillId||msg.skillId===Fang.id||msg.skillId===Wolf.leapId')
  edit('starter||fang ? 0 : bonusTier(rank)','starter||fang||base.moveId===Wolf.leapId ? 0 : bonusTier(rank)')
  edit('fang ? Fang.prepare(rt,cast,startAt) : starter','fang ? Fang.prepare(rt,cast,startAt) : base.moveId===Wolf.leapId ? base : starter')
  edit('rt.thrust = { cast, from, angle, limit, fromAt, toAt, actionId, move, baseDamage, swept: 0 };',`if(move.moveId===Wolf.leapId){
    const id=Wolf.planLeap(cast,from,angle,limit,this.targets(rt).values(),m=>!m.shieldedFrom(p)&&lineOfSight(this.cfg.sight,p,m.state))
    if(id)event.targetId=id
  }
  rt.thrust = { cast, from, angle, limit, fromAt, toAt, actionId, move, baseDamage, swept: 0 };`)
  edit('for (const c of crossed) if (c.m.alive) this.hitMonster(rt, c.m, h);',`if(t.move.moveId===Wolf.leapId){
    for(const {m} of crossed)if(m.alive&&!m.shieldedFrom(p)&&Wolf.firstCross(t.cast,m))this.hitMonster(rt,m,h)
    if(u>=1){
      const sweep={...h,hitIndex:1}
      for(const m of this.targets(rt).values()){
        if(m.alive&&distance(p,m.state)<=Wolf.sweepRadius&&!m.shieldedFrom(p)&&
          lineOfSight(this.cfg.sight,p,m.state)&&Wolf.firstCross(t.cast,m))this.hitMonster(rt,m,sweep)
      }
    }
  }else for (const c of crossed) if (c.m.alive) this.hitMonster(rt, c.m, h);`)
  edit('h.move.moveId===Fang.id?"fire":attackElementOf','h.move.moveId===Fang.id?"fire":h.move.moveId===Wolf.leapId?"wind":attackElementOf')
  edit('if(!immune)Fang.credit(rt,h,hit,this.now);','if(!immune){h.wolfLeap=h.move.moveId===Wolf.leapId;Fang.credit(rt,h,hit,this.now);if(h.wolfLeap)Wolf.rewardLeap(rt,h.cast,m,hit,this.now)}')
  s='import * as Wolf from "'+new URL('./leap.mjs',import.meta.url).href+'";\n'+s
 }
 if(wheel){
  edit('i<7 ? {...SLIME_LEAF,maxHp:i===0?70:1250','i<'+wheelPack.length+' ? {...SLIME_LEAF,maxHp:1250')
  edit('for(let i=1;i<=7;i++)','for(let i=1;i<='+wheelPack.length+';i++)')
  edit('||msg.skillId===Wolf.leapId','||msg.skillId===Wolf.leapId||msg.skillId==="warrior.storm"')
  // Suppress the old sword radius/rank bonuses. The data already has four beats.
  edit('||base.moveId===Wolf.leapId ? 0','||base.moveId===Wolf.leapId||base.moveId==="warrior.storm" ? 0')
  edit('base.moveId===Wolf.leapId ? base','(base.moveId===Wolf.leapId||base.moveId==="warrior.storm") ? base')
  edit('h.move.moveId===Wolf.leapId?"wind"','(h.move.moveId===Wolf.leapId||h.move.moveId==="warrior.storm")?"wind"')
  edit('h.wolfLeap=h.move.moveId===Wolf.leapId;Fang.credit(rt,h,hit,this.now);if(h.wolfLeap)','Fang.credit(rt,h,hit,this.now,h.move.moveId===Wolf.leapId||h.move.moveId==="warrior.storm");if(h.move.moveId===Wolf.leapId)')
  edit('m.alive && isInArea(area, m.state.x, m.state.y, m.def.bodyRadius) && lineOfSight(this.cfg.sight, p, m.state)','m.alive && (h.move.moveId!=="warrior.storm"||!m.shieldedFrom(p)) && isInArea(area, m.state.x, m.state.y, m.def.bodyRadius) && lineOfSight(this.cfg.sight, p, m.state)')
 }
 if(howl){
  // Use the existing non-damaging buff slot only in the isolated trial.
  const banner=s.match(/if \(h.move.moveId === WARRIOR_VALOR.moveId\) \{[\s\S]*?\n    \}/)?.[0]
  if(!banner)throw Error('Check banner adapter')
  edit(banner,'if(h.move.moveId===Howl.howlId)return;')
  edit('const starter = rt.growth.noviceTree;',`const starter = rt.growth.noviceTree;
      if(!starter && base.moveId===Howl.howlId)event.howl=rt.howl=Howl.startHowl(rank,startAt);`)
  edit('base.moveId==="warrior.storm") ? base','base.moveId==="warrior.storm"||base.moveId===Howl.howlId) ? base')
  edit('Fang.fury(rt,this.now).atk','Fang.fury(rt,this.now).atk * Howl.howlPower(rt.howl,this.now)')
  edit('Fang.fury(rt,this.now).speed','Fang.fury(rt,this.now).speed * Howl.howlPower(rt.howl,this.now)')
  edit('PLAYER.walkSpeed * (duel','PLAYER.walkSpeed * Howl.howlWalk(rt.howl,this.now) * (duel')
  edit('private defend(rt:PlayerRuntime,damage:number,health:number){','private defend(rt:PlayerRuntime,damage:number,health:number){damage=Howl.howlDamage(rt.howl,this.now,damage);')
  edit('rt.banners.clear();','rt.banners.clear();rt.howl=undefined;')
  s='import * as Howl from "'+new URL('./howl.mjs',import.meta.url).href+'";\n'+s
 }
 if(bolt)s=boltTrial.room(s,sub)
 if(blood)s=bloodTrial.room(s,sub)
 if(instinct)s=instinctTrial.room(s,sub)
 if(wrath)s=wrathTrial.room(s,sub)
 return 'import * as Fang from "'+new URL('./rules.mjs',import.meta.url).href+'";\n'+s
}
