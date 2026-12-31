// Keys in 10 ms. Plant the off foot, take the sword back past the mantle,
// then drive shoulder, elbow and wrist through one weighty lateral cut.
const sunKeys=[
 [0,0,0,0,0,0,0,126,100,34,68,19,-7,0,0],
 [9,-9,11,-5,-3,6,-8,146,121,8,52,6,-12,-6,0],
 [18,-22,19,-13,-6,19,-18,181,184,-65,28,-15,-23,-14,0],
 [23,-20,19,-12,-6,32,-20,191,211,-100,24,-20,-23,-16,0],
 [28,-6,21,-4,-2,50,-10,224,255,-112,42,-6,-13,-10,0],
 [33,22,26,10,4,56,29,316,328,-58,68,0,6,11,0],
 [36.5,43,31,18,7,56,57,374,359,-4,81,-4,18,28,0],
 [41,43,31,18,7,56,57,374,359,-4,81,-4,18,28,0],
 [49,49,40,25,10,56,39,418,396,31,83,4,19,40,0],
 [57,41,34,20,7,55,22,439,401,38,72,5,13,39,0],
 [72,17,19,6,2,31,12,465,424,19,65,11,1,17,0],
 [85,3,5,2,0,5,3,482,452,28,65,18,-5,2,0],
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
 rig.paint(c,2,pose)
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
 const w=(hot?67:51)*(1-.39*release)
 const grad=c.createRadialGradient(0,0,rad-w*1.4,0,0,rad+4)
 grad.addColorStop(0,hot?'#124fd100':'#ff930000')
 grad.addColorStop(.5,hot?'#144cd4cf':'#f46a04bd')
 grad.addColorStop(.84,'#ffbe2a');grad.addColorStop(1,'#ffffbd')
 ribbon(c,start,end,rad,w*1.38,grad,4)
 ribbon(c,start,end,rad-3,w*.31,'#fffed5',4)
 ribbon(c,start,end,rad-13,4,'#fff38a',-6)
 ribbon(c,start,end,rad-38,6,hot?'#9bfcff':'#ffbf43',18)
 ribbon(c,start,end,rad-61,2.4,'#fff8ba',38)
 ribbon(c,start,end,rad+6,2.6,'#fff2a0',-4)
 for(let j=-1;j<=1;j++){
  const a=j*.48
  if(a>end||a<start)continue
  c.save();c.rotate(a)
  const long=j?51:81
  c.beginPath();c.moveTo(rad-8,-15);c.quadraticCurveTo(rad-30,0,rad-long,10)
  c.quadraticCurveTo(rad-26,9,rad-8,6);c.closePath()
  c.fillStyle='#fff6a0';c.fill()
  c.restore()
 }
 if(hot){
  ribbon(c,start,end,rad-80,14,'#4bcbff',-17)
  ribbon(c,start,end,rad-81,5,'#e9ffff',-17)
 }
 if(!calm){
  c.globalCompositeOperation='lighter'
  for(let i=0;i<11;i++){
   const a=start+(end-start)*i/10
   gleam(c,(rad-6)*Math.cos(a),(rad-6)*Math.sin(a),hot?32:26,'141,69,8')
  }
 }
 c.restore()
 if(hit&&t>=0&&!calm){
  // Three jagged light trails rush out from the blade toward the impact.
  const pulse=clamp01(t/228)
  if(pulse<1){
   c.save()
   c.globalAlpha*=(1-pulse*pulse)*.96
   c.globalCompositeOperation='lighter'
   for(let i=-1;i<=1;i++){
    const from=62+pulse*73,to=rad-10-i*i*9
    c.save();c.rotate(.32*i)
    const line=c.createLinearGradient(from,0,to,0)
    line.addColorStop(0,'rgba(255,164,23,0)')
    line.addColorStop(.5,hot?'#399bff':'#de7908')
    line.addColorStop(1,'#fffcad')
    c.fillStyle=line
    c.beginPath();c.moveTo(from,0)
    c.quadraticCurveTo(to-40,-4+i*21,to,-11)
    c.lineTo(to+6,2);c.lineTo(to-33,3)
    c.lineTo(to-17,6);c.quadraticCurveTo(to-50,6+i*13,from,0);c.fill()
    gleam(c,to,0,i?28:45,hot?'57,115,194':'214,100,8')
    flare(c,to,0,i?16:29)
    c.restore()
   }
   c.restore()
  }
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
