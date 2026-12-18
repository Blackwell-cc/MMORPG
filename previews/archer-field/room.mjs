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
import {speed as stroll} from '../mage-b-fit/motion.mjs'
import {defaults,slots} from '../archer-a-rig/slots.mjs'
import {ground,period,launch,muzzle,range,arrowLength,canShoot,aimY} from './motion.mjs'

const cfg=currentFieldRoomConfig(),radius=PLAYER.bodyRadius
// Temporary preview values only. The client never supplies range, power or velocity.
const playerId='archer',velocity=1380,power=17
const unit=(x,y)=>{const d=Math.hypot(x,y)||1;return {x:x/d,y:y/d}}
const key=m=>m.id+'@'+m.spawnSeq

export class Hunt{
 constructor(){
   this.collision=cfg.collision
   this.mover=new ClickMover({radius});this.mover.setWorld(this.collision)
   this.kit={...defaults.archer};this.gait='jog';this.sequence=0;this.revision=0
   this.paused=false;this.slow=false
   this.reset()
 }
 reset(){
   this.revision++;this.time=0;this.rng=createRng(7)
   this.hero={...cfg.playerSpawn,id:playerId,side:1,hp:100,maxHp:100,hurt:-10000,down:0}
   this.nextDash=0;this.evadeUntil=0;this.dash=null
   this.cast=null;this.readyAt=0;this.lock=null
   this.walked=0;this.moving=false;this.shots=[];this.pops=[]
   this.kills=0;this.hits=0;this.fired=0;this.last=null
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
 get armed(){return canShoot(this.kit)}
 living(token){
   if(typeof token!=='string')return
   const mob=this.mobs.get(token.split('@')[0])
   if(mob?.alive&&key(mob)===token)return mob
 }
 reason(m){
   if(!m)return 'none'
   if(!this.armed)return 'bow'
   if(ground(this.hero,m.state)>range)return 'far'
   if(!lineOfSight(cfg.sight,this.hero,m.state))return 'blocked'
   return ''
 }
 nearest(){
   return [...this.mobs.values()].filter(m=>m.alive&&!this.reason(m))
     .sort((a,b)=>ground(this.hero,a.state)-ground(this.hero,b.state))[0]
 }
 stop(){this.mover.cancel('keys',this.hero,this.time);this.goal=null}
 unlock(){this.lock=null;if(this.cast&&!this.cast.sent)this.cast=null}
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
     if(!this.armed){this.unlock();this.cast=null}
     return
   }
   if(o.op==='outfit'){this.kit={...defaults.archer};return}
   if(o.op==='clear'){this.dir=unit(0,0);this.unlock();this.stop();return}
   if(!h.hp)return
   switch(o.op){
     case 'face':
       if(!this.lock&&!this.moving&&(!this.cast||this.cast.sent)&&Math.abs(o.side)===1)h.side=Number(o.side)
       break
     case 'dir':
       if(![-1,0,1].includes(o.x)||![-1,0,1].includes(o.y))return
       this.dir=unit(o.x,o.y)
       if(this.dir.x||this.dir.y)this.stop()
       break
     case 'walkTo':{
       if(!Number.isFinite(o.x)||!Number.isFinite(o.y)||o.x<0||o.y<0||o.x>MEADOW_01.width||o.y>MEADOW_01.height)return
       const p={x:o.x,y:o.y}
       this.goal=this.mover.start(h,{...p,kind:'ground'},this.time)?p:null
       break
     }
     case 'lock':{
       const mob=this.living(o.id)
       if(!mob||!this.armed||ground(mob.state,h)>1100)return
       if(this.lock!==o.id){this.unlock();this.lock=o.id}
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
       this.stop();this.cast=null
       const dir=this.dir.x||this.dir.y?this.dir:unit(h.side,0)
       this.dash={...dir,until:this.time+DASH.durationMs}
       this.evadeUntil=this.time+DASH.invulnerableMs;this.nextDash=this.time+DASH.cooldownMs
       break
     }
   }
 }
 move(dt,m){
   const h=this.hero
   this.moving=false
   if(!h.hp)return
   let way=this.dir,speed=this.gait==='jog'?PLAYER.walkSpeed:stroll
   if(this.dash){
     way=this.dash;speed=DASH.distance*1000/DASH.durationMs
   }else{
     if(this.goal){
       const {x,y}=this.mover.steer(h,this.time)
       way=unit(x,y)
       if(!this.mover.active)this.goal=null
     }
     if(this.cast)speed*=PLAYER.attackMoveFactor
   }
   const stride=speed*dt/1000
   const p=moveBody(this.collision,h.x,h.y,way.x*stride,way.y*stride,radius)
   const d=ground(p,h)
   if(m&&Math.abs(m.state.x-p.x)>3)h.side=Math.sign(m.state.x-p.x)
   else if(!m&&Math.abs(way.x)>.01)h.side=Math.sign(way.x)
   this.walked+=(way.x*h.side<-.01?-d:d)*(this.dash?.23:1)
   this.moving=d>.0001
   Object.assign(h,p)
 }
 fire(m){
   const from=muzzle(this)
   const dx=m.state.x-from.x,dy=m.state.y-aimY[m.def.codexKey]-from.y
   const angle=Math.atan2(dy,dx),distance=Math.hypot(dx,dy)
   const reach=Math.min(arrowLength,distance)
   this.cast.sent=true;this.fired++
   this.cast.angle=from.elevation
   this.last={...from,at:this.time,angle,target:key(m)}
   // Travel and impact use the head of the arrow. A target inside one shaft
   // length takes a point-blank hit instead of making the arrow reverse.
   const b={x:from.x+reach*Math.cos(angle),y:from.y+reach*Math.sin(angle),
     id:this.cast.id,target:key(m),d:0,angle,at:this.time}
   if(distance<=arrowLength)this.hit(m,b)
   else this.shots.push(b)
 }
 hit(m,b){
   if(!m.alive||key(m)!==b.target||m.shielded||!m.acceptHit(shieldHitKey(playerId,b.id,0,m.id,m.spawnSeq)))return
   const t=m.state,r=applyShieldHit(t,m.shieldDef,power,this.time)
   t.hp=r.hpAfter;t.shield=r.shieldAfter
   if(r.broke&&!r.killed)m.stun(r.stunUntil)
   else t.stunUntil=r.stunUntil
   m.onDamaged(playerId,playerId,r.credit,this.hero,0)
   m.hurt=this.time;this.hits++
   this.pops.push({x:b.x,y:b.y,angle:b.angle,id:b.id,at:this.time,value:r.credit,shield:r.absorbed>0,broken:r.broke})
   if(r.killed){
     m.die(this.time);m.dead=this.time;this.kills++
     if(this.lock===b.target)this.unlock()
   }
 }
 fly(b,dt){
   const m=this.living(b.target)
   if(!m)return false
   const p={x:m.state.x,y:m.state.y-aimY[m.def.codexKey]}
   const d=ground(b,p),step=Math.min(d,velocity*dt/1000)
   b.angle=Math.atan2(p.y-b.y,p.x-b.x)
   b.x+=step*Math.cos(b.angle);b.y+=step*Math.sin(b.angle);b.d+=step
   if(d-step<.00001){this.hit(m,b);return false}
   return b.d<range+200
 }
 advance(ms){
   while(ms>1e-6){
     if(this.dash&&this.time>=this.dash.until-1e-6)this.dash=null
     if(this.cast&&this.time>=this.cast.start+period-1e-6)this.cast=null
     const m=this.living(this.lock)
     if(!m||ground(this.hero,m.state)>1100)this.unlock()
     if(this.lock&&!this.dash&&!this.cast&&this.time>=this.readyAt-1e-6&&!this.reason(m)){
       this.cast={start:this.time,id:this.newActionId(),sent:false,target:this.lock}
       this.readyAt=this.time+period
     }
     let dt=Math.min(ms,1000/90)
     if(this.cast)dt=Math.min(dt,this.cast.start+(this.cast.sent?period:launch)-this.time)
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
     this.shots=this.shots.filter(b=>this.fly(b,dt))
     this.pops=this.pops.filter(p=>this.time-p.at<720)
     if(this.cast&&!this.cast.sent&&this.time>=this.cast.start+launch-1e-6){
       const target=this.living(this.cast.target)
       if(this.reason(target))this.cast=null
       else this.fire(target)
     }
   }
 }
 snapshot(){
   const {revision,time,hero,dir,goal,moving,walked,kit,gait,lock,cast,shots,pops,paused,slow,readyAt,nextDash,kills,hits,fired,last}=this
   const targets=[]
   for(const m of this.mobs.values()){
     const t=m.state
     if(!m.alive&&time-m.dead>760)continue
     const {x,y,hp,maxHp,shield,shieldMax,mode,facing,stunUntil}=t
     const wind=m.wind&&time-m.wind.resolvesAt<340&&m.wind.startedAt>=m.dead?m.wind:null
     targets.push({id:key(m),x,y,cy:y-aimY[m.def.codexKey],kind:m.def.codexKey,hp,maxHp,shield,shieldMax,mode,facing,
       stunUntil,moving:m.moving,wind,hurt:m.hurt,dead:m.dead})
   }
   return {revision,time,hero,dir,goal,moving,walked,kit,gait,lock,cast,shots,pops,paused,slow,readyAt,nextDash,
     kills,hits,fired,last,targets,reason:this.reason(this.living(lock))}
 }
}
