import {glyph,halo} from './execution-fx.mjs'

const tau=2*Math.PI,clip=v=>Math.min(1,Math.max(0,v))
const star='M0 -11L2 -2L8 0L2 2L0 11L-2 2L-8 0L-2 -2Z'
const shard='M0 -9L4 0L0 9L-4 0Z'
const rune='M-9 5Q-6 -5 0 -6Q6 -5 9 5L0 0ZM0 -10V-6'
const flame='M-3 14C-13 11 -21 14 -24 2Q-19 5 -16 1Q-25 -3 -21 -15Q-18 -9 -12 -10Q-13 -15 -11 -20Q-9 -14 -2 -15C15 -17 21 -1 12 8C10 10 9 11 9 14L6 12L3 16L0 13Z'
const eyes='M-7 -3L1 1C-1 8 -8 5 -7 -3ZM12 -4L6 1C6 7 13 5 12 -4ZM3 6L1 9H5Z'
const origins=new WeakMap()
function ring(c,r,ink,w=1,a=0,b=tau){
 c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=ink;c.lineWidth=w;c.stroke()
}
export function seekerGround(c,calm,t,hero,e){
 const age=t-e.at
 if(age>=870)return
 c.save();c.translate(hero.x,hero.y)
 const radius=calm?1:.46+.54*(1-(1-clip(age/200))**3)
 c.scale(radius,radius*.49)
 c.globalAlpha=clip(age/85)*clip((870-age)/420)
 halo(c,118,'#170e5aba','#2664ead4')
 ring(c,82,'#0a2866',6);ring(c,82,'#57fbff',3);ring(c,75,'#efffff',1.5)
 ring(c,54,'#90adff',1.6)
 c.rotate(calm?0:age*.0013)
 for(let i=0;i<12;i++){
  c.rotate(tau/12)
  ring(c,91,'#68dfff',2,.07,.46)
  c.save();c.translate(0,-65);glyph(c,rune,null,'#b5ffff',2.3)
  if(i%2===0){c.translate(0,-20);glyph(c,shard,'#317de3','#c3ffff',2)}
  c.restore()
 }
 c.restore()
}

function spirit(c,x,y,a,f,calm){
 c.save();c.translate(x,y);c.scale(f,f)
 halo(c,43,'#d2ffff','#13dbff99')
 const left=Math.cos(a)<0
 if(left)c.scale(-1,1)
 c.rotate(Math.atan2(Math.sin(a),Math.abs(Math.cos(a)))*.52)
 const g=c.createLinearGradient(-15,-14,2,13)
 g.addColorStop(0,'#40ccff');g.addColorStop(.53,'#c3ffff');g.addColorStop(1,'#f9ffff')
 glyph(c,flame,'#078cbe','#273486',4.5)
 glyph(c,flame,g,'#64fbff',2.2)
 glyph(c,eyes,'#13265f')
 if(!calm)glyph(c,'M-15 -4Q-7 -15 7 -10Q-4 -10 -15 -4Z','#fff')
 c.restore()
}

// Each spirit inherits the real hand position once, then follows the
// animated monster instead of dragging the whole trail with the caster.
function flight(c,origin,target,side,u,calm){
 const dx=target.x-origin.x,dy=target.y-origin.y
 const length=Math.hypot(dx,dy)||1
 // Lead the turn sideways before climbing, clear of the caster's nameplate.
 const up=Math.min(1,Math.max(0,-dy/100))
 const wing=Math.sign(dx)||1
 const spread=(calm?17:46)*side
 function point(v){
  const bow=4*v*(1-v),lift=calm?12:24
  const curl=calm?0:Math.sin(v*tau)*bow*(9+up*18)
  const lead=calm?0:wing*(19+up*51)
  return {x:origin.x+dx*v+(lead-dy/length*spread*.5)*bow,
   y:origin.y+dy*v+(Math.abs(dx)/length*spread-lift+up*31)*bow+curl}
 }
 const head=point(u),behind=point(u-.02)
 const span=calm ? .14 : .6
 const start=clip(u-span)
 c.save();c.lineCap=c.lineJoin='round'
 const spine=[]
 for(let j=0;j<=18;j++){
  const v=start+(u-start)*j/18,p=point(v),next=point(v+.002)
  const angle=Math.atan2(next.y-p.y,next.x-p.x),r=.5*(.07+.93*j/18)
  spine.push({x:p.x,y:p.y,nx:-Math.sin(angle)*r,ny:Math.cos(angle)*r})
 }
 for(const [w,color] of [[32,'#4237d875'],[19,'#2765f4bf'],[11,'#14eaff'],[4,'#e3ffff']]){
  c.beginPath()
  for(const p of spine)c.lineTo(p.x+p.nx*w,p.y+p.ny*w)
  for(let j=spine.length-1;j>=0;j--){
   const p=spine[j]
   c.lineTo(p.x-p.nx*w,p.y-p.ny*w)
  }
  c.fillStyle=color;c.fill()
 }
 if(!calm)for(let i=1;i<=7;i++){
  if(u<i*.066)break
  const p=point(u-i*.066)
  c.save();c.translate(p.x+9*Math.cos(i*4),p.y+10*Math.sin(i*4));c.scale(.4,.4)
  glyph(c,star,i%2?'#baffff':'#7eb3ff');c.restore()
 }
 spirit(c,head.x,head.y,Math.atan2(head.y-behind.y,head.x-behind.x),.51+.54*clip(u*4),calm)
 c.restore()
}

function impact(c,x,y,age,calm){
 const u=clip(age/440)
 if(u>=1)return
 c.save();c.translate(x,y);c.globalAlpha=(1-u)**.7
 halo(c,60,'#ffffff','#06dfffba')
 if(!calm){
  ring(c,15+31*u,'#aeffff',2*(1-u))
  for(let i=0;i<9;i++){
   c.rotate(tau/9)
   c.save();c.translate(0,14+(i%2?52:31)*u)
   glyph(c,shard,'#66edff','#eaffff');c.restore()
  }
 }
 c.scale(2*(1-u),3*(1-u));glyph(c,star,'white','#a4ffff');c.restore()
}

export function seekerFront(c,unit,calm,t,hero,e,monsters){
 const lamp=hero.lampPoint??{x:hero.x-22*e.face,y:hero.y-19}
 let cache=origins.get(hero)
 if(cache?.at!==e.at){
  // Keep upper/lower paths consistent even if the room picked the lower
  // neighbour first. Equal-height targets fan out in separate lanes too.
  const order=[1,0,2].sort((a,b)=>e.shots[a].y-e.shots[b].y)
  cache={at:e.at,points:[],lanes:e.shots.map((_,i)=>order.indexOf(i)-1)}
  origins.set(hero,cache)
 }
 const age=t-e.at
 if(age<610){
  c.save();c.translate(lamp.x,lamp.y);c.globalAlpha=clip((610-age)/240)
  halo(c,39,'#ffffff','#39f4ffbb')
  ring(c,13+3*Math.sin(age/95),'#b0ffff',1.5)
  c.rotate(calm?0:age*.006);glyph(c,star,'#fff');c.restore()
 }
 for(const [i,s] of e.shots.entries()){
  if(t<s.start||s.miss)continue
  const origin=cache.points[i]??={x:lamp.x,y:lamp.y}
  const m=s.end==null?monsters.get(s.id):null
  const target={x:m?.x??s.x/unit,y:(m?.y??s.y/unit)-29}
  if(s.end==null)flight(c,origin,target,cache.lanes[i],clip((t-s.start)/(s.due-s.start)),calm)
  else if(s.hit)impact(c,target.x,target.y,t-s.end,calm)
 }
}
