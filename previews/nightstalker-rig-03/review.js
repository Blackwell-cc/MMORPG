await document.fonts.load('16px P')
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d')
const $=id=>document.getElementById(id)
const slots=[...document.querySelectorAll('[data-piece]')]
const state={time:0,dist:0,gait:'idle',side:1,bits:0,bones:false,actual:false,empty:false,paused:false,auto:false}
let lean=new StrideLean(), demoTime=0, weight=0
const kitFor=bits=>({...A.defaults.archer,...(state.bare?{body:'none',shoulders:'none',legs:'plain',feet:'plain',back:'none'}:{}),wrists:state.bare?'none':bits&8?'dusk':'bark','left-hand':state.empty?'none':'bow'})
function skeleton(bits){
  const {time,dist,gait}=state, moving=gait!=='idle', pace=moving?gait:'walk'
  const kit=kitFor(bits)
  const pose=A.skeleton({kit,time,moving,walked:dist,gait:pace},0)
  const r=leanStride(pose,'archer',dist/(A.profiles[pace].stride*A.scale),weight)
  if(bits&16&&!state.empty) carry(r,dist,pace,weight,time)
  return Object.assign(r,{gloves:kit.wrists,clock:time,lean:weight})
}
function guides(r){
  c.save()
  c.lineCap='round'
  for(const [d,chain] of [
    ['#ffd661',[r.head,r.neck,r.chest]],
    ...['left','right'].map((k,i)=>[i?'#fff28b':'#4ffbe1',[r.neck,r[k].shoulder,r[k].elbow,r[k].hand]]),
    ...['far','near'].map((k,i)=>[i?'#fff28b':'#4ffbe1',[r.chest,r[k].hip,r[k].knee,r[k].ankle]])
  ]){
    c.beginPath()
    chain.forEach(p=>c.lineTo(p.x,p.y))
    c.lineWidth=7;c.strokeStyle='#0b2325cc';c.stroke()
    c.lineWidth=3;c.strokeStyle=d;c.stroke()
    for(const p of chain){
      c.beginPath();c.arc(p.x,p.y,5.6,0,Math.PI*2);c.fillStyle=d;c.fill()
      c.lineWidth=2;c.strokeStyle='#18222c';c.stroke()
    }
  }
  c.restore()
}
function text(str,x,y,font,color,align='center'){
  c.textAlign=align;c.font=font;c.fillStyle=color;c.fillText(str,x,y)
}
const gold='#e7b15d',ink='#163d39',brown='#815633'
function line(x,y,x2,y2,col='#d4af7266'){
  c.strokeStyle=col;c.lineWidth=1;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke()
}
function backdrop(){
  const g=c.createRadialGradient(640,342,50,640,340,765)
  g.addColorStop(0,'#fffcf4');g.addColorStop(.67,'#fdf2d9');g.addColorStop(1,'#eedaae')
  c.fillStyle=g;c.fillRect(0,0,1280,656)
  const top=c.createLinearGradient(0,0,0,68)
  top.addColorStop(0,'#22534b');top.addColorStop(1,'#113632')
  c.fillStyle=top;c.fillRect(0,0,1280,68)
  line(0,68,1280,68,'#d99024')
  text('✦',32,45,'28px Georgia',gold)
  text('UPCLASS ONLINE',59,43,'bold 23px Georgia','#ffebc1','left')
  text('ARCHER     /     CLASS II',640,43,'bold 24px Georgia','#ffefca')
  const action={walk:'เดิน',jog:'วิ่ง',idle:'ยืน'}[state.gait]
  text((state.paused?'หยุดภาพ   ·   ':'')+action+'    '+(state.side===1?'→':'←')+'     /     '+(state.actual?'100%':'400%'),1248,42,'18px P', '#ffe7b4','right')
  for(const x of [320,960]){
    for(const radius of [224,235]){
      c.beginPath();c.arc(x,345,radius,0,2*Math.PI);c.strokeStyle='#cc994027';c.stroke()
    }
    for(let i=0;i<16;i++){
      const t=i*Math.PI/8
      line(x+220*Math.cos(t),345+220*Math.sin(t),x+241*Math.cos(t),345+241*Math.sin(t),'#bd8f4933')
    }
  }
  line(640,94,640,633)
  text('✦',640,350,'27px Georgia','#cea365')
  line(0,548,1280,548)
  for(let x=0;x<1280;x+=16)line(x,548,x,548+(x%80?5:11))
  text('A / D หรือ ← / → เดินและหัน    ·    Shift วิ่ง    ·    Space หยุดภาพ',640,640,'15px P','#806344')
}
function actor(x,night){
  const bits=(state.bits^(night?31:0)) & (state.bare?16:31), kit=kitFor(bits)
  const r=skeleton(bits)
  const scale=A.scale*.805*(state.actual?1280/canvas.getBoundingClientRect().width:4)
  const y=546
  c.save()
  c.translate(x,y)
  c.scale(scale*state.side,scale)
  c.save()
  c.scale(1,.108)
  const shade=c.createRadialGradient(0,0,0,0,0,157)
  shade.addColorStop(0,'#54351965');shade.addColorStop(1,'#54351900')
  c.fillStyle=shade;c.fillRect(-160,-160,320,320);c.restore()
  c.lineCap=c.lineJoin='round'
  if(state.source&&!night){
    c.drawImage(art.night,-635*unit,-1213*unit,1229*unit,1280*unit)
    c.restore()
    text('Nightstalker',x,110,'bold 30px Georgia',ink)
    text('ภาพต้นแบบ 01',x,597,'20px P',brown)
    return r
  }
  if(bits&2)cape(c,r)
  if(bits&1)tails(c,r)
  A.actor(c,layersFor(bits,night,r),'archer',kit,0,0,1,1,false,{pose:r,drawHand:r.crossbow?drawGrips:undefined})
  if(state.bones)guides(r)
  c.restore()
  text(night?'Nightstalker':'Archer',x,110,'bold 30px Georgia',ink)
  const label=state.bare?'ร่างฐาน':(bits&15)===15?'ชุดรัตติกาล':(bits&15)===0?'ชุดนักล่า':'ชุดผสม'
  text(label+'     ·     '+(state.empty?'มือเปล่า':bits&16?'หน้าไม้จันทร์เสี้ยว':'ธนูไม้'),x,597,'20px P',bits&2?'#98233d':'#466030')
  return r
}
function pressed(el,val){if(el.getAttribute('aria-pressed')!==String(!!val))el.setAttribute('aria-pressed',String(!!val))}
function draw(){
  c.setTransform(1.5,0,0,1.5,0,0)
  backdrop()
  const poses=[actor(320,true),actor(960,false)]
  for(const k of ['idle','walk','jog'])pressed($(k),state.gait===k)
  for(const [key,field] of [['source','source'],['bare','bare'],['bones','bones'],['empty','empty'],['pause','paused'],['scale','actual'],['play','auto']])pressed($(key),state[field])
  slots.forEach(el=>pressed(el,state.bits & Number(el.dataset.piece)))
  const pause=state.paused?'เล่นต่อ':'หยุดภาพ'
  if($('pause').textContent!==pause)$('pause').textContent=pause
  const swap=state.bits===31?'⇄ คืนชุดเดิม':'⇄ สลับทั้งชุด'
  if($('swap').textContent!==swap)$('swap').textContent=swap
  return poses
}
function advance(dt){
  state.time+=dt
  if(state.gait!=='idle'){
    const g=A.profiles[state.gait]
    state.dist+=dt*g.stride*A.scale/g.period
  }
  weight=lean.sample(state.time/1000,state.gait!=='idle')
}
// Seekable real-time sequence. Clamp at each segment so both figures share a stride.
function demo(t){
  if(t===0)reset(state.auto)
  const old=demoTime
  if(t<=old || t-old>220){
    state.time=state.dist=demoTime=0
    lean=new StrideLean()
    lean.sample(0,false)
  }
  while(demoTime<t){
    const dt=Math.min(16,t-demoTime)
    demoTime+=dt
    const m=demoTime
    state.gait=m<1850?'idle':m<5650?'walk':m<7550?'idle':m<10400?'walk':m<12600?'jog':'idle'
    state.side=(m<3750||m>=9000)?1:-1
    state.bits=m>=6350&&m<13800?31:0
    advance(dt)
  }
  return draw()
}
function select(gait){state.source=false;state.auto=false;state.paused=false;state.gait=gait}
function bind(id,action){
  $(id).onclick=()=>{action();draw()}
}
for(const id of ['idle','walk','jog'])bind(id,()=>select(id))
bind('turn',()=>{state.auto=false;state.side*=-1})
bind('source',()=>{const show=!state.source;reset(false);state.source=show})
bind('bare',()=>{state.auto=false;state.source=false;state.bare=!state.bare})
bind('swap',()=>{state.source=state.bare=state.auto=false;state.bits=state.bits===31?0:31})
for(const el of slots)el.onclick=()=>{state.source=state.bare=state.auto=false;state.bits^=Number(el.dataset.piece);draw()}
bind('empty',()=>state.empty=!state.empty)
bind('bones',()=>state.bones=!state.bones)
bind('scale',()=>state.actual=!state.actual)
bind('pause',()=>state.paused=!state.paused)
function reset(auto){
  Object.assign(state,{time:0,dist:0,side:1,bits:0,bare:false,source:false,actual:false,gait:'idle',paused:false,auto,bones:false,empty:false})
  lean=new StrideLean()
  weight=lean.sample(0,false)
  demoTime=0
}
bind('reset',()=>reset(false))
bind('play',()=>reset(true))
const keys={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1}
let held
addEventListener('keydown',e=>{
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)$('pause').click();return}
  if(keys[e.code]){
    e.preventDefault()
    held=e.code;state.side=keys[e.code];select(e.shiftKey?'jog':'walk')
  }
})
function release(){held=null;select('idle')}
addEventListener('keyup',e=>{if(held===e.code)release()})
addEventListener('blur',()=>{if(held)release()})
let last
function tick(now){
  const dt=Math.min(80,now-(last??now));last=now
  if(!state.paused){
    if(state.auto){
      demo(demoTime+dt)
      if(demoTime>15000)state.auto=false
    }else{advance(dt);draw()}
  }
  requestAnimationFrame(tick)
}
reset(false)
draw()
window.review={state,demo,draw,reset,advance}
addEventListener('resize',draw)
if(!location.search.includes('capture'))requestAnimationFrame(tick)
