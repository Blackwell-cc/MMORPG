import {biteAt,life} from './motion.mjs'
const tau=Math.PI*2, clamp=t=>Math.min(1,Math.max(0,t)), ease=t=>t*t*(3-2*t)
const ink='#210e36',acid='#adff36',mint='#efffd9',violet='#d188ff'
function path(c,d,fill,line,w=1){
 const p=new Path2D(d)
 if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke(p)}
 if(fill){c.fillStyle=fill;c.fill(p)}
}
function disc(c,x,y,r,color){
 c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
}
function halo(c,x,y,r,rgb){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,rgb+'de');g.addColorStop(.42,rgb+'64');g.addColorStop(1,rgb+'00')
 disc(c,x,y,r,g)
}
export function sigil(c,p,ms,unit){
 const t=clamp(ms/180),s=(.5+.5*ease(t))/unit
 c.save();c.translate(p.x,p.y);c.scale(s,s*.42)
 c.globalAlpha*=clamp(ms/80)*clamp((620-ms)/220)
 halo(c,0,0,128,'#8720db')
 c.rotate(ms*.002)
 for(const r of [78,87,103]){
   c.strokeStyle=r===87?acid:violet;c.lineWidth=r===78?4:2
   c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
 }
 for(let i=0;i<12;i++){
   c.rotate(tau/12)
   path(c,'M0 -73L9 -91L0 -110L-9 -91Z',ink,acid,2)
   path(c,'M0 -82L4 -92L0 -101L-4 -92Z',mint)
   if(i%2===0)path(c,'M0 -75L65 37L-65 37Z',null,violet,1.8)
 }
 c.restore()
}
// Local right-facing viper. Mirror about the aim axis for the second jaw.
function jaw(c){
 c.lineJoin='round'
 halo(c,14,0,90,'#9010ff')
 path(c,'M-45 -21 Q-7 -10 50 10 L28 27 Q-17 16 -42 0Z','#321043',violet,4)
 path(c,'M-28 -4 Q-4 6 52 9 L37 16 Q-21 7 -28 -4','#ff4ba7')
 path(c,'M-54 -45 Q-13 -24 1 -34 Q20 -36 57 -17 L64 -4 L50 3 Q12 3 -32 -8 L-53 -23 L-28 -21Z','#49216d',ink,8)
 path(c,'M-54 -45 Q-13 -24 1 -34 Q20 -36 57 -17 L64 -4 L50 3 Q12 3 -32 -8 L-53 -23 L-28 -21Z',null,'#efb5ff',2)
 path(c,'M-44 -39 L-9 -24 L20 -28 L-17 -15Z M-45 -21 L-4 -6 L-24 -16Z','#9960bf')
 path(c,'M-6 -32 Q15 -43 58 -15 L28 -22 L14 -17Z','#8347bd')
 path(c,'M-26 -37 Q5 -16 35 -20 Q8 6 -26 -37Z',ink,'#ecbb5e',3)
 halo(c,13,-18,25,'#86ff0a')
 path(c,'M-10 -25 Q16 -17 31 -20 Q10 3 -10 -25',acid)
 path(c,'M10 -20 L17 -19 L14 -8Z M46 -11 L56 -10 L50 -6Z',ink)
 path(c,'M-19 -29 Q15 -19 37 -23',null,mint,2)
 for(const [x,k] of [[18,.6],[44,1]]){
   c.save();c.translate(x,-3);c.scale(k,k)
   path(c,'M-12 0L10 2Q8 32 -21 53Q-7 26 -12 0',acid,ink,5)
   path(c,'M-11 0L4 2Q4 22 -20 52Q-6 22 -11 0',mint)
   c.restore()
 }
 path(c,'M-22 -10Q25 -10 60 -2',null,'#ecfbaf',3)
}
export function priming(c,p,ms){
 if(ms>420)return
 c.save();c.globalAlpha*=clamp(ms/140)*clamp((420-ms)/130)
 halo(c,p.x,p.y,79,'#89ff0e')
 disc(c,p.x,p.y,13,mint)
 c.restore()
}
function coil(c,t,tail,ox,oy){
 const x=41+186*t,y=-41-65*Math.sin(Math.PI*t)
 const tube=new Path2D()
 tube.moveTo(ox,oy)
 tube.bezierCurveTo(46,-24,82*t,-170*t-30,x,y-26)
 tube.lineTo(x,y+6)
 tube.bezierCurveTo(x-97*t,-115*t-20,52,-7,ox,oy)
 const g=c.createLinearGradient(0,0,x,0)
 g.addColorStop(0,'#7100de00');g.addColorStop(.5,'#6122a7bf');g.addColorStop(1,'#220a44')
 c.fillStyle=g;c.fill(tube)
 c.lineWidth=2;c.strokeStyle=violet;c.stroke(tube)
 for(let j=0;j<3;j++){
   c.beginPath();c.moveTo(ox,oy)
   c.bezierCurveTo(49,-6,75*t,-(110+j*37)*t-16,x,y-13-j*5)
   c.lineWidth=[5,2,1.4][j];c.strokeStyle=[acid,mint,acid][j];c.stroke()
 }
 for(let i=1;i<=12;i++){
   const u=(i*.083+tail*.32)%1
   const px=x*u,py=y*u-(40+80*t)*Math.sin(u*Math.PI)*(.7+i%4*.2)
   disc(c,px,py,1+i%3,i%2?mint:acid)
 }
 c.translate(x,y);c.rotate(-.36+.66*t);c.scale(1.12,1.14)
 jaw(c)
}
export function hunt(c,cast,ms){
 if(ms<115||ms>745)return
 const t=ease(clamp((ms-108)/(biteAt-108))),tail=clamp((ms-biteAt)/330)
 c.save();c.translate(cast.start.x,cast.start.y-44);c.rotate(cast.angle)
 c.globalAlpha*=clamp((ms-115)/85)*(1-ease(tail))
 for(const sign of [-1,1]){
   c.save();c.scale(1,sign)
   c.translate(26*tail,-26*tail)
   const s=.44+.56*clamp((ms-115)/155)
   c.scale(s,s)
   const tip=cast.tips?.[sign>0?0:1],a=cast.angle
   const ox=tip?(tip.x*Math.cos(a)+tip.y*Math.sin(a))/s:0
   const oy=tip?sign*(tip.y*Math.cos(a)-tip.x*Math.sin(a))/s:0
   coil(c,t,tail,ox,oy)
   c.restore()
 }
 c.restore()
}
export function burst(c,h,ms,calm){
 const t=clamp(ms/490)
 if(t>=1)return
 c.save();c.translate(h.x,h.y-26);c.globalAlpha*=1-t*t
 if(calm||!h.skill){
   halo(c,0,0,32, '#a4fd33')
   c.restore();return
 }
 halo(c,0,0,69-34*t,'#7d00c6')
 halo(c,0,0,40*(1-t),'#b6ff0f')
 for(let i=0;i<12;i++){
   c.rotate(tau/12)
   const r=(15+Math.sqrt(t)*(41+i%4*7))
   c.fillStyle=i%2?acid:violet
   c.fillRect(r,0,(1-t)*(9+i%4*5),2.7)
 }
 for(const sign of [-1,1]){
   c.save();c.scale(sign,1)
   c.translate(0,-35*(1-clamp(t*5))+7*t)
   path(c,'M-35 -45 L-10 -35 Q-20 -4 -4 21 Q-38 -4 -35 -45',acid,ink,3)
   path(c,'M-34 -45 L-16 -37 Q-24 -7 -4 21 Q-35 -9 -34 -45',mint)
   disc(c,-6,16+19*t,4*(1-t),acid)
   c.restore()
 }
 c.restore()
}
export function emblem(c,n,age,calm){
 const s=calm?1:1+.27*clamp(1-age/240)
 c.scale(s*.81,s*.81);c.lineJoin='round'
 if(n===3)halo(c,0,0,27,'#95fc00')
 path(c,'M-20 -6L-10 -11H10L20 -6L15 7L0 12L-15 7Z',ink,n===3?acid:violet,2)
 for(const sign of [1,-1]){
   c.save();c.scale(sign,1)
   path(c,'M-15 -6L-6 -7 Q-9 -2 -5 7 Q-13 4 -15 -6',n>=1.5-sign/2?mint:'#765485')
   c.restore()
 }
 if(n===3){
   path(c,'M0 -8 Q10 -1 0 7 Q-10 -1 0 -8',acid)
   path(c,'M0 -6L1.5 -1L0 5L-1.5 -1Z',ink)
 }
 c.font='bold 13px sans-serif';c.lineWidth=3;c.strokeStyle=ink
 c.fillStyle=acid;c.textAlign='center';c.textBaseline='middle'
 c.strokeText(String(n),18,5);c.fillText(String(n),18,5)
 c.fillStyle=ink;c.fillRect(-14,11,28,3)
 c.fillStyle=acid;c.fillRect(-13,12,26*clamp(1-age/life),1.5)
}
