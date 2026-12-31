// Timelines use the same joint order as the two-handed Warrior II rig. Times in ms.
const stand=t=>[t,0,0,0,0,0,0,126,100,34,68,19,-7,0,0]
const crouch=t=>[t,-14,32,-7,-2,20,-13,151,123,8,46,-15,-12,-16,0]
const high=t=>[t,-9,9,-12,-8,48,-10,219,246,-133,54,-13,-16,-15,0]
const slam=t=>[t,54,54,30,12,56,57,408,390,37,77,-12,24,44,0]
const royalKeys={
 [Kit.bash]:[stand(0),crouch(112),
  [207,12,24,19,3,46,-14,178,155,-15,10,-26,-14,28,0],
  [330,43,39,26,6,56,-26,156,138,-9,15,-24,-2,43,0],
  [381,44,37,23,7,56,-26,152,133,-6,12,-22,-5,42,0],
  [496,7,22,-5,-3,50,-14,107,81,10,35,-27,-14,-8,0],stand(806)],
 [Kit.guard]:[stand(0),crouch(134),
  [289,12,19,3,-7,39,-15,116,81,12,-32,-60,-12,14,0],
  [360,20,42,13,4,45,-18,104,66,18,5,-17,-11,23,0],
  [598,8,28,9,1,44,-12,107,70,23,24,-18,-5,12,0],stand(875)],
 [Kit.roar]:[stand(0),crouch(170),
  [332,-19,8,-12,-12,32,-8,196,256,-98,3,-26,-22,-17,0],
  [509,-10,7,-13,-11,44,-11,214,261,-89,18,-22,-18,-23,0],
  [634,24,26,13,5,52,34,326,317,-18,66,-8,5,33,0],
  [715,32,31,17,7,52,41,365,354,-9,69,0,11,30,0],
  [880,14,22,11,4,30,13,429,405,12,57,-7,8,18,0],stand(1150).map((v,i)=>i===7||i===8?v+360:v)],
 [Kit.king]:[stand(0),crouch(136),high(326),high(438),
  [518,17,9,1,0,56,27,283,302,-96,47,0,-2,18,0],
  slam(586),slam(680),
  [855,46,49,25,10,56,51,420,395,39,69,-18,16,19,0],
  [995,34,38,11,-2,56,40,401,374,21,53,-20,1,39,0],
  [1140,10,19,-4,-3,48,11,398,364,4,43,-23,-9,14,0],
  [1300,4,13,3,0,28,3,452,422,23,59,1,-4,9,0],stand(1530).map((v,i)=>i===7||i===8?v+360:v)]
}
function royalPose(c,rig,a,now,calm){
 const t=Math.max(0,(now-a.startAt)*1000),id=a.move.moveId
 const pose=strike(2,t,royalKeys[id]),age=t-a.move.beats[0].atMs
 const face=Math.atan2(Math.sin(a.angle||0),Math.abs(Math.cos(a.angle||0)))
 const final=id===Kit.king,light=id===Kit.roar,ward=id===Kit.guard
 const impact=age-(final&&age>=402?402:light?339:0)
 const sign=light?'#bd88ff':ward?'#7affef':'#ffcc57'
 const strength=final?Kit.spent():0
 c.save()
 c.scale(1/scale,1/scale)
 c.lineJoin='round';c.lineCap='round'
 drawSeal(c,t,a.move.durationMs,sign,final?177:light?137:104,calm)
 if(ward)citadel(c,age,calm)
 else if(final)kingGround(c,t,strength,calm)
 else if(light)storm(c,t,face,calm)
 else chargeTrail(c,t,calm)
 c.restore()
 c.save()
 if(!calm){
  if(final)c.translate(0,-172*Math.sin(Math.PI*clamp01((t-179)/397))**1.6)
  if(impact>0&&impact<142)c.translate(-18*(1-impact/142)**2,7*(1-impact/142))
 }
 rig.paint(c,2,pose)
 if(ward||id===Kit.bash)shieldCrown(c,pose.left.hand,age-42,ward,calm)
 else swordFire(c,pose,Math.max(0,t-185),a.move.beats[0],light,calm)
 c.restore()
 c.save();c.scale(1/scale,1/scale)
 c.lineJoin='round';c.lineCap='round'
 if(id===Kit.bash)bulwark(c,age,face,calm)
 if(final)kingFront(c,t,strength,calm)
 if(light&&impact>=0)blast(c,110*Math.cos(face),110*Math.sin(face)-30,impact,'#ce7dff',calm,114)
 c.restore()
}
function drawSeal(c,t,ms,col,size,calm){
 c.save()
 c.globalAlpha*=clamp01(t/125)*clamp01((ms-t)/320)*.93
 c.scale(1,.47)
 c.rotate(calm?0:t*.0014)
 const r=size*(.48+.52*(1-(1-clamp01(t/266))**3))
 gleam(c,0,0,r*1.23,'84,57,147')
 for(let i=0;i<16;i++){
  c.rotate(tau/16)
  for(const [a,w,color] of [[1,2,col],[.94,1,'#fffbc0'],[.72,2,col]]){
   c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r*a,.018,.373);c.stroke()
  }
  c.save();c.translate(r*.83,0);c.scale(r/115,r/115)
  gild(c,i%2?'M-4-10 L5-5 L-3 0 L4 6 L-6 10':'M-7 0 L0-8 L7 0 L0 8Z',null,'#ffe69a',1.9)
  if(i%4===0)gild(c,'M10 0L20-8L53 0L20 8Z',col,'#fffee3',2)
  c.restore()
 }
 c.restore()
}
function blast(c,x,y,t,col,calm,r){
 if(t<0||t>410)return
 c.save();c.translate(x,y)
 const f=t/410,u=1-(1-f)**3
 c.globalAlpha*=(1-f)**1.35*(calm?.46:1)
 gleam(c,0,0,r*.9,'255,156,46')
 for(let i=0;i<14;i++){
  c.rotate(tau/14)
  const d=r*(.75+.25*Math.sin(19*i))*u
  c.beginPath();c.moveTo(d*.74,0);c.lineTo(d,-5*(1-f));c.lineTo(d+27,0);c.lineTo(d,5*(1-f))
  c.fillStyle=i%2?col:'#fffed4';c.fill()
 }
 if(!calm)flare(c,0,0,r*.75*(1-f)**3)
 c.restore()
}
function chargeTrail(c,t,calm){
 if(t<82||t>580||calm)return
 c.save();c.globalAlpha*=clamp01((t-82)/155)*clamp01((580-t)/215)
 for(let i=0;i<12;i++){
  const x=-((t*.6+i*52)%187),y=-6-(i*41%111)
  c.beginPath();c.moveTo(x-70,y);c.lineTo(x+16,y-6);c.lineTo(x+72,y-4)
  c.fillStyle=i%3?'#ffc75a':'#fffada';c.fill()
 }
 c.restore()
}
function bulwark(c,t,a,calm){
 const u=clamp01((t+218)/218),out=clamp01(t/362)
 const x=130*Math.cos(a),y=87*Math.sin(a)
 c.save()
 c.translate(x,y-54)
 c.globalAlpha*=clamp01(u*2)*(1-out**2)*.9
 c.scale(.4+.63*u,.4+.67*u)
 c.rotate(.12-.23*u)
 gleam(c,0,0,155,'227,128,11')
 const brass=goldRamp(c,-88,76,'#fffbc3','#ffba37','#c2500a','#ffbe36','#ffede3')
 const blue=goldRamp(c,-64,70,'#1d487d','#063678','#182246','#4474b2')
 gild(c,'M-61-58 L0-92 L63-58 L58 6 Q54 53 0 89 Q-54 55-58 6Z',brass,'#fff6b4',3)
 gild(c,'M-50-51 L0-76 L50-51 L45 7 Q44 40 0 74 Q-44 40-45 7Z',blue,'#fff5ae',2)
 gild(c,'M-45-45L0-71V62L-30 26Z','#8fcbff42')
 gild(c,'M-33-36L-19-23 L0-50 L19-23 L33-36 L26-8 L35 5 L16 1 L0 38 L-16 1 L-35 5 L-26-8Z',brass,'#ffeb99',2)
 gild(c,'M-19-16 L0-4 L19-16 L12 1 L0 15 L-12 1Z','#562413')
 gild(c,'M-3 2L0-11L5 2L0 8Z','#fffed6')
 for(const f of [-1,1]){
  c.save();c.scale(f,1)
  gild(c,'M39-52 L91-81 L71-44 L45-31L86-45L65-12L45-9Z',brass,'#fff4b4')
  c.restore()
 }
 c.restore()
 if(t>=0){
  blast(c,x+38,y-48,t,'#ffcf68',calm,145)
  rubble(c,t,x,y,calm,14)
 }
}
function rubble(c,t,x,y,calm,n){
 if(t<0||t>510||calm)return
 c.save();c.globalAlpha*=clamp01((510-t)/202)
 for(let i=0;i<n;i++){
  const v=clamp01(t/(312+i%6*36)),a=i*2.4,d=26+v*(84+i*57%136)
  c.save();c.translate(x+Math.cos(a)*d,y+Math.sin(a)*d*.5-v*(1-v)*(115+i*69%400))
  c.rotate(a+v*8)
  const s=(1-.57*v)*(.36+i%6*.18)
  c.scale(s,s)
  gild(c,'M-9-6L-1-14L10-8L9 4L-3 12L-12 4Z','#482e35','#ffc65d',1.4)
  gild(c,'M-9-6L-1-14L10-8L1 0Z','#ffb640')
  gild(c,'M1 0L10-8L9 4L-3 12Z','#a65b30')
  c.restore()
 }
 c.restore()
}
function citadel(c,t,calm){
 const u=clamp01((t+260)/337)
 c.save()
 c.globalAlpha*=clamp01(u*2)*clamp01((537-t)/276)
 for(let i=-2;i<=2;i++){
  c.save()
  const r=clamp01(u*1.6-Math.abs(i)*.27)
  c.translate(i*59,-66+12*Math.abs(i))
  c.scale(1,Math.max(.001,r))
  const glass=goldRamp(c,-175,37,'#fff8a8','#4affffb5','#147bf48a','#18299828')
  gild(c,'M-28 51V-70 L-32-117 L-14-105 L0-153 L14-105 L31-117 L27-70 V51Z',glass,'#ffdf7b',2)
  gild(c,'M-21-82L0-105L21-82L0-57Z',null,'#fff8d5',2.5)
  gild(c,'M0-96L9-81L0-67L-9-81Z','#fffbd2')
  if(!calm)flare(c,0,-143,13+r*7)
  c.restore()
 }
 c.restore()
 blast(c,0,-24,t,'#66eeff',calm,155)
}
function storm(c,t,a,calm){
 const x=107*Math.cos(a),y=107*Math.sin(a)
 const k=clamp01((t-66)/252),fade=clamp01((1060-t)/267)
 c.save();c.translate(x,y);c.globalAlpha*=k*fade
 for(let i=0;i<12;i++){
  c.save();c.scale(1,.59);c.rotate(i*tau/12+(calm?0:t*.0016))
  const r=343-224*clamp01((t-246)/377)
  ribbon(c,0,.45,r,13,i%3?'#974ff7':'#ffe77a',-96)
  ribbon(c,0,.44,r,3,'#ffecf7',-96)
  c.restore()
 }
 c.save();c.translate(0,-251);c.scale(1,.25)
 gleam(c,0,0,233,'75,41,169')
 for(let i=0;i<6;i++){c.rotate(tau/6);ribbon(c,.01,.97,159,16,'#e4baff',-28)}
 c.restore()
 for(let i=-2;i<=2;i++){
  const f=t-542-Math.abs(i)*44
  if(f<0||f>331)continue
  c.save();c.globalAlpha*=clamp01((331-f)/166)*(calm?.54:1)
  const j=calm?1:Math.floor(f/63)
  c.beginPath();c.moveTo(i*68,-257)
  for(let h=1;h<10;h++)c.lineTo(i*(68-h*3)+Math.sin(i*4+j+h*h*17)*24,-257+25*h+Math.cos(i+h)*11)
  c.lineTo(i*36,0)
  for(const [color,w] of [['#5d2edd95',26],['#ac6aff',9],['#fffcff',3.5]]){
   c.strokeStyle=color;c.lineWidth=w;c.stroke()
  }
  c.strokeStyle='#f0d4ff';c.lineWidth=1.8
  for(let b=0;b<3;b++){
   const x=i*51,z=-117+35*b
   c.beginPath();c.moveTo(x,z);c.lineTo(x+28,z-24);c.lineTo(x+45,z-22);c.lineTo(x+46+Math.sin(j+b)*28,z-60);c.stroke()
  }
  gleam(c,i*36,-17,87,'140,78,254');c.restore()
 }
 c.restore()
}
function kingGround(c,t,n,calm){
 const u=clamp01((t-586)/219),v=clamp01((t-988)/382)
 const fade=clamp01((1524-t)/335)
 c.save()
 c.globalAlpha*=fade
 c.save();c.scale(1,.81)
 for(let i=0;i<12;i++){
  c.rotate(tau/12)
  if(!u)continue
  c.save();c.rotate(Math.sin(i*57)*.12);c.scale(u*(.88+.12*Math.cos(i*18)),u*(i%2?-1:1))
  const path='M19 0 L89-14 L120 1 L179-19 L209-8 L'+(265+i%4*20)+' -29 M174-18L182-48L234-64'
  gild(c,path,null,'#402438cf',14)
  gild(c,path,null,'#ff7a13',8)
  gild(c,path,null,'#fff8a5',1.8+v*1.8)
  gild(c,'M62-9L120 0L96 2L88 21L82 0ZM175-15L212-12L214-4Z','#ffc02a')
  gild(c,'M86-12 L103-6 L97 0 L83-6Z M175-21L209-14L186-7Z','#391e27')
  c.restore()
 }
 if(v){
  c.save();c.globalAlpha*=1-v
  for(let i=0;i<8;i++){c.rotate(tau/8);ribbon(c,0,.78,322*(1-(1-v)**4),35,'#ffe768',-22)}
  c.restore()
 }
 c.restore()
 if(v)for(let i=0;i<13;i++){
  const a=i*tau/13
  c.save()
  c.translate(Math.cos(a)*251,Math.sin(a)*163)
  const h=Math.sin(v*Math.PI)**.6
  c.rotate(Math.cos(a)*.21);c.scale(.6+h*.44,Math.max(.002,h)*(.56+.1*(i%4)+n*.07))
  const g=goldRamp(c,-227,0,'#fffbd2','#ffda579c','#ff71019e','#fffbdb')
  gleam(c,0,-7,59,'255,151,20')
  gild(c,'M-32-21L-13-99L-5-75L0-239L23-25L28-42L23-4L7 13L-7 8Z',g,'#ffe79b')
  gild(c,'M-34 0 L-49 -22 L-19 -11 L-10 1 L14-7 L40-36 L32-6 L17 7 L0 13Z','#dc6612','#ffeabe',2)
  gild(c,'M-7-56L0-145L12-44L0-23Z','#fffdf5')
  gild(c,'M-7 0L0-157L6 0Z','#fffde8')
  if(!calm)flare(c,0,-194,19)
  c.restore()
 }
 c.restore()
}
function kingFront(c,t,n,calm){
 const appear=clamp01((t-134)/194),drop=clamp01((t-440)/146)**2,burst=clamp01((t-988)/339)
 const gold=goldRamp(c,-320,-36,'#fffaac','#ffac22','#fbf7cf','#ba5812','#fff568')
 c.save();c.translate(135,-87*(1-drop));c.scale(.84,.82)
 c.globalAlpha*=appear*clamp01((1052-t)/307)
 gleam(c,0,-153,145,'248,130,28')
 gild(c,'M0 0L-35-110L-28-211L-40-229H40L28-211L35-110Z',gold,'#ffffd8',3)
 gild(c,'M0-3L-19-119L-12-216H12L19-119Z','#fffde3')
 gild(c,'M0-66L-9-159L0-206L9-159Z','#47bcff')
 gild(c,'M-11-205L-10-279L-25-296L0-329L25-296L10-279L11-205Z',gold,'#fff2a3',2)
 for(const dir of [-1,1]){
  c.save();c.scale(dir,1)
  gild(c,'M0-236L54-257L123-304L100-251L58-231L103-236L78-212L42-217L25-189L0-206Z',gold,'#fffbc5',3)
  gild(c,'M26-231L93-273L77-247Z','#2459ae','#fffccc',2)
  c.restore()
 }
 gild(c,'M0-263L27-229L0-196L-27-229Z','#163276','#ffeb94',5)
 gild(c,'M0-251L15-229L0-208L-15-229Z','#7effff','#fffcdc',2)
 for(let i=0;i<n;i++){
  c.save();c.translate((i-(n-1)*.5)*38,-349)
  gild(c,'M0-15L10 0L0 15L-10 0Z','#9cfdff','#fff4aa',3)
  c.restore()
 }
 if(!calm)flare(c,0,-226,18+12*Math.sin(t*.023))
 c.restore()
 blast(c,91,-22,t-586,'#ffe78f',calm,132)
 blast(c,0,-41,t-988,'#70ebff',calm,266)
 rubble(c,t-586,73,0,calm,22)
 rubble(c,t-988,0,0,calm,31)
 if(t>988&&t<1327&&!calm){
  c.save();c.globalAlpha*=1-burst;c.globalCompositeOperation='lighter'
  gleam(c,0,-20,165+n*22,'230,138,44')
  c.restore()
 }
}
