import {createRig,scale} from './rig.mjs'
import {attacks,period} from './attack.mjs'
import {layers} from './layers.mjs'
import {caster,target,contact,poseTime,paintScene,flight,cancelAt} from './light.mjs'
const $=s=>document.getElementById(s),pictures=Array.from(document.images)
async function start(){
 await Promise.all([document.fonts.ready,...pictures.map(v=>v.decode())])
 const rig=createRig(pictures),canvases=[...document.querySelectorAll('canvas')]
 let mode=0,sign=1,frozen=false,last=performance.now(),key=0
 let attacking=!location.search.includes('walk'),ms=0
 const phases=[...document.querySelectorAll('.phase')]
 const view={slow:false,empty:false,ref:false,actual:false,dark:true,bones:false,fx:!location.search.includes('plain')}
 let scenario='hit',shots=[]
 const resetShots=()=>{shots=[]}
 function record(i){
  const release=attacks[i].release
  if(!shots[i]&&scenario!=='cancel'){
   const point=rig.source(i,rig.pose(i,release))
   shots[i]={x:caster+point.x,y:point.y,release,sign,miss:scenario==='miss',empty:view.empty}
  }
 }
 function render(){
  const show=attacking?poseTime(ms,scenario):0
  const duel=attacking&&!view.ref
  document.body.classList.toggle('duel',duel)
  $('scrub').value=Math.round(ms)
  document.querySelector('time').textContent=Math.round(ms)+' ms'
  for(const [i,canvas] of canvases.entries()){
   const w=canvas.width,h=canvas.height,c=canvas.getContext('2d'),d=w/canvas.clientWidth
   const span=duel?1130:view.ref?1210:680
   const z=Math.min(h/(duel?682:610),w/span,view.actual?d*scale:Infinity)
   const y=view.actual?Math.max(h*.71,z*530):duel?Math.min(h*.809,h*.51+z*205):.89*h,r=rig.pose(i,show)
   const {release}=attacks[i]
   if(attacking&&ms>=release)record(i)
   const shot=shots[i],dir=shot?.sign??sign
   const status=scenario==='cancel'&&ms>=cancelAt?'ยกเลิก':shot?.empty?'มือเปล่า':shot&&ms<contact?'ปล่อย':shot&&ms<1000?(shot.miss?'พลาด':'กระทบ'):(r.cast?.phase??'พร้อม')
   const phase=attacking?attacks[i].name+' · '+status:''
   const labelText=phase||'ถือคทาและคัมภีร์'
   if(phases[i].textContent!==labelText)phases[i].textContent=labelText
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h)
   c.save();c.translate(w/2,y);c.scale(z,z)
   c.fillStyle=view.dark?'#ffd99248':'#b78a4c60'
   if(duel){
    const floor=c.createLinearGradient(-w/(2*z),0,w/(2*z),0)
    floor.addColorStop(0,'#ebb36400');floor.addColorStop(.5,c.fillStyle);floor.addColorStop(1,'#ebb36400')
    c.fillStyle=floor
   }
   c.fillRect(-w/z,0,2*w/z,1.2)
   if(!duel)for(let j=-60;j<=60;j++)c.fillRect(j*52-rig.travel/scale%52,0,1.5,9)
   function shadow(x){
    c.save();c.translate(x,1);c.scale(1,.114)
    const g=c.createRadialGradient(0,0,0,0,0,182)
    g.addColorStop(0,'#1b0d15a6');g.addColorStop(1,'#30141a00');c.fillStyle=g;c.fillRect(-185,-185,370,370);c.restore()
   }
   function label(txt,x){
    c.font=''+Math.min(14*d/z,32)+'px Prompt';c.textAlign='center';c.fillStyle=view.dark?'#fff6de':'#825e3b';c.fillText(txt,x,36)
   }
   const offset=view.ref?260:0
   if(view.ref){
    shadow(-offset);label('ต้นแบบ',-offset);label('โครงเคลื่อนไหว',offset)
    c.save();c.translate(-offset,0);const a=layers[i];c.scale(sign*a.s,a.s);c.drawImage(pictures[i],-a.x,-a.floor);c.restore()
   }
   const center=duel?caster*dir:offset
   shadow(center);c.save();c.translate(center,0);c.scale(sign,1);rig.draw(c,i,r,view);c.restore()
   if(duel){
    const p=rig.source(i,r)
    c.scale(dir,1)
    c.save();c.translate(target,0);c.scale(.59,.88);shadow(0);c.restore()
    paintScene(c,i,pictures[2],shot?.empty?null:shot,ms,{x:caster+p.x,y:p.y},release,scenario,view.fx&&!(shot?.empty??view.empty))
   }
   c.restore()
  }
 }
 function resize(){
  const d=Math.max(1.75,devicePixelRatio)
  for(const v of canvases){v.width=Math.round(v.clientWidth*d);v.height=Math.round(v.clientHeight*d)}
  render()
 }
 function refresh(){
  for(const [k,v] of Object.entries({...rig.outfit,...view,pause:frozen,left:mode<0,right:mode>0,idle:!attacking&&mode===0,attack:attacking}))$(k).setAttribute('aria-pressed',v)
  for(const k of ['hit','miss','cancel'])$(k).setAttribute('aria-pressed',attacking&&scenario===k)
  document.body.classList.toggle('dark',view.dark)
  $('pause').textContent=frozen?'เล่นต่อ':'หยุดภาพ'
  document.querySelector('output').textContent=(attacking?'โจมตี':mode?'เดิน':'ยืนหัน')+(sign===1?'ขวา':'ซ้าย')+(frozen?' · หยุดภาพ':'')
  render()
 }
 function play(v){resetShots();attacking=false;ms=0;mode=v;sign=v||sign;frozen=false;refresh()}
 function seek(t,hold=true){
  if(mode)rig.advance(.2,0)
  if(!attacking||t<ms||t===0)resetShots()
  mode=0;attacking=true;ms=t;frozen=hold;view.empty=false;refresh()
 }
 $('attack').onclick=()=>seek(0,false)
 $('load').onclick=()=>seek(200)
 $('cast').onclick=()=>seek(Math.max(...attacks.map(a=>a.release)))
 $('return').onclick=()=>seek(855)
 $('air').onclick=()=>seek(508)
 $('impact').onclick=()=>seek(contact+85)
 for(const k of ['hit','miss','cancel'])$(k).onclick=()=>{scenario=k;view.ref=false;seek(0,false)}
 $('scrub').oninput=e=>seek(+e.target.value)
 function tick(dt){
  while(dt>1e-7){
   let d=Math.min(dt,1/120)
   if(attacking)for(const {release} of attacks)if(ms<release)d=Math.min(d,(release-ms)/1000)
   rig.advance(d,mode);dt-=d
   if(!attacking)continue
   ms+=1000*d
   if(ms>=period){ms-=period;resetShots()}
   for(const [i,{release}] of attacks.entries())if(ms>=release)record(i)
  }
 }
 $('left').onclick=()=>play(-1);$('right').onclick=()=>play(1);$('idle').onclick=()=>play(0)
 $('turn').onclick=()=>{sign*=-1;mode*=-1;refresh()}
 $('pause').onclick=()=>{frozen=!frozen;refresh()}
 $('step').onclick=()=>{frozen=true;tick(1/30);refresh()}
 for(const k of Object.keys(view))$(k).onclick=()=>{view[k]=!view[k];refresh()}
 for(const k of Object.keys(rig.outfit))$(k).onclick=()=>{rig.outfit[k]=!rig.outfit[k];if(k==='main'||k==='off')view.empty=false;refresh()}
 $('reset').onclick=()=>{for(const k of Object.keys(rig.outfit))rig.outfit[k]=false;view.empty=false;refresh()}
 function dir(e){return ({KeyA:-1,ArrowLeft:-1,KeyD:1,ArrowRight:1})[e.code]}
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.target===$('scrub')&&e.code.startsWith('Arrow'))return
  if(dir(e)||e.code==='Space')e.preventDefault()
  if(e.repeat)return
  if(dir(e)){key=dir(e);play(key)}
  if(e.code==='Space')$('pause').click()
  if(e.code==='KeyF')$('attack').click()
 })
 addEventListener('keyup',e=>{if(key&&dir(e)===key){key=0;play(0)}})
 addEventListener('blur',()=>{if(key){key=0;play(0)}})
 new ResizeObserver(resize).observe(canvases[0]);resize();refresh()
 function animate(now){
  const dt=Math.min(.09,Math.max(0,(now-last)*.001));last=now
  if(!frozen){tick(dt*(view.slow?.25:1));render()}
  requestAnimationFrame(animate)
 }
 if(location.search.includes('capture'))window.frame=(d,v,castMs)=>{
  if(castMs===undefined||castMs<ms||!attacking)resetShots()
  attacking=castMs!==undefined
  mode=v;sign=v||sign;frozen=true
  if(attacking){
   ms=castMs-d*1000
   tick(d);ms=castMs
  }else{tick(d);ms=0}
  refresh()
  return [0,1].map(i=>{
   const r=rig.pose(i,poseTime(ms,scenario)),shot=shots[i]
   return {...r,source:rig.source(i,r),shot,projectile:shot&&flight(i,shot,ms)}
  })
 }
 requestAnimationFrame(animate)
}
start()
