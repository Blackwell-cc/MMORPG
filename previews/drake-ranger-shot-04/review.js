await document.fonts.load('16px P')
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d')
const $=id=>document.getElementById(id)
const state={t:0,side:1,paused:false,loop:true,compare:false,swap:false,bones:false,small:false,rate:1,range:730}
const ink='#173f3c', gold='#e8b558', cream='#fff0ce'
function text(s,x,y,font,color=ink,align='center'){
  c.textAlign=align;c.font=font;c.fillStyle=color;c.fillText(s,x,y)
}
function line(x,y,u,v,color='#d6b67c',width=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function ring(x,y,rx,ry,fill,stroke,width=1){
  c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2)
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function shadow(x,y,w){
  c.save();c.translate(x,y);c.scale(1,.093)
  const g=c.createRadialGradient(0,0,0,0,0,w)
  g.addColorStop(0,'#47220f61');g.addColorStop(1,'#65331a00')
  ring(0,0,w,w,g);c.restore()
}
function bullseye(x,y,ground){
  const {p,g}=brush(c)
  shadow(x+18,ground,121)
  c.save();c.translate(x,y)
  const h=ground-y
  const wood=g(-14,0,22,0,'#543422','#b07546','#77472b','#402417')
  for(const [u,v] of [[1,56],[-1,31],[0,0]]){
    c.save();c.transform(1,0,u*v/h,1,15,0)
    p('M-11 0H12V'+h+'H-11Z',wood,'#3f271b',3)
    p('M-10 '+(h-28)+'h21v17h-21Z','#54392f','#37251c',2)
    c.restore()
  }
  for(let j=0;j<3;j++){
    const u=j*33+92
    if(u<h-31)line(7,u,23,u,'#5d3624',1.5)
  }
  for(let i=28;i>=0;i-=2)ring(i,0,55,98, i%6?'#714333':'#98593b','#583323',2)
  ring(0,0,55,98,'#dfb779','#452d20',4)
  for(let i=0;i<88;i++){
    const a=i*Math.PI/44
    line(44*Math.cos(a),81*Math.sin(a),53*Math.cos(a+.04),95*Math.sin(a+.04),i%2?'#ae713d':'#ffda93',1.4)
  }
  for(const [n,col] of [[.86,'#782d22'],[.72,'#f8dfaa'],[.57,'#a4422b'],[.42,'#f7d79c'],[.27,'#8c3120'],[.1,'#e2ae56']])
    ring(0,0,55*n,98*n,col,'#602d1d',1)
  c.restore()
}
function backdrop(){
  const g=c.createRadialGradient(640,305,60,640,315,740)
  g.addColorStop(0,'#fffdf6');g.addColorStop(.67,'#fcf2dc');g.addColorStop(1,'#ecd8af')
  c.fillStyle=g;c.fillRect(0,0,1280,640)
  const top=c.createLinearGradient(0,0,0,65)
  top.addColorStop(0,'#23564c');top.addColorStop(1,'#103630')
  c.fillStyle=top;c.fillRect(0,0,1280,65)
  line(0,65,1280,65,gold,2)
  text('✦',32,44,'27px Georgia',gold)
  text('UPCLASS ONLINE',58,42,'bold 22px Georgia',cream,'left')
  text(state.compare?'DRAKE RANGER    /    ARCHER':'DRAKE RANGER',640,44,'bold 30px Georgia',cream)
  text('โจมตีปกติ     ·     ปิดเอฟเฟกต์',1247,42,'18px P',cream,'right')
  for(const x of state.compare?[320,960]:[state.side===1?331:949]){
    for(const n of [213,222])ring(x,322,n,n,null,'#c198492f')
    for(let i=0;i<20;i++){
      const a=i*Math.PI/10
      line(x+211*Math.cos(a),322+211*Math.sin(a),x+228*Math.cos(a),322+228*Math.sin(a),'#c098504a')
    }
  }
  line(0,548,1280,548)
  for(let x=0;x<1280;x+=16)line(x,548,x,548+(x%80?5:10),'#bf925f80')
  if(state.compare)line(640,87,640,532)
  else{
    const x=state.side===1?887:393
    text('CLASS  II     /     04',x,124,'bold 15px Georgia','#9b6a31')
    text(state.swap?'ธนูไม้ของนักธนู':'ธนูกระดูกมังกร',x,164,'28px P')
    text('◆',x,192,'13px Georgia','#bb8943')
    line(x-93,187,x-14,187);line(x+14,187,x+93,187)
  }
}
function drawBones(r){
  for(const [col,points] of [
    ['#ffda62',[r.head,r.neck,r.chest]],
    ['#33f0dc',[r.neck,...Object.values(r.left)]],
    ['#ffda62',[r.neck,...Object.values(r.right)]],
    ['#33f0dc',[r.chest,...Object.values(r.far)]],
    ['#ffda62',[r.chest,...Object.values(r.near)]]
  ]){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      line(a.x,a.y,b.x,b.y,'#19292c',6);line(a.x,a.y,b.x,b.y,col,3)
    }
    for(const a of points)ring(a.x,a.y,5,5,col,'#162829',2)
  }
}
function drawOne(drake){
  const {t,side,compare,swap,small}=state
  const bits=(drake!==swap)?31:0
  const x=compare?(drake?320:960)-side*46:640-side*309
  const scale=small?A.scale*.805*1280/canvas.getBoundingClientRect().width:compare?.84:.986
  const y=546
  c.save()
  if(compare){
    c.beginPath();c.rect(drake?0:641,67,639,481);c.clip()
    text(drake?'Drake Ranger':'Archer',drake?320:960,106,'bold 25px Georgia')
    text(drake?'0.80 วินาที':'0.64 วินาที',drake?320:960,133,'15px P','#805734')
  }
  c.translate(x,y);c.scale(side*scale,scale)
  c.lineCap=c.lineJoin='round'
  if(!compare)bullseye(state.range,-268,0)
  shadow(12,1,178)
  const r=shoot(c,Math.min(800,t),drake,bits)
  if(state.bones)drawBones(r)
  c.restore()
  return r
}
const stages=[[0,'เตรียม'],[62,'หยิบศร'],[141,'ขึ้นสาย'],[201,'ง้าง'],[310,'เล็ง'],[402,'ปล่อย'],[440,'ส่งศร'],[535,'คืนท่า']]
function caption(){
  const t=Math.min(800,state.t), i=stages.findLastIndex(([u])=>u<=t)
  text(stages[i][1],43,603,'24px P',ink,'left')
  text((state.paused?'หยุดภาพ':state.rate===1?'ความเร็วปกติ':'ภาพช้า')+'  ×'+state.rate,1240,602,'18px P',ink,'right')
  const X=v=>184+v*1.024
  line(X(0),586,X(800),586,'#d7bd89',3)
  line(X(0),586,X(t),586,'#97602a',3)
  for(const [v,title] of [[0,'เตรียม'],[194,'ขึ้นสาย'],[326,'เล็ง'],[440,'ศรออก'],[600,'คืนท่า'],[800,'พร้อม']]){
    const hot=t>=v
    ring(X(v),586,5,5,hot?'#926330':'#fcf2dd','#926330',1.5)
    text(title,X(v),616,'15px P',hot?ink:'#916937')
  }
  ring(X(t),586,8,8,ink,'#ffdc82',2)
}
const press=(el,v)=>{if(el.getAttribute('aria-pressed')!==String(v))el.setAttribute('aria-pressed',String(v))}
function draw(){
  c.setTransform(1.5,0,0,1.5,0,0)
  backdrop()
  const r=drawOne(true)
  if(state.compare)drawOne(false)
  caption()
  for(const key of ['loop','bones','compare','swap','small'])press($(key),state[key])
  document.querySelectorAll('[data-rate]').forEach(el=>press(el,Number(el.dataset.rate)===state.rate))
  $('seek').value=Math.min(800,state.t)
  $('time').value=Math.round(Math.min(800,state.t))+' ms'
  const label=state.paused?'เล่นต่อ':'หยุดภาพ'
  if($('pause').textContent!==label)$('pause').textContent=label
  return r
}
function seek(v){state.t=Math.min(duration,Math.max(0,v));state.paused=true;draw()}
function action(id,callback){$(id).onclick=()=>{callback();draw()}}
for(const id of ['loop','compare','bones','small','swap'])action(id,()=>state[id]=!state[id])
action('shoot',()=>{state.paused=false;state.loop=false;state.t=0})
action('pause',()=>{if(state.paused&&state.t>=800)state.t=0;state.paused=!state.paused})
action('aim',()=>seek(375))
action('release',()=>seek(free))
action('turn',()=>state.side*=-1)
action('prev',()=>seek(Math.min(800,state.t)-1000/60))
action('next',()=>seek(state.t+1000/60))
$('seek').oninput=e=>seek(+e.target.value)
document.querySelectorAll('[data-rate]').forEach(el=>el.onclick=()=>{state.rate=+el.dataset.rate;draw()})
addEventListener('keydown',e=>{
  const id={Space:'pause',KeyR:'shoot',ArrowLeft:'prev',ArrowRight:'next'}[e.code]
  if(id){e.preventDefault();$(id).click()}
})
let last
function tick(now){
  const dt=Math.min(70,now-(last??now));last=now
  if(!state.paused){
    state.t+=dt*state.rate
    if(state.loop)state.t%=1340
    else if(state.t>=800){state.paused=true;state.t=800}
    draw()
  }
  requestAnimationFrame(tick)
}
function demo(ms){
  const compare=ms>=6460
  const rate=ms<3040?1:ms<6460?.25:ms<8830?1:.25
  const t=ms<3040?(ms<300?0:(ms-300)%1370):ms<6460?(ms-3040)/4:ms<8830?(ms-6460)%1185:(ms-8830)/4
  Object.assign(state,{compare,t,rate,side:1,paused:false})
  draw()
}
window.review={state,draw,demo,poseFor,cord,lengthAt,onCord,dist}
draw()
addEventListener('resize',draw)
if(!location.search.includes('capture'))requestAnimationFrame(tick)
