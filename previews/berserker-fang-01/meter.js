// The UI interpolates decay only. Never infer hit success from a slash.
const attacks=new Map()
export function show(){meter.classList.add("on")}
let meter,fill,text,lastValue=-1,receipt,owner
export async function boot(){
 const img=new Image();img.src='/fang-atlas.png';await img.decode()
 const icon=document.createElement('canvas');icon.width=icon.height=128
 const ctx=icon.getContext('2d');ctx.imageSmoothingQuality='high'
 ctx.drawImage(img,2,2,img.naturalWidth/4-4,img.naturalHeight/4-4,0,0,128,128)
 window.fangIcon=icon.toDataURL()
 if(hasLeap){
  ctx.clearRect(0,0,128,128)
  ctx.drawImage(img,img.naturalWidth/4+2,2,img.naturalWidth/4-4,img.naturalHeight/4-4,0,0,128,128)
  window.wolfIcon=icon.toDataURL()
 }
 if(hasWheel){
  ctx.clearRect(0,0,128,128)
  ctx.drawImage(img,img.naturalWidth/2+2,2,img.naturalWidth/4-4,img.naturalHeight/4-4,0,0,128,128)
  window.wheelIcon=icon.toDataURL()
  if(typeof mountHowl==='function'){
   ctx.clearRect(0,0,128,128)
   ctx.drawImage(img,img.naturalWidth*.75+2,2,img.naturalWidth/4-4,img.naturalHeight/4-4,0,0,128,128)
   window.howlIcon=icon.toDataURL()
  }
 }
 const css=document.createElement('style')
 css.textContent=`
 #fang-meter{position:fixed;pointer-events:none;left:2%;top:36%;width:clamp(174px,16vw,240px);color:#ffefc2;font:600 13px/1.4 Prompt,system-ui;display:none;gap:8px;align-items:center;background:linear-gradient(115deg,#291913f7,#491a12ef);border:1px solid #d79949;border-radius:11px;padding:6px 9px;box-shadow:0 2px 5px #0006}
 #fang-meter.on{display:flex}#fang-meter b{color:#ffcc7d}#fang-meter img{width:35px;height:35px;border-radius:7px;border:1px solid #fdbe54}
 #fang-meter div{flex:1}#fang-meter span{float:right}#fang-meter small{font:500 11px/1.4 Prompt,system-ui}
 #fang-meter i{display:block;height:6px;background:#170d0b;border-radius:5px;overflow:hidden;margin:3px 0}#fang-meter em{display:block;height:100%;background:linear-gradient(90deg,#da3012,#ffad2f,#fff4ac)}
 #fang-meter.hot{border-color:#ffd391;box-shadow:0 0 12px #ff6300a6}#fang-meter.hot small{color:#ffda74}
 @media(max-width:850px),(max-height:530px){#fang-meter{transform:scale(.73);transform-origin:left center;left:1%;top:29%}}
 `
 document.head.append(css)
 meter=document.createElement('aside');meter.id='fang-meter'
 meter.innerHTML='<img alt=""><div><span></span><b>โทสะหมาป่า</b><i><em></em></i><small></small></div>'
 meter.querySelector('img').src=window.fangIcon
 fill=meter.querySelector('em');text=meter.querySelector('span')
 if(hasLeap){
  const hint=document.createElement('div')
  hint.style.cssText='grid-column:1/-1;color:#9cfff1;border-top:1px solid #ffffff38;padding-top:4px;font-weight:700'
  hint.innerHTML='<img style="width:25px;height:25px;vertical-align:middle;margin-right:7px"> 2 หมาป่าทะยาน'
  hint.firstChild.src=window.wolfIcon
  meter.append(hint)
  if(hasWheel){
   const line=hint.cloneNode(true)
   line.firstChild.src=window.wheelIcon
   line.lastChild.textContent=' 3 กงจักรคลั่ง'
   line.style.color='#ffdf8c'
   meter.append(line)
   if(window.howlIcon)mountHowl()
  }
  css.textContent+='#fang-meter.on{display:grid;grid-template-columns:38px 1fr}#fang-meter.wolf{box-shadow:0 0 12px #5beae7;border-color:#abffef}'
 }
 if(typeof mountBolt==='function')mountBolt(meter,img,icon,ctx)
 if(typeof mountBlood==='function')mountBlood(meter,img,icon,ctx)
 if(typeof mountInstinct==='function')mountInstinct(meter,img,icon,ctx)
 if(typeof mountWrath==='function')mountWrath(meter,img,icon,ctx)
 document.body.append(meter)
 setInterval(()=>{
  const n=receipt?valueAt(receipt.n,performance.now()-receipt.at):0
  if(typeof wrathStatus==='function')wrathStatus(n)
  if(n===lastValue)return
  lastValue=n;meter.classList.toggle('hot',n>=50)
  text.textContent=n+' / 100';fill.style.width=n+'%'
  meter.querySelector('small').textContent=n>=50?'เขี้ยวขย้ำ · ระยะ +30%':'1  เขี้ยวขย้ำ · ไฟ'
 },75)
}
let timer
export function rebate(){
 const hint=meter.children[2]
 hint.lastChild.textContent=' ลดเวลารอ 50%'
 meter.classList.add('wolf')
 clearTimeout(timer)
 timer=setTimeout(()=>{hint.lastChild.textContent=' 2 หมาป่าทะยาน';meter.classList.remove('wolf')},1350)
}
export function begin(e,session){
 if(e.actorId===session&&e.actorKind==='player')meter.classList.add('on')
 if(!(hasWheel&&e.moveId===wheelId)&&e.moveId!==id&&(!hasLeap||e.moveId!==leapId))return
 owner=session
 if(attacks.size>64)attacks.clear()
 attacks.set(e.actorId,{id:e.actionId,wheel:e.moveId===wheelId,wolf:e.moveId===leapId,path:e.path,reach:e.fangReach??210,totals:[]})
}
export function contact(e,session,serverNow){
 const g=e.fangMeter
 if(!g)return
 if(g.owner===session){receipt={n:g.n,at:performance.now()-Math.max(0,serverNow-g.time)};meter.classList.add('on')}
 const shot=attacks.get(g.owner)
 if(shot&&shot.id===e.actionId && e.targetKind==="monster"){
  const total=shot.totals[e.hitIndex]??={n:0,damage:0,at:performance.now(),breaks:0}
  if(shot.wheel)(total.targets??=[]).push(e.targetId)
  total.damage+=e.damage
  total.n++
  if(e.broke)total.breaks++
 }
}
export function cast(actor){return attacks.get(actor.isSelf?owner:actor.id)}

// Two compact, server-confirmed totals instead of up to 36 overlapping
// shield, damage and bonus popups during a single double strike.
export function readout(c,actor,monsters,calm){
 if(!actor)return
 const shot=attacks.get(owner)
 if(!shot)return
 if(shot.wrath)return wrathTotals(c,actor,shot)
 if(shot.wheel)return wheelTotals(c,actor,shot,monsters,calm)
 const now=performance.now()
 c.save()
 c.translate(actor.x+actor.facing*226,actor.y-117)
 c.textAlign='center';c.lineJoin='round';c.lineWidth=4
 c.strokeStyle='#38140b'
 for(const [i,h] of shot.totals.entries()){
  if(!h)continue
  const age=now-h.at
  if(age>800)continue
  c.globalAlpha=Math.min(1,(800-age)/246)
  const y=34*i-Math.min(age,565)*.055
  const text=shot.wolf?(i?'กวาด ':'พุ่ง ')+h.damage+' · '+h.n+' ตัว':h.n>1?'รวม '+h.damage+'  ·  '+h.n+' ตัว':String(h.damage)
  c.font='bold 21px Prompt,system-ui';c.fillStyle=shot.wolf?(i?'#6fffe9':'#edfff9'):i?'#ffac42':'#fff6bd'
  c.strokeText(text,0,y);c.fillText(text,0,y)
  if(h.breaks){
   c.font='bold 15px Prompt,system-ui';c.fillStyle='#ffc15d'
   const label='BREAK × '+h.breaks
   c.strokeText(label,0,y+(i?22:-23));c.fillText(label,0,y+(i?22:-23))
  }
 }
 c.restore()
}

function wheelTotals(c,actor,shot,monsters,calm){
 const index=shot.totals.length-1,h=shot.totals[index]
 if(!h)return
 const age=performance.now()-h.at
 if(age>640)return
 const finish=index===3
 c.save()
 c.globalAlpha*=Math.min(1,(640-age)/230)
 c.textAlign='center';c.lineJoin='round';c.lineWidth=4
 c.strokeStyle='#201128';c.fillStyle=finish?'#ffe48f':'#b6fff7'
 c.font='bold 20px Prompt,system-ui'
 const text=(index+1)+'/4  ·  '+h.damage+'  ·  '+h.n+' ตัว'
 const y=actor.y-164-Math.min(age,320)*.026
 c.strokeText(text,actor.x,y);c.fillText(text,actor.x,y)
 if(age<225)for(const id of h.targets){
  const m=monsters.get(id)
  if(!m)continue
  c.save()
  c.translate(m.x,m.y-23);c.rotate(index%2?.64:-.64)
  c.globalAlpha*=1-age/225
  const length=(finish?41:29)*(calm?.54:1)
  for(let i=0;i<2;i++){
   c.fillStyle=i?'#fffdef':finish?'#ff9308':'#37fdd6'
   c.beginPath();c.moveTo(-length,0);c.lineTo(0,-7);c.lineTo(length,0);c.lineTo(0,7);c.fill()
   c.scale(.9,.47);c.rotate(.12)
  }
  c.restore()
 }
 c.restore()
}
