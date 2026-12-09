import { makeLootStudy } from './loot.mjs';
import { WideArena, ATTACK, GUARD, MAP, smooth, clamp, offsetPoint, thrustLane } from './sim.mjs';
import { ITEMS, drawWeaponBlade, drawItemIcon, weaponTip } from './equipment.mjs';
import { WARDROBE, makeWardrobeRenderer } from './wardrobe.mjs';
import { paintSparks, paintNumbers, zonePath, thrustZonePath, ellipse, paintCharge, paintThrustReady, paintBlade, paintBladeEdge, paintBasicGlint, paintBrokenMark } from './effects.mjs';
import { paintWarriorGround } from './ground-effects.mjs';

import { playWarriorSound } from './audio.mjs';
import { SLAM_STUDY, slimeSlamPose, paintSlamWarning, paintSlamSlime, paintSlamImpact, paintSlamDash } from './slime-slam.mjs';
import { STARTER_SLIME_STUDY, starterSlimePose } from './starter-slime.mjs';
import { HURT_STUDY, warriorHpDisplay, paintWarriorHurt } from './warrior-hurt.mjs';

const canvas=document.querySelector('#arena'),ctx=canvas.getContext('2d');
const world=new WideArena({criticalChance:.18,guardMax:60}),images={};
const readout=document.querySelector('#status');
const warriorHp=document.querySelector('#warrior-hp');
const hpRail=document.querySelector('#warrior-hp-rail');
const hpValue=document.querySelector('#warrior-hp-value');
const hpFill=document.querySelector('.hp-fill'),hpTrail=document.querySelector('.hp-trail');
const previewMode=document.querySelector('main').dataset.preview;
const slamPreview=previewMode==='slime-slam';
const lootPreview=previewMode==='loot';
const slimePreview=slamPreview||previewMode==='starter-slime';
const slimeStudy=slamPreview?SLAM_STUDY:STARTER_SLIME_STUDY;
let slimeScene=null;
const speed=document.querySelector('#speed');
const sound=document.querySelector('#sound');
const calm=document.querySelector('#calm');
const zoneToggle=document.querySelector('#zone');
const actionNames={basic:'ฟันปกติ',sweep:'ดาบกวาด',thrust:'แทงเปิดทาง'};
const bagStatus=document.querySelector('#bag-status');
const pickUpButton=document.querySelector('#pickup');
const fitting=document.querySelector('#fitting'),fittingCtx=fitting.getContext('2d');
const gearButtons=[...document.querySelectorAll('[data-slot]')];
const baseButton=document.querySelector('#inspect-base');
const outfit={shirt:0,pants:0,hat:0,shield:0};
let inspectBase=false,paintWardrobe;
const itemButtons=[...document.querySelectorAll('[data-item]')];
const moves={a:[-1,0],d:[1,0],w:[0,-1],s:[0,1],arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]};
const poses=[
  [12,9,366,381,191,386], [440,10,399,379,588,379], [862,10,328,377,998,376],
  [73,449,284,366,184,804], [450,420,369,393,579,802], [900,391,282,420,1031,804],
  [22,837,354,406,214,1233], [420,860,402,381,559,1222], [915,817,253,424,1040,1233],
  [70,10,350,499,247,498,.208], [550,10,405,500,729,494,.208],
  [32,547,473,464,218,998,.208], [581,513,345,490,738,991,.208],
  [27,1030,480,491,204,1505,.208], [540,1040,393,475,736,1503,.208],
];
// Hilt and tip markers in the source sprites. Preserve the rig anchor used by drawHero.
const swordMarks=[
  [104,232,36,309],[698,225,824,217],[1068,291,1171,372],
  [219,741,331,807],[698,574,806,483],[948,509,1077,399],
  [118,875,37,956],[684,1132,812,1226],[956,1095,1054,1167],
  [122,340,125,500],[724,332,927,339],
  [302,837,493,849],[788,700,844,519],[357,1183,494,1103],[661,1310,784,1447],
];
// Guard, tip, and blade half width measured in each approved source pose.
const combatMounts=[
  [97,240,38,309,13], [707,222,823,218,14], [1082,307,1171,372,14],
  [246,764,329,805,14], [722,550,807,483,14], [974,471,1077,399,14],
  [118,891,38,955,15], [708,1167,812,1226,17], [982,1113,1054,1167,13],
  [126,367,125,500,17], [746,330,927,340,23], [328,846,493,849,19],
  [800,659,844,521,18], [380,1167,494,1103,16], [687,1348,784,1447,21],
];
const idleMount=[88,324,165,379,13];
const runMount=[97,312,150,367,11];
const pressed=new Set();
let pointer=[0,0],cursor=null,mouseHeld=false,ready=false,audio=null,keyboardAngle=0,missedLockAt=-10;
let last=null,acc=0,effects=[],auto=null,shakeAt=-20,shakeStrength=0;
let bladeSamples=[],bladeAction=0,lastImpactSound=-20,lastBreakSound=-20,lastFoot=-1,lastSwing=0;
calm.checked=matchMedia('(prefers-reduced-motion: reduce)').matches;

const loot=lootPreview?makeLootStudy(ctx,world,reset,cue,unlockAudio,calm,readout):null;
function reset(){
  world.reset();world.random=Math.random;lastFoot=-1;lastSwing=0;effects=[];bladeSamples=[];bladeAction=0;lastImpactSound=-20;lastBreakSound=-20;auto=null;pressed.clear();mouseHeld=false;pointer=[0,0];cursor=null;keyboardAngle=0;missedLockAt=-10;shakeAt=-20;acc=0;
}

function updateWardrobe(){
  for(const button of gearButtons){
    const slot=button.dataset.slot;
    const choice=outfit[slot];
    button.setAttribute('aria-pressed',String(Boolean(choice)));
    button.querySelector('span').textContent=WARDROBE[slot][choice];
  }
  baseButton.setAttribute('aria-pressed',String(inspectBase));
  baseButton.textContent=inspectBase?'กลับไปชุดที่เลือก':'ดูตัวฐาน';
}

for(const button of gearButtons){
  button.onclick=()=>{
    const slot=button.dataset.slot;
    outfit[slot]=1-outfit[slot];
    inspectBase=false;
    updateWardrobe();
  };
}
baseButton.onclick=()=>{
  inspectBase=!inspectBase;
  updateWardrobe();
};
document.querySelector('#reset-wardrobe').onclick=()=>{
  Object.assign(outfit,{shirt:0,pants:0,hat:0,shield:0});
  inspectBase=false;
  updateWardrobe();
};

function updateBag(){
  const item=world.equipment.mainHand;
  for(const button of itemButtons){
    const id=button.dataset.item,owned=world.inventory.has(id);
    if(button.disabled===owned)button.disabled=!owned;
    const pressedState=String(id===item);
    if(button.getAttribute('aria-pressed')!==pressedState)button.setAttribute('aria-pressed',pressedState);
    const label=button.querySelector('small'),text=id===item?'สวมอยู่':owned?'กดเพื่อสวม':'ยังไม่ได้เก็บ';
    if(label.textContent!==text)label.textContent=text;
  }
  pickUpButton.disabled=!world.canPickUp();
  const hint=world.inventory.has('azure')?'เลือกดาบในกระเป๋าเพื่อสลับ':
    world.canPickUp()?'กด E เพื่อเก็บดาบผลึกคราม':
    world.drop?'วิ่งเข้าใกล้ดาบสีคราม':'ปราบสไลม์ตัวแรกเพื่อให้ดาบผลึกครามดรอป';
  if(bagStatus.textContent!==hint)bagStatus.textContent=hint;
}

function collectDrop(){
  if(!ready||!world.pickUp())return;
  updateBag();
}

for(const button of itemButtons){
  const id=button.dataset.item;
  const icon=button.querySelector('canvas');
  drawItemIcon(icon.getContext('2d'),id,24,24,27);
  button.onclick=()=>{
    if(!ready||world.equipment.mainHand===id||!world.equip(id))return;
    bladeSamples=[];
    updateBag();
  };
}
pickUpButton.onclick=collectDrop;

function unlockAudio(){
  if(!sound.checked)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  audio??=new Audio();
  if(audio.state==='suspended')audio.resume().catch(()=>{});
}

function cue(kind,index=0,critical=false){
  if(!sound.checked||audio?.state!=='running')return;
  playWarriorSound(audio,kind,index,critical);
}

function movementVector(){
  let [x,y]=pointer;
  for(const key of pressed){
    if(moves[key]){x+=moves[key][0];y+=moves[key][1];}
  }
  return [Math.sign(x),Math.sign(y)];
}

function rememberDirection([x,y]){
  if(x||y)keyboardAngle=Math.atan2(y,x);
}

function keyboardTarget(){
  const p=world.player;
  const [x,y]=offsetPoint(p.x,p.y,keyboardAngle,100);
  return {x,y};
}

function stopDemo(){
  auto=null;
  world.random=Math.random;
}

function command(kind){
  if(!ready)return;
  rememberDirection(movementVector());
  unlockAudio();stopDemo();
  if(slimePreview){
    if(kind==='dash'&&slimeScene?.playing&&!slimeScene.automatic)world.request('dash',keyboardTarget());
    return;
  }
  if(kind==='sweep'||kind==='thrust'){
    missedLockAt=world.requestAbility(kind,world.targetAt(cursor)?.id)?-10:world.t;
  }else{
    world.chaseTargetId=null;
    missedLockAt=-10;
    world.request(kind,kind==='dash'?cursor:keyboardTarget());
  }
}

document.querySelector('#reset').onclick=reset;
document.querySelector('#demo').onclick=()=>{if(ready){unlockAudio();reset();beginDemo()}};
document.querySelector('#demo-thrust').onclick=()=>{if(ready){unlockAudio();reset();beginThrustDemo()}};
document.querySelector('#watch-slam').onclick=()=>{if(ready)startSlimeScene('watch')};
document.querySelector('#try-slam').onclick=()=>{if(ready)startSlimeScene('practice')};
sound.onchange=unlockAudio;
for(const button of document.querySelectorAll('[data-action]'))
  button.onclick=()=>command(button.dataset.action);
for(const button of document.querySelectorAll('[data-move]')){
  button.onpointerdown=e=>{
    stopDemo();world.clearTarget();missedLockAt=-10;
    pointer=button.dataset.move.split(',').map(Number);
    rememberDirection(movementVector());button.setPointerCapture(e.pointerId);
  };
  for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,()=>{pointer=[0,0]});
}
function cursorOf(event){
  const box=canvas.getBoundingClientRect();
  return {x:(event.clientX-box.left)*1280/box.width,y:(event.clientY-box.top)*720/box.height};
}
canvas.onpointermove=e=>{cursor=cursorOf(e)};
canvas.onpointerleave=()=>{cursor=null};
canvas.onpointerdown=e=>{
  if(e.button!==0)return;
  if(!ready||slimePreview||lootPreview)return;
  cursor=cursorOf(e);canvas.setPointerCapture(e.pointerId);
  const target=world.targetAt(cursor);
  mouseHeld=!target;
  if(target){
    unlockAudio();stopDemo();missedLockAt=-10;
    world.chase(target.id);
  }else{
    world.clearTarget();
    command('basic');
  }
};
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{mouseHeld=false});
addEventListener('keydown',event=>{
  if(lootPreview)return;
  if(event.target.matches('select,input,textarea'))return;
  const key=event.key.toLowerCase();
  if(moves[key]||key==='j'){
    event.preventDefault();stopDemo();pressed.add(key);
    if(moves[key]){
      rememberDirection(movementVector());
      if(!event.repeat){world.clearTarget();missedLockAt=-10}
    }
  }
  if(event.repeat)return;
  if(key==='escape'){world.clearTarget();missedLockAt=-10}
  if(key==='e'){event.preventDefault();collectDrop();}
  if(key==='j')command('basic');
  if(key==='2')command('sweep');
  if(key==='3')command('thrust');
  if(key==='q')command('dash');
});
addEventListener('keyup',event=>pressed.delete(event.key.toLowerCase()));
addEventListener('blur',()=>{pressed.clear();pointer=[0,0];mouseHeld=false});

const demoActions=[
  [.30,'basic',600,413],[.76,'basic',619,410],[1.23,'basic',633,407],
  [1.77,'sweep',854,421],[2.43,'basic',732,507],[2.98,'dash',910,561],
  [4.18,'sweep',720,387],
];
function beginDemo(){
  auto={index:0};
  let rolls=0;
  world.random=()=>++rolls===3?0:1;
  Object.assign(world.targets[0],{hp:120,maxHp:120,fill:120,trail:120});
}
const thrustDemoActions=[
  [.40,'thrust',842,431],[1.58,'thrust',482,431],[2.05,'basic',409,431],
];
function beginThrustDemo(){
  auto={index:0,thrust:true};
  const positions=[[566,431],[655,418],[724,449],[805,427],[896,431],[668,505]];
  for(const [index,[x,y]] of positions.entries())Object.assign(world.targets[index],{x,y});
}

function control(){
  if(slimeScene?.automatic){
    if(slamPreview&&!slimeScene.dashStarted&&world.t>=slimeStudy.dodge){
      world.request('dash',keyboardTarget());
      slimeScene.dashStarted=true;
    }
    return [0,0,false];
  }
  if(slimePreview){
    const direction=movementVector();
    rememberDirection(direction);
    return [...direction,false];
  }
  if(auto){
    const thrustDemo=auto.thrust;
    const sequence=thrustDemo?thrustDemoActions:demoActions;
    const next=sequence[auto.index];
    if(next&&world.t>=next[0]){
      const point={x:next[2],y:next[3]};
      if(next[1]!=='dash')keyboardAngle=world.aim(point);
      world.request(next[1],point);
      auto.index++;
    }
    if(thrustDemo){
      if(world.t>2.8)auto=null;
      return [0,0,false];
    }
    if(world.t>5.35)stopDemo();
    const t=world.t;
    if(t>.30&&t<.76)return [.43,-.12,false];
    if(t>.76&&t<1.32)return [.37,.04,false];
    if(t>1.77&&t<2.41)return [.62,.12,false];
    if(t>3.27&&t<3.63)return [.32,-.46,false];
    if(t>4.11&&t<4.56)return [-.32,-.37,false];
    return [0,0,false];
  }
  const direction=movementVector();
  rememberDirection(direction);
  return [...direction,pressed.has('j')||mouseHeld];
}

function shadow(x,y,w,h,alpha=1){
  ctx.save();ctx.globalAlpha=alpha;ctx.drawImage(images.shadow,x-w/2,y-h/2,w,h);ctx.restore();
}
function drawWarrior(context,p,frame,alpha=1){
  context.save();
  context.translate(p.x,p.y);
  context.scale(p.facing,1);
  context.globalAlpha*=alpha;
  const item=world.equipment.mainHand;
  if(frame.type==='attack'){
    const [,,,,px,py,s=.25]=poses[frame.index];
    context.scale(s,s);
    context.translate(-px,-py);
    paintWardrobe(context,frame,outfit,inspectBase);
    drawWeaponBlade(context,item,combatMounts[frame.index]);
  }else if(frame.type==='run'){
    context.scale(.228,.228);
    context.translate(-212,-460);
    paintWardrobe(context,frame,outfit,inspectBase);
    drawWeaponBlade(context,item,runMount);
  }else{
    context.scale(.228,.228);
    context.translate(-176,-460);
    const dy=-2.4*(.5-.5*Math.cos(p.idle*Math.PI*2/3.7));
    paintWardrobe(context,frame,outfit,inspectBase,dy);
    const [rx,ry,tx,ty,w]=idleMount;
    const breath=y=>y+dy*(400-y)/182;
    drawWeaponBlade(context,item,[rx,breath(ry),tx,breath(ty),w]);
  }
  context.restore();
}

function drawHero(){
  const p=world.player,a=world.action;
  if(a?.kind==='dash'&&!calm.checked){
    const gap=Math.hypot(p.x-a.x,p.y-a.y);
    for(const distance of [49,24])if(gap>distance){
      const [x,y]=offsetPoint(p.x,p.y,a.angle,-distance);
      drawWarrior(ctx,{...p,x,y},{type:'run',index:2},distance===49?.14:.25);
    }
  }
  if(a?.kind==='thrust'&&a.contacted&&a.t<=a.spec.travelEnd&&!calm.checked){
    for(const distance of [100,52]){
      if(a.distance<=distance)continue;
      const [x,y]=offsetPoint(p.x,p.y,a.angle,-distance);
      drawWarrior(ctx,{...p,x,y},{type:'attack',index:a.spec.travelPose},distance===100?.09:.15);
    }
  }
  drawWarrior(ctx,p,world.drawFrame());
}

function drawFitting(){
  fittingCtx.clearRect(0,0,fitting.width,fitting.height);
  fittingCtx.save();
  fittingCtx.translate(fitting.width/2,fitting.height-20);
  fittingCtx.scale(2.15,2.15);
  ellipse(fittingCtx,0,2,32,6,'#101b24cc');
  drawWarrior(fittingCtx,{...world.player,x:0,y:0},world.drawFrame());
  fittingCtx.restore();
}

function currentBlade(index){
  const p=world.player;
  const [, , , ,px,py,s=.25]=poses[index];
  const item=world.equipment.mainHand;
  const [rx,ry,tx,ty]=item==='iron'?swordMarks[index]:
    [...combatMounts[index].slice(0,2),...weaponTip(item,combatMounts[index])];
  return {
    root:[p.x+(rx-px)*s*p.facing,p.y+(ry-py)*s],
    tip:[p.x+(tx-px)*s*p.facing,p.y+(ty-py)*s],
  };
}

function captureBlade(){
  const a=world.action;
  if(!a||a.kind==='dash'||a.id!==bladeAction){
    bladeSamples=[];
    bladeAction=a?.id??0;
  }
  if(!a?.spec||world.poseTime()<a.spec.activeFrom||world.poseTime()>a.spec.activeTo){
    bladeSamples=[];
    return;
  }
  const frame=world.drawFrame();
  if(frame.type!=='attack'){bladeSamples=[];return;}
  bladeSamples.push({...currentBlade(frame.index),time:world.t});
  bladeSamples=bladeSamples.filter(point=>world.t-point.time<.085);
}

function monsterTransform(m){
  const age=world.t-m.hitAt;
  const u=clamp((age-.031)/.27,0,1),hop=Math.sin(u*Math.PI)*(1-u)*m.power;
  const death=m.deadAt===null?0:world.t-m.deadAt;
  return {x:m.x,y:m.y,age,hop,death,visible:m.burstAt===null,broken:m.hp>0&&m.brokenUntil>world.t};
}

function drawMonster(m,f){
  if(!f.visible)return;
  ctx.save();ctx.translate(f.x,f.y);
  const compression=smooth(f.death/.115);
  const recoil=f.age>=0&&f.age<.15?Math.sin(Math.PI*f.age/.15)*(1-f.age/.15):0;
  const squash=1-.40*compression-.19*recoil,widen=1+.20*compression+.17*recoil;
  const wobble=f.broken&&!calm.checked?Math.sin(world.t*22)*.027:0;
  ctx.rotate(Math.cos(m.angle)*f.hop*.19+wobble);
  ctx.scale((f.x-world.player.x>0?1:-1)*(1+f.hop*.24)*widen,Math.max(.31,1-f.hop*.19)*squash);
  if(f.age<.047){
    if(calm.checked)ctx.filter='brightness(1.3)';
    else ctx.filter='brightness(0) invert(1)';
  }
  ctx.drawImage(images.slime,-40,-73,80,80);ctx.restore();
}

function bar(m,f){
  const width=70,height=10,x=f.x-width/2,y=f.y-86;
  const recent=world.t-m.hitAt<.14;
  ctx.save();
  ctx.beginPath();ctx.roundRect(x-3,y-3,width+6,height+6,8);
  ctx.fillStyle='#262231';ctx.fill();
  ctx.strokeStyle=m.id===world.selectedTargetId?'#ffe4a5':'#746174';ctx.lineWidth=1.35;ctx.stroke();

  ctx.beginPath();ctx.roundRect(x,y,width,height,5);ctx.clip();
  ctx.fillStyle='#473747';ctx.fillRect(x,y,width,height);
  ctx.fillStyle=recent?'#ffd695':'#e9a96d';
  ctx.fillRect(x,y,width*m.trail/m.maxHp,height);
  const health=ctx.createLinearGradient(0,y,0,y+height);
  health.addColorStop(0,'#ff8796');health.addColorStop(.55,'#e75373');health.addColorStop(1,'#bf3559');
  const filled=width*m.fill/m.maxHp;
  if(filled>0){
    ctx.beginPath();ctx.roundRect(x,y,filled,height,Math.min(filled/2,5));
    ctx.fillStyle=health;ctx.fill();
    ctx.fillStyle='#fff0da98';
    if(filled>6)ctx.fillRect(x+3,y+2,filled-6,1.6);
  }
  ctx.restore();

  if(!m.hp||!m.guardMax)return;
  const railY=y+16;
  const open=f.broken?clamp((m.brokenUntil-world.t)/GUARD.duration,0,1):0;
  const length=width*(f.broken?open:m.guardFill/m.guardMax);
  ctx.save();
  ctx.beginPath();ctx.roundRect(x,railY,width,5,2.5);
  ctx.fillStyle='#252f3e';ctx.fill();
  ctx.strokeStyle=f.broken?'#e0b77f':'#8bafbe';ctx.lineWidth=1;ctx.stroke();
  ctx.clip();
  ctx.fillStyle=f.broken?'#f5c276':'#a4e8f3';ctx.fillRect(x,railY,length,5);
  ctx.fillStyle=f.broken?'#ffedb1':'#e3faff';ctx.fillRect(x,railY,length,1.5);
  ctx.restore();
}
function floorMark(x,y,size,color){
  ellipse(ctx,x,y,size,size*.47,color+'28');
  ellipse(ctx,x,y,size,size*.47,color+'98',1.4);
}

function drawDrop(){
  const item=world.drop;
  if(!item)return;
  const {x,y,id}=item,near=world.canPickUp();
  ellipse(ctx,x,y,18,8,'#182f44b8');
  ellipse(ctx,x,y,18,8,near?'#ebfeff':'#90edfbbb',1.6);
  drawItemIcon(ctx,id,x,y-18,23);
  ctx.save();
  ctx.textAlign='center';
  ctx.font='700 16px "Leelawadee UI", "Segoe UI", sans-serif';
  ctx.lineJoin='round';
  ctx.lineWidth=5;
  ctx.strokeStyle='#173043';
  ctx.fillStyle='#caf9ff';
  const label=near?'E · เก็บดาบ':ITEMS[id].name;
  ctx.strokeText(label,x,y-38);
  ctx.fillText(label,x,y-38);
  ctx.restore();
}

function outline(){
  if(!zoneToggle.checked)return;
  const latest=effects.findLast(e=>e.type==='slash'&&(e.kind==='sweep'||e.kind==='thrust'));
  const a=world.action,p=world.player;
  if(a?.kind==='thrust'&&!a.contacted){
    thrustZonePath(ctx,thrustLane(p.x,p.y,a.angle));
  }else if(a?.kind==='sweep'&&!a.contacted){
    zonePath(ctx,{x:p.x,y:p.y,angle:a.angle,radius:a.spec.radius,degrees:a.spec.angle});
  }else if(latest?.kind==='thrust'){
    thrustZonePath(ctx,latest);
  }else{
    const spec=ATTACK.sweep;
    const region=latest||{x:p.x,y:p.y,angle:keyboardAngle,radius:spec.radius,degrees:spec.angle};
    zonePath(ctx,region);
  }
  ctx.save();ctx.setLineDash([6,6]);ctx.strokeStyle='#ffe0a6bd';ctx.lineWidth=1.8;ctx.stroke();ctx.restore();
}

function startSlimeScene(mode){
  if(mode)unlockAudio();
  reset();
  slimeScene={playing:Boolean(mode),automatic:mode==='watch',dashStarted:false,
    lastDash:null,warning:false,outside:null,contact:null};
  world.targets=[];
  Object.assign(world.player,slimeStudy.hero,{facing:1});
  keyboardAngle=Math.PI;
}

function advanceSlimeScene(){
  const scene=slimeScene;
  if(!scene.playing)return;
  const a=world.action;
  if(a?.kind==='dash'&&scene.lastDash?.id!==a.id){
    scene.lastDash={x:a.x,y:a.y,time:world.t,id:a.id};
  }
  if(slamPreview&&!scene.warning&&world.t>=slimeStudy.start){
    cue('slamWind');
    scene.warning=true;
  }
  if(scene.outside===null&&world.t>=slimeStudy.land){
    const p=world.player,{landing,radius}=slimeStudy;
    // Position check for the visual preview only.
    scene.outside=Math.hypot(p.x-landing.x,(p.y-landing.y)/MAP.depth)>radius;
    if(slamPreview)cue('slamLand');
    else if(!scene.outside){
      const angle=Math.atan2(p.y-landing.y,p.x-landing.x);
      scene.contact={
        x:p.x,y:p.y,angle,time:world.t,contactX:(landing.x+p.x)/2-3,contactY:p.y-37,
        amount:HURT_STUDY.damage,hpBefore:HURT_STUDY.maxHp,hpAfter:HURT_STUDY.maxHp-HURT_STUDY.damage,
      };
      cue('warriorHurt');
    }
  }
}

function updateWarriorHp(hit,t){
  const {hp,fill,trail}=warriorHpDisplay(hit,t);
  const label=hp+' / '+HURT_STUDY.maxHp;
  if(hpValue.textContent!==label){
    hpValue.textContent=label;
    hpRail.setAttribute('aria-valuenow',String(hp));
  }
  warriorHp.dataset.hit=String(Boolean(hit&&t-hit.time<.34));
  hpFill.style.transform='scaleX('+fill+')';
  hpTrail.style.transform='scaleX('+trail+')';
}

function renderSlimeScene(){
  const scene=slimeScene,p=world.player,t=scene.playing?world.t:0;
  const {land,recover}=slimeStudy;
  const pose=slamPreview?slimeSlamPose(t):starterSlimePose(t);
  const reduced=calm.checked;
  if(slamPreview)paintSlamWarning(ctx,t,slimeStudy,reduced);
  const showResult=scene.outside!==null&&t>=land;
  floorMark(p.x,p.y,23,showResult?(scene.outside?'#b1f2bd':'#ffc19a'):'#a4e1ad');
  shadow(p.x,p.y,58,14);
  shadow(pose.x,pose.y,72-pose.z*.24,18-pose.z*.061,.78-pose.z*.004);
  if(scene.lastDash)paintSlamDash(ctx,p,scene.lastDash,t,reduced);
  if(pose.y<=p.y)paintSlamSlime(ctx,images.slime,pose);
  const hurt=scene.contact;
  const hurtAge=hurt?t-hurt.time:Infinity;
  if(hurt&&hurtAge<.205&&world.action?.kind!=='dash'){
    const bend=Math.sin(Math.PI*clamp(hurtAge/.205,0,1));
    const nudge=bend*(reduced?2:p.moving?5:10);
    const dx=Math.cos(hurt.angle),dy=Math.sin(hurt.angle);
    ctx.save();
    ctx.translate(p.x+dx*nudge,p.y+dy*nudge);
    ctx.rotate(dx*bend*(reduced?.045:.145));
    if(!reduced){
      ctx.filter=hurtAge<.038?'brightness(1.56)':
        'sepia('+(.48*bend)+') saturate(1.6) hue-rotate(329deg)';
    }
    drawWarrior(ctx,{...p,x:0,y:0},world.drawFrame());
    ctx.restore();
  }else{
    drawHero();
  }
  if(pose.y>p.y)paintSlamSlime(ctx,images.slime,pose);
  if(slamPreview)paintSlamImpact(ctx,t,slimeStudy,reduced);
  else{
    if(hurt)paintWarriorHurt(ctx,hurt,t,images.warriorHurtFx,reduced);
    updateWarriorHp(hurt,t);
  }

  const text=!scene.playing?'เลือกดูตัวอย่างหรือเริ่มรอบฝึก':
    pose.phase==='approach'?'สไลม์กระดึบเข้าประชิด':
    pose.phase==='windup'?(slamPreview?'สไลม์ย่อตัวง้าง · วงแดงคือพื้นที่กระแทก':'สไลม์ย่อตัวก่อนเบียด'):
    pose.phase==='air'?'สไลม์ลอยตัว · Q พุ่งออกจากวง':
    pose.phase==='bump'?'สไลม์เบียดโจมตีระยะสั้น':
    showResult?(slamPreview?(scene.outside?'พ้นวงกระแทก':'ยังอยู่ในวงตอนกระแทก'):
      (scene.outside?'ถอยพ้นระยะเบียด':'Warrior รับดาเมจ '+hurt.amount))+
      (t>=recover?' · กดดูตัวอย่างหรือลองหลบเองเพื่อเล่นใหม่':' · สไลม์กำลังคืนตัว'):
    'เตรียมดูจังหวะของสไลม์';
  if(readout.textContent!==text)readout.textContent=text;
}

function render(){
  if(loot){ctx.save();ctx.translate(640,390);ctx.scale(1.55,1.55);ctx.translate(-620,-401)}
  ctx.drawImage(images.field,0,0,1280,720);
  if(slimePreview){
    renderSlimeScene();
    return;
  }
  // Only the local scene reacts. Simulation time, inputs, and movement do not stop.
  ctx.save();
  if(!calm.checked){
    const force=shakeStrength*Math.max(0,1-(world.t-shakeAt)/.16)**2;
    ctx.translate(Math.sin(world.t*96)*force,Math.cos(world.t*106)*force*.48);
  }
  const p=world.player,a=world.action,mobs=world.targets.map(m=>[m,monsterTransform(m)]);
  paintWarriorGround(ctx,effects,a,p,world.t,calm.checked);
  outline();
  floorMark(p.x,p.y,21,'#a4e1ad');
  shadow(p.x,p.y,56,14);
  const hovered=world.targetAt(cursor);
  for(const [m,f] of mobs){
    if(m.hp){
      floorMark(f.x,f.y,24,'#d78f7a');
      if(m.id===world.selectedTargetId){
        ellipse(ctx,f.x,f.y,34,13,'#352c25',4);
        ellipse(ctx,f.x,f.y,34,13,'#fff0ae',2);
      }else if(m.id===hovered?.id){
        ellipse(ctx,f.x,f.y,32,12,'#fff1b6bd',1.6);
      }
    }
    if(f.visible)shadow(f.x,f.y,61,14);
  }
  for(const [m,f] of mobs)if(f.y<=p.y)drawMonster(m,f);
  const frame=world.drawFrame();
  if(a?.kind!=='thrust')paintBlade(ctx,bladeSamples,world.t,a?.kind==='sweep',calm.checked,a?.index);
  loot?.behind();
  drawHero();
  if(bladeSamples.length)paintBladeEdge(ctx,bladeSamples.at(-1),a?.kind==='sweep',calm.checked);
  if(a?.kind==='basic')paintBasicGlint(ctx,bladeSamples,world.t,a.index===2,calm.checked);
  if(a?.kind==='sweep'&&a.t<a.spec.activeFrom&&frame.type==='attack')
    paintCharge(ctx,currentBlade(frame.index),a.t/a.spec.activeFrom,world.t,calm.checked);
  if(a?.kind==='thrust'&&a.t<a.spec.contact&&frame.type==='attack')
    paintThrustReady(ctx,currentBlade(frame.index),a.t/a.spec.contact,calm.checked);
  for(const [m,f] of mobs)if(f.y>p.y)drawMonster(m,f);
  paintSparks(ctx,effects,world.t,calm.checked,images);
  for(const [m,f] of mobs){
    if(f.broken)paintBrokenMark(ctx,f.x,f.y,world.t,m.id,calm.checked);
    if(f.visible)bar(m,f);
  }
  if(!loot)drawDrop();
  paintNumbers(ctx,effects,world.t,calm.checked,mobs);
  ctx.restore();
  if(loot){loot.paint();ctx.restore();return}
  const hit=world.lastHits;
  const isPreparing=(a?.kind==='thrust'||a?.kind==='sweep')&&!a.contacted;
  const isRushing=a?.kind==='thrust'&&a.contacted&&a.t<=a.spec.travelEnd;
  const hitBreak=effects.findLast(e=>e.type==='hit'&&e.broke&&world.t-e.time<.80);
  const text=hitBreak?'BREAK! · เปิดช่องรับดาเมจเพิ่ม':
    isPreparing?actionNames[a.kind]+' · กำลังรวบแรง':
    isRushing?'แทงเปิดทาง · พุ่งทะลวง'+(hit.count?' · โดน '+hit.count+' ตัว':''):
    world.t-missedLockAt<1.45?'ไม่มีมอนในระยะล็อกเป้า':
    world.chaseTargetId!==null&&!a?'กำลังเข้าระยะมอนที่เลือก':
    hit?actionNames[hit.kind]+' · '+(hit.count?'โดน '+hit.count+' ตัว':'พลาดระยะ'):
    'คลิกมอนเพื่อเข้าตี หรือกด 2 / 3 เพื่อล็อกใช้สกิล';
  if(readout.textContent!==text)readout.textContent=text;
  updateBag();
  drawFitting();
}

function step(timestamp){
  const dt=clamp((timestamp-(last??timestamp))/1000,0,.060)*Number(speed.value);
  last=timestamp;acc+=dt;
  while(acc>=1/120){
    const input=loot?loot.control():control();
    world.step(1/120,...input,input[2]?keyboardTarget():null);
    if(slimePreview)advanceSlimeScene();
    captureBlade();
    const active=world.action;
    const p=world.player;
    const foot=world.drawFrame().type==='run'&&active?.kind!=='dash'?Math.floor(p.phase*2):-1;
    if(foot!==-1&&foot!==lastFoot)cue('step',foot);
    lastFoot=foot;
    if(active?.kind==='basic'&&active.id!==lastSwing&&active.t>=active.spec.activeFrom){
      cue('basic',active.index);
      lastSwing=active.id;
    }
    let strike=null,broken=false;
    for(const e of world.events.splice(0)){
      if(e.type==='slash'&&e.kind==='sweep'){
        const blade=currentBlade(world.drawFrame().index);
        effects.push({...e,bladeTip:blade.tip,facing:world.player.facing});
      }else if(e.type==='slash'&&e.kind==='thrust'){
        const blade=currentBlade(ATTACK.thrust.travelPose);
        const distance=world.action?.distance??0;
        effects.push({...e,bladeTip:offsetPoint(...blade.tip,e.angle,-distance),distance});
      }else if(e.type==='death'){
        effects.push({...e,facing:e.x>world.player.x?1:-1});
      }else if(e.type==='lock-lost'){
        missedLockAt=e.time;
      }else if(e.type!=='start'||e.kind==='dash')effects.push(e);
      if(e.type==='charge')cue('charge');
      if((e.type==='slash'&&e.kind!=='basic')||(e.type==='start'&&e.kind==='dash'))cue(e.kind);
      if(e.type==='hit'){
        if(!strike||e.critical)strike=e;
        broken ||= e.broke;
      }
      if(e.type==='death'){cue('death');loot?.burst(e)}
    }
    const rush=world.action;
    if(rush?.kind==='thrust'&&rush.contacted){
      const streak=effects.findLast(e=>e.kind==='thrust'&&e.type==='slash'&&e.actionId===rush.id);
      if(streak)streak.distance=rush.distance;
    }
    if(strike){
      if(broken&&world.t-lastBreakSound>.105){
        cue('guardBreak',strike.index);
        lastBreakSound=world.t;
        lastImpactSound=world.t;
      }else if(!broken&&world.t-lastImpactSound>.047){
        cue(strike.kind+'Hit',strike.index,strike.critical);
        lastImpactSound=world.t;
      }
      shakeAt=world.t;
      shakeStrength=broken?3.9:strike.kind==='sweep'?3.2:strike.kind==='thrust'?2.15:strike.critical?2.4:1.55;
    }
    acc-=1/120;
  }
  effects=effects.filter(e=>world.t-e.time<(e.broke?.92:.76));
  render();requestAnimationFrame(step);
}

Promise.all([
  document.fonts.load('700 34px "Warrior Combat"'),
  ...Object.entries(embedded).map(async([id,uri])=>{
    const image=new Image();image.src=uri;await image.decode();images[id]=image;
  }),
]).then(()=>{
  paintWardrobe=makeWardrobeRenderer(images,poses,combatMounts,idleMount,runMount);
  updateWardrobe();
  if(slimePreview){
    startSlimeScene();
    if(slamPreview)document.querySelector('.play-layout').before(readout);
    else document.querySelector('.study-readout').prepend(readout);
    document.title=slamPreview?'Warrior · สไลม์กระโดดกระแทก':'Warrior · รับดาเมจ';
    canvas.setAttribute('aria-label',slamPreview?
      'สไลม์กระโดดกระแทก กด Q หรือปุ่มพุ่งหลบเพื่อออกจากวงเตือน':
      'สไลม์เลเวลต้น ใช้ปุ่มเดินเพื่อถอยหรือกด Q พุ่งหลบจากระยะเบียด');
  }
  if(loot){
    document.title='Warrior · รางวัลจากสไลม์';
    canvas.setAttribute('aria-label','Warrior ล่าสไลม์ รับ EXP และเก็บไอเทมสองระดับ');
    if(document.querySelector('main').dataset.level==='true'){
      document.title='Warrior · Level Up';
      document.querySelector('[data-loot] h1').textContent='Warrior · Level Up';
      document.querySelector('[data-loot] p').textContent='ทดลองเลเวล 1 → 2 · รับ 24 EXP และดูแต้มที่เหลือในหลอดใหม่';
      canvas.setAttribute('aria-label','Warrior ล่าสไลม์ เลื่อนเป็นเลเวล 2 และเก็บไอเทม');
    }
    loot.init();
  }
  ready=true;
  requestAnimationFrame(step);
}).catch(error=>{
  readout.textContent='เปิดสนามไม่สำเร็จ';console.error(error)
});
