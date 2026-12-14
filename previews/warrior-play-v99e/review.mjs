import {prepareEffects} from './warm.mjs';
import {at,solve} from '../warrior-rig-v99/skeleton.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {evaluate} from '../warrior-rig-v99b/motion.mjs';
import {locomotion,profiles,scale} from '../warrior-gait-v99c/gait.mjs';
import face from '../../art/final/warrior-v8/idle.png?url';
import parts from '../../art/raw/warrior-v2/rig.png?url';
import shield from '../../art/final/items-v93/png/azure-wolf-shield.png?url';
import '../warrior-play-v99d/review.css';
import {strike,rollPose,bladeSample} from './poses.mjs';
import {paintSweep,durationS} from './sweep.mjs';
import {DASH} from '@upclass/shared/data/dash.ts';
import {WARRIOR_COMBAT,WARRIOR_BASIC_COMBO} from '@upclass/shared/data/warrior.ts';
export {simulate,interrupt,busy} from './simulation.mjs';

const settings=new URLSearchParams(location.search);
export const practice=settings.get('hunt')!=='1'&&settings.get('solo')!=='1';
export const dummyOffsets=[[116,0],[244,-89],[393,8],[-151,37]];
const trace={swings:[],contacts:[]};
const dash={start:-Infinity,face:1};
let wantsMove=false,fan;
export const chain={
  until:-1,remaining:0,
  reset(){this.until=-1;this.remaining=0;this.next=0},
  active(now){return this.remaining>0&&now<=this.until},
  accept(plan,now){
    this.start=now+plan.waitMs;
    if(plan.kind!=='basic'){this.reset();return}
    if(this.active(now)&&plan.comboIndex>0)this.start=this.next;
    this.next=this.start+plan.move.durationMs;
    this.remaining=WARRIOR_BASIC_COMBO.length-plan.comboIndex-1;
    this.until=this.next+WARRIOR_COMBAT.comboWindowMs;
  }
};
export function driving(dir,canMove){
  wantsMove=!!(canMove&&(dir.x||dir.y));
  if(!canMove)chain.reset();
}
export function leap(now,dir){
  dash.start=now/1000;
  dash.face=Math.abs(dir.x)>.001?Math.sign(dir.x):0;
  chain.reset();fan=null;telemetry.fan=null;
}
const rollAt=now=>(now-dash.start)*1000/DASH.durationMs;
export function inRoll(now){return rollAt(now/1000)<1}
export function beforeTick(w,now){
  if(!w.isSelf)return;
  w.reviewTime=now;
  if(rollAt(now)<1){w.samples.length=0;w.action=undefined}
  if(w.life.kind!=='alive'){chain.reset();dash.start=-Infinity;fan=null}
}
export function sampledBlade(w){
  if(w.isSelf&&w.action)return bladeSample(w,w.reviewTime??w.action.startAt,.228,options.bits);
}
export function logSwing(a){
  trace.swings.push({index:a.combo,kind:a.kind,t:a.startAt,bits:options.bits});
  if(trace.swings.length>24)trace.swings.shift();
}
export const sweep={
  start(event,area){fan={id:event.actionId,area,time:null}},
  contact(event,area,hits){
    fan={id:event.actionId,area,time:performance.now()/1000};
    trace.contacts.push({area,hits,at:event.resolvesAt-event.startedAt});
    if(trace.contacts.length>12)trace.contacts.shift();
  }
};
export function drawArea(ctx,players,now,calm){
  if(!fan)return;
  const hero=[...players.values()].find(p=>p.isSelf);
  if(!hero||hero.life.kind!=='alive')return;
  const age=fan.time===null?-1:now-fan.time;
  if(age>=durationS){fan=null;telemetry.fan=null;return}
  const area=fan.time===null?{...fan.area,x:hero.wx,y:hero.wy}:fan.area;
  paintSweep(ctx,age,area,calm);
  telemetry.fan={...area,age};
}

const images={},actors=new WeakMap();
const options={mode:'jog',bits:15};
const walkSpeed=profiles.walk.stride*scale*1000/profiles.walk.period;
export const pace=normal=>options.mode==='walk'?walkSpeed/normal:1;
const poses=['jog','walk'];
const labels=['วิ่งเบา','เดิน'];
const gear=[[1,'เสื้อ'],[2,'กางเกง'],[4,'มือขวา'],[8,'มือซ้าย']];
const telemetry={ready:false,trace};
export async function prepare(){
  document.title='UPCLASS Online · ทดลองเดิน V99e';
  await Promise.all(Object.entries({face,parts,shield}).map(async ([key,url])=>{
    const img=new Image();img.src=url;await img.decode();images[key]=img;
  }));
  await prepareEffects(images.face).catch(err=>console.warn('Optional effects warmup',err));
  const ui=document.createElement('aside');
  ui.id='gait-review';
  ui.innerHTML=`<div class="strip">
    <button data-fold aria-expanded="true" title="ย่อหรือขยายแถบทดลอง">V99e</button>
    <div class="switches">${poses.map((p,i)=>'<button data-mode="'+p+'">'+labels[i]+'</button>').join('')}</div>
    <button data-arena>${practice?'ล่ามอน':'สนามซ้อม'}</button>
    <button data-kit aria-expanded="false">ชุด ▾</button>
  </div>
  <div class="kit" hidden>${gear.map(([bit,name])=>'<button data-bit="'+bit+'">'+name+'</button>').join('')}
    <button data-bits="0">ชุดเดิม</button><button data-bits="15">หมาป่าคราม</button>
  </div>
  <div class="instructions">คลิกซ้าย คอมโบ · Shift พุ่ง · Q กวาด</div>`;
  document.body.appendChild(ui);
  const panel=ui.querySelector('.kit'),hint=ui.querySelector('.instructions');
  let timer;
  const note=message=>{
    hint.textContent=message;hint.hidden=false;clearTimeout(timer);
    timer=setTimeout(()=>{hint.hidden=true},4500);
  };
  function refresh(){
    for(const b of ui.querySelectorAll('[data-mode]'))b.setAttribute('aria-pressed',b.dataset.mode===options.mode);
    for(const b of ui.querySelectorAll('[data-bit]'))b.setAttribute('aria-pressed',!!(options.bits&Number(b.dataset.bit)));

    ui.querySelector('[data-kit]').setAttribute('aria-expanded',!panel.hidden);
  }
  ui.addEventListener('click',e=>{
    const btn=e.target.closest('button');if(!btn)return;
    btn.blur();
    const {mode,bit,bits,kit,fold}=btn.dataset;
    if(btn.hasAttribute('data-arena')){location.search=practice?'?hunt=1':'?practice=1';return}
    if(mode){
      options.mode=mode;panel.hidden=true;
      note(mode==='walk'?'เดินทดลอง  ·  83 พิกเซล/วิ':'วิ่งเบา  ·  220 พิกเซล/วิ');
    }
    if(bit)options.bits^=Number(bit);
    if(bits!==undefined)options.bits=Number(bits);
    if(kit!==undefined){panel.hidden=!panel.hidden;hint.hidden=true}
    if(fold!==undefined){
      panel.hidden=true;hint.hidden=true;
      btn.setAttribute('aria-expanded',!ui.classList.toggle('folded'));
    }
    refresh();
  });
  for(const event of ['pointerdown','pointerup','mousedown','mouseup','contextmenu','wheel']){
    ui.addEventListener(event,e=>{e.stopPropagation();if(event==='contextmenu')e.preventDefault()});
  }
  refresh();
  window.__walkReview=telemetry;
  document.addEventListener('keydown',e=>{if(/^Key[WASD]$/.test(e.code))hint.hidden=true});
}

// Blend joints, never pixels. Interpolate foot targets and re-solve the
// leg chain so the knee and continuous boot keep their original lengths.
function settle(a,b,t){
  const u=t*t*(3-2*t);
  const mix=(x,y)=>x+(y-x)*u;
  const point=(x,y)=>({x:mix(x.x,y.x),y:mix(x.y,y.y),a:mix(x.a,y.a)});
  const out={};
  for(const key of ['root','chest','neck','head'])out[key]=point(a[key],b[key]);
  for(const side of ['left','right']){
    const from=a[side],to=b[side],shoulder=point(from.shoulder,to.shoulder);
    const elbow=at(shoulder,50,0,mix(from.elbow.a,to.elbow.a)-shoulder.a);
    const hand=at(elbow,47,0,mix(from.hand.a,to.hand.a)-elbow.a);
    out[side]={shoulder,elbow,hand};
  }
  for(const side of ['near','far']){
    const hip=point(a[side].hip,b[side].hip),foot=point(a[side].ankle,b[side].ankle);
    out[side]=solve({x:hip.x+29,y:hip.y,near:[foot.x,foot.y,foot.a]}).near;
  }
  return out;
}

export function drawSelf(w,ctx,frame,now,x,y){
  let s=actors.get(w);
  if(!s){
    s={x:w.wx,y:w.wy,time:now,phase:.47,pose:null};
    actors.set(w,s);
  }
  const distance=Math.hypot(w.wx-s.x,w.wy-s.y),dt=now-s.time;
  s.x=w.wx;s.y=w.wy;s.time=now;
  const {mode,bits}=options;
  const u=rollAt(now),rolling=u>=0&&u<1&&w.life.kind==='alive';
  const attack=!rolling&&w.action&&now>=w.action.startAt&&w.life.kind==='alive'?w.action:null;
  const moving=wantsMove&&frame.type==='run'&&distance<65&&w.life.kind==='alive';
  const action=rolling?'dash':attack?attack.kind:moving?mode:'idle';
  if(s.action!==action||dt>.25||distance>=65){
    // Entry easing is for takeoff only. A released key goes to rest on this draw.
    s.source=s.action==='idle'&&moving&&dt<.25?s.pose:null;
    s.changed=now;
    if(moving&&!(s.action in profiles))s.phase=.47;
    s.action=action;
  }
  let pose,roll;
  if(rolling){roll=rollPose(u);pose=roll.pose}
  else if(attack)pose=strike(attack,now);
  else if(moving){
    const stride=profiles[mode].stride*scale;
    s.phase=(s.phase+distance/stride)%1;
    pose=locomotion(mode,s.phase*stride);
    const t=(now-s.changed)/.092;
    if(s.source&&t<1)pose=settle(s.source,pose,Math.max(0,t));
    else s.source=null;
  }else pose=evaluate('idle',(now-s.changed)*1000);
  s.pose=pose;
  const facing=rolling&&dash.face?dash.face:w.facing;
  Object.assign(telemetry,{ready:true,mode,bits,action,x:w.wx,y:w.wy,now,face:facing,phase:s.phase,
    wantsMove,combo:attack?.combo??null,rotation:roll?.angle??0,lift:roll?.lift??0,
    feet:[pose.near.ankle.x,pose.far.ankle.x],hand:pose.right.hand});
  ctx.save();ctx.translate(x,y);ctx.scale(.228*facing,.228);
  if(roll){
    ctx.translate(0,roll.center-roll.lift);ctx.rotate(roll.angle);ctx.translate(0,-roll.center);
  }
  dress(ctx,images,pose,bits);
  ctx.restore();
  return true;
}
