// Two cuts authored on the existing articulated wolf. Units of 10 ms.
// Plant the lead boot, pull the off axe down, then drive the near axe up.
const fangKeys=[
 [0,0,0,8,3,0,0,141.2,128,14,45.2,31,-14,0,0],
 [6,-10,6,2,1,5,-4,156,140,25,9,-28,-50,-6,0],
 [12,-14,-3,-6,-4,14,-14,158,138,27,-22,-52,-75,-9,0],
 [16,0,1,5,2,22,-18,150,124,33,-18,-39,-59,-14,.11],
 [22,32,19,24,12,26,-12,119,80,54,12,-1,2,-29,.74],
 [28,36,31,25,10,26,4,95,57,44,46,20,38,-32,1],
 [32,31,33,21,8,26,18,74,41,31,52,29,52,-23,1],
 [39.5,43,10,19,1,26,53,24,-8,-14,74,44,48,-37,1],
 [46,34,-8,4,-7,26,47,2,-31,-61,68,48,34,-32,1],
 [52,24,-6,-1,-6,25,38,8,-27,-55,59,40,14,-16,1],
 [61,9,4,4,0,17,19,43,15,-10,52,36,-3,5,1],
 [70,2,7,9,4,4,4,106,86,22,46,32,-10,7,.29],
 [78,0,0,8,3,0,0,141.2,128,14,45.2,31,-14,0,0]
]
const sat=x=>Math.min(1,Math.max(0,x)),tau=Math.PI*2
function flameGlow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color+'ef');g.addColorStop(.42,color+'71');g.addColorStop(1,color+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function sigil(c,t,calm,hot){
 const fade=sat((755-t)/260)*sat(t/65)
 c.save()
 const size=(1-.61*sat(1-t/156)**3)*(hot?1.15:1)
 c.scale(size,size*.42)
 c.globalAlpha*=fade*(calm?.6:1)
 c.rotate(calm?0:t*.0016)
 flameGlow(c,0,0,410,'#f34104')
 c.beginPath()
 for(const r of [254,262,318,330]){c.moveTo(r,0);c.arc(0,0,r,0,tau)}
 for(let n=0;n<2;n++){
  c.moveTo(255,0);c.lineTo(0,-255);c.lineTo(-255,0);c.lineTo(0,255);c.closePath()
  c.rotate(tau/8)
 }
 for(let n=0;n<24;n++){
  c.rotate(tau/24)
  if(n%3===0){
   c.moveTo(211,0);c.lineTo(295,29);c.lineTo(365,0);c.lineTo(295,-29);c.closePath()
   c.moveTo(263,0);c.lineTo(299,12);c.lineTo(329,0);c.lineTo(299,-12);c.closePath()
  }else{
   c.moveTo(276,-18);c.lineTo(305,0);c.lineTo(276,17);c.lineTo(290,0);c.closePath()
   c.moveTo(303,-24);c.lineTo(280,-38);c.moveTo(303,24);c.lineTo(280,38)
  }
 }
 c.lineJoin='round'
 for(const [w,col] of [[17,'#ff2d007d'],[9,'#ff6600'],[4,'#fff186']]){
  c.lineWidth=w;c.strokeStyle=col;c.stroke()
 }
 c.restore()
 if(calm)return
 c.save();c.globalAlpha*=fade
 for(let i=0;i<26;i++){
  const a=t*.002+i*2.4,h=(i*.38197+t*.0025)%1
  const x=Math.cos(a)*309*size,y=Math.sin(a)*120*size
  c.fillStyle=i%2?'#ffc53f':'#ff5615'
  c.beginPath();c.moveTo(x,y-85*h);c.lineTo(x+5,y-85*h-14);c.lineTo(x+12,y-85*h-44*(1-h));c.lineTo(x-4,y-85*h-9);c.fill()
 }
 c.restore()
}
function edge(c,r,far,w){
 if(!w)return
 const arm=far?r.left:r.right,ax=axeMount(1,arm,far,r.attack),a=ax.angle*Math.PI/180
 const d=ax.width*(ax.offset+154*ax.size)
 c.save();c.translate(arm.hand.x,arm.hand.y);c.rotate(a);c.translate(d,0)
 c.globalAlpha*=w
 flameGlow(c,0,0,111,'#ff5700')
 c.beginPath();c.moveTo(-39,-79);c.quadraticCurveTo(39,-72,23,1);c.quadraticCurveTo(30,64,-43,84)
 c.strokeStyle='#ffa414';c.lineWidth=10;c.stroke();c.strokeStyle='#fffad1';c.lineWidth=4;c.stroke()
 c.restore()
}

// Local x follows the cut. The moving knife-edge leaves a tapered burning wake.
function cleave(c,t,up,calm){
 const age=t-(up?295:125),u=sat(age/(up?140:144))
 const fade=sat(((up?720:680)-t)/195)
 if(!u||!fade)return
 c.save()
 c.globalAlpha*=fade
 c.rotate(up?-.665:.665)
 const lo=-381+(1-fade)*245,hi=-380+815*u,end=hi-lo
 const py=v=>52*v*(1-v)+17*v
 const width=(up?1.16:1)*sat(u*2.7)*(.5+.5*fade)
 c.translate(lo,0)
 function shape(w,rag,col){
  c.beginPath()
  for(const side of [1,-1]){
   for(let k=0;k<=44;k++){
    const v=side===1?k/44:1-k/44
    const flick=rag*Math.sin(k*18.6+side*9+t*.032)**8
    const h=Math.sin(Math.PI*v)**.78*width*(w+flick)
    c.lineTo(v*end-flick*1.2,py(v)+h*side)
   }
  }
  c.closePath();c.fillStyle=col;c.fill()
 }
 shape(81,33,'#ff29003a')
 shape(52,35,'#e31900a8')
 if(!calm){
  // Hooks peeling off the cut, all with the same trailing direction.
  for(let i=1;i<15;i++){
   const v=i/16,x=v*end,y=py(v),s=i%2===0?1:-1
   const h=(56+67*Math.sin(t*.015+i*7)**2)*s*Math.sin(Math.PI*v)*width
   c.beginPath();c.moveTo(x+50,y)
   c.bezierCurveTo(x+2,y+h*.82,x-72,y+h*.36,x-96,y+h)
   c.quadraticCurveTo(x-76,y+h*.15,x-52,y)
   c.fillStyle=i%3?'#ff5800':'#ffac0b';c.fill()
  }
 }
 shape(36,28,'#ff6000');shape(24,18,'#ffbd17');shape(13,6,'#fff380');shape(6,0,'#fffff7')
 c.lineWidth=4;c.strokeStyle='#fff2a9'
 for(const sign of [1,-1]){
  c.beginPath();c.moveTo(4,sign*32);c.quadraticCurveTo(end*.38,sign*96+20,end,21+sign*18);c.stroke()
 }
 if(u<1)flameGlow(c,end,14,112,'#ffda38')
 c.restore()
}
function impactFang(c,age,second,calm){
 const life=sat(age/(second?361:295))
 if(age<0||life===1)return
 c.save()
 c.globalAlpha*=(1-life)*(calm?.47:1)
 if(!second)c.scale(.69,.69)
 flameGlow(c,0,0,235,'#ff9300')
 c.rotate(second?.12:-.23)
 for(let i=0;i<(calm?6:32);i++){
  c.rotate(2.4)
  const d=(1-(1-life)**2)*(120+(i*43)%300)
  const h=5+i%7,w=(18+(i*27)%63)*(1-life)
  c.fillStyle=['#ff7b12','#fff8af','#ff3907','#ffd738'][i%4]
  c.beginPath();c.moveTo(d-w,0);c.lineTo(d,h);c.lineTo(d+w*.3,0);c.lineTo(d-4,-h*.75);c.fill()
 }
 c.fillStyle='#fffee3'
 for(let i=0;i<8;i++){
  c.rotate(tau/8);c.beginPath();c.moveTo(-8,-16);c.lineTo((i%2?110:224)*sat(1-age/174),0);c.lineTo(-8,16);c.fill()
 }
 c.restore()
}
function paintFang(c,rig,attack,actor,now,calm){
 const t=Math.max(0,(now-attack.startAt)*1000),r=strike(1,t/10,fangKeys)
 const shot=Fang.cast(actor),hot=shot?.reach>210
 const a=attack.angle??0,front=Math.abs(Math.cos(a)),power=hot?1.3:1
 sigil(c,t,calm,hot)
 rig.paint(c,1,r)
 edge(c,r,true,sat((t-20)/76)*sat((360-t)/100))
 edge(c,r,false,sat((t-165)/96)*sat((575-t)/120))
 c.save()
 c.translate((94+298*front)*power,-146+Math.sin(a)*302*power)
 c.scale((.79+.21*front)*power,power)
 if(!calm){
  // Fire curls off the wake, leaving a brief shower of ash on the backswing.
  c.save();c.globalAlpha*=sat((t-145)/121)*sat((750-t)/215)
  for(let j=0;j<26;j++){
   const up=j%2,elapsed=t-(up?298:126),v=(j*13.614)%1
   const k=sat((elapsed-v*140)/355)
   if(k<=0||k>=1)continue
   const x=(v-.5)*595+(up?-1:1)*k*70,y=(up?-1:1)*(v-.5)*456-123*k
   const h=(50+82*Math.cos(j*8)**2)*Math.sin(Math.PI*k),w=h*.24
   c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x-w*2,y-h*.45,x+w,y-h*.45,x-w*.8,y-h)
   c.bezierCurveTo(x+w*1.6,y-h*.6,x+w,y-h*.27,x,y)
   c.fillStyle=j%3?'#ff5900df':'#ffaf00e0';c.fill()
   c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x-w,y-h*.2,x,y-h*.57)
   c.quadraticCurveTo(x+w*.76,y-h*.16,x,y);c.fillStyle='#ffe15a';c.fill()
   c.fillRect(x+14,y-h-32*k,9,13)
  }
  c.restore()
  c.save();c.globalAlpha*=sat((t-90)/160)*sat((690-t)/210)*.68
  flameGlow(c,0,0,336,'#fa3100');c.restore()
 }
 cleave(c,t,false,calm);cleave(c,t,true,calm)
 if(shot)for(const [i,hit] of shot.totals.entries()){
  if(hit)impactFang(c,performance.now()-hit.at,i===1,calm)
 }
 c.restore()
}
