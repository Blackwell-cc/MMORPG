import {UNIT} from '../units.ts'
import {isNullCanvas} from '../null-canvas.ts'
import {hasMain,hasOff,OUTFIT_03} from '../../../logic/warrior-look.ts'
import {createRig,scale} from './rig.mjs'
import {attacks} from './attack.mjs'
import {charge,muzzle,fieldBolt,dawnImpact,duskImpact} from './light.mjs'


// Instantiated only by a dedicated Class II game room, never by a URL or outfit.
export async function loadPath(profile){
 const {id}=profile,motion=attacks[id],actors=new WeakMap()
 const pictures=await Promise.all(['dawn-bishop','apostate'].map(async name=>{
  const img=new Image()
  img.src='/art/cleric-career/'+name+'.webp'
  await img.decode()
  return img
 }))
 return {paint,drawPortrait,flight,burst}
 function equipment(bits){
  return {hideStaff:!hasMain(bits),hideBook:!hasOff(bits)}
 }
 function dress(rig,bits){
  // Keep the selected class silhouette for stock gear and empty armour slots.
  // The two approved sets are also the fit test for the alternate clothing slots.
  rig.outfit.body=!!(bits&OUTFIT_03.body)
  rig.outfit.legs=!!(bits&OUTFIT_03.legs)
 }
 function drawPortrait(c,bits=0){
  const rig=createRig(pictures),w=c.canvas.width,h=c.canvas.height
  dress(rig,bits)
  c.clearRect(0,0,w,h)
  const k=Math.min(w/393,h/533)
  c.save();c.translate(w*.507,h*.94);c.scale(k,k)
  rig.draw(c,id,rig.pose(id),equipment(bits))
  c.restore()
  return true
 }
 function sample(rig,ms,aim,skill){
  const r=rig.pose(id,ms,skill)
  if(r.cast){
   const weight=Math.max(0,Math.min(1,(ms-motion.load)/(motion.release-motion.load),(690-ms)/170))
   r.right.a+=aim*weight
  }
  return r
 }
 function paint(c,p,b,now,ms,moving,side,aim,calm,spell,skill){
  let a=actors.get(b)
  if(!a){a={time:now,walked:b.walked,rig:createRig(pictures)};actors.set(b,a)}
  const dt=Math.max(0,Math.min(.12,now-a.time)),distance=b.walked-a.walked
  a.walked=b.walked;a.time=now
  const {rig}=a
  const steps=Math.max(1,Math.ceil(dt*90))
  for(let i=0;i<steps;i++)rig.advance(dt/steps,moving?side:0,distance/steps)
  const gear=equipment(p.rigBits)
  dress(rig,p.rigBits)
  // Skills have already been normalized to the base Cleric clock by cleric-art.
  const release=spell?360:profile.release,duration=spell?960:profile.duration
  const phase=!b.cast?0:ms<=release?ms*motion.release/release:
   motion.release+(ms-release)*(motion.keys.at(-1)[0]-motion.release)/(duration-release)
  const r=sample(rig,phase,aim,skill)
  if(b.cast&&!b.cast.launched&&!gear.hideStaff){
   const tip=rig.source(id,sample(rig,motion.release,aim,skill))
   b.tip={x:p.wx+side*tip.x*scale,y:p.wy+tip.y*scale}
  }
  if(isNullCanvas(c))return
  c.save();c.scale(side*scale/UNIT,scale/UNIT)
  rig.draw(c,id,r,gear)
  if(spell)spell(c,rig.source(id,r))
  else if(b.cast&&!b.cast.launched&&!gear.hideStaff&&phase<motion.release){
   if(calm)c.globalAlpha*=.5
   charge(c,id,phase,motion.release,rig.source(id,r),false)
  }
  c.restore()
  if(id && !gear.hideStaff){
   const socket=rig.source(id,r)
   return {x:p.wx+side*socket.x*scale,y:p.wy+socket.y*scale}
  }
 }
 function flight(c,b,origin,age,calm){
  const t=Math.max(0,age)
  c.save();c.translate(origin.x,origin.y);c.scale(scale,scale)
  if(calm)c.globalAlpha*=.6
  if(!calm)muzzle(c,id,t)
  c.restore()
  c.save();c.translate(b.x,b.y);c.rotate(b.angle);c.scale(scale,scale)
  fieldBolt(c,id,b.d/scale,t)
  c.restore()
 }
 function burst(c,b,angle,age,calm){
  c.save();c.translate(b.x,b.y);c.scale(scale,scale)
  if(calm)c.globalAlpha*=.56
  const t=Math.min(1,Math.max(0,age/260))
  if(id)duskImpact(c,t)
  else dawnImpact(c,t)
  c.restore()
 }
}
