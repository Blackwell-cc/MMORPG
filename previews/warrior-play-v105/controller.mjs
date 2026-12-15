import {rush as old} from '../warrior-play-v102b/controller.mjs';
import {registerStrike} from '../warrior-play-v101/controller.mjs';
import {WARRIOR_SKILL1} from '@upclass/shared/data/warrior.ts';
import {PLAYER} from '@upclass/shared/data/player.ts';
import {guarding} from '../warrior-play-v103/moves.mjs';
import {ease} from '../warrior-play-v99f/ink.mjs';
import {moves,library,pose,origin,targets,group,kit} from './moves.mjs';
import {paintTrail,paintEdge,paintFloor,paintRelease} from './effects.mjs';
import {paintAuras,paintProc,adorn} from './passives.mjs';
import {createClass} from './room.mjs';
import {panel} from './panel.mjs';
import {cue} from './sound.mjs';

let s,scene,tr,ui,queued=false;
let job=new URLSearchParams(location.search).get('job')==='royal'?'royal':'master';
const voices=new Set();
function feedback(e){
  ui?.pulse(e.key,s);
  const w=scene?.world,a=w?.audio;
  if(!a||w.muted||a.state==='closed'||moves[e.key]||e.key==='spark')return;
  voices.add(cue(e.key,a,'proc',a.currentTime));
}
function mute(){
  for(const bus of voices)bus.disconnect();
  voices.clear();
}
for(const [id,spec] of Object.entries(moves)){
  const {key,name}=library[id],harmless=['tempo','oath','muster','command','rampart','safeguard','honed'].includes(id);
  registerStrike({
    ...spec,id,key,name,prefix:'class3-'+id,burstS:1.02,groundStrike:!harmless,harmless,showOnMiss:true,
    pose:(t,dy)=>pose(id,t,dy),point:(...p)=>origin(id,...p),
    trail:(...p)=>paintTrail(id,...p),ground:(...p)=>paintFloor(id,...p),
    edge:(...p)=>paintEdge(id,...p),burst:(...p)=>paintRelease(id,...p),
    area:(c,mobs)=>targets(id,c,mobs),select:(c,list)=>group(id,list),
    consume:()=>kit(id)!==job||id==='rampart'&&s?.release(),
    begin:c=>s.begin(id,c),advance:id==='cross'?(c,t)=>s.advance(c,t):null,
    chain:(c,t)=>s.chain(c,t),
    afterHit:(_g,c,mobs,log)=>s.apply(id,c,mobs,log),
    audio:(a,kind,when,pan)=>cue(id,a,kind,when,pan)
  });
}
export const rush=Object.assign(Object.create(old),{
  targets:[[107,-3],[187,-18],[305,5],[167,157],[177,-151],[-203,65],[-104,-194]],
  bind(server,...args){
    old.bind(server,...args);
    s=createClass(server,...args,job,feedback);
  },
  attach(legacy,trace,...args){
    old.attach(legacy,trace,...args);tr=trace;
    ui=panel(legacy,job,{
      sweep(){queued=true},
      change(next){
        if(!s||old.active||old.scheduled||!['idle','jog','walk','run'].includes(tr.action))return false;
        s.reset();mute();s.choose(next);job=next;return true;
      },
      danger(){scene?.world.unlockAudio();s?.danger()},
      drill(){scene?.world.unlockAudio();s?.drill()},
      unlock(){scene?.world.unlockAudio()}
    });
  },
  inputs(g,skill,now){
    const next=queued?WARRIOR_SKILL1.moveId:skill;queued=false;
    return old.inputs(g,next,now);
  },
  step(g,now,dir,live){
    scene=g;
    if(!live||g.town||g.world.muted)mute();
    if(voices.size>24)voices.delete(voices.values().next().value);
    s.step(now,dir,live&&!g.town,now>=g.selfAttackUntil);
    const lock=old.step(g,now,dir,live);
    if(s.guard&&(g.dash.dashing(now)||['thrust','cleave','bash'].includes(tr.action)))s.release();
    ui.update(s,tr);
    tr.school={job,guard:!!s.guard,reflect:s.reflect,ward:s.wards.size,charge:s.charge,
      honed:s.honed>s.now(),pursuit:s.run>s.now(),hp:s.me.hp,counts:s.counts,chain:s.stored,poise:s.steady,stand:s.stand>s.now(),tempo:s.tempo>s.now(),return:s.mirror};
    return lock;
  },
  incoming:(m,p,raw)=>s.incoming(m,p,raw),awake:m=>s.awake(m),focus:m=>s.focus(m),
  pullSpeed:m=>s.awake(m)?PLAYER.walkSpeed:undefined,
  pace:(normal,walk)=>s?s.pace(normal,walk):normal,
  look(face){const d=s?.guard?.dir;return d&&Math.abs(d.x)>.07?Math.sign(d.x):face},
  stance(rig,t,action){
    if(!s||['basic','skill','dash'].includes(action))return rig;
    const k=s.guard?1:1-ease((t-s.releaseAt)/.157);
    const brace=Math.sin(Math.min(1,Math.max(0,(t-s.brace)/s.recovery))*Math.PI);
    if(k||brace>1e-5)return guarding(rig,Math.max(k,brace*.45),Math.max(brace,s.kick()),action!=='idle');
    return rig;
  },
  onRig(c,t,rig,bits,action,calm){
    if(s)adorn(c,t,{rig,bits,charge:s.stored?3:s.charge,buff:s.honed>s.now(),reflect:s.mirror||s.reflect},calm);
  },
  front(c,t,calm,unit){
    old.front(c,t,calm,unit);
    if(!s?.me.hp||!scene||scene.town)return;
    c.save();c.scale(1/unit,1/unit);
    paintAuras(c,t,{state:s},calm);
    for(const event of s.events)paintProc(c,t-event.t,{event},calm);
    c.restore();
  }
});
