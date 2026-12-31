// frame, root, drop, lean, gaze, step, coil, near and far arm chains, cloth, grip
const leapKeys=[
 [0,0,0,8,3,0,0,141,128,14,45,31,-14,0,0],
 [8,-12,21,2,0,7,-6,163,155,28,29,4,-39,-5,0],
 [17,-17,35,19,8,13,-12,172,166,22,12,-24,-58,-13,0],
 [22,16,21,32,10,22,-8,166,166,14,13,-4,-27,-37,0],
 [31,39,4,33,6,26,-10,157,178,5,8,-9,-14,-50,0],
 [39,44,11,29,6,26,5,143,119,23,0,-17,-29,-52,.07],
 [44,29,21,23,4,26,19,113,71,53,4,-22,-42,-41,.65],
 [48,38,36,26,10,26,41,53,17,4,32,13,7,-32,1],
 [54,32,30,15,1,25,54,9,-4,-23,64,43,36,-28,1],
 [60,25,16,4,-5,24,36,0,-12,-40,76,56,49,-9,1],
 [66,19,12,3,-4,20,26,7,-9,-35,63,46,24,9,1],
 [75,10,15,5,0,13,12,38,22,-6,49,27,-6,15,1],
 [86,2,9,10,5,5,5,104,86,23,44,32,-12,6,.28],
 [96,0,0,8,3,0,0,141,128,14,45,31,-14,0,0]
]
// A gust forms a running wolf profile out of a single stream of wind.
// The head unravels into the outer arc on contact.
const wolfInk=[
 ['#075071','M-478 46 Q-291 14 -197 -78 L-277 -76 L-134 -125 -199 -202 -58 -167 Q-6 -153 35 -115 L134 -89 158 -52 246 -14 219 22 127 13 78 34 179 56 128 90 26 75 -46 111 -30 61 Q-146 145 -332 149 L-207 67 -392 107 -286 48Z'],
 ['#079ba8','M-411 27 Q-270 9 -165 -90 L-226 -79 -78 -128 -136 -171 -45 -147 33 -101 121 -79 147 -43 227 -11 206 9 109 -1 63 26 -87 69 -8 5 Q-135 83 -276 101 L-173 25Z'],
 ['#39e5cd','M-321 22 L-118 -58 -186 -62 -31 -95 -148 -165 -36 -141 36 -95 127 -74 146 -36 218 -9 166 -4 123 -22 91 -14 20 -61 -65 -32 4 -32 -181 53 -125 5Z'],
 ['#b1fff1','M-441 -8 Q-285 -20 -104 -111 L-147 -171 -32 -143 42 -101 139 -80 162 -49 111 -63 91 -47 22 -81 -81 -66 -48 -89Z'],
 ['#ecfffb','M-211 -212 -48 -171 39 -113 -61 -151 -158 -178 -90 -117 -259 -73 -124 -125Z M147 -46 248 -16 198 -8 113 -22Z M33 28 116 55 183 53 125 78Z M-356 150 -96 47 -176 116Z'],
 ['#042d4e','M-38 -71 105 -33 87 -11 38 -19Z M198 -18 250 -14 222 17 200 14Z M45 21 132 -5 196 9 98 20 145 48Z'],
 ['#ffbc31','M12 -54 96 -33 73 -21 47 -27Z'],
 ['#ffffea','M26 -47 88 -34 59 -31Z M135 3 164 7 143 38Z M106 9 122 6 119 23Z M-277 74 -23 -6 -85 30 Z']
].map(([color,path])=>[color,new Path2D(path)])
function spirit(c,t){
 c.save()
 c.globalAlpha*=sat((t-90)/118)*sat((637-t)/176)
 const grow=.78+.76*sat((t-88)/150)
 c.translate(280+sat((t-185)/292)*82,-246-21*Math.sin(t*.013))
 c.scale(grow,grow)
 c.lineWidth=7;c.strokeStyle='#9cfff0';c.lineJoin='round'
 flameGlow(c,18,-30,298,'#18ffc7')
 c.stroke(wolfInk[0][1])
 for(const [ink,path] of wolfInk){c.fillStyle=ink;c.fill(path)}
 c.fillStyle='#fff4af';c.beginPath();c.moveTo(81,-32);c.lineTo(-147,-61);c.lineTo(46,-30);c.fill()
 flameGlow(c,67,-35,48,'#ffcf3f')
 c.restore()
}
function pawSeal(c,t,calm){
 c.save()
 const pop=1-(1-sat(t/154))**3
 c.globalAlpha*=sat(t/65)*sat((396-t)/190)*(calm?.55:1)
 c.scale(pop,pop*.45)
 flameGlow(c,0,0,430,'#00d7b5')
 c.rotate(calm?0:t*.003)
 c.beginPath()
 for(const r of [238,252,319,332]){c.moveTo(r,0);c.arc(0,0,r,0,tau)}
 for(let i=0;i<12;i++){
  c.rotate(tau/12)
  c.moveTo(277,-34);c.lineTo(306,0);c.lineTo(277,34);c.lineTo(289,0);c.closePath()
  if(i%3===0){
   c.moveTo(191,0);c.lineTo(283,-54);c.lineTo(390,0);c.lineTo(283,54);c.closePath()
   c.moveTo(238,0);c.lineTo(0,238)
  }
 }
 c.lineJoin='round'
 for(const [w,col] of [[22,'#007188aa'],[12,'#21fbcf'],[5,'#fcffe1']]){
  c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 c.restore()
}

// Project the gust along the path. Streaks grow only as far as we actually travel.
function jet(c,t,len,calm){
 const alpha=sat((t-155)/90)*sat((754-t)/306)
 if(alpha<=0||!len)return
 c.save()
 c.globalAlpha*=alpha
 c.translate(0,-124)
 for(let j=0;j<(calm?4:13);j++){
  const s=j%2?1:-1
  const y=s*(20+j*11),x=-Math.min(1360,len)*(.85+.15*Math.sin(j*19+t*.015))
  const w=calm?6:j%4===0?72:35
  const g=c.createLinearGradient(x,0,75,0)
  g.addColorStop(0,'#00988f00')
  g.addColorStop(.44,j%3?'#20ffd898':'#ffc149b8')
  g.addColorStop(.85,j%3?'#affff7':'#fffedf')
  g.addColorStop(1,'#38fbf7aa')
  c.fillStyle=g;c.beginPath()
  c.moveTo(x,y*1.49);c.quadraticCurveTo(x*.32,y*.62,128,y)
  c.quadraticCurveTo(x*.32,y*.62+s*w,x,y*1.49);c.fill()
 }
 c.restore()
}
// Hand-painted silhouette, dark undersides and a pale broken rim. Half the
// elliptical blade passes behind the body and the other half crosses the front.
function windBlade(c,age,front,calm){
 const f=sat(age/477),out=sat((1-f)*1.95)
 if(!f||!out)return
 c.save()
 c.globalAlpha*=out*sat(age/67)
 const radius=172+412*(1-(1-sat(age/196))**3)
 c.translate(0,-105+48*f);c.scale(1,.48)
 c.beginPath();c.rect(-850,front?0:-1100,1700,1100);c.clip()
 const tip=age*.015-1
 for(let j=0;j<2;j++){
  c.save()
  c.rotate(tip+j*Math.PI)
  for(const [width,ink] of [[232,'#04768474'],[156,'#036785'],[133,'#06b8b3'],[91,'#4afce3'],[44,'#fffac1'],[11,'#ffffff']]){
   c.beginPath()
   c.arc(0,0,radius,-3.11,0)
   for(let k=0;k<=42;k++){
    const v=k/42,a=-3.11*v,r=radius-width*Math.sin(Math.PI*v)**.72*(1.2-.62*v)
    c.lineTo(r*Math.cos(a),r*Math.sin(a))
   }
   c.fillStyle=ink;c.fill()
  }
  c.lineCap='round'
  for(let k=0;k<6;k++){
   c.beginPath();c.arc(0,0,radius+32+k*13,-3+k*.6,-1.84+k*.56)
   c.strokeStyle=k%2?'#fff9b1':'#33ffdf';c.lineWidth=k%2?4:9;c.stroke()
  }
  c.restore()
 }
 c.restore()
}
function land(c,age,calm){
 const k=sat(age/474)
 if(!k||k>=1)return
 const r=sat(age/100)
 c.save()
 c.globalAlpha*=sat((1-k)*2)
 c.scale(r,r*.47)
 flameGlow(c,0,0,626,'#00b0b9')
 c.beginPath()
 for(let j=0;j<12;j++){
  c.rotate(tau/12)
  const h=276+Math.sin(j*32)*95
  c.moveTo(64,0);c.lineTo(h*.65,30);c.lineTo(h,-24)
  c.lineTo(h+160,8);c.lineTo(h+13,-3);c.lineTo(h+70,85)
  c.lineTo(h-12,8);c.lineTo(h*.63,63);c.closePath()
 }
 c.fillStyle='#1c1b24ec';c.fill();c.strokeStyle='#a6ffec';c.lineWidth=4;c.stroke()
 c.restore()
 if(calm)return
 c.save()
 c.globalAlpha*=sat(2-2*k)
 for(let i=0;i<53;i++){
  const a=2.4*i,d=(130+((i*197)%428))*(1-(1-k)**3)
  const rock=i%4===0,h=rock?114:194
  c.save();c.translate(Math.cos(a)*d,Math.sin(a)*d*.42-h*(i%7+3)*.12*4*k*(1-k))
  c.rotate(a+4*k)
  if(rock){
   c.scale(1+(i%5)*.18,1)
   c.fillStyle='#362635';c.beginPath()
   c.moveTo(-22,0);c.lineTo(-6,-26);c.lineTo(15,-12);c.lineTo(18,7);c.lineTo(-5,14);c.fill()
   c.beginPath();c.moveTo(-22,0);c.lineTo(-6,-26);c.lineTo(15,-12);c.fillStyle='#b19068';c.fill()
  }else{
   c.fillStyle=i%3?'#adfff2':'#ffeb80'
   c.beginPath();c.moveTo(-44,0);c.lineTo(0,7);c.lineTo(28,0);c.lineTo(0,-7);c.fill()
  }
  c.restore()
 }
 c.restore()
}
function paintLeap(c,rig,attack,actor,now,calm){
 const t=Math.max(0,(now-attack.startAt)*1000),age=t-445
 const shot=Fang.cast(actor),path=shot?.wolf?shot.path:null
 const pose=strike(1,t/10,leapKeys)
 const angle=attack.angle??0,cos=Math.cos(angle),sin=Math.sin(angle)
 const travel=path?Math.min(Math.hypot(path.toX-path.x,path.toY-path.y),Math.hypot(actor.wx-path.x,actor.wy-path.y))/scale:0
 if(t<396){
  c.save();c.translate(-travel*Math.abs(cos),-travel*sin);pawSeal(c,t,calm);c.restore()
 }
 c.save();c.rotate(Math.atan2(sin,Math.abs(cos)));jet(c,t,travel,calm);c.restore()
 land(c,t-475,calm)
 if(!calm&&age>0&&age<468){
  const u=sat(age/468),w=1-(1-sat(age/199))**3
  c.save()
  c.globalAlpha*=sat(u*7)*sat((1-u)*1.75)
  for(const side of [-1,1]){
   c.save();c.scale(side,1)
   for(let j=0;j<7;j++){
    const x=w*(230+j*52),y=Math.sin(j*2)*80,ht=(125+250*Math.sin(j*4+1)**2)*Math.sin(u*Math.PI)**.64
    const bow=(59+j*18)*w
    c.beginPath();c.moveTo(x-62,y);c.bezierCurveTo(x+bow,y-ht*.52,x-41,y-ht*.56,x+bow,y-ht)
    c.quadraticCurveTo(x+bow*.1,y-ht*.52,x+64,y);c.closePath()
    const g=c.createLinearGradient(x,y,x+bow,y-ht)
    g.addColorStop(0,'#01678226');g.addColorStop(.37,'#00d5bdcd');g.addColorStop(1,'#edfffd10')
    c.fillStyle=g;c.fill()
    c.beginPath();c.moveTo(x+3,y);c.quadraticCurveTo(x+8,y-ht*.68,x+bow,y-ht)
    c.quadraticCurveTo(x+36,y-ht*.57,x+35,y);c.fillStyle=j%3?'#a0ffefba':'#ffda71df';c.fill()
   }
   c.restore()
  }
  c.restore()
 }
 windBlade(c,age,false,calm)
 if(!calm){
  c.save();c.translate(-160*Math.abs(sin),sin*290)
  c.rotate(sin*.54)
  spirit(c,t)
  c.restore()
 }
 const lift=Math.sin(Math.PI*sat((t-200)/275))
 c.save()
 c.translate(0,-56*lift)
 c.rotate(calm?0:.09*lift)
 rig.paint(c,1,pose)
 for(const [arm,far] of [[pose.left,true],[pose.right,false]]){
  const ax=axeMount(1,arm,far,pose.attack),a=ax.angle*Math.PI/180
  const d=ax.width*(ax.offset+156*ax.size)
  c.save();c.globalAlpha*=sat(t/145)*sat((735-t)/204)
  flameGlow(c,arm.hand.x+Math.cos(a)*d,arm.hand.y+Math.sin(a)*d,122,'#18f7d4');c.restore()
 }
 c.restore()
 windBlade(c,age,true,calm)
 if(shot?.wolf&&shot.totals[1]){
  const u=sat((performance.now()-shot.totals[1].at)/232)
  c.save();c.globalAlpha*=(1-u)**2*(calm?.32:.98)
  c.translate(163,-114);flameGlow(c,0,0,313,'#fff794')
  for(let i=0;i<9;i++){
   c.rotate(tau/9)
   c.fillStyle='#fffdd1';c.beginPath();c.moveTo(-4,23);c.lineTo(i%2?245:136,0);c.lineTo(-4,-21);c.fill()
  }
  c.restore()
 }
}
