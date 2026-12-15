import {rush as previous} from '../warrior-play-v102b/controller.mjs';
import {registerStrike} from '../warrior-play-v101/controller.mjs';
import {moves,pose,inside,origin,guarding} from '../warrior-play-v103/moves.mjs';
import {createTrial} from './room.mjs';
import {cue} from '../warrior-play-v103/sound.mjs';
import {ground,edge,burst,persistent,markers,stormFront} from '../warrior-play-v103/effects.mjs';
import {adorn,paintPassive,colors} from '../warrior-play-v103/passives.mjs';
import {panel} from '../warrior-play-v107/field.mjs';
import {ease} from '../warrior-play-v99f/ink.mjs';
import {book,value,burstTimes} from '../warrior-play-v107/training.mjs';
import {times,duration,wardPose} from './ward.mjs';
import {shieldSocket} from '../warrior-play-v101/motion.mjs';
import {paintCast,paintSigil,paintShell,paintEdge} from './aegis.mjs';
import {chime} from './chime.mjs';
import {WARRIOR_SKILL1} from '@upclass/shared/data/warrior.ts';
import {skills} from '../skills/rules.mjs';

let state,scene,tr,ui,pendingSweep=false,stormAt=-10;
const buses=new Set();
function feedback(key,e){
  ui?.pulse(key,state);
  const w=scene?.world,a=w?.audio;
  if(!a||w.muted||a.state==='closed'||!(colors[key]||key==='drill'))return;
  const bus=cue(key,a,'proc',a.currentTime);
  buses.add(bus);
}
function stopCues(){
  for(const b of buses)b.disconnect();
  buses.clear();
}
for(const [id,spec] of Object.entries(moves)){
  if(id==='guard'){
    const [,wind,impact]=times;
    let haste=0;
    registerStrike({
      id,key:'B',name:skills.guard.name,prefix:'trial-guard',wind,impact,
      get durationS(){return duration(haste)},lightS:times[3],shake:0,lift:0,burstS:0,
      label:t=>159*ease((t-.18)/.32)*(1-ease((t-1.19)/.34)),
      pose:t=>wardPose(t,haste),
      point(cast,bits,scale){
        const h=shieldSocket(wardPose(impact),bits).center;
        return {x:cast.x+h.x*cast.face*scale,y:cast.y+h.y*scale};
      },
      ground:paintCast,edge:paintEdge,burst(){},area:()=>[],harmless:true,groundStrike:false,
      begin(cast){state.begin(id,cast)},
      prepare(){haste=value('pace')},
      afterHit:(_scene,cast,mobs,log)=>state.apply(id,cast,mobs,log),
      audio:(a,kind,when,pan)=>chime(a,kind,when,pan)
    });
    continue;
  }
  const [,wind,impact,durationS]=spec.times;
  const harmless=['rally','valor'].includes(id);
  registerStrike({
    id,key:spec.key,name:skills[id].name,prefix:'trial-'+id,wind,impact,durationS,lightS:spec.tail,
    shake:spec.shake,lift:id==='rally'?157:id==='valor'?83:41,burstS:.74,
    pose:t=>pose(id,t),point:(cast,bits,scale)=>origin(id,cast,bits,scale),
    ground:(...args)=>ground(id,...args),edge:(...args)=>edge(id,...args),burst:(...args)=>burst(id,...args),
    area:(cast,mobs)=>id==='valor'?[]:[...mobs].filter(m=>inside(id,cast,m)),
    harmless,groundStrike:!harmless,showOnMiss:true,beats:spec.beats,
    begin(cast){state.begin(id,cast);if(id==='storm'){cast.skill.beats=burstTimes();stormAt=cast.start}},
    advance:id==='storm'?(...args)=>state.advance(...args):null,
    afterHit:(_scene,cast,mobs,log)=>state.apply(id,cast,mobs,log),
    audio:(a,kind,when,pan)=>cue(id,a,kind==='step'?'impact':kind,when,pan)
  });
}
export const rush=Object.assign(Object.create(previous),{
  bind(server,...args){
    previous.bind(server,...args);
    state=createTrial(server,...args,feedback);
  },
  attach(legacy,trace,...rest){
    previous.attach(legacy,trace,...rest);tr=trace;
    ui=panel(legacy,{
      sweep(){pendingSweep=true},
      drill(){scene?.world.unlockAudio();state?.drill()},
      unlock(){scene?.world.unlockAudio()}
    });
  },
  inputs(g,skill,now){
    if(skill&&skill!==WARRIOR_SKILL1.moveId){ui.castId(skill);skill=undefined}
    const key=pendingSweep?WARRIOR_SKILL1.moveId:skill;
    pendingSweep=false;
    return previous.inputs(g,key,now);
  },
  step(g,now,dir,live){
    scene=g;
    if(!live||g.town||g.world.muted)stopCues();
    if(buses.size>20)buses.delete(buses.values().next().value);
    state.step(now,dir,live&&!g.town);
    const result=previous.step(g,now,dir,live);
    if(!live||g.town)stormAt=-10;
    ui.update(state,tr,g);
    tr.training={ranks:book.ranks,spent:book.spent()};
    tr.aegis={def:state.guard?.def??100,ward:state.guard,last:state.lastHit};
    tr.academy={counts:state.counts,guard:!!state.guard,ready:!!state.ready,chain:state.combo,
      party:state.party.size,mp:state.server.mp,hp:state.me.hp,maxHp:state.me.maxHp};
    return result;
  },
  incoming:(m,p,raw)=>state.incoming(m,p,raw),
  awake:(m,now)=>state.awake(m,now),
  focus:(m,now)=>state.focus(m,now),
  pullSpeed:(m,now)=>state.awake(m,now)?state.walkSpeed:undefined,
  pace:base=>base,
  look:face=>face,
  stance(rig,now,action){
    if(!state||['basic','skill','dash'].includes(action))return rig;
    const hit=state.recoil();
    return hit?guarding(rig,hit*.36,hit,action!=='idle'):rig;
  },
  ground(c,now,calm,...args){
    previous.ground(c,now,calm,...args);
    if(state?.guard)paintSigil(c,now-state.guard.start,wardParams(),calm);
  },
  onRig(c,t,rig,bits,action,calm){
    if(state)adorn(c,t,{rig,bits,ready:!!state.ready,guard:false,flash:state.recoil()},calm);
  },
  front(c,now,calm,unit){
    previous.front(c,now,calm,unit);
    if(!state?.me.hp||!scene||scene.town)return;
    c.save();c.scale(1/unit,1/unit);
    const age=now-stormAt;
    if(age>=0&&age<moves.storm.times[3])stormFront(c,age,state.me.x,state.me.y,calm);
    if(state.guard)paintShell(c,now-state.guard.start,wardParams(),calm);
    persistent(c,state.guard?{...state,guard:null}:state,calm);markers(c,state,calm);
    for(const e of state.events)paintPassive(c,now-e.t,{event:e,actor:state.me},calm);
    c.restore();
  }
});

function wardParams(){
  const {me,guard,block,time}=state;
  return {x:me.x,y:me.y,left:guard.until-state.seconds(),rank:guard.rank,hitAge:time-block};
}
