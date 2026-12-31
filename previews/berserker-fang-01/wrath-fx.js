// Action starts, spent fury and damage totals all come from the room.
let wrathRow,wrathText,eruption
const clampWrath=v=>Math.min(1,Math.max(v,0))
function mountWrath(panel,img,tile,c){
 const w=img.naturalWidth/4,h=img.naturalHeight/4
 c.clearRect(0,0,128,128)
 c.drawImage(img,3*w+2,h+2,w-4,h-4,0,0,128,128)
 window.wrathIcon=tile.toDataURL()
 wrathRow=bloodRow.cloneNode(true)
 wrathRow.firstChild.src=window.wrathIcon
 wrathRow.childNodes[1].textContent=' 5 พิโรธหมาป่า'
 wrathText=wrathRow.lastChild
 wrathRow.style.color='#ffe593'
 wrathText.style.color='#fff3cf'
 panel.insertBefore(wrathRow,panel.children[5])
 for(const row of [...panel.children].slice(2)){
  row.style.paddingTop='1px'
  row.firstChild.style.width=row.firstChild.style.height='22px'
  if(row.lastChild.style)row.lastChild.style.lineHeight='23px'
 }
 receipt={n:100,at:Infinity}
}
function wrathStatus(n){
 const left=eruption?Math.ceil((eruption.start+wrathMove.cooldownMs-performance.now())/1000):0
 const msg=left>0?'รอ '+left:n===100?'เต็ม':n>=50?'พร้อม':'เก็บ 50'
 if(wrathText.textContent===msg)return
 wrathText.textContent=msg
 wrathRow.style.background=n>=50&&left<=0?'linear-gradient(90deg,#ae200c,#91370c)':''
}
export function wrathBegin(e,sid,now){
 if(e.moveId!==wrathId||!e.wrath)return
 const {meter:g,full}=e.wrath
 const start=performance.now()-Math.max(0,now-e.startedAt)
 const record={wrath:true,id:e.actionId,full,start,totals:[],sound:-1}
 attacks.set(e.actorId,record)
 if(e.actorId!==sid)return
 owner=sid
 receipt={n:g.n,at:performance.now()-Math.max(0,now-g.time)}
 eruption=record
}
function wrathAge(){
 return eruption?performance.now()-eruption.start:Infinity
}
export function wrathNear(m,a){
 return a && wrathAge()<2020 && Math.hypot(m.x-a.x,m.y-a.y)<364
}
export function wrathLift(){
 const t=wrathAge()
 if(!eruption||eruption.cancelled)return 0
 return 36*clampWrath(t/220)*clampWrath((2010-t)/280)
}
function wrathTotals(c,a,shot){
 const t=performance.now()-shot.start
 if(t>2480)return
 c.save()
 c.lineJoin='round';c.textAlign='center';c.lineWidth=5
 for(const [i,hit] of shot.totals.entries()){
  if(!hit)continue
  const age=performance.now()-hit.at
  if(age>=1370)continue
  const x=a.x+(i?1:-1)*205,y=a.y-138-Math.min(age*.047,40)
  c.globalAlpha*=clampWrath((1370-age)/350)
  c.strokeStyle='#37060e'
  c.font='bold 16px Prompt,system-ui'
  c.fillStyle='#ffe4a2'
  const label=(i?(shot.full?'ระเบิดเต็มพลัง':'ระเบิด'):'สับคู่')+' · '+hit.n+' ตัว'
  c.strokeText(label,x,y);c.fillText(label,x,y)
  c.font='900 '+(i&&shot.full?34:28)+'px Prompt,system-ui'
  c.fillStyle=i?'#ffb136':'#fff9d3'
  const total=hit.damage.toLocaleString('en-US')
  c.strokeText(total,x,y+31);c.fillText(total,x,y+31)
 }
 c.restore()
}
// Fractures follow deterministic paths. The same fissures light up on beat two.
const faults=Array.from({length:14},(_,j)=>{
 const path=new Path2D(),length=202+45*Math.sin(j*176.7)
 path.moveTo(8,0)
 for(let i=1;i<=7;i++){
  const x=length*(i+.38*Math.sin(j*11+i*33))/7,y=Math.sin(111*i+39*j)*(7+i)
  path.lineTo(x,y)
  if(i===3||i===5){
   path.moveTo(x,y);const k=j%2?1:-1;path.lineTo(x+18,y+15*k);path.lineTo(x+27,y+13*k);path.lineTo(x+35,y+28*k);path.moveTo(x,y)
  }
 }
 return path
})
function molten(c,x,y,r,h,bend,heat){
 c.save()
 c.translate(x,y);c.scale(r,h)
 for(const [s,col] of [[1,'#9a101ac9'],[.87,'#ff4603'],[.64,'#ffab0c'],[.39,heat?'#ffffed':'#fff493']]){
  c.save();c.scale(s,s)
  c.beginPath();c.moveTo(-.81,0)
  c.bezierCurveTo(-1.3,-.4,.03,-.39,-.48,-.72)
  c.quadraticCurveTo(-.07,-.65,.02,-.44)
  c.bezierCurveTo(.42,-.78,bend-.08,-.7,bend,-1.03)
  c.bezierCurveTo(bend+.98,-.64,.45,-.62,.91,-.2)
  c.quadraticCurveTo(1.11,.18,-.81,0)
  c.fillStyle=col;c.fill();c.restore()
 }
 c.restore()
}
function inferno(c,t,full,calm,front){
 const dt=t-990
 if(dt<0||dt>949)return
 const size=full?1:.72
 const n=calm?10:full?30:21
 for(let i=0;i<n;i++){
  const a=i*2.39996,cy=Math.sin(a),cx=Math.cos(a)
  if((cy>0)!==front)continue
  const u=(dt-((i*67)%217))/(503+189*Math.sin(17*i)**2)
  if(u<=0||u>=1)continue
  const strength=Math.sin(u*Math.PI)**.72
  const r=(90+(i%5)*32)*(1-(1-u)**4)
  const height=(front?47:131)+(i%4)*(front?10:24)
  const x=cx*r,y=cy*r*.58
  if(front&&Math.abs(x)<60&&y<67)continue
  c.save()
  c.globalAlpha*=clampWrath((1-u)*2.7)*(calm?.55:1)
  if(!calm)bloodGlow(c,x,y-height*.19*size,58*strength,'#ff5708')
  molten(c,x,y,17+15*strength,height*strength*size*(calm?.62:1),cx*(1+.41*Math.sin(10*u+i)),full)
  c.restore()
 }
}
function magmaRing(c,t,full,calm){
 const hit=t-650,blast=t-990
 const grow=clampWrath(hit/215),flare=blast<0?0:clampWrath(1-blast/670)
 c.save()
 c.scale(1,.68)
 c.globalAlpha*=clampWrath((2300-t)/780)
 c.save()
 c.scale(.04+.96*grow,.04+.96*grow)
 const floor=c.createRadialGradient(0,0,0,0,0,271)
 floor.addColorStop(0,flare>.7?'#ffefa1':'#e13c0b')
 floor.addColorStop(.38,'#571026ee');floor.addColorStop(.8,'#370817b0');floor.addColorStop(1,'#47060000')
 c.fillStyle=floor;c.fillRect(-271,-271,542,542)
 for(const f of faults){
  c.rotate(fullCircle/faults.length)
  c.lineJoin='bevel'
  for(const [w,color] of [[12,'#221523'],[6+5*flare,'#cd2810'],[3+4*flare,'#ff8216'],[1+2*flare,'#fff4a7']]){
   c.strokeStyle=color;c.lineWidth=w;c.stroke(f)
  }
 }
 c.restore()
 for(const dt of [hit,blast,blast-105]){
  const u=dt/(dt===hit?339:500)
  if(u<0||u>=1)continue
  const r=20+245*(1-(1-u)**3)
  c.save();c.globalAlpha*=(1-u)*(calm?.5:1)
  for(let j=0;j<9;j++){
   c.rotate(fullCircle/9);c.beginPath();c.arc(0,0,r,.03,.66)
   c.lineWidth=16*(1-u)+1;c.strokeStyle='#ff6913';c.stroke()
   c.lineWidth=7*(1-u)+1;c.strokeStyle=full?'#fffad5':'#ffd582';c.stroke()
  }
  c.restore()
 }
 c.restore()
}
export function wrathGround(c,a,calm){
 const t=wrathAge()
 if(!a||t>2300||t<0)return
 const shot=eruption
 if(t<650 && a.action?.move.moveId!==wrathId && t>200){shot.cancelled=true}
 if(shot.cancelled)return
 if(t>=650&&!shot.ground)shot.ground={x:a.x,y:a.y}
 const p=shot.ground??a
 c.save();c.translate(p.x,p.y)
 if(t<650){
  c.save();c.scale(1,.68)
  c.globalAlpha*=clampWrath(t/225)
  bloodGlow(c,0,0,237,'#ff300c')
  for(let j=0;j<16;j++){
   c.rotate(fullCircle/16)
   const x=235-136*clampWrath((t-110)/526)
   c.beginPath();c.moveTo(x,0);c.lineTo(x+53,-9);c.lineTo(x+39,0);c.lineTo(x+53,9)
   c.fillStyle='#ffbe54';c.fill()
  }
  c.restore()
 }else magmaRing(c,t,shot.full,calm)
 inferno(c,t,shot.full,calm,false)
 if(shot.full&&t>=900&&t<1870){
  c.save()
  c.globalAlpha*=clampWrath((t-900)/185)*clampWrath((1870-t)/390)
  const z=calm?1:.49+.51*(1-(1-clampWrath((t-900)/275))**3)
  c.translate(0,-98)
  c.scale(z,z)
  infernalJaws(c,t-900,calm)
  c.restore()
 }
 c.restore()
}
// The negative space between the canines frames the planted Berserker.
const infernalProfile=[
 ['#390920','M0 -71 L38 -64 65 -54 139 -116 122 -50 164 -76 150 -28 196 -35 156 12 180 13 123 62 132 70 64 99 30 99 0 79Z'],
 ['#ce2011','M0 -65 L37 -59 76 -45 132 -103 116 -37 154 -63 132 -12 179 -24 140 9 129 44 93 68 102 34 68 8 0 40Z'],
 ['#ff8914','M22 -47 L72 -36 133 -105 112 -48 116 -75 87 -32 147 -56 120 -24 82 -12Z'],
 ['#651024','M78 -33 117 -78 100 -41Z'],
 ['#7f0922','M0 -60 40 -51 62 -39 19 -44 45 -30 10 -20 0 5Z'],
 ['#ff5320','M0 -59 23 -44 8 -45 34 -23 0 -9Z'],
 ['#240b22','M0 -25 L35 -9 79 -22 139 -30 116 -7 143 -10 115 21 65 41 41 86 0 94Z'],
 ['#ee3b12','M39 -8 Q87 -39 146 -32 L103 -22 114 -19 73 -7Z'],
 ['#ffca32','M32 -8 Q87 -30 131 -33 L74 -11 50 0Z'],
 ['#ff7f12','M160 -2 L130 25 101 34 118 28 88 52 97 24 126 12Z'],
 ['#f54c0a','M120 36 L97 72 111 67 60 96 83 58Z'],
 ['#fff1a3','M52 19 L90 14 Q89 60 54 83 L63 54Z'],
 ['#ff901f','M55 25 L66 22 69 52 54 83 63 54Z'],
 ['#fffde1','M69 21 L88 14 78 45 67 60 74 39Z'],
 ['#fff48a','M94 18 L108 12 91 44Z'],
 ['#ac1732','M0 2 33 6 45 21 11 17 0 21Z'],
 ['#ffb62a','M0 0 30 4 47 16 10 9 0 12Z']
].map(([color,d])=>[color,new Path2D(d)])
function infernalJaws(c,age,calm){
 const snap=clampWrath((age-165)/290)
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  c.strokeStyle='#ffbe41';c.lineWidth=3;c.lineJoin='round'
  c.stroke(infernalProfile[0][1])
  for(const [col,path] of infernalProfile){c.fillStyle=col;c.fill(path)}
  c.globalCompositeOperation='lighter'
  bloodGlow(c,83,-1,38,'#ff4415')
  c.fillStyle='#fffbd1'
  c.beginPath();c.moveTo(45,-5);c.quadraticCurveTo(73,1,108,-19)
  c.quadraticCurveTo(91,13,55,4);c.fill()
  c.beginPath();c.moveTo(72,2);c.lineTo(151+(calm?0:41*snap),-17);c.lineTo(85,1);c.fill()
  c.restore()
 }
}
function rumble(bus,stage,full){
 const audio=bus?.audio
 if(audio?.state!=='running')return
 const start=audio.currentTime
 const length=[.45,.32,full?.9:.66][stage]
 const vol=[.075,.23,.32][stage]
 const osc=audio.createOscillator(),g=audio.createGain()
 osc.frequency.setValueAtTime([53,174,112][stage],start)
 osc.frequency.exponentialRampToValueAtTime(stage?32:145,start+length*.62)
 g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(vol,start+(stage?.009:.24))
 g.gain.exponentialRampToValueAtTime(.0001,start+length)
 osc.connect(g).connect(bus.gain);osc.start(start);osc.stop(start+length)
 const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*length),audio.sampleRate)
 const v=buffer.getChannelData(0)
 for(let i=0;i<v.length;i++)v[i]=(Math.random()*2-1)*(stage?(1-i/v.length)**2:(i/v.length)*(1-i/v.length))
 const noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain()
 noise.buffer=buffer;filter.type='lowpass'
 filter.frequency.setValueAtTime([1200,3900,1800][stage],start)
 filter.frequency.exponentialRampToValueAtTime(stage?155:5500,start+length)
 gain.gain.value=stage?.27:.16
 noise.connect(filter).connect(gain).connect(bus.gain);noise.start(start)
}
export function wrathFront(c,a,calm,bus){
 const t=wrathAge()
 if(!a||t<0||t>1990||eruption.cancelled)return
 const shot=eruption,p=shot.ground??a
 const stage=t<650?0:t<990?1:2
 if(stage>shot.sound){shot.sound=stage;rumble(bus,stage,shot.full)}
 if(!stage)return
 c.save();c.translate(p.x,p.y)
 inferno(c,t,shot.full,calm,true)
 const dt=t-(stage===1?650:990)
 if(dt<180){
  c.save();c.globalAlpha*=(1-dt/180)*(calm?.3:.88)
  c.scale(1,.5);bloodGlow(c,0,0,stage===1?147:267,'#fff38f');c.restore()
 }
 if(!calm)for(let i=0;i<(shot.full?76:50);i++){
  const u=(dt-i%9*11)/(stage===1?312:670+i%7*39)
  if(u<=0||u>=1)continue
  const a=i*2.4,rock=i%4===0
  const d=(stage===1?154:298)*(1-(1-u)**2)*(.45+.55*Math.sin(i*97)**2)
  const x=Math.cos(a)*d,y=Math.sin(a)*d*.58-4*u*(1-u)*(stage===1?95:80+i%7*23)
  if(Math.abs(x)<51&&y>-122&&y<12)continue
  c.save();c.translate(x,y);c.rotate(a+u*7.5)
  c.globalAlpha*=clampWrath((1-u)*3)
  if(rock){
   c.scale(1+i%3*.36,1+i%3*.36)
   c.beginPath();c.moveTo(-6,-3);c.lineTo(2,-8);c.lineTo(7,-4);c.lineTo(4,5);c.lineTo(-4,6);c.closePath()
   c.fillStyle='#422633';c.fill();c.strokeStyle='#ff7224';c.lineWidth=1.6;c.stroke()
   c.fillStyle='#ae4931';c.fillRect(-3,-4,4,3)
  }else{
   c.fillStyle=i%3?'#fff19e':'#ff781b';c.fillRect(-1,-6,2.6,13)
  }
  c.restore()
 }
 c.restore()
}
