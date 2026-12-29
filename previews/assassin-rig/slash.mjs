import {at} from '../warrior-rig-v99/skeleton.mjs'
import {strike,first,second,third} from './attack.mjs'

// Each blade is clipped from the approved image around its own grip pivot.
// Sample in rig coordinates, so pause, scrub, turn and frame skips are identical.
const cuts=[
 {key:'right',start:first-38,end:first+45,side:-1,width:31},
 {key:'left',start:second-64,end:second+32,side:1,width:22},
 {key:'right',start:third-44,end:third+51,side:1,width:43}
]
function tip(r,key){
 return key==='right'?at(r.right.hand,172*.326,204*.326):at(r.left.hand,-102*.326,197*.326)
}
export function trails(idle){
 // The active intervals are outside both breath blends. Cache their paths once.
 return cuts.map(cut=>{
  const points=[]
  for(let t=cut.start;t<cut.end;t+=2) points.push(tip(strike(t,idle),cut.key))
  points.push(tip(strike(cut.end,idle),cut.key))
  return {...cut,points}
 })
}
function ribbon(c,points,offset,width,color){
 c.beginPath()
 for(const p of points){
  const v=p.w*(offset+width)
  c.lineTo(p.x+p.nx*v,p.y+p.ny*v)
 }
 for(let i=points.length-1;i>=0;i--){
  const p=points[i],v=p.w*(offset-width)
  c.lineTo(p.x+p.nx*v,p.y+p.ny*v)
 }
 c.closePath()
 c.fillStyle=color
 c.fill()
}
function flare(c,x,y,length,thickness,angle,color){
 c.save()
 c.translate(x,y)
 c.rotate(angle)
 c.fillStyle=color
 c.beginPath()
 c.moveTo(-length,0)
 c.lineTo(0,-thickness)
 c.lineTo(length*.55,0)
 c.lineTo(0,thickness)
 c.fill()
 c.restore()
}
function sweep(c,cut,ms,r,wind){
 const {key,start,end,points,side,width}=cut
 if(ms<=start+3 || ms>=end+112) return
 const age=Math.max(0,ms-end)/112
 const fade=1-age
 const from=Math.floor(age*age*(points.length-2))
 const live=ms<end
 const path=points.slice(from,live?Math.ceil((ms-start)/2):points.length)
 if(live) path.push(tip(r,key))
 const n=path.length-1
 const arc=path.map((p,i)=>{
  const a=path[Math.max(0,i-2)],b=path[Math.min(n,i+2)]
  const x=b.x-a.x,y=b.y-a.y,k=side/Math.max(.01,Math.hypot(x,y))
  const w=Math.sin(Math.PI*i/n)*Math.min(1,n/36)*fade
  return {x:p.x,y:p.y,nx:-y*k,ny:x*k,w}
 })
 c.save()
 c.globalAlpha*=fade
 // A garnet silhouette keeps the silver cutting edge legible on pale ground.
 const strip=(a,b,color)=>ribbon(c,arc,a,b,color)
 if(wind){
  strip(7,42,'#15cfff42')
  strip(7,28,'#099dde99')
  strip(6,19,'#1fffea')
  strip(2,11,'#aeffed')
  strip(0,6,'#ffffff')
  strip(-23,1.8,'#f2fffc')
  strip(40,2,'#7ffff0')
  c.restore()
  return
 }
 strip(width*.28,width*.89,'#ff393a25')
 strip(width*.42,width*.6,'#7b1129cf')
 strip(width*.38,width*.47,'#e02d3b')
 strip(width*.26,width*.31,'#ff794a')
 strip(width*.17,width*.21,'#ffc77e')
 strip(width*.10,width*.125,'#fffde0')
 strip(-width*.34,1.55,'#cb2535')
 strip(-width*.37,.82,'#fff4b1')
 if(width>35) strip(width*1.16,1.8,'#f75a37')
 // Small detached sparks retain their direction as the blade decelerates.
 for(let i=1;i<points.length-1;i+=5){
  const a=points[i],b=points[i+1],t=(ms-start-i*2)/105
  if(t<=0 || t>=1) continue
  const angle=Math.atan2(b.y-a.y,b.x-a.x)+Math.cos(i*7)*1.2
  const speed=35+39*Math.abs(Math.sin(i*7))
  const x=a.x+Math.cos(angle)*speed*t,y=a.y+Math.sin(angle)*speed*t+14*t*t
  const k=Math.sin(t*Math.PI)
  flare(c,x,y,13*k,2.9*k,angle,'#cc2838')
  flare(c,x,y,10*k,1.45*k,angle,'#ffed9a')
 }
 if(live){
  const p=path[n],k=Math.sin(Math.PI*(ms-start)/(end-start))
  const glow=c.createRadialGradient(p.x,p.y,0,p.x,p.y,29)
  glow.addColorStop(0,'#fffbd8')
  glow.addColorStop(.28,'#ffac5688')
  glow.addColorStop(1,'#ff392100')
  c.fillStyle=glow
  c.fillRect(p.x-36,p.y-36,72,72)
  flare(c,p.x,p.y,23*k,3.6*k,-.6,'#ffffe6')
  flare(c,p.x,p.y,17*k,2.7*k,.97,'#ffffe6')
 }
 c.restore()
}
export function drawSlashes(c,paths,ms,r,x,y,size,face,wind=false){
 c.save()
 c.translate(x,y)
 c.scale(size*face,size)
 for(const cut of paths) if(!wind||cut.start<second) sweep(c,cut,ms,r,wind)
 c.restore()
}
