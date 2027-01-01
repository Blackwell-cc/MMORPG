import {interval,prison,finalRadius} from './stone-kit.mjs'
import {magePaths} from '@upclass/shared/data/mage-ii.ts'
import {sprite} from './stone-sprites.mjs'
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
  if(earth&&i%3===0)sprite(c,'boulder',x,y,r*.105,r*.10,i%2,a+3*t)
  else glint(c,x,y,r*.13,i%2?white:col)
 }
 c.restore()
}
// Paint in world units beneath the hero. Keep both portals anchored to server coordinates.
function portal(c,p,age,arrival,calm){
 const u=cap(age/(arrival?850:680))
 if(age<0||u>=1)return
 const k=calm?1:arrival?1-.5*(1-cap(u*5))**3:1-.65*u*u
 const r=(arrival?128:98)*k,dir=arrival?1:-1
 c.save();c.translate(p.x,p.y);c.globalAlpha*=cap((1-u)*1.65)
 c.save();c.scale(1,.43);c.rotate(calm?0:dir*u*1.6)
 const g=c.createRadialGradient(0,0,0,0,0,r*1.2)
 g.addColorStop(0,'#f4f5ffaf');g.addColorStop(.45,'#6611b8b0')
 g.addColorStop(.78,'#933df3a0');g.addColorStop(1,'#36169100')
 c.fillStyle=g;c.fillRect(-r*1.2,-r*1.2,r*2.4,r*2.4)
 for(let i=0;i<6;i++){
  c.rotate(tau/6)
  c.beginPath();c.arc(0,0,r,.06,.97)
  c.strokeStyle=violet;c.lineWidth=10;c.stroke();c.strokeStyle=white;c.lineWidth=2.6;c.stroke()
  c.beginPath();c.moveTo(.42*r,0);c.lineTo(.73*r,-.14*r);c.lineTo(r,0);c.lineTo(.73*r,.14*r);c.closePath()
  c.fillStyle='#270c60';c.fill();c.strokeStyle=ice;c.stroke()
  glint(c,r*.76,0,13,white)
 }
 c.restore()
 // Vertical ribbons converge on departure and lift off the landing seal.
 if(!calm){
  const h=(arrival?186:137)*(1-u),w=r*.55
  const beam=c.createLinearGradient(0,0,0,-h)
  beam.addColorStop(0,'#efeaffda');beam.addColorStop(.33,'#b374ffb5');beam.addColorStop(1,'#7539ff00')
  c.fillStyle=beam
  for(let i=-4;i<=4;i++){
   const x=i*w/4,y=-h*(.65+.35*Math.cos(i*4))
   c.beginPath();c.moveTo(x-7,0);c.lineTo(x*(arrival?1.5:.55),y);c.lineTo(x+7,0);c.fill()
   const y2=y*(arrival?u*2:1-u)
   glint(c,x*1.45,y2,11,ice)
  }
  for(const side of [-1,1])arc(c,point(side*w,0),point(side*w*.8,-h),age+side*110,.64,calm,ice)
 }
 c.restore()
}
// Five rune sockets light up in strike order, with the outer ring fading on the quake.
function judgmentSeal(c,age,calm){
 const elapsed=age-magePaths.thunderstone.release
 const u=cap(age/390),fade=cap((5*interval+370-elapsed)/440)
 if(!fade||age<0)return
 const r=calm?235:106+129*(1-(1-u)**3)
 c.save();c.globalAlpha*=fade*cap(age/110);c.scale(1,.52)
 const g=c.createRadialGradient(0,0,0,0,0,r*1.13)
 g.addColorStop(0,'#51158230');g.addColorStop(.55,'#36115e82')
 g.addColorStop(.82,'#8a40f591');g.addColorStop(1,'#ac45ff00')
 c.fillStyle=g;c.fillRect(-r*1.14,-r*1.14,r*2.28,r*2.28)
 c.rotate(calm?0:age*.00048)
 for(const scale of [.58,.73,.95,1]){
  c.beginPath();c.arc(0,0,r*scale,0,tau)
  c.strokeStyle='#9e48ffbb';c.lineWidth=9;c.stroke()
  c.strokeStyle=scale===.95?'#ffce75':white;c.lineWidth=scale===1?3:1.6;c.stroke()
 }
 const pentacle=new Path2D()
 for(let i=0;i<=5;i++){
  const a=i*tau*2/5
  pentacle.lineTo(.72*r*Math.cos(a),.72*r*Math.sin(a))
 }
 c.lineWidth=2;c.strokeStyle='#dbbcff';c.stroke(pentacle)
 for(let i=0;i<5;i++){
  c.save();c.rotate(i*tau/5)
  const lit=elapsed>=i*interval
  c.beginPath();c.arc(0,0,r*.84,.17,tau/5-.17)
  c.strokeStyle=lit?gold:ice;c.lineWidth=2.5;c.stroke()
  for(let j=1;j<10;j++){
   c.save();c.rotate(j*tau/50)
   if(j%2===0)glint(c,.84*r,0,9,lit?gold:ice)
   else {c.fillStyle=white;c.fillRect(.81*r,-1,12,2)}
   c.restore()
  }
  c.translate(.84*r,0);c.rotate(Math.PI/2)
  c.beginPath();c.moveTo(0,-36);c.lineTo(26,0);c.lineTo(0,36);c.lineTo(-26,0);c.closePath()
  c.fillStyle=lit?'#683261':'#331268';c.fill();c.strokeStyle=lit?gold:ice;c.stroke()
  c.scale(1.6,2);c.fillStyle=lit?'#ffe296':white;c.fill(rune)
  c.restore()
 }
 c.restore()
}
export function ground(c,s,t,calm){
 for(const e of s.fx){
  if(e.kind==='path')portal(c,e.from,t-e.at,false,calm)
  if(e.kind==='arrival')portal(c,e,t-e.at,true,calm)
 }
}
export function ward(c,s,t,back,calm){
 // The back pass already follows the rendered feet. Only the storm stays at the target.
 const spell=s.cast?.i===4?s.cast:s.sky
 if(back&&spell)judgmentSeal(c,t-spell.start,calm)
 if(back&&s.cast&&s.cast.i!==4){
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
 const f=cap(age/200),n=final?10:6
 for(let i=0;i<n;i++){
  const a=tau*i/n,d=r*(final?.32+f*.46:.98-.57*f)
  const x=Math.cos(a)*d,y=Math.sin(a)*d*.49
  const size=.84+.2*Math.sin(i*11)
  sprite(c,'pillar',x,y,(final?85:59)*size,(final?166:91)*size*f,x>0,Math.cos(a)*(final?.48:-.31))
  sprite(c,'rubble',x,y+9,(final?99:68)*size,(final?45:27)*size*f,x<0)
  if(final){
   const rise=Math.sin(u*Math.PI)
   sprite(c,'boulder',x*1.1,y-135*rise*size,36*size,35*size,x<0,a+u*3)
  }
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
function punchMeter(c,p,age){
 const u=cap(age/magePaths.thunderstone.release)
 c.save();c.translate(p.x,p.y+23)
 c.fillStyle='#161125';c.strokeStyle='#f6d899';c.lineWidth=1.5
 c.beginPath();c.roundRect(-58,-6,116,12,6);c.fill();c.stroke()
 const bar=c.createLinearGradient(-55,0,55,0)
 bar.addColorStop(0,'#904cff');bar.addColorStop(.67,'#d89aff');bar.addColorStop(1,ice)
 c.fillStyle=bar;c.beginPath();c.roundRect(-55,-3.5,110*u,7,3);c.fill()
 glint(c,-55+110*u,0,9,white)
 c.restore()
}
function thunderhead(c,s,t,calm){
 const z=s.sky
 if(!z&&!(s.cast?.i===4&&!s.cast.sent))return
 const origin=z??s.cast.aim
 const age=z?t-z.at:t-s.cast.start-magePaths.thunderstone.release
 const grow=cap((age+470)/410),fade=1-cap((age-1120)/550)
 const centre=raised(origin,220)
 c.save();c.translate(centre.x,centre.y)
 c.globalAlpha*=grow*fade
 const w=210+145*grow
 const drift=calm?0:Math.sin(age/430)*9
 sprite(c,'cloud',drift,-5,w,123)
 if(!calm&&age<1150){
  const flash=age<0?.25:.25+.65*(1-(age%interval)/interval)
  c.globalAlpha*=flash
  c.globalCompositeOperation='lighter'
  glow(c,drift,-30,57,violet)
  arc(c,point(-96,-34),point(94,-26),age,.56,false)
 }
 c.restore()
 return centre
}
export function paint(c,s,p,tip,t,monsters,calm){
 const cloud=thunderhead(c,s,t,calm)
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
  if(e.kind==='path'&&age<680){
   const progress=cap(age/680)
   c.globalAlpha*=(1-progress)**1.2
   const from=point(e.from.x+(e.to.x-e.from.x)*progress**2,e.from.y+(e.to.y-e.from.y)*progress**2)
   for(let i=0;i<3;i++)arc(c,raised(from,10+i*24),raised(e.to,12+i*17),age+97*i,i===1?1.6:.72,calm,i===1?violet:ice)
   glow(c,e.from.x,e.from.y-36,48,violet)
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
   const sky=point((cloud?.x??e.x)+72*Math.cos(a),(cloud?.y??e.y-220)-28)
   arc(c,sky,q,age,e.beat===5?2.55:1.65,calm)
   for(const b of e.points)arc(c,raised(q,84),raised(b),age,.57,calm)
   glow(c,q.x,q.y,67,violet);glint(c,q.x,q.y,67,white)
   ring(c,q,age/380,127,false,calm)
  }
  c.restore()
 }
 c.save();c.translate(p.x,p.y);ward(c,s,t,false,calm);c.restore()
 markers(c,s,t,monsters)
 if(s.cast?.i===0&&!s.cast.sent)punchMeter(c,p,t-s.cast.start)
}
