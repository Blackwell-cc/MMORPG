// UPCLASS Mage B • V99g proportions and two independent hand constraints.
// Angles are clockwise degrees. All positions before drawing are local art pixels.
import {solve,at,RAD,sizes} from '../warrior-rig-v99/skeleton.mjs'
import {locomotion,profiles,scale} from '../warrior-gait-v99c/gait.mjs'
import {evaluate} from '../warrior-rig-v99b/motion.mjs'
export const stride=profiles.walk.stride*scale,period=profiles.walk.period/1000, speed=stride/period
export const screen=scale*.805, tau=2*Math.PI
export const slots=['head','body','legs','right','left']
export const sets={mage:['beret','coat','indigo','staff','book'],warrior:['bare','armor','linen','blade','shield']}
export function outfit(actor,mask=0){
  const other=actor==='mage'?'warrior':'mage'
  return Object.fromEntries(slots.map((k,i)=>[k,sets[mask&(1<<i)?other:actor][i]]))
}
// Solve a shoulder-elbow-wrist triangle without scaling either bone.
function reach(shoulder,x,y,sign,angle){
  const {upper:a,fore:b}=sizes,d=Math.hypot(x-shoulder.x,y-shoulder.y)
  const dir=Math.atan2(y-shoulder.y,x-shoulder.x)
  const u=dir+sign*Math.acos(Math.min(1,Math.max(-1,(d*d+a*a-b*b)/(2*a*d))))
  const first={...shoulder,a:u/RAD},elbow=at(first,a,0)
  elbow.a=Math.atan2(y-elbow.y,x-elbow.x)/RAD
  return {shoulder:first,elbow,hand:{...at(elbow,b,0),a:angle}}
}
export function pose(actor,mask,walk,distance,seconds){
  const kit=outfit(actor,mask),t=tau*(distance/stride%1),breath=tau*seconds/3.7
  const r=walk?locomotion('walk',distance):evaluate('idle',seconds*1000)
  // The face stays level while the chest rises. The walker absorbs the
  // ground motion with the V99c hips. A separate beat steadies each prop.
  if(actor==='mage'){
    if(!walk){
      const m=solve({x:0,y:-151,lean:-1.2+.32*Math.cos(breath),nod:.6*Math.sin(breath-.5)})
      const rise=1.5*(Math.cos(breath)-1)
      for(const j of [m.chest,m.neck,m.head,...Object.values(m.left),...Object.values(m.right)])j.y+=rise
      Object.assign(r,{chest:m.chest,neck:m.neck,head:m.head,left:m.left,right:m.right})
    }else{
      r.neck.a-=1.2
      r.head=at(r.neck,0,-87)
    }
  }
  if(kit.right==='staff'){
    const s=r.right.shoulder
    const x=s.x-64+(walk?-5+4*Math.cos(t-.7):.8*Math.cos(breath))
    const y=walk?Math.min(-216,s.y+10+4*Math.cos(t-.35)):Math.min(-205,s.y+31+1.3*Math.sin(breath))
    r.right=reach(s,x,y,-1,walk?-5.2-2.7*Math.cos(t-.9):-.8+.5*Math.cos(breath))
  }
  if(kit.left==='book'){
    const s=r.left.shoulder
    r.left=reach(s,s.x+16+(walk?2*Math.cos(t):0),s.y+62+(walk?1.9*Math.cos(2*t-.9):.9*Math.sin(breath+.3)),1,
      walk?.65*r.chest.a+1.8*Math.cos(t-.2):.7*Math.sin(breath))
  }
  r.cloth=walk?Math.sin(t-.6):0
  r.sway=walk?Math.cos(t-.7):.08*Math.sin(breath)
  r.kit=kit;r.actor=actor
  if(kit.right==='staff'){
    r.orb=at(r.right.hand,-3.2,-84.5)
    r.base=at(r.right.hand,6.6,201.8)
  }
  return r
}
export const length=15.2
export function director(sec){
  // Two trips out and back, with a full stand on either side of each turn.
  const t=sec>=0?sec%length:((sec%length)+length)%length,half=length/2,s=t%half
  const go=s>=1.4&&s<3.68,back=s>=4.16&&s<6.44
  const fwd=Math.min(2.28,Math.max(0,s-1.4)),rev=Math.min(2.28,Math.max(0,s-4.16))
  const turn=s>=3.92&&s<7.10
  return {time:t,walk:go||back,face:turn?-1:1,distance:speed*(fwd+rev),
    x:(fwd-rev-1.14)*speed,mask:t>=half?7:0,action:go?'เดินขวา':back?'เดินซ้าย':turn?'หันซ้าย':s>=6.44?'หยุด':t>=half?'สลับชุด':'ยืนพัก'}
}
