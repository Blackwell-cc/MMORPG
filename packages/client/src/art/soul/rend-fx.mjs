import {glyph,halo} from './execution-fx.mjs'
const rendBeats=[275,735,1195]

const tau=Math.PI*2,clip=n=>Math.max(0,Math.min(1,n))
const star='M0 -12L2 -2L9 0L2 2L0 12L-2 2L-9 0L-2 -2Z'
const seal='M0 -13L7 -2L0 12L-7 -2ZM0 -6V4'
const wing='M-12 2Q0 -5 12 2L0 12ZM-9 9L0 16L9 9'
const ghost='M-10 6C-15 -2 -7 -11 -1 -14Q-3 -8 3 -8L9 -14L8 -8C15 -3 11 9 6 10L5 14L2 11L-1 14L-4 11L-7 13L-7 9Z'
const eyes='M-8 0L-2 2Q-3 9 -8 4ZM8 -1L2 2Q4 9 8 3ZM0 5L2 8H-2Z'
const arrow='M-6 -5L0 -1L6 -5V0L0 5L-6 0ZM-6 3L0 7L6 3V8L0 13L-6 8Z'
function ring(c,r,ink,w=1,a=0,b=tau){
 c.beginPath();c.arc(0,0,r,a,b);c.strokeStyle=ink;c.lineWidth=w;c.stroke()
}
const pulse=(age,delay)=>Math.max(0,...rendBeats.map(beat=>1-Math.abs(age-beat-delay)/170))

export function rendGround(c,calm,t,hero,e){
 const age=t-e.at
 if(age>1800||e.interrupted)return
 const beat=calm?0:pulse(age,0),size=calm?1:.56+.44*(1-(1-clip(age/235))**3)+beat*.09
 c.save();c.translate(hero.x,hero.y);c.scale(size,size*.46)
 c.globalAlpha=clip(age/100)*clip((1800-age)/450)
 halo(c,136,'#1b0946f2','#14219dde')
 c.rotate(calm?0:-age*.00083)
 ring(c,99,'#151143',8);ring(c,99,'#1ceafb',4);ring(c,98,'#efffff',1.4)
 ring(c,91,'#679fff',2);ring(c,61,'#91fffc',2);ring(c,55,'#9f84ff',1)
 for(let i=0;i<12;i++){
  c.rotate(tau/12)
  c.save();c.translate(0,-77)
  glyph(c,seal,'#20478e',i%2?'#acfffe':'#9fafff',1.8)
  if(i%2===0){c.translate(0,-33);glyph(c,wing,'#4554b3','#8cffff',2)}
  c.restore()
  ring(c,111,'#67eaff',1.5,.14,.39)
 }
 if(!calm)for(const beatAt of rendBeats){
  const u=(age-beatAt+130)/510
  if(u<0||u>=1)continue
  c.save();c.globalAlpha*=Math.sin(Math.PI*u)
  ring(c,149-111*u,'#29f5ff',3);ring(c,157-111*u,'#bd97ff',1.6);c.restore()
 }
 c.restore()
}

// Three pulses travel along each tether. The thick end always points at the
// live lantern joint, including when walking or reversing direction.
function strand(c,calm,t,src,lamp,index,link,e){
 const dx=lamp.x-src.x,dy=lamp.y-src.y,len=Math.hypot(dx,dy)
 if(len<4)return
 const side=index%2?-1:1,arch=Math.min(92,len*.34)+index*3
 const curl=calm?0:Math.sin(t*.005+index)*9
 function point(u){
  const arc=4*u*(1-u)
  // Feed the opposite-side streams under the chin before they fold
  // back into the lantern, leaving the face and the scythe visible.
  const crossing=dx*e.face<0
  const swoop=crossing?arc*u*(arch+curl+Math.max(0,dy)*.38+22):0
  return {x:src.x+dx*u+arc*side*(21+curl),
   y:src.y+dy*u-arc*(arch+curl)+arc*Math.sin(tau*u)*side*17+swoop}
 }
 function ribbon(a,b,width,ink){
  c.beginPath()
  for(let i=0;i<=20;i++){
   const u=a+(b-a)*i/20,p=point(u)
   c.lineTo(p.x,p.y)
  }
  c.lineWidth=width;c.strokeStyle=ink;c.stroke()
 }
 const age=t-e.at,last=link.beats.at(-1)
 const fade=clip(age/240)*clip(((link.lost??e.interrupted??(e.at+rendBeats.at(-1)))+400-t)/410)
 c.save();c.lineCap=c.lineJoin='round'
 if(fade){
  c.save();c.globalAlpha*=fade
  const start=1-clip(age/240)
  ribbon(start,1,10,'#3316a150');ribbon(start,1,5,'#5d73ff9c');ribbon(start,1,1.6,'#9affff')
  if(!calm)for(let j=0;j<6;j++){
   const u=(age/880+j/6)%1
   if(u<start)continue
   const p=point(u)
   c.save();c.translate(p.x,p.y+6*Math.sin(t*.009+j));c.scale(.34,.42)
   glyph(c,star,'#ceffff');c.restore()
  }
  c.restore()
 }
 if(last&&t-last<315){
  const u=(t-last)/315
  c.save();c.translate(src.x,src.y);c.globalAlpha*=1-u
  halo(c,45,'#d9ffff','#5656ffcc')
  ring(c,calm?19:10+25*u,'#85ffff',2)
  if(!calm)for(let k=0;k<5;k++){
   c.rotate(tau/5);c.save();c.translate(0,15+u*32);c.scale(.48,.77);glyph(c,star,'#efffff');c.restore()
  }
  c.restore()
 }
 for(const at of link.beats){
  const f=(t-at-index*8)/475
  if(f<0||f>=1)continue
  const u=f*(.63+.37*f),p=point(u),q=point(u+.01)
  const bonus=link.reward===at
  c.save();c.globalAlpha*=clip((1-f)*6)
  if(!calm){
   ribbon(Math.max(0,u-.32),u,9,'#4122e7ad')
   ribbon(Math.max(0,u-.25),u,5,bonus?'#ffc555':'#28f1ef')
   ribbon(Math.max(0,u-.19),u,2,'#ecffff')
  }
  c.translate(p.x,p.y)
  const scale=calm ? .79 : .55+.53*Math.sin(f*Math.PI)
  c.scale(scale,scale)
  halo(c,30,'#fff',bonus?'#ffc238aa':'#16d5ffcc')
  c.rotate(Math.atan2(q.y-p.y,Math.abs(q.x-p.x))*.45)
  glyph(c,ghost,bonus?'#fff4ae':'#b9ffff','#162a80',3.7)
  glyph(c,ghost,null,bonus?'#ffb738':'#65fdff',1.5)
  glyph(c,eyes,'#241456')
  c.restore()
 }
 c.restore()
}

export function rendFront(c,unit,calm,t,hero,e,monsters){
 const age=t-e.at,lamp=hero.lampPoint??{x:hero.x-26*e.face,y:hero.y-35}
 for(const [index,link] of e.links.entries()){
  const m=monsters.get(link.id)
  const live=!link.lost&&m?.alive
  const src={x:live?m.x:link.x/unit,y:(live?m.y:link.y/unit)-27}
  if(age<1800)strand(c,calm,t,src,lamp,index,link,e)
  if(live&&link.until>t){
   c.save();c.translate(src.x+20,src.y-12)
   c.globalAlpha=clip((link.until-t)/290)
   c.beginPath();c.arc(0,0,10,0,tau);c.fillStyle='#161449';c.fill()
   ring(c,10,'#55cfff',1.3)
   c.scale(.82,.73);c.translate(0,-4)
   glyph(c,arrow,'#8cfaff');c.restore()
  }
 }
 if(age>=1900||e.interrupted)return
 const strength=calm?0:pulse(age,450)
 c.save();c.translate(lamp.x,lamp.y);c.globalAlpha=clip(age/115)*clip((1900-age)/230)
 halo(c,29+strength*14,'#efffff','#267bf7b0')
 c.rotate(calm?0:t*.004)
 ring(c,14+strength*4,'#b9ffff',1.6)
 for(let j=0;j<3;j++){
  c.rotate(tau/3)
  ring(c,19+strength*5,'#8cbbff',2,.14,1.47)
  c.save();c.translate(19,0);c.scale(.48,.52);glyph(c,star,'#fff');c.restore()
 }
 c.scale(1+strength,1+strength)
 glyph(c,star,'#ffffff');c.restore()
}
export function rendLabel(c,t,hero,e){
 const u=clip((t-e.bonusAt)/840)
 if(u>=1)return
 c.save();c.translate(hero.x-e.face*79,hero.y-85-u*26)
 c.globalAlpha=clip((1-u)*4);c.font='bold 15px Prompt,sans-serif';c.textAlign='center'
 c.strokeStyle='#281243';c.lineWidth=4;c.lineJoin='round';c.fillStyle='#ffed97'
 const label='วิญญาณพิเศษ +'+e.bonus
 c.strokeText(label,0,0);c.fillText(label,0,0);c.restore()
}
