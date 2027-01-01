// The original MageArt owns authoritative action events, cast cancellation,
// spell cooldowns and cleric rendering. This view exists in the two local rooms.
import {MageArt as Base} from '../../packages/client/src/art/world/mage-art.ts'
import {UNIT} from '../../packages/client/src/art/world/units.ts'
import {hasMain,hasOff} from '../../packages/client/src/logic/warrior-look.ts'
import gripUrl from '../../packages/client/src/art/world/codex/mage/mage-a.webp?url'
import {createRig,scale} from '../mage-ii-motion/rig.mjs'
import {casts} from '../mage-ii-motion/attack.mjs'
import {fieldBolt,fieldCharge} from '../mage-ii-motion/effects.mjs'

import {profileFor} from './mage-identity.mjs'
const [fire,stone,grip]=await Promise.all(['/art/mage-career/frostfire.webp','/art/mage-career/thunderstone.webp',gripUrl].map(async url=>{
  const image=new Image()
  image.src=url
  await image.decode()
  return image
}))
const rigFor=()=>createRig([fire,stone],{grip})

const local=p=>({x:p.x/scale,y:p.y/scale})
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function equip(rig,bits){
  rig.hands.main=hasMain(bits)
  rig.hands.off=hasOff(bits)
}
function frame(cast,now,profile){
  const {release,keys}=casts[profile.id]
  const period=keys.at(-1)[0]
  if(!cast)return 0
  const phase=Math.max(0,(now-cast.start)*1000/cast.duration)
  const timing=cast.basic??profile
  const trigger=timing.release/timing.period
  return phase<trigger ? release*phase/trigger : release+(period-release)*(phase-trigger)/(1-trigger)
}
export class MageArt extends Base {
  flights=new Map()
  impacts=[]
  drawPortrait(c,img,bits,mage,...args){
    const id=profileFor()?.id
    if(!mage||!id)return super.drawPortrait(c,img,bits,mage,...args)
    const rig=rigFor()
    equip(rig,bits)
    rig.advance(0,0,0)
    c.save()
    c.translate(194,497)
    c.scale(.95,.95)
    rig.paint(c,id,rig.poseFor(id,0))
    c.restore()
    return true
  }
  portrait(){
    if(!profileFor())return super.portrait()
    if(!this.face||this.face.id!==profileFor().id){
      const canvas=document.createElement('canvas')
      canvas.width=388
      canvas.height=524
      this.drawPortrait(canvas.getContext('2d'),null,12,true)
      this.face={id:profileFor().id,canvas,url:canvas.toDataURL()}
    }
    return this.face
  }
  draw(c,img,p,now,calm,monsters){
    const b=this.bodies.get(p.id)
    const profile=profileFor(p.id)
    if(!profile||b.cleric)return super.draw(c,img,p,now,calm,monsters)
    const {id}=profile,{release}=casts[id]
    const alive=p.life.kind==='alive'
    if(b.cast&&(!alive||(now-b.cast.start)*1000>=b.cast.duration))b.cast=undefined
    const target=monsters.get(b.cast?.target)
    const dx=target?target.wx-p.wx:0
    const air=Math.cos(b.cast?.air??Math.PI/2)
    const side=b.cast?.trialSide??(Math.abs(dx)>3?Math.sign(dx):Math.abs(air)>.01?Math.sign(air):p.facing)
    const moving=alive&&(p.isSelf?p.walkIntent:p.moving)
    const rig=b.rig??=rigFor()
    const dt=Math.max(0,Math.min(.1,now-(b.sampledAt??now)))
    const sx=p.wx-(b.prev?.x??p.wx),sy=p.wy-(b.prev?.y??p.wy)
    b.prev={x:p.wx,y:p.wy}
    b.sampledAt=now
    rig.advance(dt,moving?side:0,moving?Math.min(26,Math.hypot(sx,sy))*(sx*side<-.1?-1:1):0)
    equip(rig,p.rigBits)
    const spell=!!(b.cast?.fire||b.cast?.element)
    const ms=frame(b.cast,now,profile),pose=rig.poseFor(id,ms,spell)
    const point=r=>{const t=rig.origin(id,r);return {x:p.wx+side*t.x*scale,y:p.wy+t.y*scale}}
    b.tip=point(pose)
    if(b.cast)b.releaseTip=point(rig.poseFor(id,release,spell))
    c.save()
    c.translate(p.x,p.y)
    c.scale(side*scale/UNIT,scale/UNIT)
    if(!alive){c.rotate(-1.13);c.globalAlpha*=.68}
    if(!calm&&p.hurt&&now-p.hurt.time<.1)c.filter='brightness(1.45)'
    rig.paint(c,id,pose)
    if(b.cast&&!b.cast.fire&&!b.cast.element)fieldCharge(c,id,ms-release,rig.origin(id,pose),calm)
    c.restore()
  }
  cast(e,start,rate){
    super.cast(e,start,rate)
    const profile=profileFor(e.actorId),b=this.bodies.get(e.actorId)
    if(profile&&b?.cast&&e.moveId==='mage.basic'){
      b.cast.basic=profile.basic??profile
      b.cast.duration=b.cast.basic.period/(rate??e.rate??1)
    }
  }
  launch(e,start){
    const b=this.bodies.get(e.actorId)
    const profile=profileFor(e.actorId)
    if(!profile||!b||b.cleric||e.fireBall)return super.launch(e,start)
    const from=b.cast?.id===e.actionId&&b.releaseTip||{x:e.x,y:e.y}
    this.flights.set(e.actionId,{e,start,from,profile})
  }
  contact(key,now,monsters,hitId){
    const shot=this.flights.get(key)
    if(!shot)return super.contact(key,now,monsters,hitId)
    this.flights.delete(key)
    const target=monsters.get(hitId||shot.e.targetId)
    const to=target?this.aim(target):shot.to
    if(to)this.impacts.push({...shot,to,at:now})
  }
  front(c,now,calm,monsters){
    super.front(c,now,calm,monsters)
    c.save()
    c.scale(scale/UNIT,scale/UNIT)
    for(const [key,s] of this.flights){
      const {id,speed}=s.profile
      const age=(now-s.start)*1000
      const b=this.bodies.get(s.e.actorId),target=monsters.get(s.e.targetId)
      if(age>1250||!b||(!target&&!s.e.air)){this.flights.delete(key);continue}
      s.to=s.e.air??this.aim(target)
      s.duration??=Math.max(1,dist(s.e,s.to)*1000/speed)
      if(id===2&&b.cast?.id===key&&b.tip)s.from=b.tip
      // Hold at the end until the room confirms contact. Missing or cancelled
      // shots never produce an impact flash or a local change in HP.
      fieldBolt(c,id,local(s.from),local(s.to),Math.min(age,s.duration-.01),s.duration,false,calm)
      if(s.e.air&&age>=s.duration+100)this.flights.delete(key)
    }
    this.impacts=this.impacts.filter(s=>now-s.at<.46)
    for(const s of this.impacts){
      const duration=Math.max(1,(s.at-s.start)*1000)
      fieldBolt(c,s.profile.id,local(s.from),local(s.to),duration+(now-s.at)*1000,duration,true,calm)
    }
    c.restore()
  }
}
