import {paintNumbers,paintSparks} from '../../packages/client/src/art/world/codex/painters.js';
import {moveBody} from '@upclass/shared/rules/collision.ts';
import {WARRIOR_BASIC_COMBO} from '@upclass/shared/data/warrior.ts';
import {interrupt} from '../warrior-play-v99e/simulation.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {ease} from '../warrior-play-v99f/ink.mjs';
import {sealAngle} from '../warrior-play-v99f/cast.mjs';
import {advance,arrival,launch,durationS,travelLimit,crossed,thrustPose} from './motion.mjs';
import {paintRush,paintPoint,paintContact} from './light.mjs';
import {sound} from './sound.mjs';
import './rush.css';

let room,trace,chain,button,current,queuedQ,queuedBasic;

let requested=-Infinity,settled=-Infinity;
const pending=now=>now-requested<1050;
const targets=[[99,-8],[199,-21],[298,-15],[90,-210],[514,17],[-151,37]];
function bind(server,world,radius,id,owner){
  room={server,world,radius,id,owner};
}
function warm(images){
  // Use a separate surface and finish before the first interactive frame.
  const cv=document.createElement('canvas');
  cv.width=768;cv.height=460;
  const ctx=cv.getContext('2d');
  if(!ctx)return;
  const path={x:145,y:268,dx:1,dy:0,face:1,limit:360};
  for(const t of [.16,.415,.49]){
    path.d=advance(t)*path.limit;
    paintRush(ctx,t,{path,images,bits:15,scale:.28},false);
    const rig=thrustPose(t);
    ctx.save();ctx.translate(path.x+path.d,path.y);ctx.scale(.28,.28);
    dress(ctx,images,rig,15);paintPoint(ctx,t,{rig,bits:15},false);ctx.restore();
  }
  paintContact(ctx,.043,{x:258,y:path.y,dx:1,dy:0},false);
  const effects=[{type:'hit',time:0,kind:'basic',x:245,y:225,damage:WARRIOR_BASIC_COMBO[0].beats[0].damage,angle:0}];
  for(const age of [.012,.095,.45]){
    paintSparks(ctx,effects,age,false,{});
    paintNumbers(ctx,effects,age,false,[]);
  }
  ctx.save();ctx.filter='brightness(0) invert(1)';ctx.drawImage(images.shield,120,220,65,71);ctx.restore();
  ctx.getImageData(0,0,1,1);
}
function attach(ui,telemetry,combo,images){
  warm(images);
  trace=telemetry;chain=combo;
  const hint=ui.querySelector('.instructions');
  hint.textContent='WASD เล็งทิศ  ·  R แทงเปิดทาง  ·  Q ดาบกวาด  ·  F7 เสียง';
  button=document.createElement('button');
  button.dataset.thrust='';button.innerHTML='<b>R</b> แทงเปิดทาง';
  button.title='พุ่งตาม WASD หรือทิศที่หันอยู่';
  ui.querySelector('[data-arena]').before(button);
  function ask(){
    if(!trace.ready||rush.active)return;
    requested=performance.now();
    chain.reset();hint.hidden=true;
  }
  // The review strip stops pointer bubbling. Unlock on this direct gesture as well.
  button.addEventListener('pointerdown',()=>room?.worldView?.unlockAudio());
  button.addEventListener('click',ask);
  document.addEventListener('keydown',e=>{
    if(e.code==='KeyR'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&
      !e.target.closest?.('input,textarea,[contenteditable=true]'))ask();
  });
  window.addEventListener('blur',()=>{requested=-Infinity;queuedQ=queuedBasic=null});
}
function inputs(scene,skill,now){
  if(rush.active||pending(now)){
    if(skill)queuedQ=skill;
    if(now-scene.basicQueuedAt<180)queuedBasic=true;
    scene.basicQueuedAt=-Infinity;
    return;
  }
  const next=skill||queuedQ;
  if(queuedBasic&&!next)scene.basicQueuedAt=now;
  queuedQ=queuedBasic=null;
  return {skill:next};
}
function play(scene,kind,offset=0,index=0){
  const w=scene.world,a=w.audio;
  if(w.muted||!a||a.state==='closed')return;
  if(a.state==='suspended')void a.resume().catch(()=>{});
  const bus=sound(a,kind,a.currentTime+offset,current.dx,index);
  current.buses.push(bus);trace.rush.sounds.push(kind);
}
function begin(scene,now,dir,me){
  const {server,world,radius}=room;
  const angle=dir.x||dir.y?Math.atan2(dir.y,dir.x):scene.selfFacing;
  const dx=Math.cos(angle),dy=Math.sin(angle),x=me.x,y=me.y;
  const limit=travelLimit(x,y,dx,dy,(x,y,u,v)=>moveBody(world,x,y,u,v,radius));
  requested=-Infinity;
  scene.cutAttackForDash(now);scene.queuedSwing=undefined;scene.basicQueuedAt=-Infinity;
  scene.clickMove.cancel('dash',{x,y},now);scene.lastWalk=undefined;
  interrupt(server,server.now());chain.reset();
  const id='v100-'+(++server.seq);
  current={id,start:now/1000,x,y,dx,dy,limit,seen:new Set(),hits:[],buses:[],
    face:Math.abs(dx)>.1?Math.sign(dx):trace.face||1,d:0,age:0};
  trace.rush={id,x,y,dx,dy,limit,hits:current.hits,sounds:[]};
  scene.selfFacing=me.facing=angle;
  scene.facingLockedUntil=now+durationS*1000;
  rush.active=true;button.dataset.casting='true';
  play(scene,'charge');
}
function finish(now){
  rush.active=false;settled=now;button.removeAttribute('data-casting');
  trace.seal=null;
}
function step(scene,now,dir,alive){
  const {server,id,owner}=room,me=server.players.get(id);
  room.worldView=scene.world;
  if(!me||!alive||me.hp<=0||scene.town){
    if(current)for(const bus of current.buses)bus.disconnect();
    if(rush.active)finish(now);
    current=null;requested=-Infinity;queuedQ=queuedBasic=null;return false;
  }
  if(!rush.active&&pending(now)&&now>=scene.selfAttackUntil&&!scene.dash.dashing(now)&&!server.dashing){
    begin(scene,now,dir,me);
  }
  if(!rush.active)return false;
  const p=current,t=now/1000-p.start;
  if(scene.world.muted)for(const bus of p.buses)bus.disconnect();
  if(t>=launch&&p.age<launch)play(scene,'release');
  const distance=p.limit*advance(t);
  me.x=p.x+p.dx*distance;me.y=p.y+p.dy*distance;
  // One swept segment per frame in this local room. Its contacts drive all feedback.
  if(t>=launch&&p.age<arrival&&p.limit>0){
    const batch=crossed(p,p.d,distance,server.monsters.values());
    for(const [j,{m,d}] of batch.entries()){
      const i=p.seen.size;
      p.seen.add(m.id);
      p.hits.push({id:m.id,x:m.x,y:m.y,d,t});
      // Borrow the first basic hit solely to exercise the mock HP bar. No new balance data.
      server.damageMonster(m,WARRIOR_BASIC_COMBO[0].beats[0].damage,false,owner,p.id,i);
      play(scene,'contact',j*.024,i);
    }
  }
  if(t>=arrival&&p.age<arrival)play(scene,'land');
  p.age=t;p.d=distance;
  scene.predictor.reset(me.x,me.y,now);
  if(t>=durationS)finish(now);
  return true;
}
function ground(c,now,calm,images,bits,scale){
  if(!current)return;
  const t=now-current.start;
  if(t<0||t>=durationS+.21)return;
  paintRush(c,t,{path:current,images,bits,scale},calm);
  if(rush.active)trace.seal={age:t,spin:sealAngle(t,calm),x:current.x+current.d*current.dx,y:current.y+current.d*current.dy};
}
function hero(w,c,now,x,y,img,bits,scale,calm){
  if(!rush.active||w.life.kind!=='alive')return false;
  const p=current,t=now-p.start,rig=thrustPose(t,p.dy);
  c.save();c.translate(x,y);c.scale(scale*p.face,scale);
  dress(c,img,rig,bits);paintPoint(c,t,{rig,bits},calm);c.restore();
  Object.assign(trace,{action:'thrust',now,x:w.wx,y:w.wy,face:p.face,hand:rig.right.hand,
    feet:[rig.near.ankle.x,rig.far.ankle.x],bits,combo:null,rotation:0,lift:0});
  return true;
}
function front(c,now,calm,unit){
  if(!current)return;
  const p=current,t=now-p.start;
  if(t>durationS+.21)return;
  c.save();c.scale(1/unit,1/unit);
  for(const h of p.hits)paintContact(c,t-h.t,{...h,dx:p.dx,dy:p.dy},calm);
  c.restore();
}
function labelLift(now,calm){
  if(!current||calm)return 0;
  const t=now-current.start;
  return 79*ease((t-.12)/.19)*(1-ease((t-.94)/.24));
}
export const rush={active:false,labelLift,targets,bind,attach,step,inputs,ground,hero,front,
  holding:now=>rush.active||now-settled<112};
