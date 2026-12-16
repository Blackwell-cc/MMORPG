import {base,range,scaleRow,beat,release,duration} from './stage.mjs'
async function start(){
 const $=id=>document.getElementById(id),img={}
 await Promise.all(Object.entries(embedded).map(async ([name,src])=>{
  const im=new Image();im.src=src;await im.decode();img[name]=im
 }))
 await document.fonts.ready
 const quiet=matchMedia('(prefers-reduced-motion: reduce)').matches
 const s={...base,calm:quiet},stage=$('screen'),ctx=stage.getContext('2d'),line=$('row').getContext('2d')
 let speed=1,playing=!quiet,last=performance.now(),native=false,t=-240
 function paint(){
   const max=duration(s.count)
   s.ms=Math.min(max,Math.max(0,t))
   if(native)scaleRow(line,img,s)
   else range(ctx,img,s)
   $('timeline').max=max;$('timeline').value=s.ms
   $('status').textContent=beat(s)
   $('time').textContent=(s.ms/1e3).toFixed(3)+' / '+(max/1e3).toFixed(3)+' วินาที'
   $('play').textContent=playing?'หยุดภาพ':'เล่น'
   const flags={normal:speed===1,slow:speed===.25,burst:s.count===3,fx:s.fx,armor:s.armor,mirror:s.side<0,turn:s.turn,dark:s.dark,calm:s.calm,guide:s.guide,scale:native}
   for(const [id,value] of Object.entries(flags))$(id).setAttribute('aria-pressed',!!value)
   stage.dataset.review=[Math.round(s.ms),speed,+playing,+s.fx,s.count,s.result,s.side,s.armor].join(',')
 }
 function pause(ms){playing=false;t=Math.min(duration(s.count),Math.max(0,ms));paint()}
 function play(reset=false){
   if(reset||t>=duration(s.count))t=-120
   playing=true;last=performance.now();paint()
 }
 function tick(now){
   if(playing){
     t+=Math.min(80,Math.max(0,now-last))*speed
     if(t>=duration(s.count)+325*speed)t=-135*speed
     paint()
   }
   last=now;requestAnimationFrame(tick)
 }
 $('play').onclick=()=>playing?pause(s.ms):play()
 $('replay').onclick=()=>play(true)
 $('prev').onclick=()=>pause((Math.round(s.ms*.06)-1)/.06)
 $('next').onclick=()=>pause((Math.round(s.ms*.06)+1)/.06)
 $('timeline').oninput=e=>pause(+e.target.value)
 $('release').onclick=()=>pause(release)
 $('normal').onclick=()=>{speed=1;play()}
 $('slow').onclick=()=>{speed=.25;play()}
 $('result').onchange=e=>{s.result=e.target.value;if(s.result==='cancel')s.count=1;play(true)}
 $('burst').onclick=()=>{s.count=s.count===1?3:1;if(s.result==='cancel')$('result').value=s.result='hit';play(true)}
 $('scale').onclick=()=>{
   native=!native;document.querySelector('main').classList.toggle('native',native);paint()
   if(native)$('strip').scrollLeft=Math.max(0,(s.side===1?756:920)-$('strip').clientWidth/2)
 }
 $('mirror').onclick=()=>{s.side*=-1;paint()}
 $('armor').onclick=()=>{s.armor^=7;paint()}
 for(const key of ['turn','fx','calm','dark','guide'])$(key).onclick=()=>{s[key]=!s[key];paint()}
 document.onkeydown=e=>{
   if(e.target.matches('select,input')||e.altKey||e.ctrlKey||e.metaKey)return
   const id={r:'release',ArrowLeft:'prev',ArrowRight:'next',' ':'play',f:'fx'}[e.key]
   if(id){e.preventDefault();$(id).click()}
 }
 paint();requestAnimationFrame(tick)
}
start()