import {rush as old} from '../warrior-play-v102/controller.mjs';
import {tuneStrike} from '../warrior-play-v101/controller.mjs';
import {wind,impact,durationS,jumpPose,liftLabel,area} from './motion.mjs';
import {paintQuake,trail,blade,paintRocks,burstS,durationS as lightS} from './quake.mjs';
import {edgeShield,paintAegis,paintStun,burstS as auraS} from './aegis.mjs';
import {createControl,flightMs} from './control.mjs';
import {clamp} from '../warrior-play-v99f/ink.mjs';
import {quakeSound} from './sound.mjs';
import './trial.css';

let control,server,world,calmMode;
tuneStrike('bash',{
  edge:edgeShield,burst:paintAegis,burstS:auraS,showOnMiss:true,
  afterHit:(...args)=>control.apply(...args)
});
tuneStrike('cleave',{
  hint:'T กระแทกโล่  ·  G ผ่าหนัก  ·  WASD เลือกทิศ  ·  F7 เสียง',
  wind,impact,durationS,audio:quakeSound,pose:jumpPose,area,select:null,label:liftLabel,
  ground:paintQuake,trail,edge:blade,burst:paintRocks,burstS,lightS
});
// Preserve the inherited active getter. Only this version moves the practice slimes.
export const rush=Object.assign(Object.create(old),{
  targets:[[98,-6],[124,154],[205,-124],[311,-263],[461,10],[-131,13]],
  bind(s,map,...rest){
    old.bind(s,map,...rest);server=s;control=createControl(s,map);
  },
  step(scene,now,...rest){
    world=scene.world;control.update(scene,now);
    return old.step(scene,now,...rest);
  },
  ground(c,now,calm,...rest){
    calmMode=calm;old.ground(c,now,calm,...rest);
  },
  recoil(c,m,now){
    old.recoil(c,m,now);
    const s=control?.stateOf(m.id);
    if(!s||calmMode)return;
    const k=clamp((server.now()-s.start)/flightMs),up=4*k*(1-k);
    c.translate(0,-up*22);c.rotate(s.dx*up*.19);
    c.scale(1+.08*k,1-.12*k);
  },
  coversName(m,now){return control?.stateOf(m.id)||old.coversName(m,now)},
  front(c,now,calm,unit){
    old.front(c,now,calm,unit);
    if(!world||!control)return;
    for(const s of control.states.values()){
      const view=world.monsters.get(s.mob.id);
      if(view?.alive&&s.mob.hp>0)paintStun(c,(server.now()-s.start)/1000,view,calm);
    }
  }
});
