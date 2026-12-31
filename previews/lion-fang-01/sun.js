// Keys in 10 ms. Plant the off foot, take the sword back past the mantle,
// then drive shoulder, elbow and wrist through one weighty lateral cut.
const sunKeys=[
 [0,0,0,0,0,0,0,126,100,34,68,19,-7,0,0],
 [7,-8,14,-3,-2,0,-5,144,122,13,42,-6,-13,-7,0],
 [15,-18,24,-9,-4,10,-15,182,175,-54,19,-22,-19,-16,0],
 [21,-23,16,-14,-6,28,-19,211,225,-118,15,-24,-24,-22,0],
 [25,-21,12,-15,-6,42,-19,221,242,-139,18,-27,-24,-24,0],
 [29,-3,12,-7,-2,54,-7,243,271,-119,44,-14,-14,-10,0],
 [33,26,25,10,4,56,34,326,332,-51,72,-10,8,14,0],
 [36.5,52,39,24,9,56,62,380,361,1,81,-5,22,35,0],
 [42,52,39,24,9,56,62,380,361,1,81,-5,22,35,0],
 [49,52,47,28,12,56,43,418,394,31,80,4,19,46,0],
 [59,37,36,18,7,55,19,448,407,35,65,5,10,36,0],
 [72,14,20,5,1,29,7,471,428,13,49,9,0,13,0],
 [86,1,11,1,0,4,3,484,454,30,65,18,-5,2,0],
 [92.5,0,0,0,0,0,0,486,460,34,68,19,-7,0,0]
]
function paintLion(c,rig,a,actor,now,calm){
 const t=Math.max(0,(now-a.startAt)*1000)
 const pose=strike(2,t/10,sunKeys)
 const charged=Lion.boosted(actor),beat=a.move.beats[0]
 const age=t-beat.atMs
 const axis=Math.atan2(Math.sin(a.angle??0),Math.abs(Math.cos(a.angle??0)))
 if(!calm&&a.hitStopped&&age>=0&&age<160){
  const kick=(1-age/160)**2
  c.translate(-20*kick,8*kick)
 }
 sunWake(c,axis,age,charged,calm)
 royalSpirit(c,age,charged,calm)
 rig.paint(c,2,pose)
 if(rig.hands.off)shieldCrown(c,pose.left.hand,age,charged,calm)
 swordFire(c,pose,t,beat,charged,calm)
 sunCut(c,axis,age,charged,calm,a.hitStopped)
}

const clamp01=n=>Math.min(1,Math.max(0,n))
const arcHalf=Lion.move.spread/2
const edgeReach=Lion.move.beats[0].reach
const tau=Math.PI*2
function gleam(c,x,y,r,rgb){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,'rgba('+rgb+',.95)')
 g.addColorStop(.34,'rgba('+rgb+',.48)')
 g.addColorStop(1,'rgba('+rgb+',0)')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function flare(c,x,y,r){
 c.save();c.translate(x,y);c.fillStyle='#fffdeb'
 c.beginPath()
 for(let i=0;i<8;i++){
  const a=i*tau/8,d=i%2?r*.13:r*(i%4?.65:1)
  c.lineTo(Math.cos(a)*d,Math.sin(a)*d)
 }
 c.closePath();c.fill();c.restore()
}
function swordFire(c,pose,t,b,hot,calm){
 const alpha=clamp01((t-42)/156)*clamp01((655-t)/175)
 if(!alpha)return
 const arm=pose.right
 c.save()
 c.translate(arm.hand.x,arm.hand.y)
 c.rotate(swordPitch(2,arm,pose.attack)*Math.PI/180)
 c.globalAlpha*=alpha
 c.globalCompositeOperation='lighter'
 const r=clamp01((t-60)/206)
 gleam(c,52+158*r,0,hot?99:68,hot?'104,214,255':'255,163,30')
 c.beginPath();c.moveTo(52,2);c.lineTo(80,-13);c.lineTo(216,0);c.lineTo(77,11)
 c.fillStyle=hot?'#aafaff':'#ffe08a';c.fill()
 if(!calm)flare(c,54+156*r,0,20+25*r)
 c.restore()
}
// Coordinates below use world units. Project only the sigil onto the ground;
// the sweep keeps the server cone angle and radius, including upward casts.
function sunWake(c,axis,t,hot,calm){
 if(t < -340||t>448)return
 c.save();c.scale(1/scale,1/scale)
 const charge=clamp01((t+340)/230),out=clamp01(t/350)
 c.globalAlpha*=charge*(1-out)*(calm?.54:.91)
 c.save();c.scale(1,.47)
 const radius=96+charge*14+out*42
 c.rotate(calm?0:t*.0013)
 for(let i=0;i<12;i++){
  c.rotate(tau/12)
  c.beginPath();c.arc(0,0,radius,.025,.495)
  c.strokeStyle=hot?'#75eaff':'#ffca53';c.lineWidth=2;c.stroke()
  c.beginPath();c.moveTo(radius-10,0);c.lineTo(radius,-4);c.lineTo(radius+(i%3?5:17),0);c.lineTo(radius,4)
  c.fillStyle=i%3?'#ffe196':'#fffbd0';c.fill()
 }
 c.restore()
 if(!calm)for(let i=0;i<18;i++){
  const a=i*2.4,u=((t+360)/415+i*.271)%1
  const x=Math.cos(a)*(68+32*u),y=Math.sin(a)*32-93*u
  flare(c,x,y,(2+i%4)*Math.sin(Math.PI*u))
 }
 c.restore()
}
// Tapered gold blade, white cutting edge and cobalt counter-bevel.
function ribbon(c,start,end,rad,width,color,skew=0){
 c.beginPath()
 for(let i=0;i<=48;i++){
  const f=i/48,a=start+(end-start)*f,r=rad+skew*(f-.5)
  c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
 }
 for(let i=48;i>=0;i--){
  const f=i/48,a=start+(end-start)*f,r=rad+skew*(f-.5)-Math.sin(Math.PI*f)**.72*width
  c.lineTo(Math.cos(a)*r,Math.sin(a)*r)
 }
 c.closePath();c.fillStyle=color;c.fill()
}
function sunCut(c,axis,t,hot,calm,hit){
 if(t < -98||t>510)return
 const u=clamp01((t+98)/139),release=clamp01(t/400)
 const rad=86+(edgeReach-86)*(1-(1-clamp01((t+98)/98))**2)
 const start=-arcHalf+.42*release,end=-arcHalf+2*arcHalf*u
 c.save();c.scale(1/scale,1/scale)
 c.translate(0,-27)
 c.rotate(axis)
 c.save()
 c.globalAlpha*=clamp01(u*4)*clamp01((392-t)/240)*(calm?.7:1)
 // The outer cut describes the hit area. Three gilded fangs thrust out on the same beat.
 ribbon(c,start,end,rad,22,hot?'#137adbaf':'#e67204c0')
 ribbon(c,start,end,rad,5,'#fffdd5')
 ribbon(c,start,end,rad-23,2,hot?'#95f5ff':'#ffd351',37)
 for(let j=-1;j<=1;j++){
  const a=j*.69
  const open=clamp01((t+91-8*(j+1))/83)
  if(!open)continue
  c.save()
  c.rotate(a)
  const power=1-(1-open)**3
  c.scale((.16+.84*power)*(1-.04*Math.abs(j)),(.44+.56*power)*(1-.43*release))
  c.translate(release*17,0)
  const steel=goldRamp(c,-47,29,hot?'#142d93':'#bc4c03',hot?'#1ecaff':'#ffb313','#fffbd4','#ffc43e','#f0780d')
  const tail=c.createLinearGradient(42,0,244,0)
  tail.addColorStop(0,'rgba(32,60,160,0)')
  tail.addColorStop(.58,hot?'#0953c5bb':'#a43409a0')
  tail.addColorStop(1,'#ffd545')
  gild(c,'M42-26 Q142-86 247 8 Q148-15 45 24 Q74 8 134-18 Q82-30 42-26Z',tail)
  gild(c,'M59-52 Q178-58 248 9 Q175-15 122 19 L148-10 Q95-5 54 15 Q91-13 132-22 Q98-42 59-52Z',steel,'#ffda6b',1.5)
  gild(c,'M67-50 Q174-50 246 8 Q202-13 156-19 Q132-41 67-50Z','#fffbe2')
  gild(c,'M65 11 Q118-23 217-2 Q159-12 136 9 L149-12Z',hot?'#80ffff':'#fff3a0')
  gild(c,'M60-58 Q163-72 228-12 M84 23 L127 7 L112 22',null,hot?'#96ffff':'#ffef88',2)
  if(hot){
   gild(c,'M90-69 Q166-86 206-37 L161-57 L176-43Z','#47eaff','#eaffff')
   gild(c,'M86 32 Q141 11 198 8 Q165 15 125 42 L138 26Z','#2585ff','#86faff')
  }
  if(!calm){
   c.globalCompositeOperation='lighter'
   gleam(c,226,0,39,hot?'49,146,255':'241,109,8')
   flare(c,238,4,18+Math.sin(t*.022)*4)
  }
  c.restore()
 }
 c.restore()
 if(hit&&t>=0&&!calm){
  // A short shock pulse followed by ballistic fragments, only on confirmed contact.
  c.globalAlpha*=clamp01((505-t)/238)
  if(t<120){
   c.save();c.globalAlpha*=1-t/120
   c.globalCompositeOperation='lighter'
   gleam(c,142,0,hot?134:97,'255,196,61')
   flare(c,139,0,82);c.restore()
  }
  for(let i=0;i<(hot?52:36);i++){
   const p=(i*.618034)%1,v=clamp01((t-p*55)/(235+i%7*38))
   if(v<=0||v>=1)continue
   const a=((i*13%37)/37-.5)*2.68,r=89+p*126+(33+(i*11)%72)*v
   const x=r*Math.cos(a),y=r*Math.sin(a)-4*v*(1-v)*(12+i%5*6)+25*v*v
   if(i%6===0)flare(c,x,y,8*(1-v))
   else {
    c.beginPath();c.moveTo(x,y);c.lineTo(x-(1-v)*17*Math.cos(a),y-(1-v)*16*Math.sin(a))
    c.strokeStyle=hot&&i%3===0?'#a8faff':i%2?'#fffbe3':'#ffc634'
    c.lineWidth=(1-v)*3+.3;c.stroke()
   }
  }
 }
 c.restore()
}
