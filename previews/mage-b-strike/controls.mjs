import {view,fps,last,timing} from './stage.mjs'
const get=id=>document.getElementById(id)
const img={},c=get('screen').getContext('2d')
let ms=0,playing=!matchMedia('(prefers-reduced-motion: reduce)').matches,speed=1,face=1,mask=0
let repeat=true,previous=0
const pressed=(id,active)=>get(id).setAttribute('aria-pressed',String(active))
const current=()=>Math.min(timing.end,ms)
function render(){
 const frame=Math.round(current()*fps/1000)
 view(c,img,{ms:current(),face,rate:playing?speed:0,mask})
 get('timeline').value=frame
 get('timer').textContent='F '+String(frame).padStart(2,'0')+' / '+last
 get('play').textContent=playing?'หยุดภาพ':'เล่นต่อ'
 get('turn').textContent=face===1?'หันซ้าย':'หันขวา'
 get('armor').textContent=mask?'คืนชุด Mage':'ใส่เกราะ Warrior'
 pressed('armor',!!mask);pressed('repeat',repeat);pressed('slow',speed===.25);pressed('normal',speed===1)
 get('screen').dataset.review=[Math.round(current()),face,mask,speed,Number(playing)].join(',')
}
function freeze(t){
 playing=false;ms=Math.max(0,Math.min(timing.end,t));render()
}
function seek(step){freeze((Math.round(current()*fps/1000)+step)*1000/fps)}
function play(rate,reset){
 if(reset||ms>=timing.end)ms=0
 speed=rate;playing=true;previous=0;render()
}
function toggle(){if(playing)freeze(Math.round(current()*fps/1000)*1000/fps);else play(speed,false)}
function tick(now){
 const dt=previous?Math.max(0,Math.min(90,now-previous)):0
 previous=now
 if(playing){
   ms+=dt*speed
   if(ms>=timing.end&&!repeat){ms=timing.end;playing=false}
   if(ms>timing.end+speed*460)ms=0
   render()
 }
 requestAnimationFrame(tick)
}
async function init(){
 const data=JSON.parse(get('assets').textContent)
 await Promise.all([document.fonts.load('600 24px Prompt'),...Object.keys(data).map(async k=>{
   const i=new Image();i.src=data[k];await i.decode();img[k]=i
 })])
 get('play').onclick=toggle;get('normal').onclick=()=>play(1,true)
 get('slow').onclick=()=>play(.25,true);get('release').onclick=()=>freeze(timing.release)
 get('prev').onclick=()=>seek(-1);get('next').onclick=()=>seek(1)
 get('timeline').oninput=e=>freeze(+e.target.value*1000/fps)
 get('turn').onclick=()=>{face*=-1;render()}
 get('armor').onclick=()=>{mask=mask?0:7;render()}
 get('repeat').onclick=()=>{repeat=!repeat;render()}
 document.addEventListener('visibilitychange',()=>previous=0)
 window.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey)return
   if(e.code==='Space'){e.preventDefault();if(!e.repeat)toggle()}
   if(e.code==='KeyR')freeze(timing.release)
   if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();seek(e.code==='ArrowLeft'?-1:1)}
 })
 render();requestAnimationFrame(tick)
}
init().catch(e=>{get('timer').textContent='เปิดภาพไม่สำเร็จ';console.error(e)})