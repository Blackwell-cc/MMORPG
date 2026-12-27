import {load,draw,pose,screen,speed,sets,options} from './rig.mjs'
const el=id=>document.getElementById(id)
const names={assassin:'Assassin · แบบ A',warrior:'Warrior',archer:'Archer',mage:'Mage'}
let kit={...sets.assassin},face=1,zoom=3,showRig=false,auto=false,amount=0,distance=0,x=0,previous=0
const held=new Set(),selects={},samples={},buttons={}
const img=await load(window.artSources)
function apply(id){
 kit={...sets[id]};for(const [k,e] of Object.entries(selects))e.value=kit[k]
 for(const [k,e] of Object.entries(buttons))e.setAttribute('aria-pressed',String(id===k))
 el('status').textContent='กำลังสวมชุด '+names[id]+' · มีดทั้งสองมือแยกชิ้น'
}
for(const [id,name] of Object.entries(names)){
 const b=document.createElement('button');b.textContent=name;b.id='set-'+id;b.onclick=()=>apply(id);buttons[id]=b;el('sets').append(b)
 const card=document.createElement('div');card.className='sample';card.tabIndex=0;card.setAttribute('role','button')
 const cv=document.createElement('canvas'),title=document.createElement('span');title.textContent=name;card.append(cv,title)
 card.onclick=()=>apply(id);card.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();apply(id)}}
 el('lineup').append(card);samples[id]=cv
}
for(const [key,[title,choices]] of Object.entries(options)){
 const l=document.createElement('label');l.textContent=title;const s=document.createElement('select');s.id='slot-'+key
 for(const [v,n] of Object.entries(choices))s.add(new Option(n,v))
 s.onchange=()=>{kit[key]=s.value;Object.values(buttons).forEach(b=>b.setAttribute('aria-pressed','false'));el('status').textContent='เปลี่ยน '+title+' แล้ว'}
 l.append(s);el('slots').append(l);selects[key]=s
}
function toggleWalk(v){auto=v;el('walk').setAttribute('aria-pressed',String(v));el('idle').setAttribute('aria-pressed',String(!v))}
el('walk').onclick=()=>toggleWalk(true);el('idle').onclick=()=>toggleWalk(false)
el('left').onclick=()=>{face=-1};el('right').onclick=()=>{face=1}
el('zoom').onclick=()=>{zoom=zoom===3?1:3;el('zoom').textContent=zoom===3?'ขยาย 3×':'กล้องเกม 100%';el('zoom').setAttribute('aria-pressed',String(zoom===3));x=0}
el('rig').onclick=()=>{showRig=!showRig;el('rig').setAttribute('aria-pressed',String(showRig))}
const keys={a:-1,ArrowLeft:-1,d:1,ArrowRight:1}
window.addEventListener('keydown',e=>{if(!(e.key in keys)||['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName))return;e.preventDefault();held.add(e.key);face=keys[e.key]})
window.addEventListener('keyup',e=>held.delete(e.key));window.addEventListener('blur',()=>held.clear())
function canvas(cv){
 const {width,height}=cv.getBoundingClientRect(),dpr=devicePixelRatio||1
 const w=Math.round(width*dpr),h=Math.round(height*dpr)
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,width,height);return {c,width,height}
}
function compare(ms){
 for(const [id,cv] of Object.entries(samples)){
  const {c,width,height}=canvas(cv)
  draw(c,img,sets[id],width*.5,height-11,screen*1.35,1,pose(ms,0,false),false)
 }
}
function frame(ms){
 const dt=Math.min(40,ms-previous||16)/1000;previous=ms
 const moving=auto||held.size>0
 amount=Math.max(0,Math.min(1,amount+(moving?1:-1)*dt*9))
 if(moving){distance+=speed*dt;const {width}=el('hero').getBoundingClientRect();x+=face*speed*.805*zoom*dt
  const limit=Math.max(18,width*.5-85*zoom)
  if(auto&&Math.abs(x)>limit){x=Math.sign(x)*limit;face*=-1}
  else x=Math.max(-limit,Math.min(limit,x))
 }
 const {c,width,height}=canvas(el('hero')),ground=height*.87
 c.strokeStyle='#ad946a45';c.lineWidth=1;c.beginPath();c.moveTo(20,ground);c.lineTo(width-20,ground);c.stroke()
 draw(c,img,kit,width*.5+x,ground,screen*zoom,face,pose(ms,distance,moving,amount),showRig)
 el('mode').textContent=(moving?'เดิน':'ยืนพัก')+' · หัน'+(face===1?'ขวา':'ซ้าย')
 requestAnimationFrame(frame)
}
apply('assassin');compare(0);new ResizeObserver(()=>compare(0)).observe(el('lineup'));requestAnimationFrame(frame)
window.preview={get kit(){return {...kit}},get face(){return face},get moving(){return auto||held.size>0},get distance(){return distance}}

