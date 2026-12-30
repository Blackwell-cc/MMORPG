// 4 complete rotations, with a short gathering of the feet at each beat.
// The bones orbit the vertical axis. The camera sees the near arm pass
// over the chest and the far arm cross behind the fur.
const wheelBeats=Fang.wheelMove.beats.map(b=>b.atMs)
function wheelPhase(t){
 const i=wheelBeats.findIndex(at=>at>t)
 if(i<0)return 4
 const from=wheelBeats[i-1]??64
 const u=sat((t-from)/(wheelBeats[i]-from))
 return i+u-.48*Math.sin(tau*u)/tau
}
const mane=[
 'M-97 -91 Q-112 -54 -67 -31 L-89 -24 Q-67 -4 -37 -15 L-44 -4 Q-28 7 -3 -2 L32 7 24 -12 Q53 4 62 -19 L49 -21 Q94 -16 105 -69 L83 -120 -20 -132Z',
 'M-83 -70 Q-77 -41 -45 -36 L-58 -34 Q-36 -21 -13 -35 L-27 -15 Q3 -19 15 -44 Q3 -31 39 -22 Q28 -31 32 -51 Q67 -33 78 -76 L77 -107Z',
 'M-76 -92 Q-74 -72 -51 -57 Q-63 -76 -57 -90 Q-45 -60 -17 -58 Q-36 -77 -23 -89 Q-10 -77 15 -68 Q-4 -82 -3 -103Z'
].map(s=>new Path2D(s))
function wheelBody(c,part,leg,pose,phase,weight,drop,run){
 const a=phase*tau,sa=Math.sin(a),ca=Math.cos(a)
 const near=sa<0?-1:1,side=(.54*ca-sa)<0?-1:1
 const back=ca<-.32
 const root=pose.chest,x=root.x+Math.sin(a*2)*10,y=root.y+drop
 const shoulder=y-83
 const handY=shoulder+69-51*weight
 function bone(img,x1,y1,x2,y2,span,w){
  c.save();c.translate(x1,y1);c.rotate(Math.atan2(y2-y1,x2-x1)-Math.PI/2)
  const len=Math.hypot(x2-x1,y2-y1)
  c.scale(1,Math.max(.41,len/span))
  part(0,img,-w/2,-12,w,span+23);c.restore()
 }
 function swing(sign){
  const h=sign*ca,b=sign*sa
  const sx=x+54*h,sy=shoulder+19*b
  const ex=x+(90+12*weight)*h+8*sa,ey=sy+39-17*weight+12*b
  const hx=x+(113+34*weight)*h+9*sa,hy=handY+b*60
  bone('upper',sx,sy,ex,ey,50,49)
  bone('fore',ex,ey,hx,hy,47,53)
  c.save();c.translate(sx,sy);c.scale(sign<0?1:-1,1)
  c.rotate(-.21*weight)
  if(sign===-1)part(0,'shoulder',-110,-71,152,98)
  c.restore()
  // Knuckles stay centred on the haft even as the head crosses edge-on.
  c.save();c.translate(hx,hy)
  const pitch=Math.atan2(b*.47+.16*(1-weight),h||.001)
  c.rotate(pitch);c.scale(.63+.37*Math.abs(h),h<0?-1:1)
  part(0,'axe',-54,-105,240,202)
  c.globalAlpha*=weight*.81;flameGlow(c,148,0,93,'#34ffe1')
  c.restore()
  c.save();c.translate(hx,hy);c.scale(h<0?1:-1,1);c.rotate(-.24)
  part(0,'hand',-25,-23,50,50);c.restore()
 }
 // Use the loaded gait while moving. Exchange planted feet when spinning in place.
 for(const far of [true,false]){
  const b=far?pose.far:pose.near
  c.save()
  if(!run){
   const turn=(far?1:-1)*sa
   c.translate((far?-1:1)*(1-Math.abs(ca))*22,-Math.max(0,turn)*24)
   c.rotate(turn*.13)
  }
  leg(b,far);c.restore()
 }
 swing(-near)
 c.save();c.translate(x,y);c.scale(side*(.83+.17*Math.abs(ca)),1);c.rotate(.09+.11*sa)
 part(0,'body',-72,-135,151,155)
 if(back){
  c.fillStyle='#502d21';c.beginPath();c.ellipse(0,-86,59,41,0,0,tau);c.fill()
  part(0,'shoulder',-94,-138,171,104)
 }
 c.fillStyle='#b11d1b';c.beginPath();c.moveTo(16,-53);c.lineTo(-104,-6);c.lineTo(-165,-14);c.lineTo(-109,-25);c.lineTo(11,-69);c.fill()
 c.restore()
 c.save();c.translate(x+9*side,y-114);c.scale(side,1);c.rotate(.05+.12*sa)
 // Draw the braid trailing behind the raised head.
 c.strokeStyle='#431a15';c.lineWidth=16;c.beginPath();c.moveTo(-64,-65)
 c.quadraticCurveTo(-109,-82,-184,-66+sa*28);c.stroke()
 c.strokeStyle='#b84f22';c.lineWidth=10;c.stroke()
 part(0,'head',-122,-184,239,201)
 if(back){
  for(let j=0;j<mane.length;j++){
   const tone=c.createLinearGradient(16,-116,-23,-3)
   tone.addColorStop(0,['#a94825','#6a2921','#ad4926'][j])
   tone.addColorStop(.4,['#61251d','#bd532b','#ea8947'][j])
   tone.addColorStop(1,['#411d1a','#58251c','#86381f'][j])
   c.fillStyle=tone;c.fill(mane[j])
   if(!j){c.lineWidth=4;c.strokeStyle='#381820';c.stroke(mane[j])}
  }
  // Back-facing locks follow the same swept silhouette as the face atlas.
  c.save();c.clip(mane[0])
  for(let j=0;j<5;j++){
   c.save();c.translate(-71+34*j,-67-Math.cos(j*2)*10);c.rotate(.34-j*.17)
   const g=c.createLinearGradient(0,-36,9,44)
   g.addColorStop(0,'#b7512800');g.addColorStop(.47,'#ae4e29');g.addColorStop(1,'#451a18')
   c.fillStyle=g;c.strokeStyle='#4b1d18';c.lineWidth=3;c.beginPath()
   c.moveTo(-21,-18);c.quadraticCurveTo(-19,16,20,41);c.quadraticCurveTo(14,17,24,-25)
   c.fill();c.stroke();c.restore()
  }
  c.restore()
 }
 c.restore()
 swing(near)
}
function wheelSeal(c,t,alpha){
 c.save()
 c.globalAlpha*=alpha
 const r=.6+.4*sat(t/145)
 c.scale(r,r*.56);c.rotate(-t*.0023)
 flameGlow(c,0,0,546,'#008979')
 c.beginPath()
 for(const rad of [315,330,399]){
  c.moveTo(rad,0);c.arc(0,0,rad,0,tau)
 }
 for(let j=0;j<16;j++){
  c.rotate(tau/16)
  c.moveTo(340,-13);c.lineTo(376,-31);c.lineTo(352,12);c.lineTo(380,34)
  if(j%4===0){
   c.moveTo(267,0);c.lineTo(379,-62);c.lineTo(515,0);c.lineTo(379,62);c.closePath()
   c.moveTo(324,0);c.lineTo(399,-18);c.lineTo(437,0);c.lineTo(399,18);c.closePath()
   c.moveTo(315,0);c.lineTo(0,315)
  }
 }
 c.lineJoin='round'
 for(const [w,color] of [[18,'#03666d'],[10,'#16efc8'],[4,'#fff8bd']]){
  c.lineWidth=w;c.strokeStyle=color;c.stroke()
 }
 c.restore()
}
// Two mirrored, tapered blades curl out from each hand into the wind.
// Split the sweep into rear and front layers so the player remains legible.
function bladeWheel(c,phase,envelope,pulse,finisher,front,calm){
 c.save()
 c.globalAlpha*=envelope*(calm?.67:1)
 const rad=Fang.wheelMove.radius/scale
 const theta=phase*tau
 c.translate(0,-95-22*Math.cos(theta*2));c.scale(1,.53)
 c.beginPath();c.rect(-1100,front?0:-1250,2200,1250);c.clip()
 c.rotate(theta)
 const width=1+.32*pulse+(finisher?.28:0)
 for(let hand=0;hand<2;hand++){
  c.rotate(Math.PI)
  for(const [w,ink] of [[266,'#034e6d74'],[189,'#004662ce'],[157,'#099da9'],[118,'#22edc9'],[62,'#b4fff1'],[25,'#fffef0']]){
   c.beginPath()
   for(let j=0;j<=46;j++){
    const u=j/46,a=-2.95*u
    const r=rad*(.46+.54*Math.sin((1-u)*2.34))*(.91+.07*pulse)
    c.lineTo(r*Math.cos(a),r*Math.sin(a))
   }
   for(let j=46;j>=0;j--){
    const u=j/46,a=-2.95*u
    const r=rad*(.46+.54*Math.sin((1-u)*2.34))*(.91+.07*pulse)-w*width*Math.sin(Math.PI*u)**.76
    c.lineTo(r*Math.cos(a),r*Math.sin(a))
   }
   if(w===118&&!calm){
    const band=c.createLinearGradient(-rad,0,rad,0)
    band.addColorStop(0,'#0484a5');band.addColorStop(.35,'#00d8c0')
    band.addColorStop(.7,'#56ffdf');band.addColorStop(1,finisher?'#ffe16a':'#e7fff5')
    c.fillStyle=band
   }else c.fillStyle=ink
   c.fill()
  }
  for(let n=0;n<6;n++){
   const r=rad*(.48+.092*n)+pulse*33
   c.beginPath();c.arc(0,0,r,-2.97+n*.24,-1.4+n*.19)
   c.strokeStyle=n%2?'#fcffdb':'#ffc156';c.lineWidth=n%2?5:9;c.stroke()
  }
  if(!calm){
   for(let j=0;j<10;j++){
    const angle=-2.64+.23*j
    const r=rad*(.65+.28*Math.sin(1.23+angle*.91))
    c.save();c.rotate(angle);c.translate(r,0)
    c.beginPath();c.moveTo(0,40);c.quadraticCurveTo(30,-33,3,-132)
    c.quadraticCurveTo(55,-52,0,40)
    c.fillStyle=j%3===0?'#ffcd5e':'#98ffebdc';c.fill()
    c.restore()
   }
  }
  // Small, bright inner arc between the steel and the larger gust.
  c.beginPath();c.arc(0,0,350,-1.71,.02)
  c.strokeStyle='#4effdfdd';c.lineWidth=24;c.stroke();c.lineWidth=7;c.strokeStyle='#fffcc7';c.stroke()
  flameGlow(c,349,-8,95,'#fff1ad')
 }
 c.restore()
}

function wheelBurst(c,age,index,calm){
 if(age<0||age>=375)return
 const k=age/375,heavy=index===3,open=1-(1-k)**3
 c.save()
 c.globalAlpha*=(1-k)*(calm?.48:1)
 c.scale(1,.61)
 const radius=290+475*open
 c.beginPath();c.arc(0,0,radius,0,tau)
 c.lineWidth=(heavy?62:31)*(1-k);c.strokeStyle=heavy?'#ffc54c':'#76ffdf';c.stroke()
 c.lineWidth=8;c.strokeStyle='#fffbd1';c.stroke()
 if(!calm){
  for(let i=0;i<(heavy?48:26);i++){
   c.rotate(2.4)
   const d=(301+i*179%474)*(.58+.6*open),s=1+i%4
   const h=(heavy?47:23)*s*(1-k)
   c.beginPath();c.moveTo(d-h*.6,0);c.lineTo(d,4*s);c.lineTo(d+h,0);c.lineTo(d,-2*s);c.closePath()
   c.fillStyle=i%3===0?'#ffba3b':i%3===1?'#f9fff5':'#43ffd7';c.fill()
  }
 }
 c.restore()
}
function paintWheel(c,rig,attack,actor,now,calm){
 const t=Math.max(0,(now-attack.startAt)*1000)
 const phase=wheelPhase(t),index=wheelBeats.filter(at=>t>=at).length-1
 const age=index>=0?t-wheelBeats[index]:-1
 const end=Fang.wheelMove.durationMs
 const intensity=sat((t-20)/170)*sat((end-t)/270)
 const pulse=index<0?0:sat(1-age/225)**2
 const finish=index===3
 wheelSeal(c,t,(1-.6*intensity)*sat(t/67)*sat((end-t)/235))
 if(finish){
  land(c,age,calm)
  if(!calm){
   c.save()
   c.globalAlpha*=sat(age/46)*sat((350-age)/268)
   c.scale(1,.56)
   for(let i=0;i<12;i++){
    c.rotate(tau/12)
    const x=370+340*sat(age/298)
    c.beginPath();c.moveTo(x-144,-123);c.quadraticCurveTo(x+54,-37,x+131,221)
    c.quadraticCurveTo(x-15,11,x-144,-123)
    c.fillStyle=i%2?'#ffde85':'#a9ffec';c.fill()
   }
   c.restore()
  }
 }
 wheelBurst(c,age,index,calm)
 bladeWheel(c,phase,intensity,pulse,finish,false,calm)
 const r=rig.poseFor(1)
 // Pose is per draw; keep locomotion advancing under the spin.
 if(t>41&&t<end-145){
  const drop=14*intensity+14*pulse-12*Math.sin(phase*Math.PI)**2
  rig.paint(c,1,{...r,attack:{paintSpin:(part,leg)=>wheelBody(c,part,leg,r,phase,intensity,drop,rig.moving)}})
 }else rig.paint(c,1,r)
 bladeWheel(c,phase,intensity,pulse,finish,true,calm)
}
