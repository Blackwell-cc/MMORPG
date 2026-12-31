let emblem,box,stacks=0,localId
const charges=new Map()
export async function boot(){
 const img=new Image()
 img.src='/lion-atlas.png'
 await img.decode()
 const tile=k=>{
  const c=document.createElement('canvas')
  c.width=c.height=128
  const g=c.getContext('2d'),w=img.naturalWidth/4,h=img.naturalHeight/4
  g.imageSmoothingQuality='high'
  g.drawImage(img,k%4*w+2,Math.floor(k/4)*h+2,w-4,h-4,0,0,128,128)
  return c.toDataURL()
 }
 window.lionIcon=tile(8)
 emblem=tile(14)
 const css=document.createElement('style')
 css.textContent=`
 .ahud-buff[data-buff=lion]{border-color:#eac179;box-shadow:0 0 0 2px #453422,0 3px 5px #0007}
 .ahud-buff[data-buff=lion][data-charged=true]{border-color:#fff3a2;box-shadow:0 0 0 2px #854209,0 0 12px 3px #ffb619}
 .ahud-buff[data-buff=lion] b,.ahud-guard-buff b{font:600 24px/1 Prompt,Tahoma,sans-serif;-webkit-text-stroke:4px #20142b;paint-order:stroke fill}
 .ahud-buff[data-buff=lion] .ahud-buff-tip{bottom:calc(100% + 14px);font-size:20px;line-height:1.5}
 .ahud-buff[data-buff=lion]:focus .ahud-buff-tip{display:block}`
 document.head.append(css)
}
export function badge(parent,x,y,keep){
 box=document.createElement('div')
 box.className='ahud-buff'
 box.dataset.buff='lion'
 box.setAttribute('role','img')
 box.tabIndex=0
 box.style.left=x+'px'
 box.style.top=y+'px'
 box.innerHTML='<span class="as-art"></span><b></b><span class="ahud-buff-tip" role="tooltip"></span>'
 box.firstChild.style.background='url("'+emblem+'") center/cover'
 keep(box)
 parent.append(box)
 render()
 return box
}
function render(){
 if(!box)return
 const tip=['เดชราชสีห์ · '+stacks+'/5 ขั้น · DEF +'+stacks*3+'%',
  'คอมโบปกติจบชุดหรือโล่โจมตีโดน +1',
  'ตั้งโล่รับการโจมตี +1 ต่อวินาที',
  'รับใน 0.4 วิแรก +2 แทน',
  stacks?'ดาบเขี้ยวสิงห์ใช้ 1 ขั้น เพิ่ม 60% ATK':'ใช้ดาบเขี้ยวสิงห์ได้ทันทีโดยไม่ใช้ขั้น'].join('\n')
 box.dataset.charged=String(stacks>0)
 box.lastChild.textContent=tip
 box.children[1].textContent=String(stacks)
 box.setAttribute('aria-label',tip)
}
export function receipt(r,sid){
 if(!r||r.owner!==sid)return
 stacks=r.n
 render()
}
export function action(e,sid){
 if(!e.lion)return
 if(e.actorId===sid)sweep={id:e.actionId,started:performance.now(),damage:0,n:0,breaks:0,side:Math.cos(e.angle)<0?-1:1}
 localId=sid
 if(charges.size>128)charges.clear()
 charges.set(e.actorId,e.lion.charged)
 receipt(e.lion,sid)
}
export const boosted=actor=>!!charges.get(actor?.isSelf?localId:actor?.id)
export const shake=actor=>matchMedia('(prefers-reduced-motion: reduce)').matches?0:boosted(actor)?11:8

let sweep
export function contact(e,sid){
 receipt(e.lion,sid)
 if(!sweep||sweep.id!==e.actionId||e.targetKind!=='monster'||!e.damage)return
 sweep.at??=performance.now()
 sweep.damage+=e.damage
 sweep.n++
 if(e.broke)sweep.breaks++
}
export function reduceLabel(m,actor){
 return actor&&sweep&&performance.now()-sweep.started<920&&Math.hypot(m.x-actor.x,m.y-actor.y)<350
}
export function total(c,actor){
 if(!actor||!sweep?.at)return
 const t=performance.now()-sweep.at
 if(t>870)return
 c.save()
 c.translate(actor.x-sweep.side*166,actor.y+32-Math.min(27,t*.045))
 c.globalAlpha*=Math.min(1,(870-t)/225)
 c.strokeStyle='#2c1621';c.lineJoin='round';c.lineWidth=5;c.textAlign='center'
 const line=(s,y,size,color)=>{
  c.font='600 '+size+'px Prompt,Tahoma,sans-serif'
  c.fillStyle=color;c.strokeText(s,0,y);c.fillText(s,0,y)
 }
 line(sweep.damage.toLocaleString('en-US')+' · '+sweep.n+' ตัว',0,23,'#ffefa4')
 if(sweep.breaks)line('BREAK × '+sweep.breaks,22,16,'#ffe7c4')
 c.restore()
}

// Mane and motes reach behind the knight. The light sweep can aim down as well.
export function paintBounds(action,base){
 if(!base||action?.move.moveId!==id)return base
 return {side:Math.max(432,base.side),up:Math.max(416,base.up),down:Math.max(368,base.down)}
}
