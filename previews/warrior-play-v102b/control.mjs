// Local FakeLink only. Reuse the Leaf Slime study's stun interval and the
// practice room's melee reach for displacement. No new combat table.
import {moveBody} from '@upclass/shared/rules/collision.ts';
import {SLIME_LEAF} from '@upclass/shared/data/slime.ts';
import {WARRIOR_BASIC_COMBO} from '@upclass/shared/data/warrior.ts';
import leaf from '../../data/Monster/leaf-slime.json' with {type:'json'};
import {clamp} from '../warrior-play-v99f/ink.mjs';

export const stunMs=leaf.design.combat.shield.stunMs,flightMs=282;
export const shove=WARRIOR_BASIC_COMBO[0].beats[0].reach;
export function createControl(server,map,move=moveBody){
  const states=new Map(),tick=server.tickMonster.bind(server);
  function valid(state,now){
    return now<state.until&&state.mob.hp>0&&state.mob.mode!=='dead'&&server.monsters.get(state.mob.id)===state.mob;
  }
  function stateOf(id,now=server.now()){
    const s=states.get(id);
    if(s&&!valid(s,now)){states.delete(id);return}
    return s;
  }
  function moveTo(s,now){
    const k=clamp((now-s.start)/flightMs);
    const goal=shove*(1-(1-k)**3);
    const m=s.mob;
    // Substep so even a single delayed frame respects walls, river and map bounds.
    while(goal-s.distance>.00001){
      const d=Math.min(5,goal-s.distance);
      const p=move(map,m.x,m.y,s.dx*d,s.dy*d,SLIME_LEAF.bodyRadius);
      m.x=p.x;m.y=p.y;s.distance+=d;
    }
  }
  server.tickMonster=function(id,m,now,dt){
    const s=states.get(id);
    if(s&&s.mob===m&&m.hp>0&&m.mode!=='dead')moveTo(s,now);
    if(stateOf(id,now))return;
    tick(id,m,now,dt);
  };
  function apply(scene,cast,mobs,log){
    const start=server.now();log.stunned=[];
    for(const m of mobs){
      if(m.hp<=0||m.mode==='dead')continue;
      const brain=server.brains.get(m.id);
      const action=brain.slam?.actionId;
      brain.slam=undefined;
      m.mode='wander';
      const angle=Math.atan2(m.y-cast.y,m.x-cast.x);
      const s={mob:m,start,until:start+stunMs,action,dx:Math.cos(angle),dy:Math.sin(angle),distance:0};
      states.set(m.id,s);log.stunned.push(m.id);
    }
    update(scene);
  }
  function update(scene,now){
    for(const id of states.keys()){
      const s=stateOf(id);
      if(!s)continue;
      // Also catch a pending telegraph delivered just after the real interruption.
      const pending=scene.telegraphs.get(s.action);
      if(pending){pending.handle.destroy();scene.telegraphs.delete(s.action)}
      const view=scene.world.monsters.get(id);
      if(view){
        view.slam=undefined;view.bump=undefined;
        // The default interpolation lags behind the first part of this short impulse.
        if(now!==undefined)view.moveTo(s.mob.x,s.mob.y,now/1000);
      }
    }
  }
  return {apply,update,stateOf,states};
}
