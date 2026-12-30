import {createRig,scale} from "./rig.mjs"
import {strike} from "./strike.mjs"
import {effects,lingering,recoil} from "./effects.mjs"
import {warriorII as profile} from "@upclass/shared/data/warrior-ii.ts"
import {installWarriorClass} from "../warrior-ii-view.ts"
import {hasMain,hasOff} from "../../../logic/warrior-look.ts"
import wolf from "./wolf.webp?url"
import lion from "./lion.webp?url"

// Align each discrete, server-authorized swing to its own section of the
// continuous 60 fps sequence. No local hit timer or damage event is emitted.
function frameAt(a,now){
 const i=a.combo,from=profile.frames[i],to=profile.frames[i+1],hit=profile.contact[i]
 const elapsed=Math.max(0,Math.min(a.move.durationMs,(now-a.startAt)*1000))
 const contact=a.move.beats[0].atMs
 return elapsed<contact ? from+(hit-from)*elapsed/contact :
   hit+(to-hit)*(elapsed-contact)/(a.move.durationMs-contact)
}
export async function install(){
 if(!profile)throw Error("Warrior II needs a configured test realm")
 const image=new Image(),id=profile.id
 image.src=id===1?wolf:lion
 await image.decode()
 const actors=new WeakMap()
 installWarriorClass((ctx,{actor,attack,pose,moving,rolling,distance,dt,now,calm})=>{
   if(!actors.has(actor))actors.set(actor,{rig:createRig([image,image])})
   const state=actors.get(actor),rig=state.rig
   const basic=attack?.kind==="basic"?attack:null
   const running=moving&&!attack&&!rolling
   rig.advance(Math.max(0,Math.min(.1,dt)),running?actor.facing:0,running?distance:0)
   rig.hands.main=hasMain(actor.rigBits)
   rig.hands.off=hasOff(actor.rigBits)
   const ready=rig.hands.main&&rig.hands.off
   const f=basic?frameAt(basic,now):0
   const hit=basic&&basic.hitStopped&&ready
   const heavy=hit&&basic.combo===2,impact=profile.contact[2]
   if(heavy&&f>=impact&&state.last!==basic){
     state.last=basic
     state.mark={x:actor.wx,y:actor.wy,face:actor.facing,at:basic.startAt+basic.move.beats[0].atMs/1000,
       rate:(profile.frames[3]-impact)*1000/(basic.move.durationMs-basic.move.beats[0].atMs)}
   }
   const mark=state.mark,age=mark?(now-mark.at)*mark.rate:Infinity
   if(age>=40)state.mark=null
   // Cracks belong to the world, even if the player moves during recovery.
   if(mark&&age>=0&&age<40&&!rolling){
     ctx.save()
     ctx.translate((mark.x-actor.wx)*actor.facing/scale,(mark.y-actor.wy)/scale)
     ctx.scale(mark.face*actor.facing,1)
     lingering(ctx,id,age,calm)
     ctx.restore()
   }
   if(heavy&&!calm)recoil(ctx,id,f)
   const mode=hit?{[profile.contact[basic.combo]]:true}:{}
   if(basic&&ready)effects(ctx,id,f,mode,calm,false,basic.combo,true)
   rig.paint(ctx,id,basic?strike(id,f):rolling||attack?pose:rig.poseFor(id))
   if(basic&&ready)effects(ctx,id,f,mode,calm,true,basic.combo,true)
 })
}
