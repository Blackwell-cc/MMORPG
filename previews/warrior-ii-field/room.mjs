// One local server room per connection. Brains, spawn plan, attacks,
// collision, shields, stun and respawn use the project's server and rules.
import {MonsterBrain,layoutSpawns} from '../../packages/server/src/rooms/monsters.ts'
import {planYoungleaf} from '../../packages/server/src/rooms/spawns.ts'
import {currentFieldRoomConfig} from '../../packages/server/src/rooms/config.ts'
import {SLIME_LEAF} from '@upclass/shared/data/slime.ts'
import {PLAYER} from '@upclass/shared/data/player.ts'
import {DASH} from '@upclass/shared/data/dash.ts'
import {MEADOW_01} from '@upclass/shared/data/maps.ts'
import {createRng} from '@upclass/shared/rules/random.ts'
import {applyShieldHit,shieldHitKey} from '@upclass/shared/rules/monster-shield.ts'
import {moveBody,nearestFree} from '@upclass/shared/rules/collision.ts'
import {isInArea} from '@upclass/shared/rules/geometry.ts'
import {lineOfSight} from '@upclass/shared/rules/skill-area.ts'
import {ClickMover} from '../../packages/client/src/logic/click-move.ts'
import {styles,outfit,slots,ground,lockRange,requirement,aimY} from './motion.mjs'

const cfg=currentFieldRoomConfig(),radius=PLAYER.bodyRadius
// Trial damage for this isolated room. One action, three independent hit keys.
const playerId='warrior'
const unit=(x,y)=>{const d=Math.hypot(x,y)||1;return {x:x/d,y:y/d}}
const key=m=>m.id+'@'+m.spawnSeq

export class Hunt{
 constructor(){
   this.collision=cfg.collision
   this.mover=new ClickMover({radius});this.mover.setWorld(this.collision)
   this.style="wolf";this.kit=outfit(this.style);this.gait='jog';this.sequence=0;this.revision=0
   this.paused=false;this.slow=false
   this.reset()
 }
 reset(){
   this.revision++;this.time=0;this.rng=createRng(7)
   this.hero={...cfg.playerSpawn,id:playerId,side:1,hp:100,maxHp:100,hurt:-10000,down:0}
   this.nextDash=0;this.evadeUntil=0;this.dash=null
   this.scars=[];this.cast=null;this.readyAt=0;this.lock=null
   this.walked=0;this.moving=false;this.pops=[]
   this.kills=0;this.hits=0;this.chase=false;this.replan=0;this.moveStart=0
   this.paused=false;this.dir=unit(0,0);this.stop()
   const homes=layoutSpawns(cfg.slimeCount,this.rng,this.collision,SLIME_LEAF)
   const plans=homes.map((p,i)=>({id:'slime-'+(i+1),def:SLIME_LEAF,
     home:nearestFree(this.collision,p.x,p.y,SLIME_LEAF.bodyRadius)}))
   plans.push(...planYoungleaf(this.collision,cfg.playerSpawn,cfg.youngleafSites,cfg.youngleafMinDistance))
   this.mobs=new Map(plans.map(({id,def,home})=>{
     const brain=new MonsterBrain(id,def,home,this,cfg.slimeGiveUpReset,undefined,true)
     brain.hurt=-10000;brain.dead=-10000
     return [id,brain]
   }))
 }
 // MonsterHost contract, with a single non-persistent player.
 get now(){return this.time}
 targetablePlayer(sid){if(sid===playerId&&this.hero.hp>0)return this.hero}
 *targetablePlayers(){if(this.hero.hp>0)yield [playerId,this.hero]}
 sessionOfPlayer(id){if(id===playerId&&this.hero.hp>0)return playerId}
 newActionId(){return 'move-'+ ++this.sequence}
 broadcastAction(event){this.mobs.get(event.actorId).wind=event}
 resolveMonsterAttack(m,a){
   const h=this.hero,beat=a.move.beats[0]
   if(!h.hp||!beat||this.time<this.evadeUntil)return
   if(a.area?!isInArea(a.area,h.x,h.y,radius):ground(m.state,h)>beat.reach)return
   h.hp=Math.max(0,h.hp-beat.damage);h.hurt=this.time
   this.pops.push({x:h.x,y:h.y-90,at:this.time,value:beat.damage,player:true})
   if(!h.hp){
     h.down=this.time+PLAYER.respawnMs
     this.unlock();this.stop();this.dash=null;this.moving=false
     this.dir=unit(0,0);this.cast=null
     for(const mob of this.mobs.values())mob.forget(playerId)
   }
 }
 get armed(){return !requirement(this.kit,this.style)}
 living(token){
   if(typeof token!=='string')return
   const mob=this.mobs.get(token.split('@')[0])
   if(mob?.alive&&key(mob)===token)return mob
 }
 reason(m){
   if(!m)return 'none'
   if(!this.armed)return 'weapon'
   if(ground(this.hero,m.state)>styles[this.style].range||Math.abs(this.hero.y-m.state.y)>35)return 'far'
   if(!lineOfSight(this.collision,this.hero,m.state))return 'blocked'
   return ''
 }
 nearest(){
   return [...this.mobs.values()].filter(m=>m.alive&&ground(this.hero,m.state)<=lockRange)
     .sort((a,b)=>ground(this.hero,a.state)-ground(this.hero,b.state))[0]
 }
 stop(){this.mover.cancel('keys',this.hero,this.time);this.goal=null}
 unlock(){
   if(this.cast)this.readyAt=Math.min(this.readyAt,this.time+245)
   if(this.chase)this.stop()
   this.chase=false;this.lock=null;this.cast=null
 }
 input(o){
   if(!o||typeof o!=='object')return
   const h=this.hero
   if(o.op==='reset'){this.reset();return}
   if(o.op==='pause'){this.paused=!this.paused;return}
   if(o.op==='step'&&this.paused){this.advance(1000/60);return}
   if(o.op==='slow'){this.slow=o.on===true;return}
   if(o.op==='walk'){this.gait=o.on?'walk':'jog';return}
   if(o.op==='gear'&&typeof o.slot==='string'&&Object.hasOwn(slots,o.slot)&&typeof o.value==='string'&&Object.hasOwn(slots[o.slot][1],o.value)){
     this.kit[o.slot]=o.value
     if(!this.armed)this.unlock()
     return
   }
   if(o.op==='style'&&typeof o.value==='string'&&Object.hasOwn(styles,o.value)&&this.style!==o.value){
     this.unlock();this.readyAt=0;this.style=o.value;this.kit=outfit(this.style);return
   }
   if(o.op==='outfit'){this.kit=outfit(this.style);return}
   if(o.op==='clear'){this.dir=unit(0,0);this.unlock();this.stop();return}
   if(!h.hp)return
   switch(o.op){
     case 'face':
       if(!this.lock&&!this.moving&&!this.cast&&Math.abs(o.side)===1)h.side=Number(o.side)
       break
     case 'dir':
       if(![-1,0,1].includes(o.x)||![-1,0,1].includes(o.y))return
       this.dir=unit(o.x,o.y)
       if(this.dir.x||this.dir.y){this.unlock();this.stop()}
       break
     case 'walkTo':{
       if(!Number.isFinite(o.x)||!Number.isFinite(o.y)||o.x<0||o.y<0||o.x>MEADOW_01.width||o.y>MEADOW_01.height)return
       this.unlock();this.dir=unit(0,0)
       const p={x:o.x,y:o.y}
       this.goal=this.mover.start(h,{...p,kind:'ground'},this.time)?p:null
       break
     }
     case 'lock':{
       const mob=this.living(o.id)
       if(!mob||!this.armed||ground(mob.state,h)>lockRange)return
       if(this.lock!==o.id){
         this.unlock();this.stop();this.dir=unit(0,0)
         this.lock=o.id;this.replan=0
       }
       break
     }
     case 'nearest':{
       const mob=this.nearest()
       if(mob)this.input({op:'lock',id:key(mob)})
       break
     }
     case 'unlock':this.unlock();break
     case 'dash':{
       if(this.nextDash>this.time||this.paused)return
       this.unlock();this.stop()
       const dir=this.dir.x||this.dir.y?this.dir:unit(h.side,0)
       this.dash={...dir,until:this.time+DASH.durationMs}
       this.evadeUntil=this.time+DASH.invulnerableMs;this.nextDash=this.time+DASH.cooldownMs
       break
     }
   }
 }
 // Approach the target's flank so the swing crosses its body.
 follow(m){
   const h=this.hero,t=m.state,side=t.x>=h.x?1:-1
   if(!this.reason(m)){
     if(this.chase)this.stop()
     this.chase=false
     return
   }
   if(this.time<this.replan && (!this.goal||ground(this.goal,t)<95))return
   this.replan=this.time+300
   this.stop()
   const flank=nearestFree(this.collision,t.x-side*65,t.y,radius)
   const plan=point=>this.mover.start(h,{x:point.x,y:point.y,kind:'monster',id:m.id},this.time)
   if(ground(h,flank)>14&&lineOfSight(this.collision,flank,t)&&plan(flank))this.goal=flank
   else if(plan(t))this.goal={x:t.x,y:t.y}
   this.chase=!!this.goal
 }
 move(dt,m){
   const h=this.hero
   const wasMoving=this.moving
   this.moving=false
   if(!h.hp)return
   let way=this.dir,speed=this.gait==='jog'?PLAYER.walkSpeed:125
   if(this.dash){
     way=this.dash;speed=DASH.distance*1000/DASH.durationMs
   }else{
     if(this.goal){
       const {x,y}=this.mover.steer(h,this.time)
       way=unit(x,y)
       if(!this.mover.active)this.goal=null
     }
     if(this.cast)speed=0
   }
   const stride=speed*dt/1000
   const p=moveBody(this.collision,h.x,h.y,way.x*stride,way.y*stride,radius)
   const d=ground(p,h)
   if(!this.cast&&m&&Math.abs(m.state.x-p.x)>3)h.side=Math.sign(m.state.x-p.x)
   else if(!m&&Math.abs(way.x)>.01)h.side=Math.sign(way.x)
   this.walked+=(way.x*h.side<-.01?-d:d)*(this.dash?.23:1)
   this.moving=d>.0001
   if(!wasMoving&&this.moving)this.moveStart=this.time
   Object.assign(h,p)
 }
 resolveCut(){
   const action=this.cast,index=action.next++,m=this.living(action.target)
   // Never redirect the remaining cuts to another spawn or through scenery.
   if(this.reason(m)||m.shieldedFrom(this.hero))return
   const t=m.state
   if((t.x-this.hero.x)*action.side < -radius)return
   if(!m.acceptHit(shieldHitKey(playerId,action.id,index,m.id,m.spawnSeq)))return
   const {frames,power,id}=styles[this.style]
   action.landed[frames[index]]=true
   if(index===2)this.scars.push({id,action:action.id,x:this.hero.x,y:this.hero.y,side:action.side,at:this.time})
   const r=applyShieldHit(t,m.shieldDef,power[index],this.time)
   t.hp=r.hpAfter;t.shield=r.shieldAfter
   if(r.broke&&!r.killed)m.stun(r.stunUntil)
   else t.stunUntil=r.stunUntil
   m.onDamaged(playerId,playerId,r.credit,this.hero,0)
   m.hurt=this.time;this.hits++
   this.pops.push({x:t.x,y:t.y-aimY[m.def.codexKey],index,at:this.time,value:r.credit,shield:r.absorbed>0,broken:r.broke})
   if(r.killed){
     m.die(this.time);m.dead=this.time;this.kills++
     this.lock=null // finish the animation, without another target
   }
 }
 advance(ms){
   const {period,beats}=styles[this.style]
   while(ms>1e-6){
     if(this.dash&&this.time>=this.dash.until-1e-6)this.dash=null
     if(this.cast&&this.time>=this.cast.start+period-1e-6)this.cast=null
     const m=this.living(this.lock)
     if(this.lock&&(!m||ground(this.hero,m.state)>lockRange))this.unlock()
     if(this.lock&&!this.dash&&!this.cast)this.follow(m)
     if(this.lock&&!this.dash&&!this.cast&&this.time>=this.readyAt-1e-6&&!this.reason(m)){
       const h=this.hero
       if(Math.abs(m.state.x-h.x)>3)h.side=Math.sign(m.state.x-h.x)
       this.cast={landed:{},start:this.time,id:this.newActionId(),next:0,target:this.lock,side:h.side}
       this.readyAt=this.time+period
     }
     let dt=Math.min(ms,1000/90)
     const next=this.cast?this.cast.start+(beats[this.cast.next]??period):Infinity
     dt=Math.min(dt,next-this.time)
     if(this.dash)dt=Math.min(dt,this.dash.until-this.time)
     if(!this.cast&&this.readyAt>this.time+1e-6)dt=Math.min(dt,this.readyAt-this.time)
     this.time+=dt;ms-=dt
     const h=this.hero
     if(!h.hp&&this.time>=h.down)Object.assign(h,cfg.playerSpawn,{hp:h.maxHp,down:0})
     if(h.hp&&this.time-h.hurt>PLAYER.regenDelayMs)h.hp=Math.min(h.maxHp,h.hp+dt*h.maxHp*PLAYER.regenPerSecond/1000)
     this.move(dt,this.lock?m:null)
     for(const mob of this.mobs.values()){
       const {x,y}=mob.state
       mob.update(this,dt/1000)
       mob.moving=ground({x,y},mob.state)>.0001
     }
     this.scars=this.scars.filter(o=>this.time-o.at<40*1000/60)
     this.pops=this.pops.filter(p=>this.time-p.at<720)
     if(this.cast&&this.cast.next<beats.length&&this.time>=next-1e-6)this.resolveCut()
   }
 }
 snapshot(){
   const {revision,time,hero,dir,goal,moving,walked,kit,gait,lock,cast,moveStart,pops,paused,slow,readyAt,nextDash,kills,hits}=this
   const targets=[]
   for(const m of this.mobs.values()){
     const t=m.state
     if(!m.alive&&time-m.dead>760)continue
     const {x,y,hp,maxHp,shield,shieldMax,mode,facing,stunUntil}=t
     const wind=m.wind&&time-m.wind.resolvesAt<340&&m.wind.startedAt>=m.dead?m.wind:null
     targets.push({id:key(m),x,y,cy:y-aimY[m.def.codexKey],kind:m.def.codexKey,hp,maxHp,shield,shieldMax,mode,facing,
       stunUntil,moving:m.moving,wind,hurt:m.hurt,dead:m.dead})
   }
   return {style:this.style,scars:this.scars,revision,time,hero,dir,goal,moving,walked,kit,gait,lock,cast,moveStart,pops,paused,slow,readyAt,nextDash,
     kills,hits,targets,reason:this.reason(this.living(lock))}
 }
}
