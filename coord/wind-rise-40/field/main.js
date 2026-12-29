const $=id=>document.getElementById(id),screenEl=$('screen'),ctx=screenEl.getContext('2d')
let s,paused=false
function pause(value){paused=value;$('pause').textContent=paused?'เล่นต่อ':'หยุดภาพ'}
function select(i,demo){
 s=start(i,demo);pause(false)
 for(const [j,button] of [...$('list').children].entries())button.classList.toggle('on',i===j)
 $('auto').classList.toggle('on',demo);$('play').classList.toggle('on',!demo)
 $('tip').textContent=s.m.area+'   •   '+styles[i][2]
 render(ctx,s)
}
let last=0,acc=0
function frame(t){
 if(!paused){
  acc+=Math.min(.10,(t-last)/1000)
  while(acc>=STEP){tick(s);acc-=STEP}
  if(s.demo&&s.t>demoDuration[s.i])select((s.i+1)%6,true)
  render(ctx,s)
 }
 last=t;requestAnimationFrame(frame)
}
function action(k,down){
 if(down&&s.demo)select(s.i,false)
 if(down&&'wasd'.includes(k))s.target=null
 s.keys[k]=down
}
async function init(){
 await document.fonts.load('18px Prompt')
 ;[maps,actors,art]=await Promise.all([Promise.all(atlas.scenes.map(q=>pic(q.bg))),Promise.all(atlas.poses.map(pic)),pic(sheet).then(sprites)])
 specs.forEach((m,i)=>{
  const b=document.createElement('button')
  b.innerHTML='<img alt="" src="'+art[i].toDataURL()+'"><div>'+m.name+'<small>'+m.element+' • Lv.'+m.profiles[0].level+'–'+m.profiles[2].level+' • '+m.size+'%</small></div>'
  b.onclick=()=>select(i,s.demo);$('list').appendChild(b)
 })
 select(0,true)
 $('auto').onclick=()=>select(s.i,true);$('play').onclick=()=>select(s.i,false)
 const terrain=await pic(mapSrc),plan=canvas(1600,900),g=plan.getContext('2d')
 g.drawImage(terrain,0,0,1600,900)
 const pins=specs.map((m,i)=>{
  const x=m.xy[0]*16,y=m.xy[1]*9,img=art[i],ratio=78/Math.max(img.width,img.height)
  oval(g,x,y,48,48,'#0b2627ee',styles[i][3],4)
  g.drawImage(img,x-img.width*ratio/2,y-img.height*ratio/2,img.width*ratio,img.height*ratio)
  const yName=i===2?y-87:y+48
  box(g,x-116,yName,232,37,'#0b2627f5',10)
  label(g,(i+1)+'  '+m.name,x,yName+19,20,styles[i][3])
  return {x,y,yName}
 })
 $('points').appendChild(plan);plan.style.cursor='pointer'
 plan.onclick=e=>{
  let r=plan.getBoundingClientRect(),x=(e.clientX-r.left)*1600/r.width,y=(e.clientY-r.top)*900/r.height
  const i=pins.findIndex(p=>dist(p,{x,y})<=52||Math.abs(x-p.x)<116&&y>p.yName&&y<p.yName+37)
  if(i!==-1){select(i,s.demo);window.scrollTo(0,0)}
 }
 $('map').onclick=()=>{const d=$('points');d.hidden=!d.hidden;if(!d.hidden)d.scrollIntoView({behavior:'smooth'})}
 $('chart').onclick=()=>{
  const d=$('compare');if(!d.children.length)d.appendChild(board())
  d.hidden=!d.hidden;if(!d.hidden)d.scrollIntoView({behavior:'smooth'})
 }
 $('pause').onclick=()=>pause(!paused);$('reset').onclick=()=>select(s.i,s.demo)
 screenEl.onpointerdown=e=>{
  if(s.demo)select(s.i,false)
  let r=screenEl.getBoundingClientRect();s.target={x:(e.clientX-r.left)*900/r.width,y:(e.clientY-r.top)*506/r.height}
 }
 for(const [id,k] of [['attack','space'],['dash','shift']]){
  $(id).onpointerdown=e=>{e.preventDefault();$(id).setPointerCapture(e.pointerId);action(k,true)}
  $(id).onlostpointercapture=()=>{if(k==='space')action(k,false)}
 }
 window.onkeydown=e=>{
  const k=e.code.toLowerCase().replace('key','').replace(/shift.*/,'shift')
  if(k==='r')select(s.i,s.demo)
  if(['w','a','s','d','space','shift'].includes(k)){e.preventDefault();if(!e.repeat)action(k,true)}
 }
 window.onkeyup=e=>action(e.code.toLowerCase().replace('key','').replace(/shift.*/,'shift'),false)
 window.onblur=()=>{s.keys={}}
 window.ready=true
 if(!location.search.includes('proof'))requestAnimationFrame(frame)
}
init().catch(e=>{$('tip').textContent=e.message;window.problem=e.message;console.error(e)})
