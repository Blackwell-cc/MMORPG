// Preview only. This module runs on the FakeLink side, independently of the renderer.
// Use the room's targeting helpers and move table. No new damage or cooldown table.
import {WARRIOR_BASIC_COMBO,WARRIOR_COMBAT,WARRIOR_SKILL1} from '@upclass/shared/data/warrior.ts';
import {SLIME_LEAF} from '@upclass/shared/data/slime.ts';
import {isInArea} from '@upclass/shared/rules/geometry.ts';
import {nextComboIndex,pickLockTarget,pickNearestInReach,rollPlayerDamage,skillReach} from '@upclass/shared/rules/combat.ts';
import {skillMpCost} from '@upclass/shared/rules/mana.ts';

const sessions=new WeakMap();
const cfg=WARRIOR_COMBAT;
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const clock=server=>{
  if(!sessions.has(server))sessions.set(server,{end:-Infinity,index:null,ready:-Infinity,epoch:0});
  return sessions.get(server);
};
export function interrupt(server,now){
  const state=clock(server);
  state.end=now;state.epoch++;
  state.index=null;
}
export function busy(server,now){return now<clock(server).end}
export function sweepArea(p,angle,move=WARRIOR_SKILL1){
  return {shape:'cone',x:p.x,y:p.y,angle,radius:move.beats[0].reach,spread:move.spread};
}
export function inSweep(area,targets){
  return targets.filter(m=>m.hp>0&&m.mode!=='dead'&&isInArea(area,m.x,m.y,SLIME_LEAF.bodyRadius))
    .sort((a,b)=>distance(area,a)-distance(area,b)).slice(0,cfg.maxTargetsPerBeat);
}

export function simulate(server,me,msg,kind,now,actorId,ownerId,draw){
  const state=clock(server),skill=kind==='skill';
  const reject=reason=>server.send(()=>server.emit.emit('rejected',{requestId:msg.requestId,reason}));
  const continuing=msg.reviewContinuation&&!skill&&state.index!==null&&now<=state.end+cfg.comboWindowMs;
  const start=continuing?state.end:Math.max(now,state.end,skill?state.ready:-Infinity);
  if(start-now>cfg.inputBufferMs||now<me.dashUntil)return reject('cooldown');
  const index=skill?null:nextComboIndex({lastIndex:state.index,lastEndsAt:state.end,now:start,
    stageCount:WARRIOR_BASIC_COMBO.length,windowMs:cfg.comboWindowMs});
  const move=skill?WARRIOR_SKILL1:WARRIOR_BASIC_COMBO[index],beat=move.beats[0];
  const epoch=state.epoch;
  state.index=index;state.end=start+move.durationMs;
  const begin=()=>{
    if(epoch!==state.epoch||me.hp<=0)return;
    const alive=[...server.monsters.values()].filter(m=>m.hp>0&&m.mode!=='dead');
    const aim={x:msg.aimX,y:msg.aimY};
    const target=skill?pickNearestInReach(me,alive,skillReach(move),msg.targetId,cfg.reachTolerance):
      pickLockTarget(me,aim,alive,beat.reach,msg.targetId,cfg.reachTolerance);
    const toward=target??aim;
    const angle=Math.atan2(toward.y-me.y,toward.x-me.x);
    me.facing=angle;
    const event={actionId:'a'+(++server.seq),actorId,actorKind:'player',moveId:move.moveId,
      startedAt:start,resolvesAt:start+beat.atMs,requestId:msg.requestId,angle,
      ...(skill?{}:{comboIndex:index}),...(target?{targetId:target.id}:{})};
    server.send(()=>server.emit.emit('action',event));
    if(skill){
      state.ready=start+move.cooldownMs;
      server.setMp(server.mp-skillMpCost(move.moveId));
      draw.start(event,sweepArea(me,angle,move));
    }
    const resolve=()=>{
      if(epoch!==state.epoch||me.hp<=0)return;
      const area=skill?sweepArea(me,angle,move):null;
      const victims=skill?inSweep(area,[...server.monsters.values()]):
        target&&server.monsters.get(target.id)===target&&target.hp>0&&distance(me,target)<=beat.reach+cfg.reachTolerance?[target]:[];
      if(area)draw.contact(event,area,victims.map(m=>m.id));
      for(const m of victims){
        const {damage,critical}=rollPlayerDamage({baseDamage:beat.damage,level:me.level,rng:Math.random,
          criticalChance:cfg.criticalChance,criticalMultiplier:cfg.criticalMultiplier});
        server.damageMonster(m,damage,critical,ownerId,event.actionId,0);
      }
    };
    if(event.resolvesAt<=server.now())resolve();
    else server.later(event.resolvesAt,resolve);
  };
  if(start>now)server.later(start,begin);else begin();
}
