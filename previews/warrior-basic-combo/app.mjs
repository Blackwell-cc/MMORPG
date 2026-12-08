import { Arena, ATTACKS, HealthDisplay, smooth } from './combat.mjs';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const GROUND = 386;
const images = {};
const arena = new Arena();
let bar = new HealthDisplay(arena.enemy.hp);
let now = 0, last = null, accumulator = 0, demoAt = null;
let effects = [], callout = '';
let pointer = 0, audio = null, shakeAt = -10, shakeAmount = 0;
const keys = new Set();
const keyDirections = { a: -1, arrowleft: -1, d: 1, arrowright: 1 };
const speed = document.querySelector('#speed');
const sound = document.querySelector('#sound');
const calm = document.querySelector('#calm');
const readout = document.querySelector('#readout');
calm.checked = matchMedia('(prefers-reduced-motion: reduce)').matches;

const poses = [
  [12,9,366,381,191,386], [440,10,399,379,588,379], [862,10,328,377,998,376],
  [73,449,284,366,184,804], [450,420,369,393,579,802], [900,391,282,420,1031,804],
  [22,837,354,406,214,1233], [420,860,402,381,559,1222], [915,817,253,424,1040,1233],
  [70,10,350,499,247,498,.59], [550,10,405,500,729,494,.59],
  [32,547,473,464,218,998,.59], [581,513,345,490,738,991,.59],
  [27,1030,480,491,204,1505,.59], [540,1040,393,475,736,1503,.59],
];
const sequence = [[0,9],[.032,0],[.074,10],[.103,1],[.179,2],[.235,3],
  [.291,11],[.328,4],[.397,12],[.452,5],[.502,6],[.579,13],[.623,7],[.748,14],[.851,8]];

function makeBackground() {
  const bg = document.createElement('canvas');
  bg.width = 1040;
  bg.height = 490;
  const c = bg.getContext('2d');
  let seed = 4385;
  const rand = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
  const sky = c.createLinearGradient(0,0,0,bg.height);
  sky.addColorStop(0,'#254945');
  sky.addColorStop(.56,'#7c9877');
  sky.addColorStop(1,'#567c63');
  c.fillStyle = sky;
  c.fillRect(0,0,1040,490);
  for (const [i, color] of ['#3a6053','#456a56','#557b61'].entries()) {
    for (let j=0; j<28; j++) {
      const x = j * 42 - 45 + rand()*28;
      const y = 141 + i*31 + rand()*32;
      c.fillStyle=color;
      c.beginPath();
      c.ellipse(x,y-45,18+rand()*29,58+rand()*25,0,0,Math.PI*2);
      c.fill();
      c.fillRect(x-5,y-41,9,78);
    }
  }
  const field = c.createLinearGradient(0,213,0,490);
  field.addColorStop(0,'#7f9c76');
  field.addColorStop(1,'#668865');
  c.fillStyle=field;
  c.fillRect(0,220,1040,270);
  c.lineCap='round';
  c.beginPath();
  c.moveTo(-70,450);
  c.bezierCurveTo(235,339,400,393,586,371);
  c.bezierCurveTo(805,340,898,317,1089,378);
  c.strokeStyle='#8e9a71';c.lineWidth=113;c.stroke();
  c.strokeStyle='#aead86';c.lineWidth=86;c.stroke();
  c.lineWidth=1.2;
  for(let j=0;j<1050;j++){
    const x=rand()*1040,y=240+rand()*250;
    c.strokeStyle=rand()<.53?'#d8dfb749':'#34574947';
    c.beginPath();c.moveTo(x,y);c.lineTo(x-1+rand()*4,y-1-rand()*6);c.stroke();
  }
  const vignette=c.createRadialGradient(533,251,135,533,251,620);
  vignette.addColorStop(0,'#283b3200');vignette.addColorStop(1,'#172e346f');
  c.fillStyle=vignette;c.fillRect(0,0,1040,490);
  return bg;
}
const backdrop = makeBackground();

function shadow(x, width, height) {
  ctx.drawImage(images.shadow,x-width/2,GROUND-height/2,width,height);
}

function drawWarrior() {
  const p = arena.player;
  shadow(p.x,116,30);
  ctx.save();
  ctx.translate(p.x,GROUND);
  ctx.scale(p.facing,1);
  if (arena.action) {
    const [, frame] = sequence.findLast(([t]) => t <= arena.action.t);
    const [x,y,w,h,px,py,s=.70] = poses[frame];
    ctx.drawImage(frame>=9?images.between:images.combo,x,y,w,h,(x-px)*s,(y-py)*s,w*s,h*s);
  } else {
    ctx.scale(.64,.64);
    if (p.moving) {
      const frame=Math.floor(p.phase*8);
      ctx.drawImage(images.run,frame%4*424,Math.floor(frame/4)*512,424,512,-212,-460,424,512);
    } else {
      const lift = -2.4 * (.5-.5*Math.cos(p.idle*Math.PI*2/3.7));
      ctx.drawImage(images.idle,0,0,352,218,-176,-460+lift,352,218);
      ctx.drawImage(images.idle,0,218,352,182,-176,-242+lift,352,182-lift);
      ctx.drawImage(images.idle,0,400,352,112,-176,-60,352,112);
    }
  }
  ctx.restore();
}

function filledRect(x,y,width,height,color,radius=5) {
  if(width<=0)return;
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,width,height,radius);ctx.fill();
}

function drawMonster() {
  const target=arena.enemy;
  const dead = target.deadAt === null ? 0 : arena.time - target.deadAt;
  const fade = 1-smooth((dead-.46)/.48);
  const hurt = Math.max(0,1-(arena.time-target.lastHit)/.20);
  const recoil = Math.sin(hurt*Math.PI);
  ctx.save();
  ctx.globalAlpha=fade;
  shadow(target.x,106,25);
  ctx.translate(target.x,GROUND);
  ctx.scale(target.x<arena.player.x?-1:1,1);
  ctx.scale(1+recoil*.15,1-recoil*.18-Math.min(dead,1)*.22);
  if(hurt>.82 && !calm.checked)ctx.filter='brightness(0) invert(1)';
  ctx.drawImage(images.slime,-85,-155,170,170);
  ctx.restore();

}

function drawHealth() {
  const target=arena.enemy;
  const dead=target.deadAt===null ? 0 : arena.time-target.deadAt;
  const away=Math.sign(target.x-arena.player.x)||1;
  const center=Math.max(112,Math.min(928,target.x+away*27));
  const y=GROUND-172;
  const start=center-69;
  ctx.save();
  ctx.globalAlpha=1-smooth((dead-.74)/.50);
  ctx.fillStyle='#f6f2df';ctx.font='600 15px "Leelawadee UI",sans-serif';ctx.textAlign='center';
  ctx.shadowColor='#233d36';ctx.shadowBlur=6;
  ctx.fillText('สไลม์ทุ่งหญ้า',center,y-11);
  ctx.shadowBlur=0;
  filledRect(start-2,y-2,142,13,'#182f2bf2',6);
  filledRect(start,y,138,9,'#526256',4);
  filledRect(start,y,138*bar.trail/target.maxHp,9,'#edaf69',4);
  filledRect(start,y,138*bar.fill/target.maxHp,9,'#aee292',4);
  ctx.restore();
}

const bladeRoutes = [
  [-4,-142,127,-165,202,-103],
  [18,-16,135,-65,169,-218],
  [-28,-260,135,-196,201,-35]
];
function drawBlade(e,t) {
  const [ax,ay,bx,by,cx,cy] = bladeRoutes[e.index];
  ctx.save();
  ctx.translate(e.x,GROUND);
  ctx.scale(e.facing,1);
  const sample=u=>[(1-u)**2*ax+2*(1-u)*u*bx+u*u*cx,(1-u)**2*ay+2*(1-u)*u*by+u*u*cy];
  ctx.globalAlpha=(1-t)**1.6*(calm.checked?.68:.93);
  const start=t*.78,end=Math.min(1,.63+t*1.6);
  const size=[11,14,23][e.index];
  for (const [factor,color] of [[1,'#e7b56a'],[.49,'#ffeec2'],[.12,'#fffbef']]) {
    ctx.strokeStyle=color;ctx.lineCap='round';
    for(let k=0;k<36;k++){
      const a=start+(end-start)*k/36,b=start+(end-start)*(k+1)/36;
      ctx.lineWidth=.6+size*factor*Math.sin(Math.PI*k/36)*(1-t);
      ctx.beginPath();ctx.moveTo(...sample(a));ctx.lineTo(...sample(b));ctx.stroke();
    }
  }
  ctx.restore();
}

function drawContact(e,t) {
  const x=e.x-e.facing*24;
  const y=GROUND-[93,78,61][e.index];
  const count=calm.checked?6:e.index===2?19:11;
  ctx.save();
  ctx.translate(x,y);ctx.scale(e.facing,1);
  ctx.globalAlpha=(1-t)**1.7;
  ctx.strokeStyle='#ffdc96';
  for(let n=0;n<count;n++){
    const angle=[-.2,-.7,.35][e.index]+Math.sin(n*19.77)*1.19;
    const length=(24+n%5*13)*(e.index===2?1.32:1);
    const dx=Math.cos(angle),dy=Math.sin(angle),radius=6+t*length;
    ctx.lineWidth=n%2?1.7:3;
    ctx.beginPath();ctx.moveTo(dx*radius,dy*radius+t*t*26);ctx.lineTo(dx*(radius+12),dy*(radius+12)+t*t*26);ctx.stroke();
  }
  if(t<.33 && !calm.checked) {
    ctx.fillStyle='#fff6d7';
    ctx.beginPath();
    for(let n=0;n<12;n++){
      const angle=n*Math.PI/6, radius=n%2?4:(e.index===2?30:19);
      ctx.lineTo(Math.cos(angle)*radius,Math.sin(angle)*radius);
    }
    ctx.closePath();ctx.fill();
  }
  ctx.restore();
}

function drawEffects() {
  for (const e of effects) {
    const age=now-e.time;
    if(e.type==='swing') drawBlade(e,age/e.duration);
    else if(e.type==='hit' && age<.29)drawContact(e,age/.29);
  }
  for (const e of effects) {
    if(e.type!=='hit') continue;
    const age=now-e.time, t=age/e.duration;
    ctx.save();
    ctx.globalAlpha=1-smooth((t-.44)/.56);
    const side=e.x+e.facing*175<1010 && e.x+e.facing*175>30 ? e.facing : -e.facing;
    const x=e.x+side*(104+e.index*26);
    const y=GROUND-111-59*smooth(t)-e.index*17;
    ctx.textAlign='center';ctx.font=e.index===2?'800 38px "Segoe UI",sans-serif':'750 31px "Segoe UI",sans-serif';
    ctx.lineWidth=5;ctx.strokeStyle='#28352c';ctx.fillStyle=e.index===2?'#ffdc8e':'#fff3cf';
    ctx.strokeText('−'+e.damage,x,y);ctx.fillText('−'+e.damage,x,y);
    ctx.restore();
  }
}

function cue(type,index) {
  if(!sound.checked || audio?.state!=='running')return;
  const hit=type==='hit', peak=hit&&index===2, start=audio.currentTime;
  const duration=peak?.17:hit?.11:.095;
  const buffer=audio.createBuffer(1,Math.ceil(audio.sampleRate*duration),audio.sampleRate);
  const wave=buffer.getChannelData(0);
  for(let i=0;i<wave.length;i++)wave[i]=Math.random()*2-1;
  const noise=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
  noise.buffer=buffer;filter.type='bandpass';
  filter.frequency.setValueAtTime(hit?2350:490,start);
  filter.frequency.exponentialRampToValueAtTime(hit?490:2400,start+duration);
  gain.gain.setValueAtTime(hit?.19:.008,start);
  gain.gain.linearRampToValueAtTime(hit?.12:.10,start+.019);
  gain.gain.exponentialRampToValueAtTime(.001,start+duration);
  noise.connect(filter).connect(gain).connect(audio.destination);noise.start(start);
  if(!hit)return;
  const thud=audio.createOscillator(),level=audio.createGain();
  thud.frequency.setValueAtTime([170,216,141][index],start);
  thud.frequency.exponentialRampToValueAtTime(51,start+duration);
  level.gain.setValueAtTime(peak?.25:.17,start);
  level.gain.exponentialRampToValueAtTime(.001,start+duration);
  thud.connect(level).connect(audio.destination);thud.start(start);thud.stop(start+duration);
}

function unlockAudio() {
  if(!sound.checked)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  audio ??= new Audio();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
}

function receive(event) {
  if (event.type==='swing') {
    effects.push({...event,time:now,duration:event.index===2?.25:.18});
    cue('swing',event.index);
  } else if(event.type==='hit'){
    bar.hit(event.hp,now);
    effects.push({...event,time:now,duration:.76});
    shakeAt=now;shakeAmount=[1.1,1.6,3.7][event.index];
    callout=ATTACKS[event.index].name+' · −'+event.damage;
    cue('hit',event.index);
  } else {
    callout='ฟันพลาด · ขยับเข้าใกล้และหันเข้าหามอน';
  }
}

function render() {
  ctx.drawImage(backdrop,0,0);
  ctx.save();
  if(!calm.checked) {
    const power=shakeAmount*Math.max(0,1-(now-shakeAt)/.16)**2;
    ctx.translate(Math.sin(now*119)*power,Math.cos(now*93)*power*.52);
  }
  drawMonster();
  drawWarrior();
  drawHealth();
  drawEffects();
  ctx.restore();
  const hp=arena.enemy.hp;
  const text=(hp===0?'สไลม์พ่ายแพ้':callout||'พร้อมโจมตี')+' · HP '+hp+' / '+arena.enemy.maxHp;
  if(readout.textContent!==text)readout.textContent=text;
}

function reset() {
  arena.reset();
  bar = new HealthDisplay(arena.enemy.hp);
  effects = []; callout='';demoAt=null;pointer=0;keys.clear();
  shakeAt=-10;accumulator=0;
}
document.querySelector('#reset').onclick=reset;
document.querySelector('#demo').onclick=()=>{unlockAudio();reset();demoAt=now+.25};
document.querySelector('#attack').onclick=()=>{unlockAudio();demoAt=null;arena.attack()};
sound.onchange=unlockAudio;
for(const button of document.querySelectorAll('[data-direction]')){
  button.onpointerdown=event=>{
    demoAt=null;pointer=Number(button.dataset.direction);button.setPointerCapture(event.pointerId);
  };
  for(const type of ['pointerup','pointercancel','lostpointercapture'])
    button.addEventListener(type,()=>{pointer=0});
}
addEventListener('keydown',event=>{
  if(event.target.matches('input,select,textarea'))return;
  const key=event.key.toLowerCase();
  if(keyDirections[key]){event.preventDefault();demoAt=null;keys.add(key)}
  if(key==='j'&&!event.repeat){event.preventDefault();unlockAudio();demoAt=null;arena.attack()}
});
addEventListener('keyup',event=>keys.delete(event.key.toLowerCase()));
addEventListener('blur',()=>{keys.clear();pointer=0});

function frame(timestamp) {
  const dt=Math.max(0,Math.min(.065,(timestamp-(last??timestamp))/1000))*Number(speed.value);
  last=timestamp;now+=dt;accumulator+=dt;
  if(demoAt!==null&&now>=demoAt){arena.attack();demoAt=null}
  let direction=pointer;
  for(const key of keys)direction+=keyDirections[key];
  while(accumulator>=1/120){
    arena.step(1/120,Math.sign(direction));
    accumulator-=1/120;
    for(const event of arena.drain())receive(event);
  }
  bar.update(now);
  effects=effects.filter(e=>now-e.time<e.duration);
  render();
  requestAnimationFrame(frame);
}

Promise.all(Object.entries(data).map(async([key,uri])=>{
  const image=new Image();image.src=uri;await image.decode();images[key]=image;
})).then(()=>requestAnimationFrame(frame)).catch(error=>{
  readout.textContent='เปิดภาพตัวอย่างไม่สำเร็จ';
  console.error(error);
});
