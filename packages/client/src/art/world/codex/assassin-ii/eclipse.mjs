const sun=new Image()
sun.src=new URL('./devour-sun.webp',import.meta.url).href
import {timings} from './motion.mjs'
const tau=Math.PI*2,clamp=n=>Math.max(0,Math.min(1,n)),smooth=v=>clamp(v)**2*(3-2*clamp(v))
const lime='#c1ff40',iris='#d276ff',ice='#fff5ff',ink='#210d32',gold='#ffbd53'
function ring(c,x,y,r,color,w,start=0,angle=tau){
 c.beginPath();c.arc(x,y,r,start,start+angle)
 c.lineWidth=w;c.strokeStyle=color;c.stroke()
}
function disc(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill()
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color+'ef');g.addColorStop(.44,color+'83');g.addColorStop(1,color+'00')
 disc(c,x,y,r,g)
}
const shapes=new Map()
function shape(c,d,fill,stroke,w=1){
 if(!shapes.has(d))shapes.set(d,new Path2D(d))
 const path=shapes.get(d)
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke(path)}
 c.fillStyle=fill;c.fill(path)
}
function star(c,x,y,r,color){
 c.save();c.translate(x,y);c.scale(r,r)
 shape(c,'M0 -1L.14 -.16L.76 0L.14 .15L0 1L-.14 .16L-.76 0L-.14 -.17Z',color)
 c.restore()
}
function eye(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s)
 shape(c,'M-23 -4 Q0 -23 23 -4 Q0 21 -23 -4Z',lime,ink,4)
 shape(c,'M0 -14Q8 -4 0 10Q-8 -4 0 -14',ink)
 star(c,-7,-6,4,ice)
 c.restore()
}
// Two opposed crescent jaws. A dark socket and an inset cutting edge keep
// the teeth legible even over white damage numbers.
function jaws(c,s,gap,color){
 c.save();c.scale(s,s);c.lineJoin='round'
 for(const side of [-1,1]){
   c.save();c.scale(side,side);c.translate(0,-gap)
   shape(c,'M-50 0Q-49 -59 4 -53Q36 -50 49 -8Q17 -40 -17 -23Q-39 -13 -40 11Z',ink,color,3)
   shape(c,'M-47 -6Q-39 -55 10 -48Q-25 -43 -47 -6','#853ab9')
   for(const [x,y,k] of [[-26,-23,.58],[-10,-30,1],[12,-29,.7],[30,-22,.48]]){
     c.save();c.translate(x,y);c.scale(k,k)
     shape(c,'M-8 0L10 -3Q9 17 -8 39Q-2 18 -8 0Z',color,ink,3)
     shape(c,'M-6 1L6 -1Q3 24 -8 39Q-2 18 -6 1',ice)
     c.restore()
   }
   shape(c,'M-38 -17Q-9 -51 40 -18Q10 -32 -38 -17',color)
   star(c,17,-35,9,ice)
   c.restore()
 }
 c.restore()
}
function chain(c,a,b,t){
 const x=b.x-a.x,y=b.y-a.y,len=Math.hypot(x,y)
 c.save();c.translate(a.x,a.y-27);c.rotate(Math.atan2(y,x))
 for(let j=0;j<len*clamp(t);j+=14){
   c.beginPath();c.ellipse(j,0,10,j%28?3:6,0,0,tau)
   c.lineWidth=6;c.strokeStyle=ink;c.stroke()
   c.lineWidth=2;c.strokeStyle=j%28?lime:iris;c.stroke()
 }
 star(c,len*clamp(t),0,14,lime)
 c.restore()
}
export function ritual(c,a,ms,mobs){
 const i=a.skill,[delay,end]=timings[i],u=ms/delay
 if(ms>end+150)return
 c.save();c.globalAlpha*=clamp(ms/85)*clamp((end+150-ms)/290)
 const aims=a.aims.map(q=>mobs?.get(q.id)??q)
 if(i===1){
   for(const m of aims){
     c.save();c.translate(m.x,m.y-7);c.scale(1,.4)
     const r=42*smooth(u*1.5)
     disc(c,0,0,r,'#230632bd')
     ring(c,0,0,r,iris,2,ms*.012,4.9)
     c.restore()
     if(u<1){
       c.save();c.translate(m.x,m.y-28)
       jaws(c,.46+.28*u,48*(1-smooth(u)),iris)
       c.restore()
     }
   }
 }else if(i===2){
   let from=a.start
   aims.forEach((m,j)=>{chain(c,from,m,(u*1.25-j*.086)*3);from=m})
 }else if(i===3){
   c.translate(a.start.x,a.start.y)
   for(let n=0;n<15;n++){
     const a=n*tau/15+u*3,h=112*((u+n*.37)%1)
     star(c,Math.cos(a)*(64-h*.26),-h,5+h*.06,n%2?lime:ice)
   }
   for(let k=0;k<3;k++){
     c.save();c.translate(0,-(ms*.2+k*33)%104);c.scale(1,.38)
     ring(c,0,0,52,lime,3,ms*.01+k*2,4);c.restore()
   }
 }else if(i===7){
   const t=smooth(u),snap=smooth((u-.77)/.23)
   const r=94+50*t
   c.translate(a.focus.x,a.focus.y-55)
   glow(c,0,0,155,'#9929ff')
   for(let j=0;j<3;j++)ring(c,0,0,r-10+j*6,j===1?iris:gold,2.5,u*4+j*2,2.5)
   // Keep the sun centre on the target. Independent shadow, corona and fragments
   // carry the motion. The painted viper is revealed intact.
   const side=Math.cos(a.angle)<0?-1:1
   c.save();c.scale(side,1)
   c.globalAlpha*=smooth(u*3)*(1-smooth((ms-delay-90)/300))
   if(sun.naturalWidth)c.drawImage(sun,-201,-168,315,315)
   else {disc(c,0,0,57,gold);jaws(c,2,29*(1-snap),iris)}
   c.restore()
   for(let j=0;j<14;j++){
     const angle=j*tau/14+1.8*u,dist=170-100*t+18*Math.sin(j)
     star(c,dist*Math.cos(angle),dist*Math.sin(angle),j%3===0?10:5,j%2?gold:lime)
   }
   if(u>=1){
     const k=clamp((ms-delay)/440)
     glow(c,0,0,121*(1-k)+1,'#fff8b0')
     ring(c,0,0,50+k*174,ice,6*(1-k)+.1)
     for(let j=0;j<23;j++){
       c.save();c.rotate(j*tau/23+k*.4);c.translate(30+k*(110+30*(j%3)),0)
       shape(c,'M-17 0 L5 -4 L19 0 L1 4Z',j%2?gold:iris,ink,1)
       c.restore()
     }
   }

 }
 c.restore()
}
export function impact(c,h,ms,calm,charged){
 const t=clamp(ms/640)
 if(t>=1)return
 const color=h.i===7?gold:h.i===1?iris:lime,n=h.spent
 c.save();c.translate(h.x,h.y-31)
 c.globalAlpha*=1-smooth((t-.4)/.6)
 if(!calm){
   glow(c,0,0,charged?23+4*n:48+14*n,color)
   if(charged||h.i===7){
     star(c,0,0,27*(1-t),ice)
   }else if(h.i===1){
     const crush=smooth(t*5)
     c.save();c.rotate(.16+(.15-t)*.6)
     jaws(c,.61+.16*n+.16*crush,10*(1-crush),color)
     if(n>0)eye(c,0,0,(1-crush)*1.12+.06)
     c.restore()
     if(n>0)ring(c,0,0,(43+13*n)*Math.sqrt(t),color,3*(1-t)+.2)
   }else eye(c,0,0,1.1)
   c.save()
   for(let j=0;j<(charged||h.i===7?4:6+4*n);j++){
     c.rotate(tau/(6+4*n))
     const r=(34+13*n+5*(j%4))*Math.sqrt(t)
     c.save();c.translate(r,0);c.scale(.45+.2*n,.7)
     shape(c,'M-12 0L3 -4L20 1L0 4Z',j%3?color:ice,ink,1);c.restore()
   }
   c.restore()
 }
 c.restore()
}
export function spark(c,m,left,calm){
 c.save();c.translate(m.x,m.y-11);c.scale(1,.44)
 for(let j=0;j<10;j++){
   c.rotate(tau/10+(calm?0:left*.00004))
   c.beginPath();c.ellipse(30,0,5,12,0,0,tau)
   c.strokeStyle=j%2?lime:iris;c.lineWidth=3;c.stroke()
 }
 c.restore()
}
export function coat(c,...tips){
 for(const p of tips){
   glow(c,p.x,p.y,63,'#8cff00');star(c,p.x,p.y,31,ice)
 }
}
export function spread(c,s,ms,calm){
 const u=clamp(ms/500)
 if(ms>800)return
 c.save();c.globalAlpha*=clamp((800-ms)/260)
 for(const target of s.to){
   for(let j=0;j<(calm?1:9);j++){
     const k=calm?1:clamp(u-j*.019)
     const x=s.origin.x+(target.x-s.origin.x)*k,y=s.origin.y+(target.y-s.origin.y)*k-25-72*Math.sin(k*Math.PI)
     if(!j){glow(c,x,y,24,'#7dff08');star(c,x,y,13,ice)}
     else disc(c,x,y,5-j*.5,lime)
   }
 }
 c.restore()
}
export function ward(c,p,t,buffed,shield,effects,calm){
 c.save();c.translate(p.x,p.y-47)
 if(buffed&&!calm)for(let j=0;j<3;j++){
   const a=j*tau/3+t*.005
   star(c,58*Math.cos(a),24*Math.sin(a),11,lime)
   for(let i=1;i<9;i++)disc(c,58*Math.cos(a-i*.09),24*Math.sin(a-i*.09),4-i*.43,i%2?lime:iris)
 }
 if(shield){
   ring(c,0,0,60,iris,2)
   for(let j=0;j<16;j++){
     c.save();c.rotate(j*tau/16+(calm?0:t*.001))
     shape(c,'M-10 -56L0 -65L10 -56L0 -45Z','#58287baa',j%2?iris:lime,1.8)
     c.restore()
   }
 }
 let row=0
 for(const e of effects){
   const a=clamp((t-e.time)/1100)
   const label=(text,color)=>{
     c.save();c.globalAlpha*=clamp((1-a)*3);c.font='bold 17px sans-serif'
     c.lineWidth=4;c.strokeStyle=ink;c.textAlign='center';c.fillStyle=color
     const y=73+(calm?0:14*a)+row++*23
     c.strokeText(text,0,y);c.fillText(text,0,y);c.restore()
   }
   if(e.spread)label('เชื้อมรณะ  +'+e.spread.to.length,lime)
   if(e.bonus?.cut)label('+'+e.bonus.mp+' MP   −'+e.bonus.cut/1000+' วิ','#86eaff')
   if(e.bonus?.guard)label('ลอกคราบ  +'+e.bonus.guard,iris)
   if(e.coat)label('โลหิตอสรพิษ',lime)
 }
 c.restore()
}

// The moon closes once over a tight pack. Individual hits remain at the
// server's coordinates. Offset only the small counters, never the damage.
export function eclipse(c,hits,ms,calm){
 const total=hits.reduce((s,h)=>s+h.spent,0)
 if(!total||ms<0||ms>730)return
 const t=clamp(ms/730),snap=smooth(ms/145)
 const x=hits.reduce((s,h)=>s+h.x,0)/hits.length
 const y=hits.reduce((s,h)=>s+h.y,0)/hits.length
 c.save();c.translate(x,y-38)
 c.globalAlpha*=1-smooth((t-.46)/.54)
 const r=56+Math.min(56,total*6)


 if(!calm){
 glow(c,0,0,r*1.52,'#942cff')
 c.save();c.rotate(-.45+t*.67)
 disc(c,0,0,r*.76,'#200738cc')
 const g=c.createLinearGradient(-r,0,r,0)
 g.addColorStop(0,'#ffecff');g.addColorStop(.4,'#a672ff');g.addColorStop(1,'#fe7edb')
 for(const k of [-1,1]){
   c.save();c.scale(k,k)
   ring(c,0,0,r*(.72+.35*t),g,7*(1-t)+1,.7+t,2.45)
   ring(c,0,0,r*(.81+.38*t),ice,1.8,.2+t,2.2)
   star(c,Math.cos(.7+t)*r,Math.sin(.7+t)*r,15,ice)
   c.restore()
 }
 c.restore()
 c.save();c.rotate(-.2);jaws(c,r/59,28*(1-snap),iris);c.restore()
 if(snap<1)eye(c,0,0,1.4*(1-snap))
 const wave=smooth((ms-63)/455)
 for(let j=0;j<18;j++){
   c.save();c.rotate(j*tau/18+t*.42);c.translate((r*.25+wave*r*(.77+j%3*.25)),0)
   c.scale(.36+wave*.77,j%2?.82:1.14)
   shape(c,'M-19 0L6 -5L21 -1L4 6Z',j%3?iris:lime,ink,1)
   shape(c,'M-14 0L6 -4L19 -1Z',ice)
   c.restore()
 }
 c.save();c.rotate(-.56)
 const length=r*(.9+.85*wave)
 c.scale(length/120,1-smooth((ms-210)/360))
 glow(c,0,0,61,'#ffe2ff')
 shape(c,'M-120 0L-19 -5L0 -18L15 -4L120 0L22 4L0 18L-15 6Z',ice,iris,3)
 c.restore()
 }
 c.save();c.translate(0,calm?42:r*.50)
 c.fillStyle='#190e30';c.strokeStyle=iris;c.lineWidth=2
 c.beginPath();c.roundRect(-46,-13,92,26,10);c.fill();c.stroke()
 c.font='bold 16px sans-serif';c.textAlign='center';c.fillStyle=ice
 c.fillText('ใช้ '+total+' รอย',0,6)
 c.restore()
 c.restore()
}
