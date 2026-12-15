// Stationary melee actions in the offline preview. V101 registers only the shield.
// A pose, its effects and the room input share a cast clock, independent of the kit.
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
const strikes=[{
  id:'bash',key:'T',name:'กระแทกโล่',prefix:'v101',wind,impact,durationS,burstS,lightS,
  pose:bashPose,point:contactPoint,ground:paintBash,edge:paintShield,burst:paintImpact,
  audio:bashSound,shake:4.2,lift:40
}];
export function registerStrike(skill){strikes.push(skill)}
// Later preview entry points can opt into new visuals and FakeLink-only effects.
export function tuneStrike(id,patch){
  const skill=strikes.find(s=>s.id===id);
  if(!skill)throw Error('Unknown preview strike: '+id);
  Object.assign(skill,patch);
}
const buttons=new Map(),residual=[];
let local,trace,combo,cast,world,queuedQ,queuedBasic,choice;
let request=-Infinity,active=false,settled=-Infinity;
const pending=now=>now-request<1100;
function bind(server,map,radius,id,owner){
  thrust.bind(server,map,radius,id,owner);
  local={server,map,radius,id,owner};
}
function paintActor(c,skill,t,rig,images,bits,calm,dy=0){
  const params={rig,bits,dy};
  skill.trail?.(c,t,params,calm);
  dress(c,images,rig,bits);
  skill.edge(c,t,params,calm);
}
function warm(images,skill){
  const cv=document.createElement('canvas');
  cv.width=620;cv.height=440;
  const c=cv.getContext('2d');
  if(!c)return;
  const sample={x:238,y:298,dx:1,dy:0,face:1},t=skill.impact;
  const point=skill.point(sample,15,.28);
  skill.ground(c,t+.065,{cast:sample,contact:{hits:['m1'],point,points:[]}},false);
  c.save();c.translate(sample.x,sample.y);c.scale(.28,.28);
  paintActor(c,skill,t,skill.pose(t,0,true),images,15,false);c.restore();
  skill.burst(c,.04,{point,dx:1,dy:0,points:[]},false);
  c.getImageData(0,0,1,1);
}
function attach(ui,telemetry,chain,images){
  thrust.attach(ui,telemetry,chain,images);
  trace=telemetry;combo=chain;
  const hint=ui.querySelector('.instructions');
  hint.textContent=strikes.at(-1).hint??'T กระแทกโล่  ·  R แทงเปิดทาง  ·  Q ดาบกวาด  ·  F7 เสียง';
  for(const skill of strikes){
    warm(images,skill);
    const button=document.createElement('button');
    buttons.set(skill,button);
    button.dataset[skill.id]='';
    button.innerHTML='<b>'+skill.key+'</b> '+skill.name;
    button.title='กด '+skill.key+' หันหาตัวใกล้สุด หรือกด WASD เพื่อเลือกทิศเอง';
    ui.querySelector('[data-arena]').before(button);
    function press(){
      if(!trace.ready||active&&cast.skill===skill||skill.consume?.())return;
      choice=skill;
      request=performance.now();
      // A queued input must survive the longer airborne move in V102b.
      if(active)request=Math.max(request,(cast.start+cast.skill.durationS)*1000-900);
      combo.reset();hint.hidden=true;
    }
    button.addEventListener('pointerdown',()=>world?.unlockAudio());
    button.addEventListener('click',press);
    document.addEventListener('keydown',e=>{
      if(e.code==='Key'+skill.key&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&
        !e.target.closest?.('input,textarea,[contenteditable=true]'))press();
    });
  }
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
  cast.sinks.push(cast.skill.audio(a,kind,a.currentTime,cast.dx));
  trace[cast.skill.id].sounds.push(kind);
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
  if(cast&&cast.skill.lightS>cast.skill.durationS)residual.push(cast);
  const skill=choice,id=skill.prefix+'-'+(++server.seq);
  cast={skill,id,start:now/1000,x,y,dx,dy,angle,face,sinks:[],driven:false,contact:null};
  trace[skill.id]={id,x,y,dx,dy,face,hits:[],sounds:[],age:0};
  // Keep the temporary target marker on the selected side, even with the cursor on the test HUD.
  const near=(skill.area??targetsAt)(cast,server.monsters.values(),training.reach).filter(visible)
    .sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y))[0];
  scene.monsters.get(scene.targetedId)?.sprite.setTargeted(false);
  scene.targetedId=near?.id;scene.monsters.get(near?.id)?.sprite.setTargeted(true);
  scene.selfFacing=me.facing=angle;
  scene.facingLockedUntil=now+skill.durationS*1000;
  active=true;buttons.get(skill).dataset.casting='true';skill.begin?.(cast);play('brace');
}
function clear(now){
  settled=now;active=false;trace.seal=null;buttons.get(cast.skill).removeAttribute('data-casting');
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
function resolve(scene,now,beat=0){
  const {server,owner}=local;
  const inReach=(cast.skill.area??targetsAt)(cast,server.monsters.values(),training.reach).filter(visible);
  const mobs=cast.skill.select?.(cast,inReach)??inReach;
  const hits=mobs.map(m=>m.id);
  cast.contact={time:now/1000,hits,points:mobs.map(m=>({x:m.x,y:m.y-29*UNIT}))};
  const log=trace[cast.skill.id];log.hits=hits;log.contact=now/1000-cast.start;
  // Only the fake room touches mock HP. The renderers never test for damage.
  if(!cast.skill.harmless)for(const m of mobs)server.damageMonster(m,training.damage,false,owner,cast.id,beat);
  cast.skill.afterHit?.(scene,cast,mobs,log);
  if(hits.length||cast.skill.groundStrike){
    world.shakeAt=now/1000;world.shakeStrength=cast.skill.shake*(hits.length?1:.55);
  }
  play(hits.length?'impact':'step');
}
function step(scene,now,dir,alive){
  world=scene.world;
  const {server,id}=local,me=server.players.get(id);
  if(!alive||!me||me.hp<=0||scene.town){
    if(active)clear(now);
    if(cast)for(const s of cast.sinks)s.disconnect();
    cast=null;residual.length=0;request=-Infinity;queuedBasic=queuedQ=null;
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
  if(t>=cast.skill.wind&&!cast.driven){cast.driven=true;play('drive')}
  cast.skill.advance?.(cast,t,dir,me);
  if(cast.skill.beats){
    cast.nextBeat??=0;
    while(t>=cast.skill.beats[cast.nextBeat])resolve(scene,now,cast.nextBeat++);
  }else if(t>=cast.skill.impact&&!cast.contact)resolve(scene,now);
  trace[cast.skill.id].age=t;
  scene.predictor.reset(me.x,me.y,now);
  if(t>=cast.skill.durationS)clear(now);
  return true;
}
function ground(c,now,calm,images,bits,scale){
  thrust.ground(c,now,calm,images,bits,scale);
  for(let i=residual.length-1;i>=0;i--){
    const prior=residual[i],age=now-prior.start;
    if(age>=prior.skill.lightS)residual.splice(i,1);
    else prior.skill.ground(c,age,{cast:prior,contact:prior.contact},calm);
  }
  if(!cast)return;
  const t=now-cast.start;
  if(t<0||t>=cast.skill.lightS)return;
  if(cast.contact&&!cast.contact.point){
    // Fix the origin in world space at contact, even across later equipment swaps.
    cast.contact.point=cast.skill.point(cast,bits,scale*UNIT);
    const log=trace[cast.skill.id];log.point=cast.contact.point;log.impactBits=bits;
  }
  cast.calm=calm;
  cast.skill.ground(c,t,{cast,contact:cast.contact},calm);
  if(active)trace.seal={age:t,spin:sealAngle(t,calm),x:cast.x,y:cast.y};
}
function hero(w,c,now,x,y,images,bits,scale,calm){
  if(!active)return thrust.hero(w,c,now,x,y,images,bits,scale,calm);
  if(w.life.kind!=='alive')return false;
  const t=now-cast.start,rig=cast.skill.pose(t,cast.dy,!!cast.contact?.hits.length);
  c.save();c.translate(x,y);c.scale(cast.face*(rig.mirror??1)*scale,scale);
  paintActor(c,cast.skill,t,rig,images,bits,calm,cast.dy);c.restore();
  Object.assign(trace,{action:cast.skill.id,now,x:w.wx,y:w.wy,bits,face:cast.face,combo:null,
    rotation:0,lift:rig.lift??0,hand:rig.right.hand,shield:rig.left.hand,feet:[rig.near.ankle.x,rig.far.ankle.x]});
  return true;
}
function front(c,now,calm,unit){
  thrust.front(c,now,calm,unit);
  const contact=cast?.contact;
  if(!contact?.point||(!cast.skill.groundStrike&&!cast.skill.showOnMiss&&!contact.hits.length))return;
  const age=now-contact.time;
  if(age<0||age>=cast.skill.burstS)return;
  c.save();c.scale(1/unit,1/unit);
  cast.skill.burst(c,age,{point:contact.point,dx:cast.dx,dy:cast.dy,points:contact.points,cast},calm);c.restore();
}
function recoil(c,m,now){
  const h=cast?.contact;
  if(!h||cast.calm||!h.hits.includes(m.id))return;
  const t=now-h.time;
  if(t<0||t>=.323)return;
  if(cast.skill.harmless)return;
  if(cast.skill.recoil)return cast.skill.recoil(c,t,cast);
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
  if(!cast)return base;
  const t=now-cast.start;
  // Keep the name clear of an airborne rig even with optional shake disabled.
  if(cast.skill.label)return Math.max(base,cast.skill.label(t));
  if(calm)return base;
  return Math.max(base,cast.skill.lift*ease((t-.1)/.17)*(1-ease((t-cast.skill.durationS+.114)/.24)));
}
export const rush={get active(){return active||thrust.active},targets,bind,attach,inputs,
  step,ground,hero,front,recoil,coversName,labelLift,holding:now=>active||now-settled<112||thrust.holding(now)};
