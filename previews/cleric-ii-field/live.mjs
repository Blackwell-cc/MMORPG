// Loaded only by the local realm's Vite resolver. The game's ranged renderer
// still owns action IDs, cancellation, targeting, bolt movement and hit events.
import * as cleric from '../../packages/client/src/art/world/cleric-art.ts'
import {UNIT} from '../../packages/client/src/art/world/units.ts'
import {isNullCanvas} from '../../packages/client/src/art/world/null-canvas.ts'
import {hasMain,hasOff,stockOn} from '../../packages/client/src/logic/warrior-look.ts'
import {createRig,scale} from '../cleric-ii-motion/rig.mjs'
import {attacks} from '../cleric-ii-motion/attack.mjs'
import {charge,muzzle,fieldBolt,dawnImpact,duskImpact} from '../cleric-ii-motion/light.mjs'

const id=__CLERIC_II_PATH__,motion=attacks[id],actors=new WeakMap(),spells=new Map()
const test=new URLSearchParams(location.search).has('verify')?window.clericTrial={shots:0,contacts:0,steps:0}:null
let pictures,loading
export const loaded=()=>!!pictures&&cleric.loaded()
export function ready(){
 return loading??=Promise.all([cleric.ready(),...['dawn-bishop','apostate'].map(async name=>{
  const img=new Image()
  img.src='/art/cleric-career/'+name+'.webp'
  await img.decode()
  return img
 })]).then(([,a,b])=>{pictures=[a,b]}).catch(e=>{loading=undefined;throw e})
}
export const portrait=cleric.portrait
export function cueSpell(e){spells.set(e.actor,e.action);cleric.cueSpell(e)}
export function clearCues(){spells.clear();cleric.clearCues()}
function equipment(bits){
 return {hideStaff:!hasMain(bits),hideBook:!hasOff(bits)}
}
function dress(rig,bits){
 // Stock class kit is represented by the approved class costume. Compare
 // individual robe/boot slots against the other fitted set when changed.
 rig.outfit.body=!stockOn(bits,'body')
 rig.outfit.legs=!stockOn(bits,'legs')
}
export function drawPortrait(c,bits=0){
 if(!pictures)return false
 const rig=createRig(pictures),w=c.canvas.width,h=c.canvas.height
 dress(rig,bits)
 c.clearRect(0,0,w,h)
 const k=Math.min(w/393,h/533)
 c.save();c.translate(w*.507,h*.94);c.scale(k,k)
 rig.draw(c,id,rig.pose(id),equipment(bits))
 c.restore()
 return true
}
function sample(rig,ms,aim){
 const r=rig.pose(id,ms)
 if(r.cast){
  const weight=Math.max(0,Math.min(1,(ms-motion.load)/(motion.release-motion.load),(690-ms)/170))
  r.right.a+=aim*weight
 }
 return r
}
export function paint(c,p,b,now,ms,moving,side,aim,calm){
 if(!pictures)return
 let a=actors.get(b)
 if(!a){a={time:now,walked:b.walked,rig:createRig(pictures)};actors.set(b,a)}
 const dt=Math.max(0,Math.min(.12,now-a.time)),distance=b.walked-a.walked
 a.walked=b.walked;a.time=now
 const {rig}=a
 const steps=Math.max(1,Math.ceil(dt*90))
 for(let i=0;i<steps;i++)rig.advance(dt/steps,moving?side:0,distance/steps)
 const spell=b.cast&&spells.get(p.id)===b.cast.id
 if(!spell)spells.delete(p.id)
 const gear=equipment(p.rigBits)
 dress(rig,p.rigBits)
 // Match the room's 360ms beat at the actual attack rate without changing
 // either class's pose at the instant of release.
 const phase=!b.cast?0:ms<=360?ms*motion.release/360:
  motion.release+(ms-360)*(motion.keys.at(-1)[0]-motion.release)/600
 const r=sample(rig,phase,aim)
 if(!spell&&b.cast&&!b.cast.launched&&!gear.hideStaff){
  const tip=rig.source(id,sample(rig,motion.release,aim))
  b.tip={x:p.wx+side*tip.x*scale,y:p.wy+tip.y*scale}
 }
 if(isNullCanvas(c))return
 c.save();c.scale(side*scale/UNIT,scale/UNIT)
 rig.draw(c,id,r,gear)
 if(b.cast&&!b.cast.launched&&!gear.hideStaff&&phase<motion.release){
  if(calm)c.globalAlpha*=.5
  charge(c,id,phase,motion.release,rig.source(id,r),false)
 }
 c.restore()
 if(test&&p.isSelf){
  Object.assign(test,{id,x:p.wx,y:p.wy,side,moving,phase,gear,body:rig.outfit.body,legs:rig.outfit.legs})
  if(moving&&phase)test.steps++
 }
}
export function flight(c,b,origin,age,calm){
 const t=Math.max(0,age)
 c.save();c.translate(origin.x,origin.y);c.scale(scale,scale)
 if(calm)c.globalAlpha*=.6
 if(!calm)muzzle(c,id,t)
 c.restore()
 c.save();c.translate(b.x,b.y);c.rotate(b.angle);c.scale(scale,scale)
 fieldBolt(c,id,b.d/scale,t)
 c.restore()
 if(test&&b.actionId&&!b.actionId.startsWith("warm:")&&test.last!==b.actionId){
  test.last=b.actionId;test.shots++;test.origin={...origin}
 }
}
export function burst(c,b,angle,age,calm){
 c.save();c.translate(b.x,b.y);c.scale(scale,scale)
 if(calm)c.globalAlpha*=.56
 const t=Math.min(1,Math.max(0,age/260))
 if(id)duskImpact(c,t)
 else dawnImpact(c,t)
 c.restore()
 if(test&&test.hit!==b.at){test.hit=b.at;test.contacts++}
}
