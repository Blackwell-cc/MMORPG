// World units. Every plume, flare and scorch is driven by the room clock.
import {wing} from './phoenix.mjs'
const tau=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x))
function fill(c,path,color){
 c.fillStyle=color;c.fill(new Path2D(path))
}
function glow(c,x,y,r,core,edge){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,core);g.addColorStop(.45,edge);g.addColorStop(1,'#f5340000')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function star(c,x,y,r,a,col){
 c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
 fill(c,'M-1 0 Q-.1 -.06 0 -1 Q.08 -.1 1 0 Q.08 .1 0 1 Q-.1 .08 -1 0',col);c.restore()
}
function arc(c,r,a,b,w,color){
 c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,a,b);c.stroke()
}
export function seal(c,s,calm){
 if(!s.cast?.wing)return
 const ms=s.time-s.cast.start,t=clamp(ms/380)
 c.save();c.translate(s.hero.x,s.hero.y+2)
 c.globalAlpha=clamp(ms/85)*clamp((800-ms)/375)
 const r=.62+.38*Math.sin(t*Math.PI/2)
 c.scale(r,r*.46);glow(c,0,0,151,'#ffe96ab5','#ff480078')
 c.rotate(calm?0:ms*.0019)
 arc(c,109,0,tau,3,'#ff681d');arc(c,105,0,tau,1.6,'#ffe389')
 arc(c,79,0,tau,2,'#ffce54')
 for(let i=0;i<12;i++){
  c.rotate(tau/12)
  arc(c,98,.04,.48,2.5,'#fff3ae')
  fill(c,'M81 0L91 -5L107 0L91 5Z','#ff9b25')
  fill(c,'M87 0L92 -2L101 0L92 2Z','#fffbc2')
  if(!(i%2)){
   c.beginPath();c.moveTo(70,-40);c.lineTo(70,40);c.lineTo(0,81)
   c.strokeStyle='#ffe584be';c.lineWidth=2;c.stroke()
   star(c,107,0,14,0,'#fff6be')
  }
 }
 c.restore()
 if(calm)return
 c.save();c.translate(s.hero.x,s.hero.y)
 for(let i=0;i<22;i++){
  const f=(ms/650+i*.618)%1,x=96*Math.sin(i*2.4),y=35*Math.cos(i*2.4)
  c.globalAlpha=Math.sin(f*Math.PI)*clamp((720-ms)/260)
  star(c,x,y-f*101,3+i%4,.4,i%2?'#fff29a':'#ff7a19')
 }
 c.restore()
}
// Each primary bends back with the airstream. The wing beats around the
// leading edge, so its tips stay at the outer edge of the damage lane.
function fan(c,ms,side,calm){
 c.save();c.scale(1,side*wing.half/108)
 const beat=calm?0:Math.sin(ms*.016)
 // Outer primaries sweep back in staggered layers. Dark red valleys
 // separate the gold leading edges even against a bright impact.
 c.transform(1,0,.13*beat,1,0,0)
 const red=c.createLinearGradient(-180,0,20,0)
 red.addColorStop(0,'#ff180000');red.addColorStop(.26,'#ff2e00a8')
 red.addColorStop(.69,'#fd3904');red.addColorStop(1,'#ffc928')
 fill(c,'M22 2Q36 65 -42 84L-184 112Q-122 88 -82 63L-170 70Q-63 38 -44 7Z',red)
 for(let j=0;j<6;j++){
  const bend=calm?0:8*Math.sin(j+ms*.024)
  const x=-122-j*9+bend,y=119-j*17+4*Math.cos(j+ms*.013)
  const base=8-j*3,root=12-j
  c.beginPath();c.moveTo(base,root)
  c.bezierCurveTo(base+30,75-j*9,x*.69,y-42,x,y)
  c.quadraticCurveTo(x*.84,y-21,x*.60,y-28)
  c.lineTo(x*.69,y-28)
  c.quadraticCurveTo(x*.4,y-47,base-24,root)
  c.closePath();c.fillStyle=red;c.fill()
  c.strokeStyle='#dc29079e';c.lineWidth=2;c.stroke()
  c.beginPath();c.moveTo(base,root+4)
  c.bezierCurveTo(base+22,69-j*9,x*.67,y-37,x*.94,y-4)
  c.bezierCurveTo(x*.73,y-24,x*.37,y-28,base-13,root)
  c.fillStyle=j%2?'#ffaa12':'#ffcf32';c.fill()
  c.beginPath();c.moveTo(base-7,root+4)
  c.quadraticCurveTo(base-11,58-j*6,x*.67,y-18)
  c.quadraticCurveTo(-33,44-j*5,base-7,root+4)
  c.fillStyle='#fff9a9';c.fill()
  c.beginPath();c.moveTo(x,y)
  c.quadraticCurveTo(x*.72,y-33,x*.38,y-34)
  c.quadraticCurveTo(x*.74,y-26,x,y)
  c.fillStyle='#ffe461';c.fill()
 }
 fill(c,'M-32 2Q-13 31 -73 54L-52 50L-99 81Q-60 63 -33 68Q17 69 29 2Z',red)
 fill(c,'M-28 7Q-12 29 -52 52L-23 42L-57 65Q16 61 24 8Z','#ffb811')
 fill(c,'M-4 5Q8 35 -31 54Q11 43 17 5Z','#fff8aa')
 fill(c,'M19 2Q17 45 -50 66Q24 60 27 2Z','#fff979')
 c.restore()
}
function flight(c,w,now,tip,calm){
 const age=now-w.at
 if(age<0||w.length===0)return
 const u=clamp(age/w.travel),d=u*w.length,fade=clamp((w.travel+280-age)/280)
 const x=w.x+w.dx*d,y=w.y+w.dy*d-28
 c.save();c.translate(x,y);c.rotate(Math.atan2(w.dy,w.dx));c.globalAlpha=fade
 const tail=Math.min(330,d+30)
 const streak=c.createLinearGradient(-tail,0,0,0)
 streak.addColorStop(0,'#fa220000');streak.addColorStop(.6,'#ff51008a');streak.addColorStop(1,'#ffed6f')
 for(const side of [-1,1]){
  c.save();c.scale(1,side)
  const e=calm?0:9*Math.sin(age*.02)
  fill(c,'M16 0 Q-28 86 '+(-tail)+' '+(55+e)+' Q-94 30 0 0Z',streak)
  fill(c,'M0 0 Q-90 20 '+(-tail)+' '+(-5-e)+' Q-81 4 -21 -9Z',streak)
  c.restore()
 }
 if(!calm)for(let i=0;i<44;i++){
  const p=(i*.618+age/590)%1
  const a=(i%2?-1:1)*(20+(i*43%95)+18*p*Math.sin(i+age*.014))
  c.globalAlpha=fade*(1-p)
  star(c,-tail*p,a,3+i%7,.23*Math.cos(i),i%3?'#ffb524':'#fff7ba')
 }
 c.globalAlpha=fade
 const open=.25+.75*clamp(age/108)
 c.scale(open,open)
 glow(c,0,0,130,'#fff688','#ff410077')
 fan(c,age,1,calm);fan(c,age,-1,calm)
 // A pointed incandescent crest, no separate companion sprite.
 fill(c,'M54 0L-4 -17L-144 -10L-98 0L-144 10L-4 17Z','#ff5a06')
 fill(c,'M48 0Q8 -33 -63 -12L-21 -8L-107 0L-21 8L-63 12Q8 33 48 0','#ffda28')
 fill(c,'M44 0Q10 -23 -29 -9L0 -8L-81 0L0 8L-29 9Q10 23 44 0','#fffceb')
 star(c,16,0,22,.17,'#ffffde');c.restore()
 if(age<200){
  c.save();c.globalAlpha=clamp(1-age/200)
  c.beginPath();c.moveTo(tip.x,tip.y);c.quadraticCurveTo(x,y-42,x,y)
  c.strokeStyle='#ff8125';c.lineWidth=12;c.stroke();c.strokeStyle='#fff2bb';c.lineWidth=4;c.stroke()
  glow(c,tip.x,tip.y,59,'#fff789','#ff66005f');c.restore()
 }
}
function burst(c,impact,t,calm){
 const burn=impact.fire==='burn',p=clamp((t-impact.at)/380),z=burn?.43:.8
 c.save();c.translate(impact.x,impact.y);c.scale(z,z);c.globalAlpha=1-p
 glow(c,0,0,85,'#fffedf','#ff6518b0')
 star(c,0,0,(1-p)*47,.6,'#fff6bc')
 for(let j=0;j<(calm?4:13);j++){
  const a=j*2.4,r=Math.sqrt(p)*(38+j*4)
  c.save();c.rotate(a);c.translate(r,0);c.scale(1-p,1-p)
  fill(c,'M-29 0 Q-5 -12 12 0 L-8 4Z',j%2?'#ff5823':'#ffc335')
  fill(c,'M-17 0L7 -2L0 2Z','#fff7bf');c.restore()
 }
 c.restore()
}
export function fireFX(c,s,tip,calm){
 const {wave,impacts}=s.wing
 if(s.cast?.wing&&!s.cast.ice&&!s.cast.sent){
  const p=clamp((s.time-s.cast.start)/380)
  glow(c,tip.x,tip.y,p*78,'#fff8a1','#ff5700a0')
  star(c,tip.x,tip.y,38*p,p*2,'#fffbb5')
 }
 if(wave)flight(c,wave,s.time,tip,calm)
 for(const v of impacts)if(v.fire==='wing'||v.fire==='burn')burst(c,v,s.time,calm)
}
export function flame(c,x,y,t){
 c.save();c.translate(x,y);c.scale(1,1+.09*Math.sin(t*.02))
 glow(c,0,-7,19,'#fff29d','#f7240066')
 fill(c,'M0 1Q-13 -2 -6 -14L-3 -9Q2 -14 0 -21Q14 -7 5 -1Z','#ff5118')
 fill(c,'M0 0Q-5 -3 1 -12Q7 -3 0 0','#fff496');c.restore()
}
