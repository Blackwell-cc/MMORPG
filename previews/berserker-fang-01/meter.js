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
 document.body.append(meter)
 setInterval(()=>{
  const n=receipt?valueAt(receipt.n,performance.now()-receipt.at):0
  if(n===lastValue)return
  lastValue=n;meter.classList.toggle('hot',n>=50)
  text.textContent=n+' / 100';fill.style.width=n+'%'
  meter.querySelector('small').textContent=n>=50?'เขี้ยวขย้ำ · ระยะ +30%':'1  เขี้ยวขย้ำ · ไฟ'
 },75)
}
export function begin(e,session){
 if(e.actorId===session&&e.actorKind==='player')meter.classList.add('on')
 if(e.moveId!==id)return
 owner=session
 if(attacks.size>64)attacks.clear()
 attacks.set(e.actorId,{id:e.actionId,reach:e.fangReach??210,totals:[]})
}
export function contact(e,session,serverNow){
 const g=e.fangMeter
 if(!g)return
 if(g.owner===session){receipt={n:g.n,at:performance.now()-Math.max(0,serverNow-g.time)};meter.classList.add('on')}
 const shot=attacks.get(g.owner)
 if(shot&&shot.id===e.actionId && e.targetKind==="monster"){
  const total=shot.totals[e.hitIndex]??={n:0,damage:0,at:performance.now(),breaks:0}
  total.damage+=e.damage
  total.n++
  if(e.broke)total.breaks++
 }
}
export function cast(actor){return attacks.get(actor.isSelf?owner:actor.id)}

// Two compact, server-confirmed totals instead of up to 36 overlapping
// shield, damage and bonus popups during a single double strike.
export function readout(c,actor){
 if(!actor)return
 const shot=attacks.get(owner)
 if(!shot)return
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
  const text=h.n>1?'รวม '+h.damage+'  ·  '+h.n+' ตัว':String(h.damage)
  c.font='bold 21px Prompt,system-ui';c.fillStyle=i?'#ffac42':'#fff6bd'
  c.strokeText(text,0,y);c.fillText(text,0,y)
  if(h.breaks){
   c.font='bold 15px Prompt,system-ui';c.fillStyle='#ffc15d'
   const label='BREAK × '+h.breaks
   c.strokeText(label,0,y+(i?22:-23));c.fillText(label,0,y+(i?22:-23))
  }
 }
 c.restore()
}
