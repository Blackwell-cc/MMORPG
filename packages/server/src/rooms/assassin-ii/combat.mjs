// G5.223. Isolated combat core. No message handlers, trial presets, or save access.
// The host supplies its authoritative clock, spatial queries, damage resolver and event sink.
// The live room rejects both paths until progression and server-owned ranks are approved.
import * as F from './fang.mjs'
import * as Sw from './gale.mjs'
import {rankedSkill} from '@upclass/shared/data/assassin-ii.ts'
import {DAGGERS as D, KNIFE_MOVES, splitCut, stepFactor} from '@upclass/shared/data/assassin.ts'
import {ASSASSIN_BASIC} from '@upclass/shared/data/moves.ts'
import {PLAYER} from '@upclass/shared/data/player.ts'
import {handsAllowCast} from '@upclass/shared/data/equipment.ts'
import {lineOfSight} from '@upclass/shared/rules/skill-area.ts'
import {isBlocked} from '@upclass/shared/rules/collision.ts'
import {angleTo,distance} from '@upclass/shared/rules/geometry.ts'

const progress=()=>({tier:0,dewEvery:0,contacts:0,kills:0,interrupted:false})
export function initialState(path,ranks){
 if(!['gale','fang'].includes(path)||ranks.length!==8||!Array.from(ranks).every((r,i)=>Number.isInteger(r)&&r>=0&&r<=(i<2?10:5)))throw new RangeError('Invalid path or ranks')
 const common={b:ranks.slice(),cd:Array(8).fill(0),buff:0}
 return path==='gale'?{...common,wings:0,recent:[],again:0,jobs:[],crit:0,fast:0}
   :{...common,marks:new Map(),until:0,shield:0}
}

export class DaggerCombat {
 constructor(field,emit){
   this.field=field
   this.emit=emit
 }
 get now(){return this.field.now}

 galeSend(rt,extra={}){
   const g=rt.gale,left=at=>Math.max(0,(at||0)-this.now)
   this.emit(rt,{
     wings:g.wings,free:left(g.again),waits:g.cd.map(left),buff:left(g.buff),
     crit:left(g.crit),fast:left(g.fast),...extra
   })
 }
 galeSpeed(rt,move=false){
   const g=rt.gale,step=stepFactor(rt.state,this.now)
   if(!g||g.buff<=this.now)return step
   return Math.max(step,1+Sw.value(g.buffRank,move?8:10,move?20:25)/100)
 }
 galeTurn(rt,msg){
   const p=rt.state,now=this.now,g=rt.gale
   if(!g||!p.assassinTrial)return
   const fail=notice=>this.galeSend(rt,{notice})
   Sw.decay(g,now)
   const i=msg.index
   if(msg.type!=='cast'||![0,1,2,3,7].includes(i)||!g.b[i]||typeof msg.id!=='string'||!msg.id||msg.id.length>60||!rt.requests.remember(msg.id))return
   if(p.disconnected||p.hp<=0||this.field.duels.get(rt)||this.field.isGettingUp(p)||this.field.exits.isFrozen(rt.playerId,now)||this.field.pinched(rt)||p.dashUntil>now)return fail('ยังเคลื่อนที่ไม่ได้')
   if(!handsAllowCast(p,p.gear)||!p.gear.get('right-hand')||!p.gear.get('left-hand'))return fail('ต้องสวมมีดคู่')
   const repeat=i===0&&now<g.again
   if(!repeat&&now<g.cd[i])return fail('สกิลยังไม่พร้อม')
   if(g.path||g.casting||(rt.actionEndsAt>now&&rt.currentMove!==ASSASSIN_BASIC.moveId))return fail('รอจบท่า')
   const def=rankedSkill('gale',i,g.b[i]),rank=g.b[i],mp=repeat?0:def.cost
   if(rt.growth.mp<mp)return fail('มานาไม่พอ')
   const world=this.field.cfg.collision,blocked=q=>isBlocked(world,q.x,q.y,PLAYER.bodyRadius)
   const start=Sw.point(p),angle=Number.isFinite(msg.angle)?msg.angle:p.facing
   const pool=[...this.field.targets(rt).values()].filter(m=>m.alive&&!m.shieldedFrom(p)&&distance(p,m.state)<=Sw.range&&lineOfSight(world,p,m.state))
   const target=pool.find(m=>m.id===msg.target)??pool.sort((a,b)=>distance(p,a.state)-distance(p,b.state))[0]
   const side=msg.side===-1?-1:1
   let path,end,anchor,poly
   if(i===0){
     if(!target&&!repeat)return fail('เข้าใกล้มอนสเตอร์อีกนิด')
     path=Sw.curve(p,target?.state??g.origin,side)
     if(!target){path.returning=true;path.distance=Math.min(Sw.range,Math.max(0,path.distance-38))}
     if(!Sw.sweep(path,0,1,q=>!blocked(q)))return fail('มีสิ่งกีดขวาง ลองอีกด้าน')
   }
   if(i===1){
     end=Sw.dash(p,rt.move,angle,blocked)
     if(!end)return fail('เลือกทิศที่ไม่มีสิ่งกีดขวาง')
   }
   if(i===2){
     if(g.shadow?.until>now&&distance(p,g.shadow)<520&&lineOfSight(world,p,g.shadow))anchor=Sw.point(g.shadow)
     else{
       const aim=target?angleTo(p,target.state):angle
       anchor=Sw.dash(p,{x:0,y:0},aim,blocked)
       if(!anchor)return fail('ไม่มีที่ปักมีด')
     }
   }
   if(i===7)poly=Sw.triangle(target?Sw.point(target.state):start,angle)
   this.field.cancelWindup(rt)
   rt.buffered=null;rt.death.safeUntil=0;rt.comboIndex=null
   rt.growth.mp-=mp;rt.growth.markDirty()
   rt.lastAttack=now;rt.currentMove=def.id
   rt.actionEndsAt=now+Sw.lockMs[i]
   const empowered=!repeat&&Sw.wingId(i)&&g.wings===3
   if(!repeat)g.cd[i]=now+def.cd*1000
   if(empowered)g.wings=0
   const action={i,rank,empowered,repeat,start,at:now,id:this.field.newActionId(),cast:progress(),seq:0}
   if(i===2||i===3||i===7){
     g.casting={i,rank,until:rt.actionEndsAt}
     if(anchor)p.facing=angleTo(start,anchor)
     if(poly&&target)p.facing=angleTo(start,target.state)
   }
   if(i===0){
     if(!repeat)g.origin=start
     g.again=empowered?rt.actionEndsAt+1000:0
     p.facing=Math.atan2(path.dy,path.dx)
     g.path={action,path,begin:now+Sw.prep,last:0,seen:new Set()}
   }else if(i===1){
     p.facing=angleTo(start,end)
     g.shadow={...start,action,until:now+4000,next:now+(empowered?1170:900),slashes:0}
     g.path={action,end,begin:now,last:0}
   }else if(i===2){
     g.thread={action,anchor,count:new Map(),next:new Map(),begin:now+Sw.THROW,until:now+Sw.THROW+2000}
   }else if(i===7)g.cage={action,poly,until:now+Sw.CHANT+800}
   for(const [delay,percent] of Sw.hitPlan(i,rank,empowered)??[])g.jobs.push({at:now+delay,action,percent,poly,delay})
   this.galeSend(rt,{skill:i,mp,empowered,repeat,start,path,end,anchor,poly,angle:p.facing,rank})
 }
 galeStrike(rt,m,a,percent,origin){
   const move=KNIFE_MOVES.get(a.i===1||a.i===7?D.cross.id:D.gust.id)
   this.field.hitMonster(rt,m,{sessionId:rt.sessionId,actionId:a.id,cast:a.cast,gale:a,at:this.now,
     move,beat:{...move.beats[0],push:0},angle:angleTo(origin,m.state),baseDamage:splitCut(percent,0,1),
     hitIndex:a.seq++,targetId:m.id},1,true)
 }
 galeHit(rt,h,m){
   const g=rt.gale,a=h.gale,now=this.now
   if(!a&&!(h.knife&&!h.toxin)&&!(h.move.moveId===ASSASSIN_BASIC.moveId&&h.hitIndex===ASSASSIN_BASIC.beats.length-1))return
   const first=a?!a.done:!g.recent.includes(h.actionId)
   const fx={}
   if(first){
     if(a)a.done=true
     if(!a?.repeat&&!a?.empowered)Sw.earn(g,h.actionId,now)
     if(a?.i===0&&g.b[4]){g.fast=now+3000;fx.fastProc=true}
     if(a?.i===0||a?.i===1){
       if(g.b[6]&&g.previous&&g.previous.i!==a.i&&now-g.previous.at<=2000&&now>=g.cd[6]){
         g.cd[6]=now+3000
         if(!a.repeat&&!a.empowered){g.wings=Math.min(3,g.wings+1);g.decay=now+10000}
         const before=rt.growth.mp
         this.field.restoreMp(rt,Sw.value(g.b[6],2,6))
         fx.restored=rt.growth.mp-before
       }
       g.previous={i:a.i,at:now}
     }
   }
   this.galeSend(rt,{...fx,...(a?{impact:{...Sw.point(m.state),i:a.i,id:m.id,percent:h.baseDamage}}:{})})
 }
 galeMask(rt,hit){
   const g=rt?.gale
   if(!g?.b[5]||!(g.shadow?.until>this.now)||g.cd[5]>this.now||!this.field.isHittablePlayer(rt))return
   if(hit(g.shadow)&&!hit(rt.state)){
     g.cd[5]=this.now+4000;g.crit=this.now+3000
     this.galeSend(rt,{mask:Sw.point(g.shadow)})
   }
 }
 galeStep(rt,held){
   const g=rt.gale,p=rt.state,now=this.now
   if(!g)return false
   if(p.hp<=0||p.disconnected||this.field.duels.get(rt)||this.field.exits.isFrozen(rt.playerId,now)){
     if(g.casting||g.path||g.jobs.length||g.wings||g.again||g.thread||g.cage||g.shadow||g.buff){
       Object.assign(g,{jobs:[],casting:null,thread:null,path:null,shadow:null,cage:null,wings:0,again:0,fast:0,buff:0,crit:0,previous:null})
       this.galeSend(rt,{cancel:true})
     }
     return false
   }
   const before=g.wings
   Sw.decay(g,now)
   if(before!==g.wings)this.galeSend(rt)
   if(g.shadow?.until<=now)g.shadow=null
   if(held&&g.path){g.path=null;this.galeSend(rt,{stop:true})}
   const r=g.path,world=this.field.cfg.collision
   const cast=g.casting
   if(cast&&now>=cast.until){
     g.casting=null
     if(cast.i===3){g.buff=now+12000;g.buffRank=cast.rank;g.focus=null}
     this.galeSend(rt,{released:cast.i})
   }
   const ghost=g.shadow
   const ready=ghost&&ghost.slashes<3&&ghost.next<=now&&now+150<ghost.until
   if(!r&&!g.thread&&!g.jobs.length&&!ready)return !!g.casting
   const near=[...this.field.targets(rt).values()].filter(m=>m.alive&&!m.shieldedFrom(p)&&
     (distance(p,m.state)<950||ghost&&distance(ghost,m.state)<=128+m.def.bodyRadius))
   if(ready){
     const target=near.filter(m=>distance(ghost,m.state)<=128+m.def.bodyRadius&&lineOfSight(world,ghost,m.state))
       .sort((a,b)=>distance(ghost,a.state)-distance(ghost,b.state))[0]
     if(target){
       ghost.next=now+900
       ghost.slashes++
       g.jobs.push({at:now+150,guard:true,action:ghost.action,percent:Sw.value(ghost.action.rank,60,100,10)})
       this.galeSend(rt,{guard:{side:target.state.x<ghost.x?-1:1}})
     }
   }
   if(r&&r.begin<=now){
     const a=r.action
     const t=Sw.clamp((now-r.begin)/(a.i===0?Sw.flight:165))
     if(a.i===1){
       const u=1-(1-t)**2
       p.x=a.start.x+(r.end.x-a.start.x)*u;p.y=a.start.y+(r.end.y-a.start.y)*u
     }else Sw.sweep(r.path,r.last,t,q=>{
       p.x=q.x;p.y=q.y
       if(r.seen.size>=6)return
       for(const m of near){
         if(r.seen.has(m.id)||distance(q,m.state)>57+m.def.bodyRadius||!lineOfSight(world,q,m.state))continue
         r.seen.add(m.id)
         this.galeStrike(rt,m,a,a.repeat?105:Sw.damage(a.rank),q)
         if(r.seen.size===6)break
       }
     })
     r.last=t
     if(t===1)g.path=null
   }
   const th=g.thread
   if(th&&now>=th.begin){
     const burst=now>=th.until
     if(distance(p,th.anchor)>620||!lineOfSight(world,p,th.anchor)){
       g.thread=null;this.galeSend(rt,{snap:true})
     }else{
       if(!burst||th.action.empowered)for(const m of near){
         if(!m.alive||Sw.lineDistance(m.state,p,th.anchor)>m.def.bodyRadius+23||!lineOfSight(world,p,m.state)||!Sw.canThread(th,m.id,now,burst))continue
         this.galeStrike(rt,m,th.action,burst?140:Sw.value(th.action.rank,110,180),p)
       }
       if(burst)g.thread=null
     }
   }
   if(g.cage){
     if(now>=g.cage.until)g.cage=null
     else{
       const tip=g.cage.poly[0]
       const x=p.x-g.cage.action.start.x,y=p.y-g.cage.action.start.y
       const len=Math.max(1,Math.hypot(x,y)/155)
       const origin=g.cage.tip??=Sw.point(tip)
       tip.x=origin.x+x/len;tip.y=origin.y+y/len
     }
   }
   for(const job of g.jobs){
     if(job.at>now)continue
     const {action:a,poly}=job
     if(job.guard&&ghost?.action!==a)continue
     let cap=a.i===1?5:10
     for(const m of near){
       if(!m.alive||!lineOfSight(world,a.start,m.state))continue
       if(poly?!Sw.inside(m.state,poly,m.def.bodyRadius):distance(a.start,m.state)>128+m.def.bodyRadius)continue
       this.galeStrike(rt,m,a,job.percent,a.start)
       if(!--cap)break
     }
   }
   g.jobs=g.jobs.filter(j=>j.at>now)
   return !!r||!!g.casting
 }

 fangSend(rt,extra={}){
 const g=rt.fangs,left=at=>Math.max(0,(at??0)-this.now)
 this.emit(rt,{
   waits:g.cd.map(left),buff:left(g.buff),shield:left(g.until)?g.shield:0,life:left(g.until),...extra
 })
}
 fangTurn(rt,msg){
   const p=rt.state,now=this.now,g=rt.fangs
   if(!g||!p.assassinTrial)return
   const fail=notice=>this.fangSend(rt,{notice})

   const i=msg.index
 if(msg.type!=='cast'||![0,1,2,3,7].includes(i)||!g.b[i]||typeof msg.id!=='string'||!msg.id||msg.id.length>64||!rt.requests.remember(msg.id))return
 if(!this.fangCan(rt))return fail('ยังไม่พร้อมใช้มีดคู่')
 const skill=rankedSkill('fang',i,g.b[i]),rank=g.b[i]
 if(now<g.cd[i])return fail(skill.name+'ยังไม่พร้อม')
 if(g.cast||rt.actionEndsAt>now&&rt.currentMove!==ASSASSIN_BASIC.moveId)return fail('รอจบท่า')
 const mp=skill.cost
 if(rt.growth.mp<mp)return fail('มานาไม่พอ')
 const pool=this.fangTargets(rt)
 const target=i===3?null:pool.find(m=>m.id===msg.target)??F.nearest(pool,p,msg.angle)
 if(!target&&i!==3)return fail('เข้าใกล้มอนสเตอร์อีกนิด')
 this.field.cancelWindup(rt)
 rt.buffered=null;rt.death.safeUntil=0;rt.comboIndex=null
 rt.growth.mp-=mp;rt.growth.markDirty()
 rt.lastAttack=now;rt.currentMove=skill.id
 const [delay,duration]=F.timings[i]
 rt.actionEndsAt=now+duration
 g.cd[i]=now+skill.cd*1000
 if(target)p.facing=angleTo(p,target.state)
 const start=F.point(p),angle=p.facing,focus=F.point(target?.state??p)
 const job=g.cast={start,angle,i,rank,focus,id:this.field.newActionId(),target:target?.id,spawn:target?.spawnSeq,at:now+delay,end:rt.actionEndsAt,total:0,full:false}
 const aims=target?F.victims(pool,job).map(m=>({id:m.id,...F.point(m.state)})):[]
 this.fangSend(rt,{start,angle,skill:i,mp,rank,focus,aims})
}
 fangCan(rt){
 const p=rt.state
 return !p.disconnected&&p.hp>0&&!this.field.duels.get(rt)&&!this.field.isGettingUp(p)&&!this.field.exits.isFrozen(rt.playerId,this.now)&&!this.field.pinched(rt)&&p.dashUntil<=this.now&&handsAllowCast(p,p.gear)&&p.gear.get('right-hand')&&p.gear.get('left-hand')
}
 fangTargets(rt,origin=rt.state,range=F.range){
 const p=rt.state
 return [...this.field.targets(rt).values()].filter(m=>m.alive&&!m.shieldedFrom(p)&&
   distance(origin,m.state)<=range&&lineOfSight(this.field.cfg.collision,origin,m.state))
}
 fangCount(rt,m){
 const prev=rt.fangs.marks.get(m.id)
 return prev?.spawn===m.spawnSeq&&prev.until>this.now?prev.count:0
}
 fangSpread(rt,origin,id){
 const g=rt.fangs
 const pool=this.fangTargets(rt,origin,220).filter(m=>m.id!==id)
 pool.sort((a,b)=>distance(origin,a.state)-distance(origin,b.state))
 const action=this.field.newActionId(),to=[]
 for(const m of pool.slice(0,F.val(g.b[4],2,6))){
   const mark=F.addMark(g.marks,m.id,m.spawnSeq,this.now,action,false)
   if(mark)to.push({id:m.id,...F.point(m.state),count:mark.count})
 }
 if(to.length)this.fangSend(rt,{spread:{origin,to}})
}
 fangHit(rt,h,m,killed){
 const g=rt.fangs
 if(!g.b||this.field.duels.get(rt))return
 const i=h.fang?.i,third=h.move.moveId===ASSASSIN_BASIC.moveId&&h.hitIndex===2
 const n=this.fangCount(rt,m),before=F.point(m.state)
 const consume=i===1||i===7,add=i===0||i===2||third&&g.b[0]
 let count=n,slow=0
 if(consume){
   h.fang.total+=n
   if(n===3)h.fang.full=true
   g.marks.delete(m.id);count=0
 }else if(add){
   const mark=F.addMark(g.marks,m.id,m.spawnSeq,this.now,h.actionId,killed)
   if(!mark)return
   if(third&&g.buff>this.now)mark.count=Math.min(3,mark.count+1)
   count=mark.count
   if(i===2&&!killed&&!m.def.boss&&m.vineSlow){
     slow=F.val(g.b[2],25,40)
     m.vineSlow(this.now+2000,slow)
   }
 }
 if(killed)g.marks.delete(m.id)
 if(consume||add||killed&&n)this.fangSend(rt,{impact:{id:m.id,...before,count,killed,i:i??-1,spent:consume?n:0,coated:third&&g.buff>this.now,slow}})
 // Wait for the entire area hit before selecting recipients. A transferred mark
 // cannot be consumed in the same cast, even when the original victim dies first.
 if(killed&&n&&g.b[4]&&g.cd[4]<=this.now){
   g.cd[4]=this.now+1000
   if(h.fang)h.fang.spread=[before,m.id]
   else this.fangSpread(rt,before,m.id)
 }
}
 fangResolve(rt,job){
 const g=rt.fangs,i=job.i
 if(i===3){
   g.buff=this.now+F.val(job.rank,8,12)*1000
   return this.fangSend(rt,{coat:true})
 }
 const move=KNIFE_MOVES.get(i===1?D.cross.id:D.venom.id),cast=progress()
 const targets=F.victims(this.fangTargets(rt),job)
 for(const [index,m] of targets.entries()){
   const pct=F.pct(i,job.rank,this.fangCount(rt,m))
   this.field.hitMonster(rt,m,{sessionId:rt.sessionId,actionId:job.id,cast,fang:job,at:this.now,move,
     beat:{...move.beats[0],push:0},angle:angleTo(job.start,m.state),baseDamage:splitCut(pct,0,1),
     hitIndex:index,targetId:m.id},1,true)
 }
 if(job.spread)this.fangSpread(rt,...job.spread)
 const bonus=F.rewards(i,g.b,job.total,job.full,g.cd[6]<=this.now,rt.state.maxHp)
 if(bonus.mp){
   g.cd[1]-=bonus.cut
   bonus.mp=Math.min(rt.growth.maxMp-rt.growth.mp,bonus.mp)
   rt.growth.mp+=bonus.mp;rt.growth.markDirty()
 }
 if(bonus.guard){
   g.shield=bonus.guard;g.until=this.now+3000;g.cd[6]=this.now+8000
 }
 this.fangSend(rt,{resolve:i,spent:job.total,bonus})
}
 fangStep(rt,held){
 const g=rt.fangs
 if(!g)return false
 const job=g.cast
 if(!job&&!g.marks.size&&!g.buff&&!g.until)return false
 if(rt.state.hp<=0||rt.state.disconnected||this.field.duels.get(rt)){
   g.marks.clear();g.cast=null;g.buff=g.until=g.shield=0
   this.fangSend(rt,{cancel:true,reset:true});return false
 }
 if(g.buff<=this.now)g.buff=0
 if(g.until<=this.now)g.until=g.shield=0
 if(g.marks.size){
   const targets=this.field.targets(rt)
   for(const [id,mark] of g.marks){
     const m=targets.get(id)
     if(mark.until<=this.now||!m?.alive||m.spawnSeq!==mark.spawn){
       g.marks.delete(id);this.fangSend(rt,{remove:id})
     }
   }
 }
 if(!job)return false
 if(held||!this.fangCan(rt)||distance(job.start,rt.state)>8){
   g.cast=null;this.fangSend(rt,{cancel:true});return false
 }
 if(!job.spent&&this.now>=job.at){
   job.spent=true;this.fangResolve(rt,job)
 }
 if(this.now>=job.end){g.cast=null;return false}
 return true
}

}
