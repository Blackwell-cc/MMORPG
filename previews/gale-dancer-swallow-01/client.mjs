import {at,flight,prep,recovery,range,cost,damage} from './arc.mjs'
import icon from './icons.png?url'
import {wind} from './wind.mjs'
let room,hud,scene,cast,state,notice='',until=0
const impacts=[]
const clock=()=>performance.now()
function launch(side,mouse=true){
 if(!room||!scene||!hud?.isConnected)return
 const me=scene.selfPos(),cam=scene.cameras.main,ptr=scene.input.activePointer
 let best=96,target
 if(mouse&&me)scene.link.state.monsters.forEach((m,id)=>{
   if(m.hp<=0||Math.hypot(m.x-me.x,m.y-me.y)>range)return
   const d=Math.hypot((m.x-cam.worldView.x)*cam.zoom-ptr.x,(m.y-cam.worldView.y)*cam.zoom-ptr.y-22)
   if(d<best){target=id;best=d}
 })
 room.send('gale.turn',{type:'cast',id:crypto.randomUUID(),target,side})
}
function keyboard(e){
 if(!['KeyQ','KeyE'].includes(e.code)||e.altKey||e.ctrlKey||e.metaKey||!room||
   e.target.closest?.('input,textarea,select,[contenteditable]')||document.querySelector('dialog[open],#arrival,.map-cover:not([hidden])'))return
 e.preventDefault();e.stopImmediatePropagation()
 if(!e.repeat)launch(e.code==='KeyQ'?-1:1)
}
function mount(){
 hud?.remove()
 hud=document.createElement('section')
 hud.id='swallow'
 hud.innerHTML=`<style>
 #swallow{position:fixed;left:1.6vw;top:34%;transform-origin:left top;transform:scale(.84);z-index:32;display:flex;align-items:center;gap:9px;background:linear-gradient(#184442f7,#0a272cfa);box-shadow:0 3px 7px #03141277,inset 0 0 0 2px #102829;border:1px solid #ddb163;border-radius:12px;color:#fff4d6;font:bold 14px Tahoma,sans-serif;padding:7px 10px;white-space:nowrap}
 #swallow button{font:inherit;border:1px solid #988853;background:#103431;color:#ffe0a1;border-radius:6px;cursor:pointer;padding:4px 7px}
 #swallow button:hover{background:#286257}#swallow strong{display:block;font-size:14px}
 #swallow .art{width:40px;height:40px;border-radius:7px;background-size:400% 200%;outline:1px solid #eac882;display:grid;place-items:center;color:white;text-shadow:0 1px 3px black;font-size:17px}
 #swallow .rank{display:flex;align-items:center;font-size:12px;gap:6px;margin-top:2px}
 #swallow .rank button{line-height:14px;padding:0 4px}
 #swallow .wings{display:flex;gap:4px;margin-top:5px;justify-content:center}
 #swallow b{width:17px;height:8px;display:block;background:#49716d;border-radius:100% 1px;transform:skewX(-14deg)}
 #swallow b.on{background:#79ffe7;box-shadow:0 0 6px #35eacb}
 #swallow small{font-size:11px;color:#acf5e4}
 #swallow button[data-side]{font-size:16px;min-width:40px}#swallow button small{display:block}#swallow output{position:absolute;top:calc(100% + 6px);left:50%;transform:translateX(-50%);padding:4px 12px;border-radius:14px;background:#102b2be8;color:#ffedaf}
 #swallow output:empty{display:none}
 @media(max-width:1170px){#swallow{top:36%;transform:scale(.74)}}
 </style><button data-side="-1">Q<small>ซ้าย</small></button><i class="art"></i>
 <div><strong>นางแอ่นพลิกฟ้า</strong><div class="rank"><button data-add="-1">−</button><span></span><button data-add="1">+</button></div></div>
 <div><small>ปีกวายุ</small><div class="wings"><b></b><b></b><b></b></div></div><button data-side="1">E<small>ขวา</small></button><output></output>`
 hud.querySelector('.art').style.backgroundImage='url('+icon+')'
 hud.addEventListener('pointerdown',e=>e.stopPropagation())
 hud.onclick=e=>{
   const b=e.target.closest('button')
   if(!b)return
   b.blur()
   if(b.dataset.side)launch(Number(b.dataset.side),false)
   else if(state)room.send('gale.turn',{type:'rank',rank:Math.min(10,Math.max(1,state.rank+Number(b.dataset.add)))})
 }
 document.body.append(hud)
 window.addEventListener('keydown',keyboard,true)
}
function receive(msg){
 const now=clock()
 state={...msg,wait:now+msg.wait,free:now+msg.free}
 if(msg.path){
   cast={...msg,start:now}
   until=0
 }
 if(msg.cancel){cast=null;impacts.length=0}
 if(msg.impact)impacts.push({...msg.impact,start:now})
 if(msg.notice){notice=msg.notice;until=now+950}
 hud.querySelector('span').textContent='Lv.'+msg.rank+' · '+cost(msg.rank)+' MP'
 hud.title='ชี้มอนสเตอร์แล้วกด Q โฉบซ้าย หรือ E โฉบขวา · '+damage(msg.rank)+'% สูงสุด 6 ตัว · ปีกครบ 3 ขั้น โฉบซ้ำฟรี 105%'
 hud.querySelectorAll('b').forEach((b,i)=>b.classList.toggle('on',msg.wings>i))
}
function disconnect(){
 window.removeEventListener('keydown',keyboard,true)
 room=null;cast=null;state=null;impacts.length=0;hud?.remove()
}
if(import.meta.hot)import.meta.hot.dispose(disconnect)
export function frame(s,mine,now){
 if(!mine?.assassinTrial||!s.link.room)return
 if(room!==s.link.room){
   disconnect()
   scene=s;room=s.link.room
   mount()
   const link=room
   link.onMessage('gale.state',msg=>{if(link===room)receive(msg)})
   link.onLeave(()=>{if(link===room)disconnect()})
   room.send('gale.turn',{type:'sync'})
 }
 if(!state)return
 const time=clock()
 const ms=cast?time-cast.start:Infinity
 if(ms<prep+flight+55 && mine.hp>0){
   const q=at(cast.path,(ms-prep)/flight)
   s.predictor.reset(q.x,q.y,now)
   s.selfFacing=cast.path.dx<0?Math.PI:0
 }
 if(ms>1150||mine.hp<=0)cast=null
 while(impacts.length&&time-impacts[0].start>510)impacts.shift()
 const free=state.free>time&&ms>=prep+flight+recovery
 const str=time<until?notice:free?'โฉบซ้ำฟรี  ·  '+((state.free-time)/1000).toFixed(1)+' วิ':state.wings===3?'ปีกเต็ม · โฉบได้สองครั้ง':!cast&&!state.wings?'ชี้มอนสเตอร์แล้วกด Q หรือ E':''
 const out=hud.querySelector('output'),art=hud.querySelector('.art')
 if(out.textContent!==str)out.textContent=str
 const wait=state.wait>time&&!free?((state.wait-time)/1000).toFixed(1):''
 if(art.textContent!==wait){art.textContent=wait;art.style.boxShadow=wait?'inset 0 0 0 30px #06181fb0':'0 0 9px #4bffdb77'}
}
export function paint(c,p,calm,gale,img,worn,size,unit,swap){
 if(!cast&&!impacts.length&&state?.wings!==3)return false
 const time=clock(),ms=cast?time-cast.start:Infinity
 const pose=(t,x,y)=>gale.draw(c,img,worn,{x,y,size,side:cast.path.dx<0?-1:1,ms:t,mode:'idle',cycles:0,dive:true,calm,swap})
 const diving=ms<prep+flight+recovery
 c.save()
 c.translate(p.x,p.y)
 wind(c,unit,p,cast,ms,calm,pose,impacts,time,state?.wings===3,diving)
 c.restore()
 return diving
}
