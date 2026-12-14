// V101 lives only inside the V100 local preview adapter. No network actions.
import {rush as thrust} from '../warrior-play-v100/rush.mjs';
import {WARRIOR_BASIC_COMBO} from '@upclass/shared/data/warrior.ts';
import {moveBody} from '@upclass/shared/rules/collision.ts';
import {interrupt} from '../warrior-play-v99e/simulation.mjs';
import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {sealAngle} from '../warrior-play-v99f/cast.mjs';
import {ease} from '../warrior-play-v99f/ink.mjs';
import {UNIT} from '../../packages/client/src/art/world/units.ts';
import {wind,impact,durationS,bashPose,contactPoint,facing,targetsAt} from './motion.mjs';
import {paintBash,paintShield,paintImpact,burstS,durationS as lightS} from './light.mjs';
import {bashSound} from './sound.mjs';
import './bash.css';

const training=WARRIOR_BASIC_COMBO[0].beats[0];
const targets=[[98,-6],[207,-16],[297,-9],[74,-213],[461,10],[-131,13]];
let local,trace,combo,button,cast,world,queuedQ,queuedBasic;
let request=-Infinity,active=false,settled=-Infinity;
const pending=now=>now-request<1100;
function bind(server,map,radius,id,owner){
  thrust.bind(server,map,radius,id,owner);
  local={server,map,radius,id,owner};
}
function warm(images){
  const cv=document.createElement('canvas');
  cv.width=620;cv.height=440;
  const c=cv.getContext('2d');
  if(!c)return;
  const sample={x:238,y:298,dx:1,dy:0,face:1},rig=bashPose(impact,0,true);
  const point=contactPoint(sample,15,.28);
  paintBash(c,.342,{cast:sample,contact:{hits:['m1']}},false);
  c.save();c.translate(sample.x,sample.y);c.scale(.28,.28);
  dress(c,images,rig,15);paintShield(c,.342,{rig,bits:15},false);c.restore();
  paintImpact(c,.04,{point,dx:1,dy:0},false);
  c.getImageData(0,0,1,1);
}
function attach(ui,telemetry,chain,images){
  thrust.attach(ui,telemetry,chain,images);warm(images);
  trace=telemetry;combo=chain;
  const hint=ui.querySelector('.instructions');
  hint.textContent='T กระแทกโล่  ·  R แทงเปิดทาง  ·  Q ดาบกวาด  ·  F7 เสียง';
  button=document.createElement('button');button.dataset.bash='';
  button.innerHTML='<b>T</b> กระแทกโล่';
  button.title='กด T หันหาตัวใกล้สุด หรือกด WASD เพื่อเลือกทิศเอง';
  ui.querySelector('[data-arena]').before(button);
  function press(){
    if(!trace.ready||active)return;
    request=performance.now();combo.reset();hint.hidden=true;
  }
  button.addEventListener('pointerdown',()=>world?.unlockAudio());
  button.addEventListener('click',press);
  document.addEventListener('keydown',e=>{
    if(e.code==='KeyT'&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&
      !e.target.closest?.('input,textarea,[contenteditable=true]'))press();
  });
  window.addEventListener('blur',()=>{request=-Infinity;queuedQ=queuedBasic=null});
}
function inputs(scene,skill,now){
  if(active||pending(now)){
    if(skill)queuedQ=skill;
    if(now-scene.basicQueuedAt<180)queuedBasic=true;
    scene.basicQueuedAt=-Infinity;
    return;
  }
  const next=skill||queuedQ;
  if(queuedBasic&&!next)scene.basicQueuedAt=now;
  queuedQ=queuedBasic=null;
  return thrust.inputs(scene,next,now);
}
function play(kind){
  const a=world.audio;
  if(world.muted||!a||a.state==='closed')return;
  if(a.state==='suspended')void a.resume().catch(()=>{});
  cast.sinks.push(bashSound(a,kind,a.currentTime,cast.dx));
  trace.bash.sounds.push(kind);
}
function start(scene,me,now,dir){
  const {server}=local;
  const angle=facing(me,dir,scene.selfFacing,server.monsters.values(),training.reach);
  const dx=Math.cos(angle),dy=Math.sin(angle),x=me.x,y=me.y;
  const face=Math.abs(dx)>.15?Math.sign(dx):trace.face||1;
  scene.cutAttackForDash(now);scene.queuedSwing=undefined;scene.basicQueuedAt=-Infinity;
  scene.clickMove.cancel('dash',{x,y},now);scene.lastWalk=undefined;
  interrupt(server,server.now());combo.reset();
  request=-Infinity;
  const id='v101-'+(++server.seq);
  cast={id,start:now/1000,x,y,dx,dy,angle,face,sinks:[],driven:false,contact:null};
  trace.bash={id,x,y,dx,dy,face,hits:[],sounds:[],age:0};
  // Keep the temporary target marker on the selected side, even with the cursor on the test HUD.
  const near=targetsAt(cast,server.monsters.values(),training.reach).filter(visible)
    .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
  scene.monsters.get(scene.targetedId)?.sprite.setTargeted(false);
  scene.targetedId=near?.id;scene.monsters.get(near?.id)?.sprite.setTargeted(true);
  scene.selfFacing=me.facing=angle;
  scene.facingLockedUntil=now+durationS*1000;
  active=true;button.dataset.casting='true';play('brace');
}
function clear(now){
  settled=now;active=false;trace.seal=null;button.removeAttribute('data-casting');
}
function visible(m){
  const {map,radius}=local;
  const dx=m.x-cast.x,dy=m.y-cast.y,n=Math.ceil(Math.hypot(dx,dy)/5);
  for(let i=0;i<n;i++){
    const x=cast.x+dx*i/n,y=cast.y+dy*i/n;
    const p=moveBody(map,x,y,dx/n,dy/n,radius);
    if(Math.hypot(p.x-x-dx/n,p.y-y-dy/n)>.001)return false;
  }
  return true;
}
function resolve(now){
  const {server,owner}=local;
  const mobs=targetsAt(cast,server.monsters.values(),training.reach).filter(visible);
  const hits=mobs.map(m=>m.id);
  cast.contact={time:now/1000,hits,points:mobs.map(m=>({x:m.x,y:m.y-29*UNIT}))};
  trace.bash.hits=hits;trace.bash.contact=now/1000-cast.start;
  // Only the fake room touches mock HP. The renderers never test for damage.
  for(const m of mobs)server.damageMonster(m,training.damage,false,owner,cast.id,0);
  if(hits.length){
    world.shakeAt=now/1000;world.shakeStrength=4.2;
    play('impact');
  }else play('step');
}
function step(scene,now,dir,alive){
  world=scene.world;
  const {server,id}=local,me=server.players.get(id);
  if(!alive||!me||me.hp<=0||scene.town){
    if(active)clear(now);
    if(cast)for(const s of cast.sinks)s.disconnect();
    cast=null;request=-Infinity;queuedBasic=queuedQ=null;
    return thrust.step(scene,now,dir,alive);
  }
  if(!active){
    if(thrust.active||!pending(now)||now<scene.selfAttackUntil||scene.dash.dashing(now)||server.dashing){
      return thrust.step(scene,now,dir,alive);
    }
    start(scene,me,now,dir);
  }
  const t=now/1000-cast.start;
  if(world.muted)for(const s of cast.sinks)s.disconnect();
  if(t>=wind&&!cast.driven){cast.driven=true;play('drive')}
  if(t>=impact&&!cast.contact)resolve(now);
  trace.bash.age=t;
  scene.predictor.reset(me.x,me.y,now);
  if(t>=durationS)clear(now);
  return true;
}
function ground(c,now,calm,images,bits,scale){
  thrust.ground(c,now,calm,images,bits,scale);
  if(!cast)return;
  const t=now-cast.start;
  if(t<0||t>=lightS)return;
  if(cast.contact&&!cast.contact.point){
    // Snapshot the socket exactly once so the burst does not slide with the recovery.
    cast.contact.point=contactPoint(cast,bits,scale*UNIT);
    trace.bash.point=cast.contact.point;trace.bash.impactBits=bits;
  }
  cast.calm=calm;
  paintBash(c,t,{cast,contact:cast.contact},calm);
  if(active)trace.seal={age:t,spin:sealAngle(t,calm),x:cast.x,y:cast.y};
}
function hero(w,c,now,x,y,images,bits,scale,calm){
  if(!active)return thrust.hero(w,c,now,x,y,images,bits,scale,calm);
  if(w.life.kind!=='alive')return false;
  const t=now-cast.start,rig=bashPose(t,cast.dy,!!cast.contact?.hits.length);
  c.save();c.translate(x,y);c.scale(cast.face*scale,scale);
  dress(c,images,rig,bits);paintShield(c,t,{rig,bits},calm);c.restore();
  Object.assign(trace,{action:'bash',now,x:w.wx,y:w.wy,bits,face:cast.face,combo:null,
    rotation:0,lift:0,hand:rig.right.hand,shield:rig.left.hand,feet:[rig.near.ankle.x,rig.far.ankle.x]});
  return true;
}
function front(c,now,calm,unit){
  thrust.front(c,now,calm,unit);
  const contact=cast?.contact;
  if(!contact?.hits.length||!contact.point)return;
  const age=now-contact.time;
  if(age<0||age>=burstS)return;
  c.save();c.scale(1/unit,1/unit);
  paintImpact(c,age,{point:contact.point,dx:cast.dx,dy:cast.dy,points:contact.points},calm);c.restore();
}
function recoil(c,m,now){
  const h=cast?.contact;
  if(!h||cast.calm||!h.hits.includes(m.id))return;
  const t=now-h.time;
  if(t<0||t>=.323)return;
  // A short compression then a decaying bounce. No edits to the monster simulation.
  const push=ease(t/.094)*(1-ease((t-.094)/.229));
  const squash=Math.sin(Math.PI*Math.min(1,t/.114));
  c.translate(13*cast.dx*push,13*cast.dy*push-7*push);
  c.rotate(cast.dx*push*.135);c.scale(1+.13*squash,1-.17*squash+.07*push);
}
// Keep the selected target's HP bar and ring visible. Leave the text lane to the number.
function coversName(m,now){
  const h=cast?.contact;
  return h&&now-h.time<.68&&h.hits.includes(m.id);
}
function labelLift(now,calm){
  const base=thrust.labelLift(now,calm);
  if(!cast||calm)return base;
  const t=now-cast.start;
  return Math.max(base,40*ease((t-.1)/.17)*(1-ease((t-.67)/.24)));
}
export const rush={get active(){return active||thrust.active},targets,bind,attach,inputs,
  step,ground,hero,front,recoil,coversName,labelLift,holding:now=>active||now-settled<112||thrust.holding(now)};
