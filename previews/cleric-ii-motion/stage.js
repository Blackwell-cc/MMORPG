import {createRig,scale} from './rig.mjs'
import {attacks,period} from './attack.mjs'
import {layers} from './layers.mjs'
const $=s=>document.getElementById(s),pictures=Array.from(document.images)
async function start(){
 await Promise.all([document.fonts.ready,...pictures.map(v=>v.decode())])
 const rig=createRig(pictures),canvases=[...document.querySelectorAll('canvas')]
 let mode=0,sign=1,frozen=false,last=performance.now(),key=0
 let attacking=!location.search.includes('walk'),ms=0
 const phases=[...document.querySelectorAll('.phase')]
 const view={slow:false,empty:false,ref:false,actual:false,dark:false,bones:false}
 function render(){
  const show=attacking?ms:0
  $('scrub').value=Math.round(show)
  document.querySelector('time').textContent=Math.round(show)+' ms'
  for(const [i,canvas] of canvases.entries()){
   const w=canvas.width,h=canvas.height,c=canvas.getContext('2d'),d=w/canvas.clientWidth
   const z=view.actual?Math.min(d*scale,w/650,h/610):Math.min(h/610,w/(view.ref?1210:680))
   const y=view.actual?Math.max(h*.71,z*530):.89*h,r=rig.pose(i,show)
   const phase=attacking?attacks[i].name+' · '+(r.cast?.phase??'พร้อม'):''
   const labelText=phase||'ถือคทาและคัมภีร์'
   if(phases[i].textContent!==labelText)phases[i].textContent=labelText
   c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h)
   c.save();c.translate(w/2,y);c.scale(z,z)
   c.fillStyle=view.dark?'#ffd99248':'#b78a4c60';c.fillRect(-w/z,0,2*w/z,1.2)
   for(let j=-60;j<=60;j++)c.fillRect(j*52-rig.travel/scale%52,0,1.5,9)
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
   const center=offset
   shadow(center);c.translate(center,0);c.scale(sign,1);rig.draw(c,i,r,view);c.restore()
  }
 }
 function resize(){
  const d=Math.max(1.75,devicePixelRatio)
  for(const v of canvases){v.width=Math.round(v.clientWidth*d);v.height=Math.round(v.clientHeight*d)}
  render()
 }
 function refresh(){
  for(const [k,v] of Object.entries({...rig.outfit,...view,pause:frozen,left:mode<0,right:mode>0,idle:!attacking&&mode===0,attack:attacking}))$(k).setAttribute('aria-pressed',v)
  document.body.classList.toggle('dark',view.dark)
  $('pause').textContent=frozen?'เล่นต่อ':'หยุดภาพ'
  document.querySelector('output').textContent=(attacking?'โจมตี':mode?'เดิน':'ยืนหัน')+(sign===1?'ขวา':'ซ้าย')+(frozen?' · หยุดภาพ':'')
  render()
 }
 function play(v){attacking=false;ms=0;mode=v;sign=v||sign;frozen=false;refresh()}
 function seek(t,hold=true){
  if(mode)rig.advance(.2,0)
  mode=0;attacking=true;ms=t;frozen=hold;view.empty=false;refresh()
 }
 $('attack').onclick=()=>seek(0,false)
 $('load').onclick=()=>seek(200)
 $('cast').onclick=()=>seek(Math.max(...attacks.map(a=>a.release)))
 $('return').onclick=()=>seek(660)
 $('scrub').oninput=e=>seek(+e.target.value)
 function tick(dt){if(attacking)ms=(ms+dt*1000)%period;while(dt>1e-7){const d=Math.min(dt,1/120);rig.advance(d,mode);dt-=d}}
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
  attacking=castMs!==undefined
  mode=v;sign=v||sign;frozen=true;tick(d);ms=castMs??0;refresh()
  return [rig.pose(0,ms),rig.pose(1,ms)]
 }
 requestAnimationFrame(animate)
}
start()
