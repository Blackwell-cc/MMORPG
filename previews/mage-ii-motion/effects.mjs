// Step 5 preview only. Every particle is sampled from cast time, not frame count.
import {casts} from "./attack.mjs"
const tau=Math.PI*2
const clamp=x=>Math.min(1,Math.max(0,x))
const mix=(a,b,t)=>a+(b-a)*t
const noise=n=>{const v=Math.sin(n*74.723+7.31)*14389.81;return v-Math.floor(v)}
const polar=(p,r,a)=>({x:p.x+r*Math.cos(a),y:p.y+r*Math.sin(a)})
const aim={x:713,y:-195}
const flame=["#ef2d0b","#ff8210","#fff289"],ice=["#1468fa","#25deff","#d7ffff"],volt=["#7621f5","#a989ff","#e0faff"]
const travel=[0,310,115]
export function cue(id,ms,outcome){
 const release=casts[id].release,elapsed=ms-release
 const impact=elapsed-travel[id]
 const hit=outcome==="hit"&&impact>=0
 return {id,ms,release,elapsed,impact,hit,outcome}
}
function path(c,ps,color,width=0){
 c.beginPath();c.moveTo(ps[0].x,ps[0].y)
 for(let i=1;i<ps.length;i++)c.lineTo(ps[i].x,ps[i].y)
 if(width){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
 else{c.closePath();c.fillStyle=color;c.fill()}
}
function oval(c,x,y,w,h,color,edge,line=3){
 c.beginPath();c.ellipse(x,y,w,h,0,0,tau);c.fillStyle=color;c.fill()
 if(edge){c.lineWidth=line;c.strokeStyle=edge;c.stroke()}
}
function glow(c,p,r,tint,alpha=1){
 if(r<=0||alpha<=0)return
 const g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r)
 g.addColorStop(0,tint);g.addColorStop(.32,tint+"93");g.addColorStop(1,tint+"00")
 c.save();c.globalAlpha*=clamp(alpha);c.fillStyle=g;c.fillRect(p.x-r,p.y-r,r*2,r*2);c.restore()
}
function star(c,p,r,tint,angle=0){
 const ps=[]
 for(let j=0;j<8;j++)ps.push(polar(p,j%2?r*.15:r*(j%4?.78:1),angle+j*tau/8))
 path(c,ps,tint)
}
function band(c,x,y,w,h,a,b){
 const g=c.createLinearGradient(x,y,x+w,y)
 g.addColorStop(0,b);g.addColorStop(.33,a);g.addColorStop(1,b)
 c.beginPath();c.roundRect(x,y,w,h,5);c.fillStyle=g;c.fill()
 c.strokeStyle="#321c26";c.lineWidth=3;c.stroke()
}
// Reinforced practice target. A damped rotation pivots around the planted foot.
export function target(c,{hit,impact,id},reduced,lights){
 c.save();c.translate(aim.x+15,0);c.lineJoin="round"
 oval(c,0,0,114,13,"#130e1e55")
 const kick=hit&&!reduced?Math.sin(impact*.028)*Math.exp(-impact/107):0
 c.rotate(kick*.185)
 band(c,-23,-247,46,234,"#c37b43","#522938")
 band(c,-31,-92,62,18,"#ffdb86","#834125")
 band(c,-31,-75,62,14,"#f6c474","#884532")
 band(c,-47,-40,94,25,"#a15633","#41212c")
 band(c,-63,-24,126,22,"#df9d4b","#5a2c27")
 c.translate(0,aim.y)
 const brown="#321a29"
 oval(c,13,0,80,98,"#6d3931",brown,6)
 oval(c,5,0,80,98,"#ad6440",brown,3)
 c.translate(-10,0);c.scale(.82,1)
 oval(c,0,0,99,99,"#e5a356",brown,5)
 oval(c,0,0,91,91,"#88422e","#ffdf8c")
 oval(c,0,0,77,77,"#f6d697",brown)
 oval(c,0,0,59,59,"#ae3930","#f4b264")
 oval(c,0,0,39,39,"#ffde9a",brown)
 oval(c,0,0,22,22,"#b3262b","#ffd17c")
 for(let j=0;j<8;j++){
  const p=polar({x:0,y:0},85,j*tau/8)
  oval(c,p.x,p.y,5,5,"#ffd37a","#49212c",2)
 }
 star(c,{x:0,y:0},16,"#fff2bc")
 if(lights&&hit&&impact<270)glow(c,{x:0,y:0},125,id===1?flame[2]:volt[2],1-impact/270)
 c.restore()
}
function shard(c,p,a,r,pal){
 const tip=polar(p,r,a),tail=polar(p,-r*.5,a),u=polar(p,r*.24,a+Math.PI/2),v=polar(p,-r*.24,a+Math.PI/2)
 path(c,[tail,u,tip,v],pal[0]);path(c,[tail,v,tip,p],pal[1]);path(c,[p,u,tip],pal[2])
 path(c,[tail,p,tip],"#ffffff",Math.max(1,r*.052))
}
function fireball(c,p,angle,size){
 c.save()
 c.translate(p.x,p.y);c.rotate(angle);c.scale(size,size)
 // Split tips and a hot core keep the fire readable against both backgrounds.
 c.fillStyle=flame[0]
 c.fill(new Path2D("M-82 -18Q-61 -16 -47 -21L-56 -29Q-38 -21 -13 -25C34 -31 39 24 -3 25Q-18 27 -35 16L-31 25Q-58 16 -67 3L-45 5Z"))
 c.fillStyle=flame[1]
 c.fill(new Path2D("M-65 -12Q-36 4 -19 -17C22 -32 34 18 -1 20Q-23 19 -46 10L-21 5Z"))
 c.fillStyle=flame[2]
 c.fill(new Path2D("M-27 -10Q-14 -8 -3 -14C14 -21 24 10 3 13Q-13 16 -30 4L-16 3Z"))
 c.restore()
}
function spark(c,p,a,r,pal){
 path(c,[polar(p,-r,a),polar(p,r*.15,a+1.57),polar(p,r*.34,a),polar(p,r*.15,a-1.57)],pal[1])
 path(c,[polar(p,-r*.6,a),polar(p,r*.22,a)],pal[2],Math.max(1,r*.11))
}
function bolt(c,start,end,seed,power,branches){
 const length=Math.hypot(end.x-start.x,end.y-start.y)
 if(length<2||power<=0)return
 const steps=Math.max(4,Math.ceil(length/19)),a=Math.atan2(end.y-start.y,end.x-start.x)
 const ps=[start]
 for(let j=1;j<steps;j++){
  const u=j/steps,p=polar(start,length*u,a)
  const offset=(noise(seed+j)*2-1)*Math.min(34,length*.15)+Math.sin(j*.72+seed)*Math.min(20,length*.07)
  ps.push(polar(p,offset*Math.sin(u*Math.PI)**.45,a+Math.PI/2))
 }
 ps.push(end)
 if(branches){
  for(let j=3;j<steps-1;j+=5){
   const p=ps[j],q=polar(p,45+noise(seed+j)*83,a+(j%2?1:-1)*.82)
   bolt(c,p,q,seed*3+j,.33*power,false)
  }
 }
 for(const [w,tint] of [[38,"#6912ff3a"],[21,"#832bff83"],[13,"#9962ff"],[7,"#9cf4ff"],[4,"#ffffff"]])path(c,ps,tint,w*power)
}
function charge(c,origin,id,t,reduced){
 // Keep the wind-up legible. The bright core blooms as the fingers open.
 const power=(id===2?(.26*clamp((t+165)/135)+.74*clamp((t+43)/43)):clamp((t+165)/150))*clamp(1-t/120)
 if(!power)return
 const pal=id===1?flame:volt
 glow(c,origin,82*power,pal[1],.8)
 if(!reduced){
  for(let j=0;j<6;j++){
   const a=t*.014+j*tau/6,r=(18+42*(1-power)+noise(j)*13)
   const p=polar(origin,r,a)
   if(id===1)shard(c,p,a+Math.PI,10*power,j%2?ice:flame)
   else if(j%2===0)bolt(c,origin,p,j+Math.floor(t/40),power*.39,false)
  }
 }
 star(c,origin,39*power,pal[2],t*.002)
 star(c,origin,22*power,"#ffffff",.68)
}
function frostfire(c,start,end,t,miss,reduced){
 const u=t/travel[1]
 if(u<0||u>(miss?2:1.46))return
 const pos=(v,sign)=>({
  x:mix(start.x,end.x,v),
  y:mix(start.y,end.y,v)+sign*52*Math.sin(v*Math.PI*3)*Math.min(1,v*5)
 })
 for(const sign of [-1,1]){
  const pal=sign===1?ice:flame
  const head=Math.min(miss?1.55:1,u),p=pos(head,sign)
  if(head<=0)continue
  const behind=Math.max(0,u-.56),a0=pos(head-.025,sign)
  const angle=.60*Math.atan2(p.y-a0.y,p.x-a0.x)
  c.save();c.globalAlpha*=clamp((head-behind)*5)
  // Interleaved, tapered trails follow the actual curve up to the contact point.
  for(const [size,tint] of [[33,pal[0]+"59"],[20,pal[0]],[14,pal[1]],[6,pal[2]]]){
   const top=[],bottom=[]
   for(let j=0;j<=28;j++){
    const f=j/28,v=mix(behind,head,f),pt=pos(v,sign)
    const width=size*f**.85*(1+.19*Math.sin(v*36+t*.021))
    top.push({x:pt.x,y:pt.y-width});bottom.push({x:pt.x,y:pt.y+width})
   }
   path(c,top.concat(bottom.reverse()),tint)
  }
  if(!reduced)for(let j=0;j<16;j++){
   const k=noise(j+5),v=u-k*.54
   if(v<0||v>head)continue
   const q=pos(v,sign);q.y+=(noise(j)-.5)*110*k
   spark(c,q,0,5+12*noise(j+3),pal)
  }
  if(head===u){
   glow(c,p,82,pal[1])
   if(sign>0)shard(c,p,angle,46,pal)
   else fireball(c,p,angle,1)
   star(c,p,22,"#fff",.25)
  }
  c.restore()
 }
}
function lightning(c,start,end,t,miss,reduced){
 if(t<1||t>=260)return
 const u=clamp(t/travel[2]),power=clamp((266-t)/120)
 const p={x:mix(start.x,end.x,u),y:mix(start.y,end.y,u)}
 const seed=reduced?24:Math.floor(t/32)*71
 const mid={x:mix(p.x,start.x,.42),y:mix(p.y,start.y,.42)}
 glow(c,mid,138,"#782bff",.54*power*clamp(u*4))
 if(!reduced)bolt(c,start,p,seed+217,.52*power,false)
 bolt(c,start,p,seed,1.1*power,!reduced)
 glow(c,start,52,volt[1],power*.6)
 star(c,start,28*power,"#ffffff")
 if(!miss||u<1)glow(c,p,59,volt[1],power*clamp(u*4))
}
function burst(c,p,id,t,reduced){
 if(t<0||t>450)return
 const u=t/450,k=1-(1-u)**3,fade=1-u,pal=id===1?flame:volt
 c.save();c.globalAlpha*=fade
 glow(c,p,178*fade+75,pal[0],.95)
 if(id===1){
  glow(c,polar(p,54,1.3),128*fade,ice[1],.95)
  if(!reduced)for(let j=0;j<6;j++){
   const angle=-2.72+j*.44
   const tip=polar(p,k*(70+noise(j)*90),angle)
   fireball(c,tip,angle+Math.PI,fade*(.48+noise(j+3)*.48))
  }
 }
 else if(!reduced)for(let j=0;j<6;j++){
  const a=j*tau/6+u*1.6,seed=j+Math.floor(t/45)*31
  bolt(c,polar(p,45,a),polar(p,100+53*noise(j),a+.9),seed,.58*fade,false)
 }
 for(let j=0;j<(reduced?9:32);j++){
  const a=j*2.4+.2,dist=(60+124*noise(j+32))*k
  const q=polar(p,dist,a);q.y+=u*u*78
  const r=(13+38*noise(j+6))*fade
  if(id===1&&Math.sin(a)>-.18)shard(c,q,a+u*.45,r,ice)
  else spark(c,q,a,r*1.35,id===1?flame:j%3?volt:ice)
 }
 for(let j=0;j<9;j++){
  const a=j*tau/9-.1,r=(86+65*noise(j))*fade*fade
  const col=id===1&&Math.sin(a)>0?ice:pal
  path(c,[polar(p,r*.19,a-.8),polar(p,r,a),polar(p,r*.19,a+.8)],col[1])
 }
 glow(c,p,110*fade,pal[2])
 star(c,p,108*fade**2,"#ffffff",.15)
 star(c,p,76*fade**2,"#ffffff",.92)
 c.restore()
}
export function effects(c,state,origin,launch,reduced){
 const {id,elapsed,impact,hit,outcome}=state
 c.save();c.lineJoin=c.lineCap="round"
 const miss=outcome==="miss"
 if(outcome==="cancel"&&elapsed< -120)charge(c,origin,id,elapsed,reduced)
 if(outcome!=="cancel"){
  charge(c,origin,id,elapsed,reduced)
  if(id===1)frostfire(c,launch,miss?{x:aim.x,y:-386}:aim,elapsed,miss,reduced)
  else lightning(c,origin,miss?{x:1020,y:-467}:aim,elapsed,miss,reduced)
  if(hit)burst(c,aim,id,impact,reduced)
 }
 c.restore()
}

// Field coordinates are in map units. The authoritative shot supplies the
// time of arrival and the actual enemy centre, independent of effect size.
export function fieldCharge(c,id,elapsed,origin,reduced){
 if(elapsed>=-165&&elapsed<120)charge(c,origin,id,elapsed,reduced)
}
export function fieldBolt(c,id,from,to,age,duration,hit,reduced){
 const impact=age-duration
 c.save();c.lineJoin=c.lineCap="round"
 if(age>=0){
  const dx=to.x-from.x,dy=to.y-from.y,d=Math.hypot(dx,dy)
  c.save();c.translate(from.x,from.y);c.rotate(Math.atan2(dy,dx))
  const a={x:0,y:0},b={x:d,y:0}
  const t=impact<0?age*travel[id]/duration:travel[id]+impact
  if(id===1)frostfire(c,a,b,t,false,reduced)
  else lightning(c,a,b,t,false,reduced)
  c.restore()
  if(hit)burst(c,to,id,impact,reduced)
 }
 c.restore()
}
