import {track,swinging,edge} from '../necromancer-rig/sweep.mjs'
// Roll the hook underneath the target, then reel the crescent back into the lamp.
// The blade stays in the far hand. Both feet briefly leave the ground at the catch.
const rows=[
 // time hip lean gaze scythe arm lamp arm feet pitch yaw roll cloth lamp bell
 [0,0,-151,0,0,53,-17,116,108,[-57,-22,0],[51,-24,0],1,0,0,0,0,0],
 [94,-19,-114,-11,-4,62,18,87,50,[-65,-22,0],[53,-30,-5],56,56,58,18,21,26],
 [166,-5,-103,12,6,42,9,65,25,[-64,-23,0],[83,-24,0],98,58,99,-5,12,-12],
 [246,27,-126,15,4,17,1,90,55,[-53,-48,24],[101,-24,0],95,33,106,-27,-16,-27],
 [340,45,-190,2,-6,16,-34,145,157,[-24,-99,38],[114,-56,-17],71,-9,77,-44,-34,35],
 [420,14,-175,-16,-7,3,-70,161,197,[-43,-57,25],[88,-30,-5],12,-24,29,-29,-8,39],
 [511,-19,-123,-8,3,37,-60,126,162,[-66,-22,0],[66,-24,0],-24,-25,10,7,29,-18],
 [620,-5,-145,-2,0,47,-24,112,113,[-57,-22,0],[53,-24,0],-6,0,2,4,5,4],
 [700,0,-151,0,0,53,-17,116,108,[-57,-22,0],[51,-24,0],1,0,0,0,0,0]
]
const body=rows.map(([ms,x,y,lean,nod,a,b,u,v,near,far])=>[ms,{x,y,lean,nod,arm:[u,v,0],off:[a,b,0],near,far}])
const blade=rows.map(r=>[r[0],{arm:r.slice(11,14),off:r.slice(14)}])
export const reapPose=ms=>swinging(track(body,ms),track(blade,ms),ms<138||ms>451)
export function ribbon(c,ms,calm){
 if(ms<171||ms>530)return
 c.save()
 c.globalAlpha=Math.min(1,(ms-171)/120,(530-ms)/148)
 c.lineCap=c.lineJoin='round'
 if(!calm){c.shadowColor='#f70835';c.shadowBlur=9}
 const path=new Path2D()
 for(let t=Math.max(171,ms-145);t<=Math.min(445,ms);t+=5){
  const point=reapPose(t).swing.point(...edge[2])
  path.lineTo(point.x,point.y)
 }
 for(const [w,color] of [[58,'#7f001d99'],[33,'#ff1637'],[12,'#ff8e4c'],[5,'#fff9e8']]){
  c.strokeStyle=color;c.lineWidth=w;c.stroke(path)
 }
 c.restore()
}
