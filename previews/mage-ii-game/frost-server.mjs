import {learn,learned,effectAt,editPlan,syncClassI} from './learning.mjs'
import {seatCombatStats} from '../../packages/server/src/growth/combat-stats.ts'
import {handsAllowCast} from '@upclass/shared/data/equipment.ts'
import {magePaths} from '@upclass/shared/data/mage-ii.ts'
import {lineOfSight} from '@upclass/shared/rules/skill-area.ts'
import {Frostfire,fang} from '../mage-ii-field/frostfire.mjs'
import {wing} from '../mage-ii-field/phoenix.mjs'
import {gather,storm,vortexStep} from './storm.mjs'
import {Mastery,twins,calamity} from './mastery.mjs'

const seats=new WeakMap(),timing=magePaths.frostfire
const complete=process.env.UPCLASS_MAGE_VORTEX==='all'
const spells=complete?[wing,fang,storm,twins,calamity]:[wing,fang,storm]
const key=m=>m.id+'@'+m.spawnSeq
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
class Elements extends Frostfire{
 detonate(g){
  const fresh=this.pending.some(p=>!this.reacted.has(p.pair))
  super.detonate(g)
  if(fresh)g.mastery?.reaction(g)
 }
 // The field engine owns MP, crits, shield, credit, loot and kills.
 slow(g,m){
  const until=g.time+fang.slow
  m.frostTrial={until,spawn:m.spawnSeq}
  if(g.rt.growth.magePath)m.vineSlow(until,40)
  this.chill.set(key(m),{until,m})
 }
 advance(g,dt){
  for(const [k,s] of this.chill)if(s.until<=g.time||!g.living(k))this.chill.delete(k)
  super.advance(g,dt)
 }
}
class Trial{
 constructor(room,rt){
  this.room=room;this.rt=rt;this.hero=rt.state;this.mobs=room.monsterBrains
  this.collision=room.cfg.collision;this.wing=new Elements()
  this.ready=spells.map(()=>0);this.fired=0;this.cast=null;this.wait=null;this.storm=null
  if(complete)this.mastery=new Mastery()
  learn(this)
  this.last=-Infinity;this.dirty=true
 }
 get time(){return this.room.now}
 living(token){
  const m=token&&this.mobs.get(token.split('@')[0])
  return m?.alive&&key(m)===token?m:null
 }
 legal(){
  const {room,rt,hero:p,time}=this
  return p.hp>0&&!p.disconnected&&p.mageTrial&&!p.clericTrial&&!room.isGettingUp(p)&&
    !room.exits.isFrozen(rt.playerId,time)&&!room.pinched(rt)&&!room.syncDuel(rt)&&
    !room.arrival.loading(rt,time)&&!(p.dashUntil>time)&&handsAllowCast(p,p.gear)
 }
 resolve(b){
  const m=this.living(b.target)
  if(!m||m.shieldedFrom(this.hero)||!lineOfSight(this.collision,b.from,m.state))return
  const hp=m.state.hp,guard=m.state.shield
  const reaction=this.mastery&&b.fire==='combo'?(effectAt(this,6,1.4)||.8)/.8:1
  const baseDamage=Math.max(1,Math.round(b.power*(this.matk/wing.matk)*reaction))
  this.room.hitMonster(this.rt,m,{actionId:b.id,at:this.time,hitIndex:0,move:{moveId:'frostII.'+b.fire},
    beat:{damage:baseDamage,push:0},baseDamage,frostII:true,cast:{tier:0,kills:0,contacts:0},targetId:m.id})
  b.hit=m.state.hp<hp||m.state.shield<guard
 }
 request(input){
  const {rt,hero:p,time,room}=this
  const i=input.i,spell=spells[i]
  this.dirty=true
  if(!learned(this,i))return this.wing.fail('กด K เพื่อเรียนสกิลนี้')
  if(!this.legal())return this.wing.fail('ยังร่ายไม่ได้ · ตรวจคทาและตำรา')
  if(this.ready[i]>time)return
  if(rt.growth.mp<spell.cost)return this.wing.fail('MP ไม่พอ')
  if(rt.actionEndsAt>time||this.cast){
   this.wait=input
   return
  }
  const nearby=i===3?[]:[...this.mobs.values()].filter(m=>m.alive&&dist(p,m.state)<=wing.range&&lineOfSight(this.collision,p,m.state))
  const aimed=Number.isFinite(input.x)&&Number.isFinite(input.y)&&dist(input,p)>24
  const chosen=nearby.sort((a,b)=>dist(a.state,aimed?input:p)-dist(b.state,aimed?input:p))[0]
  const aim=i===3?p:chosen&&(!aimed||dist(chosen.state,input)<60)?chosen.state:aimed?input:{x:p.x+p.facing*300,y:p.y}
  if(i!==3&&!this.wing.validSpot(this,aim))return
  const point={x:aim.x,y:aim.y}
  const ratio=i===4?effectAt(this,7,9)/9:effectAt(this,i,[2.8,1.05,1.10,0][i])
  const power=wing.matk*ratio*(1+this.wing.stacks*.02)
  const side=Math.sign(point.x-p.x)||p.facing
  this.cast={id:room.newActionId(),wing:true,ice:i===1,storm:i===2,buff:i===3,ultimate:i===4,side,start:time,sent:false,power,point,
   target:chosen?.state===aim?key(chosen):null}
  p.facing=side
  rt.growth.mp-=spell.cost;rt.growth.markDirty()
  rt.death.safeUntil=0;rt.lastAttack=time;rt.actionEndsAt=time+timing.period
  rt.buffered=null;this.ready[i]=time+spell.cooldown
 }
 tick(dt){
  syncClassI(this)
  const {time:t,rt,hero:p,wing:w}=this
  this.matk=Math.max(1,seatCombatStats(rt.growth,p.level).matk)*(this.mastery?.active(t)?1+effectAt(this,3,.15):1)
  if(p.hp<=0||p.disconnected){
   if(!this.dead){
    this.cast=this.wait=this.storm=null;w.onDeath();w.burns.clear();this.mastery?.reset();this.dirty=true
   }
   this.dead=true
  }else this.dead=false
  if(this.cast&&!this.cast.sent){
   if(!this.legal()){this.wait=this.cast=null;this.dirty=true}
   else if(t>=this.cast.start+timing.release){
    if(this.cast.buff||this.cast.ultimate)this.mastery.release(this,this.cast)
    else if(this.cast.storm){
     this.cast.sent=true
     if(w.validSpot(this,this.cast.point))this.storm=gather(this,this.cast)
    }else w.release(this)
   }
  }
  if(this.cast&&t>=this.cast.start+timing.period){this.cast=null;this.dirty=true}
  if(this.wait&&!this.cast&&rt.actionEndsAt<=t){
   const input=this.wait;this.wait=null;this.request(input)
  }
  const active=this.cast||this.storm||w.wave||w.zone||w.burns.size||w.impacts.length||w.flashes.length||w.chill.size||this.ready.some(cd=>cd+100>t)
  this.mastery?.tick(this)
  w.advance(this,dt)
  if(this.storm&&!vortexStep(this,this.storm,dt,(m,id,power)=>w.damage(this,m,id,power,this.storm,'storm')))this.storm=null
  if(!this.dirty&&!active&&!this.mastery?.fx.length&&!this.mastery?.shots.length&&t-this.last<500)return
  this.last=t;this.dirty=false
  const snap=w.snapshot()
  snap.mp=rt.growth.mp
  this.room.clients.getById(rt.sessionId)?.send('frostII',{
   time:t,plan:this.plan,cast:this.cast,ready:this.ready,wing:snap,matk:this.matk,queue:this.wait?.i??-1,
   mastery:this.mastery?.snapshot(p,t),
   storm:this.storm?{...this.storm,targets:[...this.storm.targets.keys()]}:null
  })
 }
}
export function frostRequest(room,client,msg){
 const rt=room.runtimes.get(client.sessionId)
 if(!rt?.state.mageTrial||!msg||editPlan(seats.get(rt),client,'frostII',msg)||!Number.isInteger(msg.i)||!spells[msg.i])return
 const seat=seats.get(rt)
 if(!seat||room.now===seat.inputAt&&seat.lastInput===msg.i)return
 seat.inputAt=room.now;seat.lastInput=msg.i
 seat.request({i:msg.i,x:Number.isFinite(msg.x)?msg.x:null,y:Number.isFinite(msg.y)?msg.y:null})
}
export function frostTick(room,rt,dt){
 if(!rt.state.mageTrial)return
 if(!seats.has(rt))seats.set(rt,new Trial(room,rt))
 seats.get(rt).tick(dt)
}
export function frostBasicFactor(rt,h,t){
 const g=seats.get(rt)
 return h.move.moveId==='mage.basic'&&g?.mastery?.active(t)?1+effectAt(g,3,.15):1
}
export function frostContact(rt,m,h,hit){
 const g=seats.get(rt)
 g?.mastery?.contact(g,m,h,hit)
}
