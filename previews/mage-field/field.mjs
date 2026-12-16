// Local target practice. No room, protocol, stats, persistence or damage.
import {MEADOW_01 as map} from '@upclass/shared/data/maps.ts'
import {PLAYER} from '@upclass/shared/data/player.ts'
import {DASH} from '@upclass/shared/data/dash.ts'
import {compileCollision,nearestFree,moveBody} from '@upclass/shared/rules/collision.ts'
import {ClickMover} from '../../packages/client/src/logic/click-move.ts'
import {scale} from '../warrior-gait-v99c/gait.mjs'
import {speed as stroll} from '../mage-b-fit/motion.mjs'
import {sets,pose} from '../mage-folio/motion.mjs'
import {release,end} from '../mage-prism/motion.mjs'

export {map,scale,end,release}
export const range=600, velocity=740
export const world=compileCollision(map)
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const unit=(x,y)=>{const d=Math.hypot(x,y)||1;return {x:x/d,y:y/d}}
const radius=PLAYER.bodyRadius
const dummies=[
 [238,-64],[-316,68,1],[458,124,1],[-422,-226],[87,251],[-98,-319,1],
 [704,-318,1],[-715,303],[840,112],[-845,-185,1]
]
function target(x,y,kind=0){
 const p=nearestFree(world,x,y,29)
 return {...p,kind,cy:p.y-(kind?31:24),radius:kind?33:26,hurt:-1000}
}
const center=t=>({x:t.x,y:t.cy})
function muzzle(h,kit){
 const tip=pose(kit,{mode:'cast',ms:release}).tip
 return {x:h.x+h.side*tip.x*scale,y:h.y+tip.y*scale}
}
// Earliest point of contact on this finite segment. A close target may
// already enclose the crystal, even before the first step of flight.
function contact(b,t,length){
 const x=t.x-b.x,y=t.cy-b.y,r=t.radius+4
 const projected=x*b.dx+y*b.dy,delta=r*r-(x*b.dy-y*b.dx)**2
 if(delta<0)return Infinity
 const near=projected-Math.sqrt(delta)
 return near<=length&&projected+Math.sqrt(delta)>=0?Math.max(0,near):Infinity
}
export class Field {
 constructor(){
   this.kit=sets().mage;this.gait='jog'
   this.mover=new ClickMover({radius});this.mover.setWorld(world)
   this.reset()
 }
 reset(){
   this.time=0;this.hero={x:map.spawn.x,y:map.spawn.y,side:1}
   this.targets=dummies.map(([x,y,k])=>target(this.hero.x+x,this.hero.y+y,k))
   this.summon=null;this.shots=[];this.pops=[];this.cast=null;this.dash=null
   this.nextDash=0;this.nextCast=0;this.fired=0;this.hits=0;this.missed=0
   this.walked=0;this.moving=false;this.lastOrigin=null;this.stop()
 }
 stop(){this.mover.cancel('keys',this.hero,this.time);this.goal=null}
 get staff(){return this.kit['right-hand']==='staff'}
 get mode(){return this.cast?'cast':this.moving?'walk':'idle'}
 get pose(){return {mode:this.mode,ms:this.cast?this.time-this.cast.start:this.time,distance:this.walked,gait:this.gait}}
 equip(key,value){
   this.kit[key]=value
   if(!this.staff)this.cancel()
 }
 cancel(){
   if(this.cast&&!this.cast.released)this.nextCast=this.time
   this.cast=null;this.stop()
 }
 moveTo(point){
   if(this.dash)return
   if(this.cast&&!this.cast.released)this.cancel()
   this.goal=this.mover.start(this.hero,{...point,kind:'ground'},this.time)?point:null
 }
 select(point){
   return this.targets.filter(t=>distance(center(t),point)<t.radius+15)
     .sort((a,b)=>distance(center(a),point)-distance(center(b),point))[0]
 }
 nearest(){
   return this.targets.filter(t=>distance(t,this.hero)<=range)
     .sort((a,b)=>distance(a,this.hero)-distance(b,this.hero))[0]
 }
 place(far,visible=()=>true){
   if(this.summon)this.targets=this.targets.filter(t=>t!==this.summon)
   this.summon=null
   const h=this.hero
   // Avoid putting a practice target directly behind another. On a
   // narrow viewport try vertical lanes first, then shorter distances.
   for(const length of far?[490,415,340,265,200]:[165,130]){
     for(const angle of [24,-24,0,42,-42,60,-60,76,-76,90,-90,135,-135,180]){
       const a=angle*Math.PI/180
       const t=target(h.x+h.side*Math.cos(a)*length,h.y+Math.sin(a)*length,far?1:0)
       if(!visible(t)||Math.abs(distance(h,t)-length)>45||this.targets.some(o=>distance(t,o)<85))continue
       const from=muzzle({...h,side:Math.sign(t.x-h.x)||h.side},sets().mage)
       const v=unit(t.x-from.x,t.cy-from.y),b={...from,dx:v.x,dy:v.y}
       if(this.targets.some(o=>Number.isFinite(contact(b,o,distance(from,center(t))))))continue
       this.targets.push(t);this.summon=t;return t
     }
   }
   return null
 }
 attack(point){
   if(!point||this.cast||this.dash||!this.staff||this.time<this.nextCast)return false
   this.stop()
   const h=this.hero,t=this.select(point)
   const to=t?center(t):{x:point.x,y:point.y}
   if(to.x!==h.x)h.side=Math.sign(to.x-h.x)
   this.cast={to,start:this.time,released:false}
   this.nextCast=this.time+end;this.moving=false
   return true
 }
 launch(){
   const h=this.hero,a=this.cast
   const from=muzzle(h,this.kit)
   const v=unit(a.to.x-from.x,a.to.y-from.y)
   if(!v.x&&!v.y)v.x=h.side
   // Stop exactly at the circumference around the caster's original feet.
   const dot=(from.x-h.x)*v.x+(from.y-h.y)*v.y
   const limit=Math.sqrt(range*range-distance(from,h)**2+dot*dot)-dot
   this.shots.push({...from,dx:v.x,dy:v.y,d:0,limit})
   this.lastOrigin=from;a.released=true;this.fired++
 }
 evade(dir){
   if(this.time<this.nextDash)return false
   this.cancel()
   const v=dir.x||dir.y?unit(dir.x,dir.y):{x:this.hero.side,y:0}
   this.dash={...v,left:DASH.durationMs};this.nextDash=this.time+DASH.cooldownMs
   return true
 }
 fly(b,ms){
   const length=Math.min(velocity*ms/1000,b.limit-b.d)
   let hit=null,step=length
   for(const t of this.targets){
     const d=contact(b,t,length)
     if(d<=step){hit=t;step=d}
   }
   b.x+=step*b.dx;b.y+=step*b.dy;b.d+=step
   if(hit){
     this.hits++;hit.hurt=this.time
     this.pops.push({x:b.x,y:b.y,at:this.time});return false
   }
   if(b.d>=b.limit-1e-6){this.missed++;return false}
   return true
 }
 advance(ms,dir={x:0,y:0}){
   while(ms>1e-6){
     // Split at release so an interrupted or slow frame never skips or
     // duplicates a shot and new shots never inherit pre-release time.
     let dt=Math.min(ms,1000/90)
     if(this.cast&&!this.cast.released)dt=Math.min(dt,this.cast.start+release-this.time)
     if(this.dash)dt=Math.min(dt,this.dash.left)
     this.time+=dt;ms-=dt
     this.shots=this.shots.filter(b=>this.fly(b,dt))
     this.pops=this.pops.filter(p=>this.time-p.at<260)
     if(this.cast){
       const age=this.time-this.cast.start
       if(!this.cast.released&&age>=release-1e-6)this.launch()
       if(age>=end-1e-6)this.cast=null
       if(age<=release+1e-6)continue
     }
     let step=unit(dir.x,dir.y),speed=this.gait==='jog'?PLAYER.walkSpeed:stroll
     if(this.dash){
       step=this.dash;speed=DASH.distance*1000/DASH.durationMs
       this.dash.left-=dt
       if(this.dash.left<1e-6)this.dash=null
     }else if(step.x||step.y){
       if(this.goal)this.stop()
     }else if(this.goal){
       const direction=this.mover.steer(this.hero,this.time)
       step=unit(direction.x,direction.y)
       if(!this.mover.active)this.goal=null
     }
     this.moving=false
     if(!step.x&&!step.y)continue
     this.cast=null
     const h=this.hero
     if(Math.abs(step.x)>.001)h.side=Math.sign(step.x)
     const to=moveBody(world,h.x,h.y,step.x*speed*dt/1000,step.y*speed*dt/1000,radius)
     const d=distance(h,to)
     this.moving=d>.0001
     this.walked+=this.dash?d*.26:d
     Object.assign(h,to)
   }
 }
}
