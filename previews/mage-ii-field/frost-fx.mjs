import {fang} from './frostfire.mjs'

const tau=Math.PI*2,clamp=x=>Math.min(1,Math.max(0,x))
const star=new Path2D('M0 -1 Q.06 -.07 .78 0 Q.06 .07 0 1 Q-.06 .07 -.78 0 Q-.06 -.07 0 -1')
const branch=new Path2D('M0 0V-1M-.29 -.86L0 -.59 .29 -.86')
function shine(c,x,y,r,t,col='#fff'){
 c.save();c.translate(x,y);c.rotate(t);c.scale(r,r)
 c.fillStyle=col;c.fill(star);c.restore()
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,'#41acff00')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
export function flake(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r,r);c.lineCap='round'
 for(const [color,w] of [['#0d4a85',.36],['#caffff',.18]]){
  c.strokeStyle=color;c.lineWidth=w
  for(let j=0;j<6;j++){c.rotate(tau/6);c.stroke(branch)}
 }
 c.restore()
}
export function iceSeal(c,s,calm){
 const ms=s.time-s.cast.start,p=clamp(ms/380)
 c.save();c.translate(s.hero.x,s.hero.y)
 c.globalAlpha=clamp(ms/85)*clamp((820-ms)/390)
 const r=.65+.35*Math.sin(p*Math.PI/2)
 c.scale(r,.46*r);glow(c,0,0,158,'#23e2ffdf')
 c.rotate(calm?0:-ms*.0018)
 for(const [radius,color,w] of [[110,'#34dfff',4],[104,'#edffff',2],[83,'#acfbff',2]]){
  c.beginPath();c.arc(0,0,radius,0,tau);c.strokeStyle=color;c.lineWidth=w;c.stroke()
 }
 for(let i=0;i<6;i++){
  c.rotate(tau/6);flake(c,0,-96,12)
  c.beginPath();c.moveTo(0,-83);c.lineTo(72,42);c.lineTo(-72,42);c.closePath();c.stroke()
 }
 c.restore()
}
// Local coordinates, tip at (0,-100). Split light and shadow planes share a ridge.
const facets=[
 ['M-15 1L-20 -51L0 -100L16 -62L13 0Z',null],
 ['M-15 1L-20 -51L-6 -66L0 0Z','#1069dfba'],
 ['M-20 -51L0 -100L-6 -66Z','#d9ffff'],
 ['M0 -100L16 -62L-6 -66Z','#76e9ff'],
 ['M16 -62L13 0L1 -15Z','#1657dcaa'],
 ['M-12 -35L13 -59L1 -35L-3 -6Z','#aaffff8a'],
 ['M-9 -3L-6 -66L0 -100L-3 -65Z','#ffffff'],
 ['M-20 -51L-6 -66L16 -62L-6 -63Z','#fff'],
 ['M-15 0L-20 -51L-14 -30Z','#7dffff']
].map(([d,color])=>[new Path2D(d),color])
function crystal(c,x,y,h,a,p){
 c.save();c.translate(x,y);c.rotate(a)
 const size=h/100
 c.scale(size,size*(1-Math.pow(1-clamp(p*3.7),3)))
 const g=c.createLinearGradient(0,0,0,-98)
 g.addColorStop(0,'#142d95');g.addColorStop(.48,'#30bfff');g.addColorStop(1,'#fbffff')
 c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#0a5697';c.stroke(facets[0][0])
 for(const [path,color] of facets){c.fillStyle=color||g;c.fill(path)}
 c.lineWidth=1.6;c.strokeStyle='#c3ffff';c.stroke(facets[0][0])
 shine(c,-5,-66,13*(1-p),.18)
 c.restore()
}
function floor(c,z,p){
 c.save();c.translate(z.x,z.y);c.scale(1,.49)
 glow(c,0,0,fang.radius*1.3,'#0048c9da')
 c.lineJoin='round'
 for(let i=0;i<15;i++){
  c.rotate(tau/15)
  const r=(.7+.32*Math.sin(i*43+z.beat))*(.64+.36*clamp(p*3))*fang.radius
  const crack=new Path2D()
  crack.moveTo(0,0);crack.lineTo(r*.48,5);crack.lineTo(r*.57,-8);crack.lineTo(r,0)
  c.lineWidth=5;c.strokeStyle='#09599daa';c.stroke(crack)
  c.lineWidth=2;c.strokeStyle='#95ffff';c.stroke(crack)
 }
 c.restore()
}
function shards(c,x,y,p,count,hot=false){
 for(let i=0;i<count;i++){
  const a=i*2.4,r=(40+((i*37)%82))*(.2+p),dx=Math.cos(a)*r
  const dy=Math.sin(a)*r*.58-65*Math.sin(p*3)
  const color=hot&&i%2?'#ffb825':i%3?'#abfcff':'#fff'
  if(i%4===0)shine(c,x+dx,y+dy,14*(1-p),a,color)
  else{
   c.save();c.translate(x+dx,y+dy);c.rotate(a+p*5)
   c.fillStyle=color;c.beginPath();c.moveTo(0,-9);c.lineTo(3,0);c.lineTo(-1,5);c.lineTo(-3,0);c.fill();c.restore()
  }
 }
}
function erupt(c,z,time,calm){
 const p=clamp((time-z.at-(z.beat-1)*fang.interval)/fang.interval)
 if(p>=1)return
 c.save();c.globalAlpha=clamp((1-p)*2.6)
 floor(c,z,p)
 const dir=z.beat===1?-1:z.beat===2?1:0
 const h=dir?114:158
 const cluster=[[-73,-11,h*.57,-.53],[73,-12,h*.59,.53],[dir*27,4,h,dir*.21],[-31,19,h*.53,-.36],[34,22,h*.45,.36]]
 const spires=cluster.map(([x,y,h,a])=>({x:z.x+x,y:z.y+y,h,a}))
 for(const t of z.spikes)if(t.beat===z.beat&&Math.hypot(t.x-z.x,t.y-z.y)>50){
  spires.push({x:t.x,y:t.y,h:h*.64,a:(t.x-z.x)*.002})
 }
 for(const v of spires.sort((a,b)=>a.y-b.y)){
  crystal(c,v.x,v.y,v.h,v.a,p)
  glow(c,v.x,v.y-6,38,'#8ffaffc9')
 }
 shards(c,z.x,z.y,p,calm?9:30)
 c.restore()
}
function reaction(c,b,t,calm){
 const p=clamp((t-b.at)/600),f=1-(1-p)**4
 c.save();c.translate(b.x,b.y-23)
 c.globalAlpha=clamp((1-p)*1.7)
 glow(c,0,0,115,'#ff9228a8')
 shine(c,0,0,95*(1-p)**3,.3,'#fffcda')
 c.save();c.rotate(-.32);c.scale(1,.61)
 // Two opposite hot and cold crescents tear apart from the contact point.
 for(const [outer,inner] of [['#ff5422','#ffd25c'],['#1684f7','#6affff']]){
  c.save();c.rotate(f*2.6)
  const r=30+f*96
  for(const [width,color] of [[24,outer],[15,inner],[6,'#fffceb']]){
   c.fillStyle=color;c.beginPath()
   for(const side of [1,-1])for(let k=0;k<=32;k++){
    const u=side>0?k/32:1-k/32,a=-1.72+u*3.04
    const radius=r+side*width*.5*Math.sin(Math.PI*u)*u*1.8
    c.lineTo(radius*Math.cos(a),radius*Math.sin(a))
   }
   c.closePath();c.fill()
  }
  shine(c,r,0,27,0,inner);shine(c,r,0,18,0)
  c.restore();c.rotate(Math.PI)
 }
 c.restore();shards(c,0,0,p,calm?9:30,true);c.restore()
}
export function frostFX(c,s,tip,calm){
 const {zone,flashes,comboAt}=s.wing.ice
 if(s.cast?.ice&&!s.cast.sent){
  const p=clamp((s.time-s.cast.start)/380)
  glow(c,tip.x,tip.y,70*p,'#6cffff');flake(c,tip.x,tip.y,26*p)
 }
 if(zone)erupt(c,zone,s.time,calm)
 const shown=[]
 for(const b of flashes){
  if(shown.some(a=>Math.hypot(a.x-b.x,a.y-b.y)<145))continue
  shown.push(b);reaction(c,b,s.time,calm)
 }
 const age=s.time-comboAt
 if(age>=0&&age<1120){
  c.save();c.translate(s.hero.x,s.hero.y-151-14*clamp(age/300))
  c.globalAlpha=clamp((1120-age)/280)
  c.font='bold 22px Prompt';c.lineWidth=5;c.strokeStyle='#172544';c.textAlign='center';c.lineJoin='round'
  const label='ปฏิกิริยาเหมันต์'
  c.strokeText(label,0,0)
  const g=c.createLinearGradient(-64,0,64,0);g.addColorStop(0,'#ffbb54');g.addColorStop(.5,'#fffde0');g.addColorStop(1,'#67faff')
  c.fillStyle=g;c.fillText(label,0,0)
  shine(c,-92,-8,12,0,'#ffbe56');shine(c,92,-8,12,0,'#83faff')
  c.restore()
 }
}
