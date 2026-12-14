import {at,solve} from '../warrior-rig-v99/skeleton.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {evaluate} from '../warrior-rig-v99b/motion.mjs';
import {locomotion,profiles,scale} from '../warrior-gait-v99c/gait.mjs';
import face from '../../art/final/warrior-v8/idle.png?url';
import parts from '../../art/raw/warrior-v2/rig.png?url';
import shield from '../../art/final/items-v93/png/azure-wolf-shield.png?url';
import './review.css';

const images={},actors=new WeakMap();
const options={mode:'jog',bits:15};
const walkSpeed=profiles.walk.stride*scale*1000/profiles.walk.period;
export const pace=normal=>options.mode==='walk'?walkSpeed/normal:1;
const poses=['jog','walk','classic'];
const labels=['วิ่งเบา','เดิน','ท่าเดิม'];
const gear=[[1,'เสื้อ'],[2,'กางเกง'],[4,'มือขวา'],[8,'มือซ้าย']];
const telemetry={ready:false};
export async function prepare(){
  document.title='UPCLASS Online · ทดลองเดิน V99d';
  await Promise.all(Object.entries({face,parts,shield}).map(async ([key,url])=>{
    const img=new Image();img.src=url;await img.decode();images[key]=img;
  }));
  const ui=document.createElement('aside');
  ui.id='gait-review';
  ui.innerHTML=`<div class="strip">
    <button data-fold aria-expanded="true" title="ย่อหรือขยายแถบทดลอง">V99d</button>
    <div class="switches">${poses.map((p,i)=>'<button data-mode="'+p+'">'+labels[i]+'</button>').join('')}</div>
    <button data-kit aria-expanded="false">ชุด ▾</button>
  </div>
  <div class="kit" hidden>${gear.map(([bit,name])=>'<button data-bit="'+bit+'">'+name+'</button>').join('')}
    <button data-bits="0">ชุดเดิม</button><button data-bits="15">หมาป่าคราม</button>
  </div>
  <div class="instructions">WASD หรือคลิกขวาที่พื้น · ล้อเมาส์ซูม</div>`;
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
    ui.querySelector('[data-kit]').disabled=options.mode==='classic';
    ui.querySelector('[data-kit]').setAttribute('aria-expanded',!panel.hidden);
  }
  ui.addEventListener('click',e=>{
    const btn=e.target.closest('button');if(!btn)return;
    btn.blur();
    const {mode,bit,bits,kit,fold}=btn.dataset;
    if(mode){
      options.mode=mode;panel.hidden=true;
      note(mode==='classic'?'ภาพเดิมในเกม  ·  220 พิกเซล/วิ':mode==='walk'?'เดินทดลอง  ·  83 พิกเซล/วิ':'วิ่งเบา  ·  220 พิกเซล/วิ');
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
    s={x:w.wx,y:w.wy,time:now,lastMotion:-1,phase:.47,pose:null};
    actors.set(w,s);
  }
  const distance=Math.hypot(w.wx-s.x,w.wy-s.y),dt=now-s.time;
  s.x=w.wx;s.y=w.wy;s.time=now;
  const {mode,bits}=options;
  const original=mode==='classic'||frame.type==='attack'||w.life.kind!=='alive';
  if(distance>.04&&distance<65)s.lastMotion=now;
  const moving=frame.type==='run'&&now-s.lastMotion<.065;
  const action=original?frame.type:moving?mode:'idle';
  Object.assign(telemetry,{ready:true,mode,bits,action,x:w.wx,y:w.wy,now,face:w.facing,phase:s.phase,original});
  if(original){
    s.pose=null;s.source=null;s.action=null;
    return false;
  }
  if(s.action!==action||dt>.25||distance>=65){
    s.source=dt>.25||distance>=65?null:s.pose;
    s.changed=now;
    if(moving&&!(s.action in profiles))s.phase=.47;
    s.action=action;
  }
  let pose;
  if(moving){
    const stride=profiles[mode].stride*scale;
    if(distance<65)s.phase=(s.phase+distance/stride)%1;
    pose=locomotion(mode,s.phase*stride);
  }else pose=evaluate('idle',(now-s.changed)*1000);
  const progress=(now-s.changed)/(moving ? .092 : .14);
  if(s.source&&progress<1)pose=settle(s.source,pose,Math.max(0,progress));
  else s.source=null;
  s.pose=pose;
  ctx.save();ctx.translate(x,y);ctx.scale(.228*w.facing,.228);
  dress(ctx,images,pose,bits);
  ctx.restore();
  return true;
}
