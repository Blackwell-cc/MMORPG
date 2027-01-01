import {learn,learned,effectAt,editPlan,syncClassI} from './learning.mjs'
import {seatCombatStats} from '../../packages/server/src/growth/combat-stats.ts'
import {handsAllowCast} from '@upclass/shared/data/equipment.ts'
import {magePaths} from '@upclass/shared/data/mage-ii.ts'
import {PLAYER} from '@upclass/shared/data/player.ts'
import {lineOfSight} from '@upclass/shared/rules/skill-area.ts'
import {isBlocked} from '@upclass/shared/rules/collision.ts'
import {kit,reach,stepRank,stepRange,prison,finalRadius,interval,key,xy} from './stone-kit.mjs'

const seats=new WeakMap(),timing=magePaths.thunderstone
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const lerp=(a,b,u)=>({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u})
const empty=()=>({hp:0,until:0})
export class Thunder{
 constructor(room,rt){
  this.room=room;this.rt=rt;this.p=rt.state;this.mobs=room.monsterBrains;this.world=room.cfg.collision
  this.stepLevel=kit[2].rank
  this.ready=kit.map(()=>0);this.last=-Infinity;this.seq=0;this.notice='';this.coreReady=0
  this.reset();learn(this)
 }
 get t(){return this.room.now}
 id(){return this.room.newActionId()}
 reset(){
  this.marks=new Map();this.fx=[];this.armor=empty();this.core=empty();this.charge=0
  this.cast=this.queue=this.ult=null;this.pending=[];this.lastNormal=this.lastCounter=null
  this.dirty=true
 }
 effect(kind,data={}){this.fx.push({kind,at:this.t,...data});this.dirty=true}
 fail(text){this.notice=text;this.seq++;this.dirty=true}
 valid(m){return m?.alive&&!m.shieldedFrom(this.p)}
 living(token){
  if(!token)return
  const m=this.mobs.get(token.split('@')[0])
  if(this.valid(m)&&key(m)===token)return m
 }
 seen(a,b){return lineOfSight(this.world,a,b)}
 near(a,r){
  return [...this.mobs.values()].filter(m=>this.valid(m)&&dist(a,m.state)<=r+m.def.bodyRadius&&this.seen(a,m.state))
   .sort((m,n)=>dist(m.state,a)-dist(n.state,a))
 }
 eligible(){
  const {room,rt,p,t}=this
  return p.hp>0&&!p.disconnected&&p.mageTrial&&!p.clericTrial&&!room.isGettingUp(p)&&
   !room.exits.isFrozen(rt.playerId,t)&&!room.pinched(rt)&&!room.syncDuel(rt)&&
   !room.arrival.loading(rt,t)&&!(p.dashUntil>t)&&handsAllowCast(p,p.gear)
 }
 // Stop at the first obstruction, including narrow gaps that the caster cannot fit into.
 end(a,b,range,r){
  const d=dist(a,b)||1,len=Math.min(d,range)
  let last=xy(a)
  for(let i=1;i<=Math.ceil(len/4);i++){
   const q=lerp(a,b,Math.min(len,4*i)/d)
   if(isBlocked(this.world,q.x,q.y,r))break
   last=q
  }
  return last
 }
 request(input){
  const {i}=input,k=kit[i],{rt,t,p}=this
  if(!learned(this,i))return this.fail("กด K เพื่อเรียนสกิลนี้")
  if(!this.eligible())return this.fail('ยังร่ายไม่ได้ · ตรวจคทาและตำรา')
  if(t<this.ready[i])return
  if(rt.growth.mp<k.cost)return this.fail('MP ไม่พอ · กด 6 ใช้ยามานา')
  // Step is instant and never replaces a queued spell, including during a punch recovery.
  if(i!==2&&(this.cast||rt.actionEndsAt>t)){this.queue=input;this.dirty=true;return}
  const mouse=Number.isFinite(input.x)&&Number.isFinite(input.y)&&(i===2||dist(input,p)>16)
  const target=i===2||i===3?null:this.near(p,reach).filter(m=>dist(m.state,p)<=reach).sort((a,b)=>dist(a.state,mouse?input:p)-dist(b.state,mouse?input:p))[0]
  const lock=target&&(!mouse||dist(input,target.state)<62)
  const stride=i===2?stepRange(this.stepLevel):300
  let aim=xy(lock?target.state:mouse?input:{x:p.x+Math.cos(p.facing)*stride,y:p.y+Math.sin(p.facing)*stride})
  if(i===3)aim=xy(p)
  else if(i===2){
   aim=this.end(p,aim,stride,PLAYER.bodyRadius)
   if(dist(aim,p)<8)return this.fail('จุดวาร์ปใกล้เกินไปหรือมีสิ่งกีดขวาง')
  }else if(i!==0&&(dist(p,aim)>reach||isBlocked(this.world,aim.x,aim.y,1)||!this.seen(p,aim)))return this.fail('นอกระยะหรือมีสิ่งกีดขวาง')
  const side=Math.sign(aim.x-p.x)||(Math.cos(p.facing)<0?-1:1)
  if(i!==3)p.facing=Math.atan2(aim.y-p.y,aim.x-p.x)
  rt.growth.mp-=k.cost;rt.growth.markDirty()
  rt.lastAttack=t;rt.death.safeUntil=0
  this.ready[i]=t+k.cd;this.dirty=true
  if(i===2){
   const from=xy(p),id=this.id()
   Object.assign(p,aim)
   this.effect('path',{from,to:aim})
   const power=effectAt(this,2,3)
   for(const m of this.line(from,aim,66))this.shock(m,id,power*.4)
   this.effect('arrival',aim)
   for(const m of this.near(aim,140))this.shock(m,id+'-end',power*.6)
   return
  }
  this.cast={i,id:this.id(),aim,side,start:t,target:lock?key(target):null,sent:false}
  rt.actionEndsAt=t+timing.period;rt.buffered=null
 }
 weak(m){return (this.marks.get(key(m))?.weak??0)>this.t}
 mark(m,n){
  if(!m.alive)return
  const token=key(m),s=this.marks.get(token)??{count:0,weak:0}
  s.count=Math.min(3,s.count+n);this.marks.set(token,s);this.dirty=true
 }
 damage(m,id,ratio,type){
  if(!this.valid(m))return false
  const {hp,shield}=m.state
  const baseDamage=Math.max(1,Math.round(this.matk*ratio))
  this.room.hitMonster(this.rt,m,{actionId:id,at:this.t,hitIndex:0,move:{moveId:'stoneII.'+type},
   beat:{damage:baseDamage,push:0},baseDamage,stoneII:true,cast:{tier:0,kills:0,contacts:0},targetId:m.id})
  return m.state.hp<hp||m.state.shield<shield
 }
 shock(m,id,ratio,n=1){
  if(this.damage(m,id,ratio,'shock'))this.mark(m,n)
 }
 smash(m,id,ratio){
  const s=this.marks.get(key(m)),point=xy(m.state)
  if(!this.damage(m,id,ratio,'earth'))return false
  if(s?.count===3){
   s.count=0;s.weak=this.t+5000
   this.effect('break',point)
   if(m.alive)this.damage(m,id+'-break',1.5,'break')
  }
  return true
 }
 normal(m,h){
  this.mark(m,1)
  if(!effectAt(this,4,1)||this.lastNormal===h.actionId)return
  this.lastNormal=h.actionId
  this.charge=(this.charge+1)%3;this.dirty=true
  if(!this.charge)this.pending.push({kind:'chain',from:xy(m.state),token:key(m)})
 }
 chain(e){
  const seen=new Set([e.token]),points=[e.from]
  for(let i=0;i<3;i++){
   const m=this.near(points.at(-1),260).find(m=>!seen.has(key(m)))
   if(!m)break
   seen.add(key(m));points.push(xy(m.state));this.shock(m,this.id(),effectAt(this,4,1))
  }
  this.effect('chain',{points})
 }
 defend(amount){
  if(this.core.until>this.t&&amount>0)amount=Math.max(1,Math.round(amount*(1-effectAt(this,6,.2,1))))
  let absorbed=0
  for(const shield of [this.core,this.armor]){
   if(shield.until<=this.t)continue
   const take=Math.min(amount,shield.hp)
   amount-=take;absorbed+=take;shield.hp-=take
  }
  return {amount,absorbed}
 }
 protect(){
  if(!effectAt(this,6,.2)||this.p.hp<=0||this.t<this.coreReady||this.p.hp>=this.p.maxHp*.3)return
  this.coreReady=this.t+40000
  this.core={hp:Math.ceil(effectAt(this,6,.2)*this.p.maxHp),until:this.t+5000}
  this.effect('core')
 }
 hurt(by,id,damage){
  if(this.p.hp<=0||damage<=0)return
  this.protect()
  if(this.armor.until>this.t&&this.lastCounter!==id&&this.valid(by)){
   this.lastCounter=id;this.pending.push({kind:'counter',token:key(by)})
  }
 }
 line(a,b,width){
  const length=dist(a,b)||1,dx=(b.x-a.x)/length,dy=(b.y-a.y)/length
  return this.near(a,length+width).filter(m=>{
   const x=m.state.x-a.x,y=m.state.y-a.y,u=x*dx+y*dy,r=m.def.bodyRadius
   return u>=-r&&u<=length+r&&Math.abs(x*dy-y*dx)<=width+r
  })
 }
 release(a){
  a.sent=true
  const {p,t}=this,from=xy(p),m=this.living(a.target)
  const to=m&&dist(m.state,p)<=reach&&this.seen(p,m.state)?xy(m.state):a.aim
  if(a.i===0){
   const angle=dist(from,to)>1?Math.atan2(to.y-p.y,to.x-p.x):p.facing
   const end=this.end(p,{x:p.x+reach*Math.cos(angle),y:p.y+reach*Math.sin(angle)},reach,1)
   this.effect('punch',{from,to:end,side:a.side})
   for(const target of this.line(from,end,72).slice(0,6))this.shock(target,a.id,effectAt(this,0,2.5),2)
  }else if(a.i===3){
   this.armor={hp:Math.ceil(p.maxHp*effectAt(this,3,.2)),until:t+12000}
   this.effect('armor')
  }else if(this.seen(from,to)&&dist(from,to)<=reach){
   if(a.i===1){
    this.effect('prison',to)
    for(const target of this.near(to,prison)){
     if(this.smash(target,a.id,effectAt(this,1,3.2))&&target.alive)target.root(t+1500)
    }
   }else{
    const primary=this.near(to,finalRadius)[0]
    this.ult={...to,start:a.start,at:t,beat:0,id:a.id,primary:primary?key(primary):null}
   }
  }
 }
 judgment(){
  const z=this.ult,age=this.t-z.at
  if(z.beat<=5&&age>=z.beat*interval){
   const finish=z.beat===5,id=z.id+'-judgment-'+(++z.beat)
   const group=this.near(z,finalRadius)
   const power=effectAt(this,7,8.5)/8.5
   for(const m of group){
    if(finish)this.smash(m,id,3.5*power+(key(m)===z.primary&&this.weak(m)?effectAt(this,7,2.5,1):0))
    else this.shock(m,id,power)
   }
   this.effect(finish?'quake':'strike',{x:z.x,y:z.y,beat:z.beat,points:group.slice(0,9).map(m=>xy(m.state))})
  }
  if(age>1800)this.ult=null
 }
 update(){
  syncClassI(this)
  const {rt,p,t}=this
  if(p.hp<=0||p.disconnected){
   if(!this.dead)this.reset()
   this.dead=true
  }else{
   this.dead=false
   this.matk=Math.max(1,seatCombatStats(rt.growth,p.level).matk)
   this.protect()
   for(const [token,s] of this.marks)if(!this.living(token)||!s.count&&s.weak<=t)this.marks.delete(token)
   if(this.cast&&!this.cast.sent&&t>=this.cast.start+timing.release){
    if(this.eligible())this.release(this.cast)
    else this.cast=this.queue=null
   }
   if(this.cast&&t>=this.cast.start+timing.period){this.cast=null;this.dirty=true}
   if(!this.cast&&this.queue&&rt.actionEndsAt<=t){
    const input=this.queue;this.queue=null;this.request(input)
   }
   if(this.ult)this.judgment()
   for(const e of this.pending.splice(0)){
    if(e.kind==='chain'){this.chain(e);continue}
    const m=this.living(e.token)
    if(m&&this.seen(p,m.state)){
     this.shock(m,this.id(),1)
     this.effect('counter',{from:xy(p),to:xy(m.state)})
    }
   }
  }
  this.fx=this.fx.filter(e=>t-e.at<1050)
  if(!this.dirty&&t-this.last<400&&!this.fx.length&&!this.cast&&!this.ult&&!this.ready.some(cd=>cd+100>t)&&!this.marks.size&&this.core.until<=t)return
  this.dirty=false;this.last=t
  this.room.clients.getById(rt.sessionId)?.send('stoneII',{time:t,plan:this.plan,stepLevel:this.stepLevel,ready:this.ready,cast:this.cast,
   fx:this.fx,sky:this.ult,armor:this.armor,core:this.core,coreReady:this.coreReady,charge:this.charge,
   marks:[...this.marks],queue:this.queue?.i??-1,seq:this.seq,notice:this.notice,mp:rt.growth.mp})
 }
}
export function tick(room,rt){
 if(!rt.state.mageTrial)return
 if(!seats.has(rt))seats.set(rt,new Thunder(room,rt))
 seats.get(rt).update()
}
export function request(room,client,msg){
 const g=seats.get(room.runtimes.get(client.sessionId))
 if(!g||!msg||editPlan(g,client,'stoneII',msg))return
 // Local max-skill trial only. Allow lower ranks before the first step for range comparisons.
 if(msg.previewStep!==undefined){
  if(!g.plan&&!g.ready[2]&&stepRank(msg.previewStep)===msg.previewStep){
   g.stepLevel=msg.previewStep;g.dirty=true
  }
  return
 }
 if(!Number.isInteger(msg.i)||!kit[msg.i]||g.inputAt===room.now)return
 g.inputAt=room.now;g.request({i:msg.i,x:msg.x,y:msg.y})
}
export function guard(rt,amount){return seats.get(rt)?.defend(amount)??{amount,absorbed:0}}
export function contact(rt,m,h){seats.get(rt)?.normal(m,h)}
export function hurt(rt,m,id,d){seats.get(rt)?.hurt(m,id,d)}
export function roll(rt,m,h,fn,args){
 if(h.stoneII)args.attackFactor=1
 const g=seats.get(rt)
 if(g&&(h.stoneII||h.move.moveId==='mage.basic')&&g.weak(m)){
  args.attackFactor*=1.15;args.criticalChance+=effectAt(g,5,.2);args.criticalMultiplier+=effectAt(g,5,.25,1)
 }
 return fn(args)
}
