import {stage,director,length,speed} from './stage.mjs'
const get=id=>document.getElementById(id)
const img={},c=get('screen').getContext('2d')
const names=['หมวก','เสื้อ','กางเกง','มือขวา','มือซ้าย']
const pausedAtStart=matchMedia('(prefers-reduced-motion: reduce)').matches
let automatic=true,playing=!pausedAtStart,slow=false,bones=false,offset=0
let state=director(0),last=0,key=null
function toggle(id,flag){get(id).setAttribute('aria-pressed',String(!!flag))}
function draw(){
  stage(c,img,state,bones)
  for(let i=0;i<5;i++)toggle('piece'+i,state.mask&(1<<i))
  toggle('swap',(state.mask&7)===7);toggle('all',state.mask===31)
  toggle('demo',automatic);toggle('idle',!state.walk);toggle('walk',state.walk)
  toggle('bones',bones);toggle('slow',slow)
  get('timeline').value=offset;get('timer').textContent=automatic?offset.toFixed(1)+' / 15.2 s':'ควบคุมเอง'
  get('play').textContent=playing?'หยุดภาพ':'เล่นต่อ'
  get('swap').textContent=(state.mask&7)===7?'คืนชุด':'สลับชุด'
  get('screen').dataset.pose=[state.walk?'walk':'idle',state.face,state.mask,Number(bones),Number(automatic),Number(playing)].join(',')
}
function manual(){
  if(!automatic)return
  automatic=false
  state={...state,action:state.walk?(state.face===1?'เดินขวา':'เดินซ้าย'):'ยืนพัก'}
}
function equip(mask){
  manual();state.mask=mask
}
function walk(yes,dir=state.face){
  manual();state.walk=yes;state.face=dir;playing=true
  state.action=yes?(dir===1?'เดินขวา':'เดินซ้าย'):'ยืนพัก'
}
function auto(t,play){
  offset=t;automatic=true;playing=play;state=director(offset)
}
function loop(now){
  const dt=last?Math.max(0,Math.min(.08,(now-last)*.001))*(slow?.5:1):0
  last=now
  if(playing){
    if(automatic)auto((offset+dt)%length,true)
    else {
      state.time+=dt
      if(state.walk){
        const step=speed*dt
        state.x+=state.face*step;state.distance+=step
        if(Math.abs(state.x)>119){
          const edge=Math.sign(state.x)
          if(key){state.x=edge*119;walk(false)}
          else {state.x=edge*(238-Math.abs(state.x));walk(true,-edge)}
        }
      }
    }
    draw()
  }
  requestAnimationFrame(loop)
}
function bind(id,fn){get(id).onclick=()=>{fn();draw()}}
function pressed(e){return e.code==='ArrowLeft'||e.code==='KeyA'?-1:e.code==='ArrowRight'||e.code==='KeyD'?1:0}
async function start(){
 const data=JSON.parse(get('assets').textContent)
 await Promise.all([...Object.entries(data).map(async ([k,uri])=>{const p=new Image();p.src=uri;await p.decode();img[k]=p}),document.fonts.load('600 20px Prompt')])
 names.forEach((name,i)=>{
    const b=document.createElement('button');b.id='piece'+i;b.textContent=name;get('slotList').append(b)
    bind(b.id,()=>equip(state.mask^(1<<i)))
 })
 bind('play',()=>playing=!playing);bind('demo',()=>auto(0,true))
 bind('slow',()=>slow=!slow);bind('bones',()=>bones=!bones)
 bind('idle',()=>walk(false));bind('walk',()=>walk(true))
 bind('turn',()=>{manual();state.face*=-1;state.action=(state.walk?'เดิน':'หัน')+(state.face<0?'ซ้าย':'ขวา')})
 bind('swap',()=>equip((state.mask&7)===7?state.mask&24:state.mask|7))
 bind('all',()=>equip(state.mask===31?0:31));bind('reset',()=>equip(0))
 get('timeline').oninput=e=>{auto(Number(e.target.value),false);draw()}
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
   if(e.target.tagName==='INPUT'&&e.code.startsWith('Arrow'))return
   if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();playing=!playing;draw()}
   if(e.code==='KeyR')get('swap').click()
   if(pressed(e)){e.preventDefault();key=e.code;walk(true,pressed(e));draw()}
 })
 function stop(){if(key){key=null;walk(false);draw()}}
 window.addEventListener('keyup',e=>{if(key===e.code)stop()})
 window.addEventListener('blur',stop)
 document.addEventListener('visibilitychange',()=>{last=0})
 draw();requestAnimationFrame(loop)
}
start().catch(error=>{get('timer').textContent='โหลดภาพไม่สำเร็จ';console.error(error)})