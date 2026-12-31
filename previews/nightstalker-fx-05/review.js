await document.fonts.load('16px P')
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d')
const $=id=>document.getElementById(id)
const state={t:0,side:1,paused:false,loop:true,burst:false,gait:"idle",bare:false,swap:false,fx:true,night:true,result:"hit",small:false,rate:1,range:730}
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
  text('NIGHTSTALKER',640,44,'bold 30px Georgia',cream)
  text(({hit:'ยิงโดน',miss:'ยิงพลาด',cancel:'ยกเลิกก่อนยิง'})[state.result]+'    ·    '+(state.fx?'เปิด':'ปิด')+'เอฟเฟกต์',1247,42,'18px P',cream,'right')
  for(const x of [state.side===1?331:949]){
    for(const n of [213,222])ring(x,322,n,n,null,'#c198492f')
    for(let i=0;i<20;i++){
      const a=i*Math.PI/10
      line(x+211*Math.cos(a),322+211*Math.sin(a),x+228*Math.cos(a),322+228*Math.sin(a),'#c098504a')
    }
  }
  line(0,548,1280,548)
  for(let x=0;x<1280;x+=16)line(x,548,x,548+(x%80?5:10),'#bf925f80')
  {
    const x=state.side===1?887:393
    text('CLASS  II     /     05',x,124,'bold 15px Georgia','#9b6a31')
    text('หน้าไม้จันทร์เสี้ยว',x,164,'28px P')
    text('◆',x,192,'13px Georgia','#bb8943')
    line(x-93,187,x-14,187);line(x+14,187,x+93,187)
  }
}
function drawOne(){
  const {t,side,swap,small}=state
  const scale=small?Math.min(1,A.scale*.805*1280/canvas.getBoundingClientRect().width):1
  const r=sample(Math.min(t,duration),swap,state.result)
  c.save()
  c.translate(640-side*(small?scale*365:309),546)
  c.scale(side*scale,scale)
  c.lineCap=c.lineJoin='round'
  bullseye(state.range,launch.y+(state.result==="miss"?131:0),0)
  shadow(12,1,160)
  if(!swap){cape(c,r);tails(c,r)}
  A.actor(c,layersFor(swap?16:31,true,r),'archer',r.kit,0,0,1,1,false,{pose:r,drawHand:shotGrips})
  if(state.fx)lightShot(r)
  if(r.flight)joint(c,r.flight,()=>bolt(c))
  if(state.fx)lightTip(r)
  c.restore()
  return r
}
const stages=[[0,'เตรียม'],[35,'ยกหน้าไม้'],[125,'เล็ง'],[170,'ลั่นไก'],[196,'ส่งลูกดอก'],[292,'เข้าเป้า'],[325,'ขึ้นสาย'],[426,'ป้อนลูกดอก'],[476,'คืนท่า']]
function caption(){
  const t=Math.min(560,state.t), i=stages.findLastIndex(([u])=>u<=t)
  text(state.result==='hit'&&t>=292&&t<=354?'กระทบ':state.result==='cancel'&&t>=150?'ยกเลิก':state.result==='miss'&&i===5?'พลาด':stages[i][1],43,603,'24px P',ink,'left')
  text((state.paused?'หยุดภาพ':state.rate===1?'ความเร็วปกติ':'ภาพช้า')+'  ×'+state.rate,1240,602,'18px P',ink,'right')
  const X=v=>184+v*1.46
  line(X(0),586,X(560),586,'#d7bd89',3)
  line(X(0),586,X(t),586,'#97602a',3)
  for(const [v,title] of [[0,'เตรียม'],[125,'เล็ง'],[196,'ยิง'],[292,'เข้าเป้า'],[401,'ขึ้นสาย'],[560,'พร้อม']]){
    const hot=t>=v
    ring(X(v),586,5,5,hot?'#926330':'#fcf2dd','#926330',1.5)
    text(state.result==='cancel'&&v>125&&v<560?(v===196?'ยกเลิก':''):v===292&&state.result==='miss'?'พลาด':title,X(v),616,'15px P',hot?ink:'#916937')
  }
  ring(X(t),586,8,8,ink,'#ffdc82',2)
}
const press=(el,v)=>{if(el.getAttribute('aria-pressed')!==String(v))el.setAttribute('aria-pressed',String(v))}
function draw(){
  c.setTransform(1.5,0,0,1.5,0,0)
  backdrop()
  if(state.night)drawNight()
  const r=drawOne()
  caption()
  for(const key of ['loop','burst','night','fx','swap','small'])press($(key),state[key])
  document.querySelectorAll('[data-rate]').forEach(el=>press(el,Number(el.dataset.rate)===state.rate))
  $('seek').value=Math.min(560,state.t)
  $('time').value=Math.round(Math.min(560,state.t))+' ms'
  const label=state.paused?'เล่นต่อ':'หยุดภาพ'
  if($('pause').textContent!==label)$('pause').textContent=label
  return r
}
function seek(v){state.t=Math.min(duration,Math.max(0,v));state.paused=true;draw()}
function action(id,callback){$(id).onclick=()=>{callback();draw()}}
for(const id of ['loop','night','fx','small','swap'])action(id,()=>{state[id]=!state[id];if(id==='loop'){state.burst=false;state.paused=false}})
action('shoot',()=>{state.paused=false;state.loop=false;state.burst=false;state.t=0})
action('pause',()=>{if(state.paused&&state.t>=560)state.t=0;state.paused=!state.paused})
action('aim',()=>seek(150))
action('release',()=>seek(free))
action('flight',()=>seek(243))
action('impact',()=>seek(332))
$('result').onchange=e=>{state.result=e.target.value;state.t=0;state.paused=false;draw()}
action('burst',()=>{state.burst=!state.burst;state.loop=true;state.paused=false;state.t=0})
action('turn',()=>state.side*=-1)
action('prev',()=>seek(Math.min(560,state.t)-1000/60))
action('next',()=>seek(state.t+1000/60))
$('seek').oninput=e=>seek(+e.target.value)
document.querySelectorAll('[data-rate]').forEach(el=>el.onclick=()=>{state.rate=+el.dataset.rate;draw()})
addEventListener('keydown',e=>{
  if(e.target.matches('input')||e.code==='Space'&&e.target.matches('button'))return
  if(e.target.matches("select"))return
  const id={Space:'pause',KeyR:'shoot',ArrowLeft:'prev',ArrowRight:'next'}[e.code]
  if(id){e.preventDefault();$(id).click()}
})
let last
function tick(now){
  const dt=Math.min(70,now-(last??now));last=now
  if(!state.paused){
    state.t+=dt*state.rate
    if(state.loop)state.t%=state.burst?duration:1030
    else if(state.t>=560){state.paused=true;state.t=560}
    draw()
  }
  requestAnimationFrame(tick)
}
function demo(ms){
  // Same shot, same speed and facing either side of the light switch.
  const [start,rate,fx,side,result,period]=[
    [0,1,false,1,'hit',980],[1960,1,true,1,'hit',980],
    [3920,.25,true,1,'hit',2750],[6590,1,true,-1,'hit',560],
    [8270,1,true,1,'miss',980],[9250,1,true,1,'cancel',880],
    [10130,.25,true,-1,'hit',2700]
  ].findLast(([time])=>ms>=time)
  Object.assign(state,{t:Math.max(0,(ms-start)%period-(period===560?0:90))*rate,rate,fx,side,result,paused:false})
  draw()
}
window.review={state,draw,demo,sample,launch,free,duration}
draw()
addEventListener('resize',draw)
if(!location.search.includes('capture'))requestAnimationFrame(tick)
