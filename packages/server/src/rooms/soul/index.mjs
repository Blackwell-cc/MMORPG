import {begin,advance,fresh,boost,landed,shield,chanting} from "./combat.mjs"
import {companion,focus} from "./keeper.mjs"
import {combo} from "./combo.mjs"
import {lineOfSight} from "@upclass/shared/rules/skill-area.ts"
import {isBlocked,nearestFree} from "@upclass/shared/rules/collision.ts"
import {skillPointsLeft} from "@upclass/shared/rules/growth.ts"
import {RouteGrid,findRoute} from "../../../../client/src/logic/route.ts"
const step=companion(RouteGrid,findRoute,isBlocked,lineOfSight,nearestFree)
const book=new WeakMap(),slowed=new WeakMap()
// (G11.131) ประลองใช้สกิลได้เฉพาะช่วงสู้ · นับถอยหลังและประกาศผล = ล้างทหาร โล่ และเอฟเฟกต์
const active=(room,rt)=>rt.state.hp>0&&!rt.state.disconnected&&room.duelOf(rt.sessionId)?.ready(room.now)!==false&&!room.exits.isFrozen(rt.playerId,room.now)
const clear=o=>{o.units=[];o.events=[];o.marks.clear();o.edge=o.cycle=o.ward=null}
const DUEL_SOULS=2
export function order(rt){
 if(!book.has(rt))book.set(rt,fresh())
 const o=book.get(rt),learned=rt.growth.record.skillsLearned
 for(const id in o.r)o.r[id]=learned['soul.'+id]??0
 return o
}
/** (G11.131) เริ่มประลอง: ทุกคนได้ 2 ดวงเท่ากัน · จบแล้วคืนวิญญาณและตัวนับเดิม */
export function duel(rt,on){
 const o=order(rt)
 clear(o)
 if(on){
  o.before??={souls:o.souls,spent:o.spent,combo:o.combo,bossReady:o.bossReady}
  Object.assign(o,{souls:DUEL_SOULS,spent:0,combo:0,bossReady:0})
 }else if(o.before){
  Object.assign(o,o.before)
  o.before=null
 }
 o.next=0
}
export function cast(room,rt,msg){
 const o=order(rt)
 if(!active(room,rt)||chanting(o))return 'busy'
 const id=msg.skillId?.slice(5)
 if(!id||!msg.skillId.startsWith('soul.')||!Object.hasOwn(o.r,id)||!o.r[id])return 'not-learned'
 const reason=begin(room,rt,o,id,msg.targetId,lineOfSight,nearestFree,id=>room.aimSoul(rt,msg,id))
 if(reason){room.clients.getById(rt.sessionId)?.send("soul:error",reason);return reason==='มานาไม่พอ'?'no-mp':reason==='รอสกิลพร้อมอีกครั้ง'?'cooldown':'busy'}
 const link=o.events.at(-1)?.links[0]
 if(link)focus(o,'auto',room.targets(rt).get(link.id))
}
export function slow(m,now){
 const v=slowed.get(m)
 return v?.seq===m.spawnSeq&&now<v.until
}
export function ward(rt,t,hit){if(book.has(rt))shield(book.get(rt),rt.state,t,hit)}
export function multiplier(rt,m,h,t){
 return boost(order(rt),m,{...h,blade:h.blade||!h.soulSpell&&!h.necroSource},t)
}
export function onHit(rt,m,h,t,rng){
 const o=order(rt)
 if(!h.necroSource&&!h.soulSpell)focus(o,'auto',m)
 landed(o,rt.state,m,{...h,blade:h.blade||!h.soulSpell&&!h.necroSource},t,rng)
}
export function tick(){
  for(const [sid,rt] of this.runtimes){
   if(!rt.state.soulBinder)continue
   const o=order(rt),t=this.now,dt=Math.min(100,t-(o.last??t))
   o.last=t
   if(!active(this,rt)){
    clear(o)
   }else{
    for(const key of ['edge','ward','cycle'])if(o[key]?.until<=t)o[key]=null
    advance(this,rt,o,lineOfSight,(m,until)=>m.seat?m.mageChill(until):slowed.set(m,{seq:m.spawnSeq,until}), (e,m,i,power)=>{
     const hp=m.state.hp,bar=m.state.shield
     this.hitMonster(rt,m,{actionId:e.actionId,at:t,soulSpell:true,sourceSkillId:'soul.'+(e.id==='break'?'ward':e.id),move:{moveId:'warrior.basic'},targetId:m.id,
      hitIndex:i,beat:{...combo[0].beats[0],push:0},cast:{},blade:['hook','crescent'].includes(e.id)},
      power/100*(1+e.boost/100),true)
     return m.state.hp<hp||m.state.shield<bar
    })
    step.call(this,rt,o,dt)
   }
   for(const [id,v] of o.marks){
    const m=this.targets(rt).get(id)
    if(!m?.alive||m.spawnSeq!==v.seq||v.until<=t)o.marks.delete(id)
   }
   if(t<o.next)continue
   o.alerts=o.alerts.filter(a=>t-a.at<1100)
   o.next=t+(o.units.length||o.events.length||o.alerts.length?90:750)
   const {r,souls,spent,ward,edge,cycle,events,ready,alerts}=o
   this.clients.getById(sid)?.send('soul:state',{t,r,points:skillPointsLeft(rt.growth.jobLevel,rt.growth.record.skillsLearned,rt.growth.classPoints,rt.growth.jobId),souls,spent,mp:rt.growth.mp,ward,edge,cycle,events,ready,alerts,
    marks:[...o.marks.keys()],units:o.units.map(({strike,...u})=>u)})
  }
 }
