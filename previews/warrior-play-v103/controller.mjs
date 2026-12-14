import {rush as previous} from '../warrior-play-v102b/controller.mjs';
import {registerStrike} from '../warrior-play-v101/controller.mjs';
import {moves,pose,inside,origin,guarding} from './moves.mjs';
import {createTrial} from './room.mjs';
import {cue} from './sound.mjs';
import {ground,edge,burst,persistent,markers,stormFront} from './effects.mjs';
import {adorn,paintPassive,colors} from './passives.mjs';
import {panel} from './panel.mjs';
import {ease} from '../warrior-play-v99f/ink.mjs';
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
  const [,wind,impact,durationS]=spec.times;
  const harmless=['guard','rally','valor'].includes(id);
  registerStrike({
    id,key:spec.key,name:skills[id].name,prefix:'trial-'+id,wind,impact,durationS,lightS:spec.tail,
    shake:spec.shake,lift:id==='rally'?157:id==='valor'?83:41,burstS:.74,
    pose:t=>pose(id,t),point:(cast,bits,scale)=>origin(id,cast,bits,scale),
    ground:(...args)=>ground(id,...args),edge:(...args)=>edge(id,...args),burst:(...args)=>burst(id,...args),
    area:(cast,mobs)=>id==='valor'?[]:[...mobs].filter(m=>inside(id,cast,m)),
    harmless,groundStrike:!harmless,showOnMiss:true,beats:spec.beats,
    consume:()=>id==='guard'&&state?.endGuard(),
    begin(cast){state.begin(id,cast);if(id==='storm')stormAt=cast.start},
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
    if(state.guard&&(g.dash.dashing(now)||tr.action==='thrust'||['bash','cleave'].includes(tr.action)))state.endGuard();
    ui.update(state,tr);
    tr.academy={counts:state.counts,guard:!!state.guard,ready:!!state.ready,chain:state.combo,
      party:state.party.size,mp:state.server.mp,hp:state.me.hp,maxHp:state.me.maxHp};
    return result;
  },
  incoming:(m,p,raw)=>state.incoming(m,p,raw),
  awake:(m,now)=>state.awake(m,now),
  focus:(m,now)=>state.focus(m,now),
  pullSpeed:(m,now)=>state.awake(m,now)?state.walkSpeed:undefined,
  pace:(base,walk)=>state?state.pace(base,walk):base,
  look(face){const dir=state?.guard?.dir;return dir&&Math.abs(dir.x)>.07?Math.sign(dir.x):face},
  stance(rig,now,action){
    if(!state||['basic','skill','dash'].includes(action))return rig;
    const k=state.guard?1:1-ease((now-state.release)/.166),hit=state.recoil();
    return k||hit?guarding(rig,Math.max(k,hit*.36),hit,action!=='idle'):rig;
  },
  onRig(c,t,rig,bits,action,calm){
    if(state)adorn(c,t,{rig,bits,ready:!!state.ready,guard:!!state.guard,flash:state.recoil()},calm);
  },
  front(c,now,calm,unit){
    previous.front(c,now,calm,unit);
    if(!state?.me.hp||!scene||scene.town)return;
    c.save();c.scale(1/unit,1/unit);
    const age=now-stormAt;
    if(age>=0&&age<moves.storm.times[3])stormFront(c,age,state.me.x,state.me.y,calm);
    persistent(c,state,calm);markers(c,state,calm);
    for(const e of state.events)paintPassive(c,now-e.t,{event:e,actor:state.me},calm);
    c.restore();
  }
});
