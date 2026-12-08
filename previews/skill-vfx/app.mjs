import { Practice, SKILLS, smooth, clamp } from './sim.mjs';
import { paintCharge, paintEffect, paintArrows } from './effects.mjs';

const canvas=document.querySelector('canvas');
const ctx=canvas.getContext('2d');
const skillButtons=[...document.querySelectorAll('[data-skill]')];
const camera=document.querySelector('#camera');
const calm=document.querySelector('#calm');
const speed=document.querySelector('#speed');
const sound=document.querySelector('#audio');
const status=document.querySelector('#status');
const images={};
const world=new Practice();
const pressed=new Set();
const moves={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]};
let pointer=[0,0],lastFrame=null,accumulated=0,auto=null,audio=null,ready=false;
let cameraPose={zoom:1,offsetX:0,offsetY:0};
calm.checked=matchMedia('(prefers-reduced-motion: reduce)').matches;

function movement() {
  let [x,y]=pointer;
  for(const key of pressed){x+=moves[key][0];y+=moves[key][1]}
  return [Math.sign(x),Math.sign(y)];
}

function unlockAudio() {
  if(!sound.checked)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  audio??=new Audio();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
}

function playSound({type,id}) {
  if(!sound.checked||audio?.state!=='running')return;
  const start=audio.currentTime;
  const duration=type==='charge'?.125:type==='land'?.11:type==='hit'?.16:.19;
  if(type==='land'||(type==='release'&&id==='dash')){
    const clip=audio.createBuffer(1,Math.ceil(duration*audio.sampleRate),audio.sampleRate);
    const samples=clip.getChannelData(0);
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    const air=audio.createBufferSource(),f=audio.createBiquadFilter(),volume=audio.createGain();
    air.buffer=clip;f.type='bandpass';
    f.frequency.setValueAtTime(type==='land'?450:1100,start);
    f.frequency.exponentialRampToValueAtTime(type==='land'?170:2410,start+duration);
    volume.gain.setValueAtTime(.10,start);
    volume.gain.exponentialRampToValueAtTime(.001,start+duration);
    air.connect(f).connect(volume).connect(audio.destination);air.start(start);
    return;
  }
  const oscillator=audio.createOscillator(),level=audio.createGain();
  const pitch={dash:179,blade:240,ice:650,bow:510}[id];
  oscillator.type=type==='charge'?'sine':'triangle';
  oscillator.frequency.setValueAtTime(type==='charge'?pitch*.68:pitch,start);
  oscillator.frequency.exponentialRampToValueAtTime(type==='charge'?pitch:pitch*.48,start+duration);
  level.gain.setValueAtTime(.001,start);
  level.gain.linearRampToValueAtTime(type==='charge'?.05:type==='release'?.10:.055,start+.015);
  level.gain.exponentialRampToValueAtTime(.001,start+duration);
  oscillator.connect(level).connect(audio.destination);
  oscillator.start(start);oscillator.stop(start+duration);
}

function activate(index) {
  if(!ready)return;
  unlockAudio();auto=null;
  world.cast(index,...movement());
}

function reset() {
  world.reset();pressed.clear();pointer=[0,0];auto=null;accumulated=0;
}

function setupDemo(index) {
  world.reset();
  world.player.x=[445,567,432,444][index];
  world.player.y=[462,425,406,432][index];
  world.choose(index);
}
document.querySelector('#reset').onclick=reset;
document.querySelector('#demo').onclick=()=>{
  if(!ready)return;
  unlockAudio();reset();setupDemo(0);
  auto={index:0,at:world.t+.48,cast:false};
};
for(const button of skillButtons)button.onclick=()=>activate(Number(button.dataset.skill));
sound.onchange=unlockAudio;
for(const button of document.querySelectorAll('[data-vector]')){
  button.onpointerdown=event=>{
    auto=null;pointer=button.dataset.vector.split(',').map(Number);button.setPointerCapture(event.pointerId);
  };
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,()=>{pointer=[0,0]});
}
addEventListener('keydown',event=>{
  if(event.target.matches('input,select,textarea'))return;
  const key=event.key.toLowerCase();
  if(moves[key]){event.preventDefault();auto=null;pressed.add(key);}
  if(!event.repeat&&/^[1-4]$/.test(key)){event.preventDefault();activate(Number(key)-1);}
});
addEventListener('keyup',event=>pressed.delete(event.key.toLowerCase()));
addEventListener('blur',()=>{pressed.clear();pointer=[0,0];});
canvas.onpointerdown=event=>{
  if(!ready||world.action)return;
  auto=null;
  const box=canvas.getBoundingClientRect(),{zoom,offsetX,offsetY}=cameraPose;
  const x=clamp(((event.clientX-box.left)*1280/box.width-offsetX)/zoom,142,1138);
  const y=clamp(((event.clientY-box.top)*720/box.height-offsetY)/zoom,146,621);
  const hitbox=world.enemies.find(e=>e.hp>0&&Math.abs(x-e.x)<30&&y>e.y-61&&y<e.y+13);
  world.pin=hitbox?{x:hitbox.x,y:hitbox.y}:{x,y};
};

function getCamera() {
  const zoom=Number(camera.value);
  const edgeX=640/zoom,edgeY=360/zoom;
  const p=world.player;
  const centerX=clamp(640+(p.x-640)*.64,edgeX,1280-edgeX);
  const centerY=clamp(360+(p.y-360)*.62,edgeY,720-edgeY);
  return {zoom,offsetX:640-centerX*zoom,offsetY:360-centerY*zoom};
}

function floorShadow(x,y,w,h,alpha=1) {
  ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(images.shadow,x-w/2,y-h/2,w,h);ctx.restore();
}

function drawRun(index,x,y,facing,alpha=1) {
  ctx.save();ctx.translate(x,y);ctx.scale(.224*facing,.224);ctx.globalAlpha=alpha;
  ctx.drawImage(images.run,index%4*424,Math.floor(index/4)*512,424,512,-212,-460,424,512);
  ctx.restore();
}

function drawWarrior() {
  const p=world.player,a=world.action;
  if(a?.id==='dash'&&a.released&&a.time-a.warm<.20) {
    const elapsed=a.time-a.warm;
    const travelled=Math.hypot(p.x-a.x,p.y-a.y);
    if(!calm.checked){
      for(const dist of [58,29])if(travelled>dist)
        drawRun(2,p.x-a.dx*dist,p.y-a.dy*dist,p.facing,dist===58?.13:.26);
    }
    drawRun(elapsed<.11?2:7,p.x,p.y,p.facing);
    return;
  }
  if(p.moving){
    drawRun(Math.floor(p.phase*8),p.x,p.y,p.facing);
    return;
  }
  ctx.save();ctx.translate(p.x,p.y);ctx.scale(p.facing,1);
  if(a?.id==='blade'){
    const [x,y,w,h,px,py]=a.time<a.warm?[12,9,366,381,191,386]
      :a.time<.38?[440,10,399,379,588,379]:a.time<.54?[862,10,328,377,998,376]:[915,817,253,424,1040,1233];
    const s=.25;
    ctx.drawImage(images.combo,x,y,w,h,(x-px)*s,(y-py)*s,w*s,h*s);
  }else{
    ctx.scale(.224,.224);
    if(a?.id==='dash'&&!a.released)ctx.scale(1,.95);
    const lift=a?0:-2.4*(.5-.5*Math.cos(p.idle*Math.PI*2/3.7));
    ctx.drawImage(images.idle,0,0,352,218,-176,-460+lift,352,218);
    ctx.drawImage(images.idle,0,218,352,182,-176,-242+lift,352,182-lift);
    ctx.drawImage(images.idle,0,400,352,112,-176,-60,352,112);
  }
  ctx.restore();
}

function drawRole(role) {
  const p=world.player,a=world.action;
  if(role==='Warrior'){drawWarrior();return}
  const cast=!!a && (!a.released||a.time<a.warm+.20);
  const height=role==='Mage'?.159:.151;
  const row=role==='Mage'?0:672;
  ctx.save();ctx.translate(p.x,p.y-(p.moving?Math.abs(Math.sin(p.phase*Math.PI*2))*3:0));
  ctx.scale(p.facing*height,height);
  ctx.drawImage(images.roles,cast?560:0,row,560,672,-250,-644,560,672);
  ctx.restore();
}

function actorOffset(enemy) {
  const age=world.t-enemy.hitAt;
  const recoil=age<.34?Math.sin(Math.PI*smooth(age/.34))*(1-age/.51):0;
  return {x:enemy.x+enemy.recoilX*recoil,y:enemy.y+enemy.recoilY*recoil,recoil,age};
}

function drawEnemy(enemy) {
  const {x,y,recoil,age}=actorOffset(enemy);
  const dead=enemy.deadAt===null?0:world.t-enemy.deadAt;
  const fade=1-smooth((dead-.52)/.48);
  ctx.save();ctx.globalAlpha=fade;
  ctx.translate(x,y);ctx.scale((world.player.x>x?-1:1)*(1+recoil*.16),1-recoil*.17-clamp(dead,0,.7)*.26);
  if(age<.042&&!calm.checked)ctx.filter='brightness(0) invert(1)';
  ctx.drawImage(images.slime,-37,-67,74,74);
  ctx.restore();
}

function drawEnemyHud(enemy) {
  const dead=enemy.deadAt===null?0:world.t-enemy.deadAt;
  const fade=1-smooth((dead-.63)/.46);
  if(!fade)return;
  const {x,y}=actorOffset(enemy);
  ctx.save();ctx.globalAlpha=fade;ctx.translate(x,y-79);
  ctx.fillStyle='#edfae9';ctx.font='600 11px "Leelawadee UI",sans-serif';ctx.textAlign='center';
  ctx.shadowColor='#152d34';ctx.shadowBlur=4;ctx.fillText('สไลม์',0,-6);ctx.shadowBlur=0;
  ctx.fillStyle='#16292f';ctx.beginPath();ctx.roundRect(-34,0,68,8,3);ctx.fill();
  ctx.fillStyle='#e3b879';ctx.fillRect(-32,2,64*enemy.after/enemy.maxHp,4);
  ctx.fillStyle='#afde8e';ctx.fillRect(-32,2,64*enemy.display/enemy.maxHp,4);
  ctx.restore();
}

function drawPin() {
  if(!world.pin)return;
  const {x,y}=world.pin;
  ctx.save();ctx.globalAlpha=.72;
  ctx.strokeStyle='#e7fbf4';ctx.lineWidth=1.5;
  ctx.beginPath();ctx.ellipse(x,y,11,7,0,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(x-3,y);ctx.lineTo(x+3,y);ctx.moveTo(x,y-3);ctx.lineTo(x,y+3);ctx.stroke();ctx.restore();
}

function damageNumbers(){
  for(const e of world.effects){
    const age=world.t-e.started;
    if(e.kind!=='impact'||age>.73)continue;
    ctx.save();
    ctx.globalAlpha=1-smooth((age-.32)/.41);
    const x=e.x+35+(e.dealt%3)*9,y=e.y-58-48*smooth(age/.73);
    ctx.textAlign='center';ctx.font='800 24px "Segoe UI",sans-serif';ctx.lineWidth=4;ctx.strokeStyle='#1b2933';
    ctx.fillStyle=e.style==='bow'?'#ead8ff':e.style==='ice'?'#dbf9ff':'#d3ffea';
    ctx.strokeText('−'+e.dealt,x,y);ctx.fillText('−'+e.dealt,x,y);ctx.restore();
  }
}

function ambient() {
  ctx.save();
  for(let i=0;i<19;i++){
    const x=90+(i*111.9)%1120+Math.sin(world.t*.5+i)*13;
    const y=104+(i*91.3)%545+Math.cos(world.t*.7+i)*10;
    ctx.globalAlpha=.16+.17*(.5+.5*Math.sin(world.t*1.4+i*1.9));
    ctx.fillStyle='#f5edb1';ctx.beginPath();ctx.arc(x,y,1+i%3*.45,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
}

function render() {
  cameraPose=getCamera();
  const {zoom,offsetX,offsetY}=cameraPose;
  ctx.save();ctx.translate(offsetX,offsetY);ctx.scale(zoom,zoom);
  ctx.drawImage(images.ground,0,0,1280,720);
  ambient();drawPin();
  floorShadow(world.player.x,world.player.y,52,15);
  for(const e of world.enemies){
    const {x,y}=actorOffset(e);
    floorShadow(x,y,60,14,e.deadAt===null?1:1-smooth((world.t-e.deadAt-.5)/.5));
  }
  paintCharge(ctx,world.action,world.t,calm.checked);
  const role=SKILLS[world.mode].role;
  const behind=world.enemies.filter(e=>e.y<=world.player.y);
  for(const e of behind)drawEnemy(e);
  drawRole(role);
  for(const e of world.enemies)if(e.y>world.player.y)drawEnemy(e);
  for(const e of world.effects)paintEffect(ctx,e,world.t,calm.checked);
  paintArrows(ctx,world.arrows,calm.checked);
  for(const e of world.enemies)drawEnemyHud(e);
  damageNumbers();
  ctx.restore();
  const a=world.action;
  const description=auto?'กำลังเล่นตัวอย่าง · '+SKILLS[world.mode].name
    :a?a.name+' · '+(a.released?'ปล่อยสกิล':'เตรียมสกิล')
    :'เลือกสกิลด้านล่าง หรือกด 1–4';
  if(status.textContent!==description)status.textContent=description;
  for(const [index,button] of skillButtons.entries()){
    const on=String(index===world.mode);
    if(button.getAttribute('aria-pressed')!==on)button.setAttribute('aria-pressed',on);
  }
}

function updateAuto() {
  if(!auto||world.t<auto.at)return;
  if(!auto.cast) {
    world.cast(auto.index);
    auto.cast=true;auto.at=world.t+[1.12,1.39,1.88,1.55][auto.index];
  }else if(auto.index+1<SKILLS.length){
    const index=auto.index+1;
    setupDemo(index);
    auto={index,at:world.t+.40,cast:false};
  }else auto=null;
}

function frame(timestamp) {
  const elapsed=clamp((timestamp-(lastFrame??timestamp))/1000,0,.060)*Number(speed.value);
  lastFrame=timestamp;
  accumulated+=elapsed;
  while(accumulated>=1/120){
    world.step(1/120,...movement());
    updateAuto();
    for(const event of world.events.splice(0)) playSound(event);
    accumulated-=1/120;
  }
  render();requestAnimationFrame(frame);
}

Promise.all(Object.entries(embedded).map(async([key,uri])=>{
  const image=new Image();image.src=uri;await image.decode();images[key]=image;
})).then(()=>{ready=true;requestAnimationFrame(frame)}).catch(error=>{
  status.textContent='เปิดภาพตัวอย่างไม่สำเร็จ';console.error(error);
});
