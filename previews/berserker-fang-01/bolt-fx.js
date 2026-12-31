import {toDemo as boltUnit} from '/src/art/world/units.ts'
// Local trial only. Never infer a discharge from the pose, a timer or a damage number.
const storms=new Map()
let lamp,steps,resetLamp
function mountBolt(meter,img,icon,ctx){
 ctx.clearRect(0,0,128,128)
 ctx.drawImage(img,2,img.naturalHeight/4+2,img.naturalWidth/4-4,img.naturalHeight/4-4,0,0,128,128)
 window.boltIcon=icon.toDataURL()
 const row=meter.lastElementChild.cloneNode(true)
 row.firstChild.src=window.boltIcon
 row.style.color='#fbe58a'
 row.style.display='flex';row.style.alignItems='center'
 lamp=document.createElement('b')
 lamp.textContent='คมอัสนี'
 lamp.style.color='inherit'
 row.lastChild.replaceWith(lamp)
 steps=document.createElement('span')
 steps.style.cssText='display:flex;gap:4px;margin-left:auto'
 for(let i=0;i<3;i++){
  const point=document.createElement('span')
  point.style.cssText='width:9px;height:9px;border-radius:2px;border:1px solid #c39365;transform:rotate(45deg)'
  steps.append(point)
 }
 row.append(steps)
 meter.append(row)
}
function setStep(n,label){
 if(typeof showCombo==='function')showCombo(n,label)
 lamp.textContent=label
 for(const [i,p] of [...steps.children].entries()){
  p.style.background=i<n?'#ffdf54':'#311828'
  p.style.boxShadow=i<n?'0 0 6px #ff9500':'none'
 }
 clearTimeout(resetLamp)
 if(n)resetLamp=setTimeout(()=>setStep(0,'คมอัสนี'),1450)
}
export function countBolt(e,sid){
 if(e.actorId!==sid)return
 if(e.moveId==='warrior.basic')setStep(e.comboIndex+1,'คมอัสนี')
 else setStep(0,'คมอัสนี')
}
export function confirmBolt(e,sid){
 const b=e.bolt
 if(!b||b.owner!==sid)return
 let a=storms.get(e.actionId)
 if(!a){
  a={start:performance.now(),links:[],origin:{x:boltUnit(b.x0),y:boltUnit(b.y0)}}
  storms.set(e.actionId,a)
 }
 if(a.links[b.hop])return
 a.links[b.hop]={...b,id:e.targetId,dmg:e.damage,critical:e.critical}
 setStep(3,b.hop?'ชิ่ง '+b.hop+' ตัว':'ฟาดอัสนี')
}
export function boltNear(m){
 for(const a of storms.values())if(Math.hypot(m.x-a.origin.x,m.y-a.origin.y)<252)return true
 return false
}
function arcGlow(c,x,y,r,tint){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'#ffffec');g.addColorStop(.22,tint+'ce');g.addColorStop(1,tint+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function noiseBolt(i){
 const n=Math.sin(i*135.381)*12393.513
 return n-Math.floor(n)
}
// Broken, tapering plasma channels with separate violet fringe, gold and white core.
function channel(c,x,y,tx,ty,seed,w,bow=0,side=false){
 const dx=tx-x,dy=ty-y,len=Math.hypot(dx,dy)||1
 const n=Math.max(4,Math.floor(len/13)),path=new Path2D()
 path.moveTo(x,y)
 for(let i=1;i<n;i++){
  const t=i/n,k=(noiseBolt(seed+i)-.5)*Math.min(33*w,len*.32)*Math.sin(Math.PI*t)**.5
  const px=x+dx*t-dy*k/len,py=y+dy*t+dx*k/len-bow*4*t*(1-t)
  path.lineTo(px,py)
  if(!side&&i%5===2)channel(c,px,py,px+(i%2?-1:1)*w*35,py+23*w,i*5+seed,w*.33,8,true)
 }
 path.lineTo(tx,ty)
 c.lineJoin='bevel'
 for(const [width,col] of [[22,'#7128fa42'],[12,'#9459ff99'],[7,'#ffaf1f'],[3.4,'#fffbbe'],[1.7,'white']]){
  c.strokeStyle=col;c.lineWidth=w*width;c.stroke(path)
 }
}
function strikeFloor(c,x,y,t,calm){
 c.save();c.translate(x,y);c.scale(1,.46)
 const u=Math.min(1,t/455)
 c.globalAlpha*=1-u*u
 const r=35+104*(1-(1-u)**3)
 arcGlow(c,0,0,r,'#6a29e7')
 for(let i=0;i<10;i++){
  c.rotate(Math.PI/5)
  const l=r*(.5+.5*noiseBolt(i+2))
  const p=new Path2D()
  p.moveTo(9,4);p.lineTo(.52*l,11);p.lineTo(.43*l,2);p.lineTo(l,6)
  p.lineTo(.35*l,-6);p.lineTo(.39*l,1);p.lineTo(7,-5);p.closePath()
  c.fillStyle='#392050';c.fill(p)
  c.lineWidth=2;c.strokeStyle='#ffde66';c.stroke(p)
  c.beginPath();c.arc(0,0,r,.03,.54)
  c.lineWidth=(1-u)*4+1;c.strokeStyle='#fff59180';c.stroke()
 }
 c.restore()
}
function arcContact(c,x,y,t,i,calm){
 const u=Math.min(1,t/425)
 c.save();c.translate(x,y);c.globalAlpha*=1-u*u
 const size=(i?34:62)*(1-.57*u)
 arcGlow(c,0,0,size,'#9e4aff')
 c.globalCompositeOperation='lighter'
 for(let j=0;j<8;j++){
  c.rotate(Math.PI/4)
  const r=size*(j%2?.36:1)
  c.fillStyle=j%2?'#ff9d27':'#fff8ae'
  c.beginPath();c.moveTo(-4,0);c.lineTo(0,-r);c.lineTo(4,0);c.fill()
 }
 if(!calm)for(let j=1;j<15;j++){
  const a=j*2.4,d=(i?58:99)*u*(.45+noiseBolt(j)*.8)
  c.beginPath();c.strokeStyle=j%2?'#ffbc34':'#a87aff';c.lineWidth=j%3+1
  c.moveTo(Math.cos(a)*d,Math.sin(a)*d+38*u*u)
  c.lineTo(Math.cos(a)*(d+10),Math.sin(a)*(d+10)+38*u*u);c.stroke()
 }
 c.restore()
}
export function drawBolts(c,monsters,calm,numbers){
 let impact=false
 for(const [id,a] of storms){
  const t=performance.now()-a.start
  if(t>755){storms.delete(id);continue}
  if(!a.fired){impact=a.fired=true}
  const seed=calm?4:Math.floor(t/64)
  const anchor=(id,x,y)=>{
   const m=monsters.get(id)
   return m?{x:m.x,y:m.y-18}:{x:boltUnit(x),y:boltUnit(y)-18}
  }
  c.save()
  if(calm)c.globalAlpha*=.64
  for(const b of a.links){
   if(!b)continue
   const age=t-55*b.hop
   if(age<0||age>580)continue
   const end=anchor(b.id,b.x,b.y)
   c.save()
   c.globalAlpha*=Math.min(1,(580-age)/270)
   if(!b.hop){
    strikeFloor(c,end.x,end.y+17,age,calm)
    c.save()
    c.globalAlpha*=Math.max(0,1-(age-198)/202)
    const top=end.y-(calm?154:268)
    channel(c,end.x-45,top,end.x,end.y,seed+2,1.4)
    if(!calm)channel(c,end.x+58,top+68,end.x,end.y,seed+16,.58)
    c.restore()
   }else{
    const from=anchor(b.source,b.x0,b.y0)
    channel(c,from.x,from.y,end.x,end.y,seed+b.hop*17,1,25+b.hop*4)
   }
   arcContact(c,end.x,end.y,age,b.hop,calm)
   if(b.hop&&numbers){
    const x=end.x+(end.x>a.origin.x?24:-24),y=end.y+32-Math.min(12,age*.035)
    c.textAlign='center';c.lineWidth=4;c.lineJoin='round';c.strokeStyle='#1a0c34'
    c.fillStyle=b.critical?'#ffdb6d':'#f0d7ff';c.font='900 18px Prompt,system-ui'
    c.strokeText(b.dmg,x,y);c.fillText(b.dmg,x,y)
   }
   c.restore()
  }
  c.restore()
 }
 return impact
}
// Short crack and low impact tail. Both respect the game's combat bus.
export function thunder(bus){
 const a=bus?.audio
 if(a?.state!=='running')return
 const t=a.currentTime,n=Math.ceil(a.sampleRate*.58),buf=a.createBuffer(1,n,a.sampleRate),data=buf.getChannelData(0)
 let low=0
 for(let i=0;i<n;i++){
  const s=i/a.sampleRate,raw=Math.random()*2-1
  low=low*.967+.033*raw
  const pop=s<.18?Math.exp(-175*(s%.055)):0
  data[i]=.33*raw*(pop+Math.exp(-58*s))+1.8*low*Math.exp(-6*s)
 }
 const src=a.createBufferSource();src.buffer=buf;src.connect(bus.gain);src.start(t)
 const sub=a.createOscillator(),level=a.createGain()
 sub.frequency.setValueAtTime(146,t);sub.frequency.exponentialRampToValueAtTime(39,t+.23)
 level.gain.setValueAtTime(.23,t);level.gain.exponentialRampToValueAtTime(.0001,t+.47)
 sub.connect(level).connect(bus.gain);sub.start(t);sub.stop(t+.48)
}
