import {cuttingEdge} from './motion.mjs'

const clamp=x=>Math.max(0,Math.min(1,x))
function aura(c,x,y,r,color,opacity){
 c.save();c.globalAlpha*=opacity
 const grad=c.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,color);grad.addColorStop(1,color+'00')
 c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
function path(c,points,width,color,opacity){
 c.save();c.globalAlpha*=opacity;c.lineWidth=width;c.strokeStyle=color
 c.beginPath()
 for(const p of points)c.lineTo(p.x,p.y)
 c.stroke();c.restore()
}
function glint(c,x,y,a,h,w,color){
 c.save();c.translate(x,y);c.rotate(a);c.fillStyle=color
 c.beginPath();c.moveTo(-h,0);c.lineTo(0,-w);c.lineTo(h*.44,0);c.lineTo(0,w);c.fill();c.restore()
}

// Cache the tip trajectory in the rig's own space, including the inward hook.
const cache=[]
// Rise traces the opposite side of the edge. The last cut leaves a wider violet wake.
const trails=[
 {start:250,end:472,tail:204,fade:90,width:1},
 {start:62,end:274,tail:171,fade:118,width:-.79},
 {start:216,end:416,tail:209,fade:132,width:1.28}
]
function arc(kit,index,{start,end}){
 const points=[]
 for(let t=start;t<=end;t+=2){
  const [tip]=cuttingEdge(kit,index,t)
  points.push({...tip,t})
 }
 return points.map((p,i)=>{
  const a=points[Math.max(0,i-11)],b=points[Math.min(points.length-1,i+11)]
  const angle=Math.atan2(b.y-a.y,b.x-a.x)
  const s=14
  let x=0,y=0
  for(let k=i-s;k<=i+s;k++){
   const j=Math.max(0,Math.min(k,points.length-1))
   x+=points[j].x;y+=points[j].y
  }
  return {t:p.t,x:x/(2*s+1),y:y/(2*s+1),angle,nx:-Math.sin(angle),ny:Math.cos(angle)}
 })
}
export function trail(c,kit,index,ms,calm){
 const style=trails[index]
 const {start,end,tail,fade,width}=style
 if(ms<start-54||ms>end+fade)return
 const edge=cuttingEdge(kit,index,Math.min(end,ms))
 if(!edge.length)return
 c.save()
 c.lineCap=c.lineJoin='round'
 const power=clamp((ms-start+54)/80)*clamp((end+26-ms)/68)
 c.globalAlpha*=calm?.65:1
 path(c,edge,32,'#7a16fd',.42*power)
 c.globalCompositeOperation='lighter'
 path(c,edge,14,'#a54bff',.62*power)
 path(c,edge,5,'#ffe4ff',power)
 aura(c,edge[0].x,edge[0].y,76,'#a747ff',power*.84)
 c.restore()
 if(ms<start+6)return
 const samples=cache[index]??=arc(kit,index,style)
 const pts=samples.filter(p=>p.t>=ms-tail&&p.t<=ms)
 if(pts.length<2)return
 c.save()
 c.lineJoin='round';c.lineCap='round'
 c.globalAlpha*=clamp((end+fade-ms)/fade)*(calm?.65:1)
 // Taper both ends by arc length to avoid a blunt end when the blade slows.
 let total=0,prev=pts[0]
 const line=pts.map(p=>{
  total+=Math.hypot(p.x-prev.x,p.y-prev.y);prev=p
  return {...p,d:total}
 })
 const flank=k=>line.map(p=>{
  const u=p.d/total
  const taper=Math.sin(Math.PI*u)**.78*Math.min(1,total/310)
  const off=k*width*taper*clamp((ms-start)/97)
  return {x:p.x+off*p.nx,y:p.y+off*p.ny}
 })
 function ribbon(lo,hi,color,alpha){
  c.save();c.globalAlpha*=alpha;c.fillStyle=color
  c.beginPath()
  for(const p of [...flank(lo),...flank(hi).reverse()])c.lineTo(p.x,p.y)
  c.fill();c.restore()
 }
 ribbon(-50,116,'#7224fa',.18)
 ribbon(-18,91,'#5514ba',.56)
 ribbon(-10,60,index===1?'#6948ff':'#862fff',.82)
 ribbon(12,40,'#cb6bff',.83)
 ribbon(-4,17,'#fff1ff',.99)
 ribbon(-28,-22,'#e0a8ff',.85)
 ribbon(72,77,'#d7a2ff',.72)
 c.globalCompositeOperation='lighter'
 path(c,flank(5),16,'#ab56ff',.46)
 if(index===2){
  ribbon(38,47,'#f3adff',.73)
  ribbon(-49,-44,'#b081ff',.7)
  const t=(ms-308)/114
  if(t>0&&t<1){
   const h=1-t
   const {x,y}=edge[0]
   aura(c,x,y,155*h,'#8c24ff',h*.88)
   glint(c,x,y,-.25,189*h,10*h,'#e9c6ff')
   glint(c,x,y,1.18,95*h,9*h,'#ffefff')
  }
 }
 if(!calm){
  for(let i=0;i<27;i++){
   const p=samples[(i*47+31)%samples.length]
   const age=(ms-p.t)/192
   if(age<=0||age>=1)continue
   const off=((i%2?1:-1)*(20+i%5*13))*age
   const x=p.x+p.nx*off,y=p.y+p.ny*off-55*age*age
   aura(c,x,y,24,'#972cff',1-age)
   glint(c,x,y,p.angle-.28,32*(1-age),6*(1-age),'#e6baff')
  }
 }
 c.restore()
}

// Contact particles only come from the room's damage notification.
const byWorld=new WeakMap()
export function contact(world,x,y,now){
 const sparks=byWorld.get(world)??[]
 if(sparks.length>=24)sparks.shift()
 sparks.push({x,y:y-26,now});byWorld.set(world,sparks)
}
export function impacts(c,world,now,calm){
 const sparks=byWorld.get(world)
 if(!sparks?.length)return
 while(sparks.length&&now-sparks[0].now>.36)sparks.shift()
 for(const p of sparks){
  const t=clamp((now-p.now)/.36),u=1-(1-t)**3
  c.save();c.translate(p.x,p.y)
  c.globalAlpha*=(1-t)*(calm?.5:1)
  aura(c,0,0,48+u*12,'#6206df',1)
  c.globalCompositeOperation='lighter'
  aura(c,0,0,29,'#cf72ff',1)
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4+.43,dist=(j%2?44:26)*u
   glint(c,Math.cos(a)*dist,Math.sin(a)*dist-12*t,a,24*(1-t)+5,3.6*(1-t),j%2?'#f6dbff':'#bf74ff')
  }
  c.restore()
 }
}
