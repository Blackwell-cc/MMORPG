import {begin,advance,fresh,boost,landed,shield,chanting} from "./combat.mjs"
import {companion,focus} from "./keeper.mjs"
import {post} from "./guard.mjs"
import {combo} from "./combo.mjs"
import {SPELL_BASE,SCYTHE_BASIC} from "@upclass/shared/data/soul-plan.mjs"
import {edgeRate,cycleWalk} from "@upclass/shared/data/soul-timing.mjs"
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
/** (G5.249) คมเคียวทมิฬเร่งตีปกติ · วัฏจักรเร่งเดิน · เนตรปรโลกลดโอกาสที่คู่ประลองหลบ (มอนในเกมไม่หลบอยู่แล้ว) */
export function attackRate(rt,t){const e=book.get(rt)?.edge;return e?.until>t?edgeRate(e.rank):1}
export function walkRate(rt,t){const c=book.get(rt)?.cycle;return c?.until>t?cycleWalk(c.rank):1}
export const sight=rt=>order(rt).r.sight
/** ภาพที่คนรอบข้างเห็น: ทหาร ท่า และบัฟ ไม่บอกจำนวนวิญญาณ มานา หรือคูลดาวน์ · null = ไม่มีอะไรให้วาด */
function view(o){
 if(!o.units.length&&!o.events.length&&!o.ward&&!o.edge&&!o.cycle&&!o.marks.size)return null
 const until=b=>b&&{until:b.until}
 return {ward:until(o.ward),edge:until(o.edge),cycle:until(o.cycle),events:o.events,marks:[...o.marks.keys()],
  units:o.units.map(u=>({id:u.id,x:Math.round(u.x),y:Math.round(u.y),face:u.face,born:u.born,until:u.until,walk:u.walk,swing:u.swing,hurt:u.hurt,hp:u.hp,max:u.max}))}
}
const SHOW_MS=180
export function slow(m,now){
 const v=slowed.get(m)
 return v?.seq===m.spawnSeq&&now<v.until
}
export function ward(rt,t,hit){if(book.has(rt))shield(book.get(rt),rt.state,t,hit)}
export function multiplier(rt,m,h,t){
 const scythe=!h.soulSpell&&!h.necroSource
 return boost(order(rt),m,{...h,blade:h.blade||scythe},t)*(scythe?SCYTHE_BASIC:1)
}
export function onHit(rt,m,h,t,rng){
 const o=order(rt)
 if(!h.necroSource&&!h.soulSpell)focus(o,'auto',m)
 landed(o,rt.state,m,{...h,blade:h.blade||!h.soulSpell&&!h.necroSource},t,rng)
}
export function tick(){
  const soldiers=[]
  for(const [sid,rt] of this.runtimes){
   if(!rt.state.soulBinder)continue
   const o=order(rt),t=this.now,dt=Math.min(100,t-(o.last??t))
   o.last=t
   if(!active(this,rt)){
    clear(o)
   }else{
    for(const key of ['edge','ward','cycle'])if(o[key]?.until<=t)o[key]=null
    advance(this,rt,o,lineOfSight,(m,until)=>m.seat?m.seat.soulSlowUntil=Math.max(m.seat.soulSlowUntil,until):slowed.set(m,{seq:m.spawnSeq,until}), (e,m,i,power)=>{
     const hp=m.state.hp,bar=m.state.shield
     this.hitMonster(rt,m,{actionId:e.actionId,at:t,soulSpell:true,sourceSkillId:'soul.'+(e.id==='break'?'ward':e.id),move:{moveId:'warrior.basic'},targetId:m.id,
      hitIndex:i,beat:{...combo[0].beats[0],push:0,damage:SPELL_BASE},cast:{},blade:['hook','crescent'].includes(e.id)},
      power/100*(1+e.boost/100),true)
     return m.state.hp<hp||m.state.shield<bar
    })
    step.call(this,rt,o,dt)
    for(const u of o.units)soldiers.push({u,rt})
   }
   for(const [id,v] of o.marks){
    const m=this.targets(rt).get(id)
    if(!m?.alive||m.spawnSeq!==v.seq||v.until<=t)o.marks.delete(id)
   }
   if(t<o.next)continue
   const changed=!o.next
   o.alerts=o.alerts.filter(a=>t-a.at<1100)
   o.next=t+(o.units.length||o.events.length||o.alerts.length?90:750)
   // คนรอบข้าง: ส่งทันทีเมื่อเริ่มท่าใหม่ ระหว่างนั้นห่างกันราว 180 ms · หมดแล้วส่งบอกครั้งเดียว
   if(changed||t-(o.shown??0)>=SHOW_MS){
    const v=view(o)
    if(v||o.shown){this.showSoul(rt,{sid,t,...v});o.shown=v?t:0}
   }
   const {r,souls,spent,ward,edge,cycle,events,ready,alerts}=o
   this.clients.getById(sid)?.send('soul:state',{t,r,points:skillPointsLeft(rt.growth.jobLevel,rt.growth.record.skillsLearned,rt.growth.classPoints,rt.growth.jobId),souls,spent,mp:rt.growth.mp,ward,edge,cycle,events,ready,alerts,
    marks:[...o.marks.keys()],units:o.units.map(({strike,...u})=>u)})
  }
  post(this,soldiers)
 }
