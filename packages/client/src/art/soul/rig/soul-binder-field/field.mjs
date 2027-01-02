import {actor,load,pose,outfit,screen,stride} from '../necromancer-rig/rig.mjs'
import {attack,recover,cuttingEdge} from '../necromancer-field/motion.mjs'
import {combo} from '../necromancer-field/combo.mjs'
import {StrideLean} from '../../../world/stride-lean.ts'
import {trail,contact,impacts} from '../necromancer-field/moon.mjs'
export {contact,impacts}

const kit=outfit('necro'),walkers=new WeakMap()
import {prepareArt,drawBinder} from './wear.mjs'
export async function init(art){prepareArt(await load(art),actor)}
export {select,icon} from "./wear.mjs"
// Rig units, measured from the feet. The hook reaches 131 during a stride
// and 146 at the apex of the second cut. One steady anchor avoids label bob.
// The MP strip and the clear gap each occupy 8 plate pixels at any zoom.
export function scytheLift(unit,plateZoom){
 return 148+(16/plateZoom-132)/unit
}

export function portrait(c){
 drawBinder(c,pose('necro',kit,0,0,0,0),c.canvas.width*.47,c.canvas.height*.96,c.canvas.height/548,1)
}
export function paint(c,p,now,calm,x,y){
 let w=walkers.get(p)
 if(!w){
  w={x:p.x,y:p.y,lean:new StrideLean(),distance:0}
  walkers.set(p,w)
 }
 const a=p.action?.kind==='basic'?p.action:null
 const index=a?.combo??0
 const ms=a?Math.max(0,(now-a.startAt)*1000)*combo[index].durationMs/a.move.durationMs:0
 if(a){
  if(w.actionId!==a.id){
   w.echo=index===1&&w.stage===0&&a.startAt-w.finish<.06
   w.actionId=a.id
  }
  w.finish=a.startAt+a.move.durationMs/1000
  w.stage=index
 }else if(p.moving||p.life.kind!=='alive'||p.action||p.dash)w.stage=undefined
 const d=Math.hypot(p.x-w.x,p.y-w.y)
 w.x=p.x;w.y=p.y
 const moving=p.life.kind==='alive' && !a && p.moving
 if(moving&&!w.moving){w.start=now;w.distance=.47*stride}
 w.moving=moving
 if(moving&&d<90)w.distance+=d
 const weight=w.lean.sample(now,moving,!!a)
 // Avoid an idle flash between actions. If input stops, release the held pose.
 const elapsed=(now-w.finish)*1000
 const ritual=p.ritual??Infinity
 const cmd=p.execution
 const r=cmd?.crescent?reapPose(cmd.ms):cmd?attack(kit,cmd.thirst?0:2,cmd.ms):a?attack(kit,index,ms)
  :!moving&&ritual<800?(ritual<560?recover(kit,1,240*Math.max(0,1-ritual/360)):recover(kit,1,ritual-560))
  :w.stage<2&&elapsed>=-45&&elapsed<292?recover(kit,w.stage,Math.max(0,elapsed-52))
  :pose('necro',kit,now*1000,w.distance,moving?Math.min(1,(now-w.start)/.092):0,weight)
 const seeking=!cmd&&!a&&p.seeking
 const face=cmd?.face??a?.facing??seeking?.face??p.facing
 if(seeking){
  // Lift just the lantern arm. Keep the walk cycle and the scythe grip.
  const ms=seeking.ms,raise=Math.sin(Math.PI/2*Math.max(0,Math.min(1,ms/(seeking.channel?420:165),((seeking.hold??590)-ms)/210)))
  const {shoulder,elbow,hand}=r.right
  const bend=(j,end,angle)=>{
   const length=Math.hypot(end.x-j.x,end.y-j.y)
   j.a+=(angle-j.a)*raise
   const rad=j.a*Math.PI/180
   end.x=j.x+length*Math.cos(rad)
   end.y=j.y+length*Math.sin(rad)
  }
  const fore={...hand,x:hand.x-elbow.x,y:hand.y-elbow.y}
  const lift=seeking.channel?Math.min(1,ms/seeking.channel):0
  bend(shoulder,elbow,144+lift*22)
  hand.x=elbow.x+fore.x;hand.y=elbow.y+fore.y
  bend(elbow,hand,seeking.hold?219+lift*18:202)
  r.fold+=raise*9
 }
 // Match the counter-rotation of the vessel in soul.weapon, including swings.
 const tilt=(r.swing?.sway??r.fold*.75)*Math.PI/180
 p.lampPoint={x:x+screen*face*(r.right.hand.x-57*Math.sin(tilt)),y:y+screen*(r.right.hand.y+57*Math.cos(tilt))}
 c.save()
 c.translate(x,y)
 drawBinder(c,r,0,0,screen,face,{moving,now,a,ms,index,cmd,d:w.distance})
 c.scale(screen*face,screen)
 if(cmd?.crescent){ribbon(c,cmd.ms,calm)}else if(cmd?.thirst||cmd?.chains){
  const path=cuttingEdge(kit,cmd.chains?2:0,cmd.ms)
  if(path.length&&cmd.ms>=185&&cmd.ms<=578){
   c.globalAlpha=Math.min(1,(cmd.ms-185)/82,(578-cmd.ms)/114)
   c.lineJoin=c.lineCap='round'
   c.beginPath()
   for(const v of path)c.lineTo(v.x,v.y)
   if(!calm){c.shadowBlur=9;c.shadowColor='#ff3205'}
   for(const [width,color] of [[30,'#d60d23ad'],[15,'#ff6630'],[5,'#fff5b3']]){
    c.lineWidth=width;c.strokeStyle=color;c.stroke()
   }
  }
 }else if(cmd)trail(c,kit,2,cmd.ms,calm)
 else if(a){
  if(w.echo&&ms<77)trail(c,kit,0,combo[0].durationMs+ms,calm)
  trail(c,kit,index,ms,calm)
 }else if(w.stage===0&&elapsed>=0&&elapsed<77){
  trail(c,kit,0,combo[0].durationMs+elapsed,calm)
 }
 c.restore()
}

import {reapPose,ribbon} from './crescent.mjs'
