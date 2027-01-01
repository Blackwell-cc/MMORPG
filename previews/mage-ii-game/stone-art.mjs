import {interval,prison,finalRadius} from './stone-kit.mjs'
import {magePaths} from '@upclass/shared/data/mage-ii.ts'
const tau=Math.PI*2,cap=x=>Math.max(0,Math.min(1,x))
const violet='#a445ff',gold='#ffac32',ice='#85f6ff',white='#fff6ff'
const rune=new Path2D('M2 -12 L-6 -4 L2 -1 -5 10 7 0 -1 -4Z')
const stone=new Path2D('M-14 -15 L-4 -26 12 -22 17 -10 12 18 2 24 -14 17 -18 5Z')
const star=new Path2D('M0 -1 Q.1 -.08 .74 0 Q.1 .08 0 1 Q-.1 .08 -.74 0 Q-.1 -.08 0 -1')
const point=(x,y)=>({x,y})
const raised=(p,h=34)=>point(p.x,p.y-h)
function glow(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,white);g.addColorStop(.21,col);g.addColorStop(1,col+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function glint(c,x,y,r,col){
 c.save();c.translate(x,y);c.scale(r,r);c.fillStyle=col;c.fill(star);c.restore()
}
function rock(c,x,y,size,angle,lit){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(size,size)
 c.strokeStyle='#22132d';c.lineWidth=3;c.stroke(stone)
 const g=c.createLinearGradient(-18,-20,12,15)
 g.addColorStop(0,'#9f8195');g.addColorStop(.5,'#43344c');g.addColorStop(1,'#251831')
 c.fillStyle=g;c.fill(stone)
 c.fillStyle='#e9c8ac';c.fill(new Path2D('M-14 -15 L-4 -26 12 -22 7 -16 -4 -19Z'))
 c.fillStyle='#766079';c.fill(new Path2D('M7 -16 L12 -22 17 -10 12 18 5 12Z'))
 c.strokeStyle=lit?violet:gold;c.lineWidth=1.8;c.stroke(new Path2D('M-14 -10 L-5 -20 10 -16 12 -6 6 13 -1 18 -12 12Z'))
 c.fillStyle=lit?ice:'#ffdc67';c.fill(rune);c.restore()
}
// A repeatable stepped waveform, with lower amplitude and no flicker in reduced motion.
function arc(c,a,b,age,weight,calm,col=violet){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)
 if(len<2)return
 const n=Math.max(3,Math.ceil(len/23)),phase=calm?2:Math.floor(age/57)
 const path=new Path2D(),forks=new Path2D()
 path.moveTo(a.x,a.y)
 for(let i=1;i<=n;i++){
  const t=i/n,q=(Math.sin(phase*5+i*17)+.53*Math.cos(i*i*1.91+phase))*Math.min(20,len*.13)*(calm?.34:1)*Math.sin(Math.PI*t)
  const x=a.x+t*dx-q*dy/len,y=a.y+t*dy+q*dx/len
  path.lineTo(x,y)
  if(i%4===2&&i<n&&weight>=1){
   forks.moveTo(x,y);forks.lineTo(x+dx/n*.7-q*dy/len*1.6,y+dy/n*.7+q*dx/len*1.6)
   forks.lineTo(x+dx/n*1.7-q*dy/len*2,y+dy/n*1.7+q*dx/len*2)
  }
 }
 c.lineJoin='round';c.lineCap='round'
 for(const [w,color] of [[23,col+'39'],[11,col+'91'],[6,'#f0bfff'],[2.8,white]]){
  c.lineWidth=w*weight;c.strokeStyle=color;c.stroke(path)
  c.lineWidth=w*weight*.34;c.stroke(forks)
 }
}
function seal(c,r,phase,earth){
 const col=earth?gold:violet
 c.save();c.scale(1,.42);c.rotate(phase)
 for(const k of [1,.78]){
  c.beginPath();c.arc(0,0,r*k,0,tau)
  c.strokeStyle=col+'90';c.lineWidth=9;c.stroke();c.strokeStyle=white;c.lineWidth=2;c.stroke()
 }
 for(let i=0;i<8;i++){
  c.rotate(tau/8)
  c.beginPath();c.moveTo(0,-r);c.lineTo(.7*r,0);c.lineTo(0,r)
  c.strokeStyle=col;c.lineWidth=1.6;c.stroke()
  glint(c,0,-r*.89,12,earth?gold:ice)
 }
 c.restore()
}
function ring(c,p,t,r,earth,calm){
 if(t<0||t>=1)return
 c.save();c.translate(p.x,p.y);c.globalAlpha*=(1-t)**1.3
 const d=r*(1-(1-t)**3),col=earth?gold:violet
 c.save();c.scale(1,.56);glow(c,0,0,r,col)
 c.beginPath();c.arc(0,0,d,0,tau)
 c.strokeStyle=col+'aa';c.lineWidth=r*.1;c.stroke()
 c.strokeStyle=white;c.lineWidth=3;c.stroke();c.restore()
 const n=calm?8:18
 for(let i=0;i<n;i++){
  const a=i*tau/n,x=Math.cos(a)*d,y=Math.sin(a)*d*.55-r*.26*Math.sin(t*Math.PI)
  if(earth&&i%3===0)rock(c,x,y,r/410,a+3*t,i%2)
  else glint(c,x,y,r*.13,i%2?white:col)
 }
 c.restore()
}
export function ward(c,s,t,back,calm){
 if(back&&s.cast){
  const a=s.cast,u=cap((t-a.start)/magePaths.thunderstone.release)
  c.save();c.globalAlpha*=cap((880-t+a.start)/450)
  seal(c,62+40*u,calm?0:u*.8,a.i===1||a.i===3);c.restore()
 }
 if(s.armor.until<=t&&s.core.until<=t)return
 const lit=s.core.until>t,active=lit?s.core:s.armor
 c.save()
 if(active.hp){
  c.beginPath();c.ellipse(0,-60,83,78,0,back?Math.PI:0,back?tau:Math.PI)
  c.strokeStyle=lit?'#ffb34299':'#b675ffa6';c.lineWidth=6;c.stroke()
  c.strokeStyle=white;c.lineWidth=1.3;c.stroke()
 }
 for(let i=0;i<5;i++){
  const a=i*tau/5+t/(calm?1700:540),b=a+.8
  if((Math.sin(a)<0)!==back)continue
  const pos=a=>point(90*Math.cos(a),-55+32*Math.sin(a)+9*Math.cos(a))
  const q=pos(a)
  arc(c,q,pos(b),t,.38,calm,lit?gold:violet)
  rock(c,q.x,q.y,.53,.32*Math.cos(a),!lit)
 }
 c.restore()
}
function impact(c,p,age,calm,final){
 const u=cap(age/940),r=final?finalRadius:prison
 if(u>=1)return
 c.save();c.translate(p.x,p.y)
 c.globalAlpha*=cap((1-u)*2.6)
 for(let i=0;i<12;i++){
  const a=i*tau/12
  c.save();c.scale(1,.61);c.rotate(a)
  c.beginPath();c.moveTo(0,0);c.lineTo(r*.35,10);c.lineTo(r*.57,-7);c.lineTo(r*(.7+.4*cap(4*u)),7)
  c.strokeStyle='#351935';c.lineWidth=7;c.stroke();c.strokeStyle=gold;c.lineWidth=2;c.stroke();c.restore()
 }
 const f=cap(age/176),n=final?10:6
 for(let i=0;i<n;i++){
  const a=tau*i/n,d=r*(final?.32+f*.46:.98-.57*f)
  const x=Math.cos(a)*d,y=Math.sin(a)*d*.49
  c.save();c.translate(x,y);c.rotate(Math.cos(a)*(final?.55:-.5))
  c.scale(1,(final?2.6:1.74)*(.35+.65*f))
  rock(c,0,-14,final?1.48:1,i*.04,final&&i%2)
  c.restore()
 }
 c.restore()
 ring(c,p,(age-115)/625,r*1.15,true,calm)
}
function markers(c,s,t,monsters){
 for(const [token,v] of s.marks){
  const m=monsters.get(token.split('@')[0])
  if(!m)continue
  c.save();c.translate(m.wx+46,m.wy-62)
  const weak=v.weak>t
  if(weak){
   c.rotate(Math.PI/4);c.fillStyle='#472339';c.fillRect(-10,-10,20,20)
   c.strokeStyle=gold;c.lineWidth=2;c.strokeRect(-10,-10,20,20);c.rotate(-Math.PI/4)
   c.fillStyle='#ffea79';c.fill(rune);c.translate(0,-22)
  }
  if(v.count){
   if(v.count===3)glow(c,0,0,19,violet)
   for(let i=0;i<3;i++){
    c.save();c.translate((i-1)*10,0);c.rotate(Math.PI/4)
    c.fillStyle=i<v.count?(v.count===3?'#ffe36d':'#d990ff'):'#392447'
    c.fillRect(-4,-4,8,8);c.strokeStyle='#341436';c.lineWidth=1.5;c.strokeRect(-4,-4,8,8);c.restore()
   }
  }
  c.restore()
 }
}
export function paint(c,s,p,tip,t,monsters,calm){
 if(s.cast&&!s.cast.sent)glow(c,tip.x,tip.y,24,s.cast.i===1?gold:violet)
 for(const e of s.fx){
  const age=t-e.at,u=cap(age/480)
  c.save()
  if(e.kind==='armor'||e.kind==='core')ring(c,p,age/710,131,e.kind==='core',calm)
  if(e.kind==='punch'&&u<1){
   c.globalAlpha*=1-u*u
   const start=tip,end=raised(e.to)
   arc(c,start,end,age,1.9,calm)
   arc(c,start,raised(end,11),age+117,.84,calm,ice)
   glow(c,start.x,start.y,35,violet);glint(c,start.x,start.y,26,white)
   for(let j=1;j<=3;j++){
    const f=cap(u*2-j*.16)
    if(f===0||f===1)continue
    const x=start.x+(end.x-start.x)*f,y=start.y+(end.y-start.y)*f
    glint(c,x,y,23,ice)
   }
  }
  if(e.kind==='counter'||e.kind==='chain'){
   c.globalAlpha*=1-u*u
   const pts=e.points??[e.from,e.to]
   for(let i=1;i<pts.length;i++){
    const q=raised(pts[i]);arc(c,raised(pts[i-1]),q,age,1.1,calm,ice);glow(c,q.x,q.y,34,violet)
   }
  }
  if(e.kind==='path'){
   c.globalAlpha*=(1-cap(age/680))**1.4
   for(let i=0;i<3;i++)arc(c,raised(e.from,10+i*20),raised(e.to,12+i*15),age+97*i,.8,calm)
  }
  if(e.kind==='arrival')ring(c,e,age/540,148,false,calm)
  if(e.kind==='prison'||e.kind==='quake')impact(c,e,age,calm,e.kind==='quake')
  if(e.kind==='break'){
   ring(c,e,age/540,96,true,calm)
   c.textAlign='center';c.font='bold 18px Prompt,sans-serif';c.globalAlpha*=cap(2-age/450)
   c.lineWidth=4;c.strokeStyle='#331632';c.strokeText('เปิดจุดอ่อน',e.x,e.y-107-35*u)
   c.fillStyle='#ffe685';c.fillText('เปิดจุดอ่อน',e.x,e.y-107-35*u)
  }
  if(e.kind==='strike'&&age<interval*1.8){
   const a=e.beat*tau/5,q=point(e.x+Math.cos(a)*103,e.y+Math.sin(a)*58)
   if(e.beat===5){q.x=e.x;q.y=e.y}
   c.globalAlpha*=1-cap(age/(interval*1.8))**2
   const sky=point(q.x+98*Math.cos(a),q.y-505)
   arc(c,sky,q,age,e.beat===5?2.55:1.65,calm)
   for(const b of e.points)arc(c,raised(q,84),raised(b),age,.57,calm)
   glow(c,q.x,q.y,67,violet);glint(c,q.x,q.y,67,white)
   ring(c,q,age/380,127,false,calm)
  }
  c.restore()
 }
 c.save();c.translate(p.x,p.y);ward(c,s,t,false,calm);c.restore()
 markers(c,s,t,monsters)
}
