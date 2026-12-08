import { WideArena, ATTACK, smooth, clamp, offsetPoint } from './sim.mjs';
import { paintSparks, paintNumbers, zonePath, ellipse } from './effects.mjs';

const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const world=new WideArena(),images={};
const readout=document.querySelector('#status');
const speed=document.querySelector('#speed');
const sound=document.querySelector('#sound');
const calm=document.querySelector('#calm');
const zoneToggle=document.querySelector('#zone');
const moves={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]};
const poses=[
  [12,9,366,381,191,386], [440,10,399,379,588,379], [862,10,328,377,998,376],
  [73,449,284,366,184,804], [450,420,369,393,579,802], [900,391,282,420,1031,804],
  [22,837,354,406,214,1233], [420,860,402,381,559,1222], [915,817,253,424,1040,1233],
  [70,10,350,499,247,498,.208], [550,10,405,500,729,494,.208],
  [32,547,473,464,218,998,.208], [581,513,345,490,738,991,.208],
  [27,1030,480,491,204,1505,.208], [540,1040,393,475,736,1503,.208],
];
const pressed=new Set();
let pointer=[0,0],cursor=null,mouseHeld=false,ready=false,audio=null;
let last=null,acc=0,effects=[],auto=null,shakeAt=-20;
calm.checked=matchMedia('(prefers-reduced-motion: reduce)').matches;

function reset(){
  world.reset();effects=[];auto=null;pressed.clear();mouseHeld=false;pointer=[0,0];cursor=null;shakeAt=-20;acc=0;
}

function unlockAudio(){
  if(!sound.checked)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  audio??=new Audio();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
}

function cue(kind,hit=false){
  if(!sound.checked||audio?.state!=='running')return;
  const start=audio.currentTime,wide=kind==='sweep',duration=hit?(wide?.155:.10):wide?.17:.105;
  const soundBuffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate);
  const waves=soundBuffer.getChannelData(0);
  for(let i=0;i<waves.length;i++)waves[i]=Math.random()*2-1;
  const noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
  noise.buffer=soundBuffer;filter.type='bandpass';
  filter.frequency.setValueAtTime(hit?2050:520,start);
  filter.frequency.exponentialRampToValueAtTime(hit?435:wide?2600:1850,start+duration);
  gain.gain.setValueAtTime(hit?.19:.015,start);
  gain.gain.linearRampToValueAtTime(wide?.17:.102,start+.012);
  gain.gain.exponentialRampToValueAtTime(.001,start+duration);
  noise.connect(filter).connect(gain).connect(audio.destination);noise.start(start);
  if(hit&&wide){
    const thud=audio.createOscillator(),level=audio.createGain();
    thud.frequency.setValueAtTime(164,start);
    thud.frequency.exponentialRampToValueAtTime(48,start+duration);
    level.gain.setValueAtTime(.145,start);
    level.gain.exponentialRampToValueAtTime(.001,start+duration);
    thud.connect(level).connect(audio.destination);thud.start(start);thud.stop(start+duration);
  }
}

function command(kind,point=cursor){
  if(!ready)return;
  unlockAudio();auto=null;world.request(kind,point);
}

document.querySelector('#reset').onclick=reset;
document.querySelector('#demo').onclick=()=>{if(ready){unlockAudio();reset();beginDemo()}};
sound.onchange=unlockAudio;
for(const button of document.querySelectorAll('[data-action]'))
  button.onclick=()=>command(button.dataset.action);
for(const button of document.querySelectorAll('[data-move]')){
  button.onpointerdown=e=>{auto=null;pointer=button.dataset.move.split(',').map(Number);button.setPointerCapture(e.pointerId)};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,()=>{pointer=[0,0]});
}
function cursorOf(event){
  const box=canvas.getBoundingClientRect();
  return {x:(event.clientX-box.left)*1280/box.width,y:(event.clientY-box.top)*720/box.height};
}
canvas.onpointermove=e=>{cursor=cursorOf(e)};
canvas.onpointerleave=()=>{if(!mouseHeld)cursor=null};
canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  cursor=cursorOf(e);mouseHeld=true;canvas.setPointerCapture(e.pointerId);
  command('basic',cursor);
};
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{mouseHeld=false});
addEventListener('keydown',event=>{
  if(event.target.matches('select,input,textarea'))return;
  const key=event.key.toLowerCase();
  if(moves[key]||key==='j'){event.preventDefault();auto=null;pressed.add(key);}
  if(event.repeat)return;
  if(key==='j')command('basic');
  if(key==='2')command('sweep');
  if(key==='q')command('dash');
});
addEventListener('keyup',event=>pressed.delete(event.key.toLowerCase()));
addEventListener('blur',()=>{pressed.clear();pointer=[0,0];mouseHeld=false});

const demoActions=[
  [.43,'basic',603,413],[.62,'basic',603,413],[.80,'basic',603,413],
  [1.035,'sweep',845,417],[1.38,'basic',685,482],[1.58,'dash',885,577],
  [2.65,'sweep',695,407],
];
function beginDemo(){auto={index:0}}
function control(){
  if(auto){
    const next=demoActions[auto.index];
    if(next&&world.t>=next[0]){world.request(next[1],{x:next[2],y:next[3]});auto.index++;}
    if(world.t>3.65)auto=null;
    const t=world.t;
    if(t>.23&&t<.43)return [.64,-.38,false];
    if(t>.45&&t<.82)return [.10,.36,false];
    if(t>.96&&t<1.42)return [.74,.12,false];
    if(t>1.8&&t<2.18)return [.42,-.62,false];
    if(t>2.48&&t<2.84)return [-.26,-.37,false];
    return [0,0,false];
  }
  let [x,y]=pointer;
  for(const key of pressed){
    if(moves[key]){x+=moves[key][0];y+=moves[key][1]}
  }
  return [Math.sign(x),Math.sign(y),pressed.has('j')||mouseHeld];
}

function shadow(x,y,w,h,alpha=1){
  ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(images.shadow,x-w/2,y-h/2,w,h);ctx.restore();
}
function drawRun(p,index,alpha=1){
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(.228*p.facing,.228);ctx.globalAlpha=alpha;
  ctx.drawImage(images.run,index%4*424,Math.floor(index/4)*512,424,512,-212,-460,424,512);ctx.restore();
}
function drawHero(){
  const p=world.player,frame=world.drawFrame();
  const a=world.action;
  if(a?.kind==='dash'&&!calm.checked){
    const gap=Math.hypot(p.x-a.x,p.y-a.y);
    for(const distance of [49,24])if(gap>distance){
      const [x,y]=offsetPoint(p.x,p.y,a.angle,-distance);
      drawRun({...p,x,y},2,distance===49?.14:.25);
    }
  }
  if(frame.type==='run'){drawRun(p,frame.index);return}
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.facing,1);
  if(frame.type==='attack'){
    const [x,y,w,h,px,py,s=.25]=poses[frame.index];
    ctx.drawImage(frame.index>=9?images.between:images.combo,x,y,w,h,(x-px)*s,(y-py)*s,w*s,h*s);
  }else{
    ctx.scale(.228,.228);
    const dy=-2.4*(.5-.5*Math.cos(p.idle*Math.PI*2/3.7));
    ctx.drawImage(images.idle,0,0,352,218,-176,-460+dy,352,218);
    ctx.drawImage(images.idle,0,218,352,182,-176,-242+dy,352,182-dy);
    ctx.drawImage(images.idle,0,400,352,112,-176,-60,352,112);
  }
  ctx.restore();
}

function monsterTransform(m){
  const age=world.t-m.hitAt;
  const u=clamp(age/.28,0,1),hop=Math.sin(u*Math.PI)*(1-u)*m.power;
  const [x,y]=offsetPoint(m.x,m.y,m.angle,19*hop);
  const death=m.deadAt===null?0:world.t-m.deadAt;
  return {x,y,age,hop,death,fade:1-smooth((death-.32)/.42)};
}

function drawMonster(m,f){
  ctx.save();ctx.globalAlpha=f.fade;ctx.translate(f.x,f.y);
  ctx.scale((f.x-world.player.x>0?1:-1)*(1+f.hop*.21),1-f.hop*.20-Math.min(.2,f.death*.26));
  if(f.age<.040&&!calm.checked)ctx.filter='brightness(0) invert(1)';
  ctx.drawImage(images.slime,-40,-73,80,80);ctx.restore();
}

function bar(m,f){
  const x=f.x-29,y=f.y-81;
  ctx.save();ctx.globalAlpha=f.fade;
  ctx.fillStyle='#132832';ctx.beginPath();ctx.roundRect(x-2,y-2,62,9,3);ctx.fill();
  ctx.fillStyle='#bd685e';ctx.fillRect(x,y,58,5);
  ctx.fillStyle='#edb971';ctx.fillRect(x,y,58*m.trail/118,5);
  ctx.fillStyle='#a5db8b';ctx.fillRect(x,y,58*m.fill/118,5);
  ctx.restore();
}
function floorMark(x,y,size,color){
  ellipse(ctx,x,y,size,size*.47,color+'28');
  ellipse(ctx,x,y,size,size*.47,color+'98',1.4);
}

function outline(){
  if(!zoneToggle.checked)return;
  const latest=effects.findLast(e=>e.type==='slash'&&e.kind==='sweep');
  const p=world.player,spec=ATTACK.sweep;
  const region=latest||{x:p.x,y:p.y,angle:world.aim(cursor),radius:spec.radius,degrees:spec.angle};
  zonePath(ctx,region);
  ctx.save();ctx.setLineDash([6,6]);ctx.strokeStyle='#ffe0a6bd';ctx.lineWidth=1.8;ctx.stroke();ctx.restore();
}

function render(){
  ctx.drawImage(images.field,0,0,1280,720);
  // Only the local scene reacts. Simulation time, inputs, and movement do not stop.
  ctx.save();
  if(!calm.checked){
    const force=2.6*Math.max(0,1-(world.t-shakeAt)/.13)**2;
    ctx.translate(Math.sin(world.t*96)*force,Math.cos(world.t*106)*force*.48);
  }
  outline();
  const p=world.player,mobs=world.targets.map(m=>[m,monsterTransform(m)]);
  floorMark(p.x,p.y,21,'#a4e1ad');
  shadow(p.x,p.y,56,14);
  for(const [m,f] of mobs){
    if(m.hp)floorMark(f.x,f.y,24,'#d78f7a');
    shadow(f.x,f.y,61,14,f.fade);
  }
  for(const [m,f] of mobs)if(f.y<=p.y)drawMonster(m,f);
  drawHero();
  for(const [m,f] of mobs)if(f.y>p.y)drawMonster(m,f);
  paintSparks(ctx,effects,world.t,calm.checked);
  for(const [m,f] of mobs)bar(m,f);
  paintNumbers(ctx,effects,world.t);
  ctx.restore();
  const hit=world.lastHits;
  const text=hit?(hit.kind==='sweep'?'ดาบกวาด':'ฟันปกติ')+' · โดน '+hit.count+' ตัว':
    'กดท่าโจมตีระหว่างวิ่งได้ ลองเปิดวงโดนเพื่อเทียบระยะ';
  if(readout.textContent!==text)readout.textContent=text;
}

function step(timestamp){
  const dt=clamp((timestamp-(last??timestamp))/1000,0,.060)*Number(speed.value);
  last=timestamp;acc+=dt;
  while(acc>=1/120){
    world.step(1/120,...control(),cursor);
    let strike=null;
    for(const e of world.events.splice(0)){
      if(e.type!=='start'||e.kind==='dash')effects.push(e);
      if(e.type==='slash'||(e.type==='start'&&e.kind==='dash'))cue(e.kind);
      if(e.type==='hit')strike=e.kind;
    }
    if(strike){cue(strike,true);if(strike==='sweep')shakeAt=world.t;}
    acc-=1/120;
  }
  effects=effects.filter(e=>world.t-e.time<.76);
  render();requestAnimationFrame(step);
}

Promise.all(Object.entries(embedded).map(async([id,uri])=>{
  const image=new Image();image.src=uri;await image.decode();images[id]=image;
})).then(()=>{ready=true;requestAnimationFrame(step)}).catch(error=>{
  readout.textContent='เปิดสนามไม่สำเร็จ';console.error(error)
});
