// The server supplies both deadlines. Never guess a proc from client HP.
let beastState, beastAge, beastClock, beastRow, beastStatus
function mountInstinct(meter,img,tile,c) {
 const w=img.naturalWidth/4,h=img.naturalHeight/4
 c.clearRect(0,0,128,128)
 c.drawImage(img,2*w+2,h+2,w-4,h-4,0,0,128,128)
 window.instinctIcon=tile.toDataURL()
 beastRow=bloodRow.cloneNode(true)
 beastRow.firstChild.src=window.instinctIcon
 beastRow.childNodes[1].textContent=' สัญชาตญาณอสูร'
 beastRow.style.color='#ffcdc3'
 beastStatus=beastRow.lastChild
 beastStatus.style.color='#ffdc87'
 beastStatus.textContent='พร้อม'
 meter.append(beastRow)
 meter.style.rowGap='1px'
 for (const item of [...meter.children].slice(2)) item.style.paddingTop='2px'
 beastClock=bloodTimer.cloneNode(false)
 beastClock.id='instinct-clock'
 beastClock.style.left='clamp(254px,calc(12vw + 96px),336px)'
 beastClock.style.background='linear-gradient(transparent 35%,#200314ec),url('+window.instinctIcon+') center/cover'
 beastClock.style.cursor='help'
 document.body.append(beastClock)
}
export function confirmInstinct(e,sid,now) {
 const b=e.instinct
 if(!b || b.owner!==sid || b.readyAt<=now || beastState?.start>=b.start)return
 beastState={...b}
 beastClock.title='สัญชาตญาณอสูร · คริติคอล +'+b.crit+'% · ลดดาเมจ '+b.reduction+'% · 6 วินาที'
}
export function syncInstinct(now,alive,sid) {
 if(beastState && (beastState.owner!==sid || now>=beastState.readyAt))beastState=undefined
 if(!alive && beastState)beastState.ended=true
 const b=beastState
 const on=instinctActive(b,now) && !b.ended
 beastAge=on?now-b.start:null
 const left=b?Math.ceil(((on?b.until:b.readyAt)-now)/1000):0
 if(beastClock.hidden!==!on)beastClock.hidden=!on
 if(on&&beastClock.textContent!==String(left))beastClock.textContent=String(left)
 const info=!b?'พร้อม':on?left+' วิ':'รอ '+left
 if(beastStatus.textContent!==info){
  beastStatus.textContent=info
  beastRow.style.background=on?'linear-gradient(90deg,#9c1027,#63300c)':''
  beastStatus.style.color=on?'#fff9b0':b?'#dfc5be':'#ffdc87'
 }
}
export function instinctNear(m,a) {
 return a && beastAge!=null && beastAge<1450 && Math.hypot(a.x-m.x,a.y-m.y)<230
}
// Mirrored half-mask. The ears unfold before the shock hits the ground.
const beastMask=[
 ['#440923','M0 -46 L26 -38 49 -47 104 -85 92 -27 119 -40 99 -4 137 -7 104 23 126 24 82 55 94 59 43 76 0 93Z'],
 ['#a8112a','M0 -45 L29 -26 47 -38 102 -82 85 -16 111 -29 92 5 126 -1 76 38 99 38 62 57 40 40 0 68Z'],
 ['#ff5220','M38 -25 L102 -82 88 -39 89 -63 64 -19 97 -31 81 -8 50 -4Z'],
 ['#290c26','M0 -23 L39 -6 85 -31 67 -7 109 -12 78 12 89 10 54 31 29 72 0 77Z'],
 ['#f93122','M0 -42 L30 -19 57 -27 29 -5 0 17Z'],
 ['#ffba45','M5 -29 L28 -12 66 -28 30 -6 0 21Z'],
 ['#fc471c','M113 8 L83 31 53 36 75 17 55 25 35 52 69 44 99 30 88 27Z'],
 ['#fff4b5','M42 33 L59 25 Q53 53 29 74 Q40 50 42 33Z'],
 ['#ffae35','M60 33 L71 30 54 53Z'],
 ['#fffbd6','M23 6 Q52 4 76 -12 Q56 21 23 6Z']
].map(([color,path])=>[color,new Path2D(path)])
export function instinctLift(){
 return beastAge==null?0:Math.max(0,Math.min(1,beastAge/150,(1650-beastAge)/280))*35
}
export function clearInstinctFace(numbers,a) {
 if(!a || !instinctLift())return numbers
 return numbers.map(n=>{
  const dx=n.x-a.x
  if(Math.abs(dx)>138 || Math.abs(n.y-a.y)>170)return n
  return {...n,x:a.x+(dx>=0?1:-1)*(144+Math.abs(dx)*.48)}
 })
}
function beastAvatar(c,t,calm) {
 if(t>1650)return
 c.save()
 const show=Math.min(1,t/115,(1650-t)/470)
 const fall=Math.min(1,t/235)**3
 c.globalAlpha*=show*(calm?.57:.97)
 c.translate(0,-110-(calm?0:31*(1-fall)))
 const size=calm?.82:1.06+.12*Math.exp(-Math.abs(t-240)/140)-.38*(1-fall)
 c.scale(size,size)
 bloodGlow(c,0,-4,158,'#fc1912')
 for(const side of [-1,1]){
  c.save()
  c.scale(side,1)
  c.lineJoin='round'
  c.strokeStyle='#ff9945';c.lineWidth=2
  c.stroke(beastMask[0][1])
  for(const [color,path] of beastMask){c.fillStyle=color;c.fill(path)}
  c.globalCompositeOperation='lighter'
  bloodGlow(c,52,4,19,'#ff7010')
  c.fillStyle='#ffee7d'
  c.beginPath();c.moveTo(46,5);c.lineTo(121+show*20,-5);c.lineTo(55,8);c.fill()
  c.restore()
 }
 c.restore()
}
export function instinctGround(c,actor,calm) {
 const t=beastAge
 if(!actor || t==null)return
 c.save()
 c.translate(actor.x,actor.y)
 c.globalAlpha*=Math.min(1,(instinctDuration-t)/460)
 const beat=calm?0:Math.pow(Math.max(0,Math.cos((t-230)*.009)),5)
 c.save()
 c.scale(1,.4)
 bloodGlow(c,0,0,109+beat*19,'#e41817')
 for(let j=0;j<6;j++){
  const a=j*Math.PI/3+(calm?0:t*.0012)
  c.beginPath();c.arc(0,0,71+beat*6,a,a+.91)
  c.strokeStyle=j%2?'#ffb348':'#ff4733'
  c.lineWidth=3+beat*2;c.stroke()
 }
 const u=(t-210)/870
 if(!calm && u>0 && u<1){
  c.save()
  c.globalAlpha*=(1-u)**1.3
  for(let j=0;j<12;j++){
   c.rotate(Math.PI/6)
   const r=(.45+.55*Math.min(1,u*4))*(153+32*Math.sin(j*5))
   c.beginPath();c.moveTo(32,0);c.lineTo(.46*r,-11);c.lineTo(.54*r,2);c.lineTo(.71*r,-7);c.lineTo(r,11)
   c.lineWidth=10;c.strokeStyle='#470718';c.stroke()
   c.lineWidth=3;c.strokeStyle='#ffbb52';c.stroke()
  }
  c.beginPath();c.arc(0,0,36+179*(1-(1-u)**3),0,fullCircle)
  c.strokeStyle='#ffd789';c.lineWidth=13*(1-u);c.stroke()
  c.restore()
 }
 c.restore()
 beastAvatar(c,t,calm)
 c.restore()
}
function beastImpact(bus) {
 const audio=bus?.audio
 if(audio?.state!=='running')return
 for(const [offset,hz,end,amp,duration] of [[0,157,43,.26,.58],[.03,340,58,.08,.25],[.25,92,37,.12,.39]]){
  const start=audio.currentTime+offset
  const tone=audio.createOscillator(),g=audio.createGain()
  tone.type=hz>200?'triangle':'sine'
  tone.frequency.setValueAtTime(hz,start)
  tone.frequency.exponentialRampToValueAtTime(end,start+duration*.63)
  g.gain.setValueAtTime(.0001,start)
  g.gain.linearRampToValueAtTime(amp,start+.009)
  g.gain.exponentialRampToValueAtTime(.0001,start+duration)
  tone.connect(g).connect(bus.gain)
  tone.start(start);tone.stop(start+duration+.01)
 }
}
export function instinctFront(c,a,calm,bus) {
 const t=beastAge
 if(!a||t==null)return
 if(t>=200&&!beastState.played){
  beastState.played=true
  if(t<620)beastImpact(bus)
 }
 c.save()
 c.translate(a.x,a.y)
 c.globalAlpha*=Math.min(1,t/155,(instinctDuration-t)/460)
 for(const side of [-1,1]){
  c.save();c.scale(side,1)
  const pulse=calm?0:Math.sin(.009*t)
  const x=60+pulse*5
  for(let i=0;i<3;i++){
   const y=-6-i*10
   c.fillStyle=i===1?'#fff995':'#ff6135'
   c.beginPath();c.moveTo(x-13+i*5,y)
   c.quadraticCurveTo(x+9,y-15,x+12+i*4,y-43-i*3+pulse*5)
   c.quadraticCurveTo(x+13,y-20,x-13+i*5,y+6);c.fill()
  }
  if(!calm){
   for(let i=0;i<16;i++){
    const age=i<10?(t-220-i*8)/780:((t+157*i)%920)/920
    if(age<0||age>=1)continue
    const px=i<10?43+(44+12*i)*age:53+20*Math.sin(i+age*4)
    const py=i<10?-(75+10*i)*4*age*(1-age):-108*age
    c.save();c.globalAlpha*=1-age
    c.translate(px,py);c.rotate(2*age+.3*i)
    c.fillStyle=i%2?'#ff5020':'#ffec8a'
    c.fillRect(-2,-6,4,12)
    c.restore()
   }
  }
  c.restore()
 }
 c.restore()
}
