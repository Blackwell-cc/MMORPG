import {tonicActive,tonicBonus} from "../warrior-play-v107/buffs.mjs";
import {value,learned,book,demoDamage,guardSecs,valorSecs,edgeHits} from "../warrior-play-v107/training.mjs";
// Runtime for a single local training session. No imports from the production server.
import {moveBody} from '@upclass/shared/rules/collision.ts';
import {WARRIOR_BASIC_COMBO} from '@upclass/shared/data/warrior.ts';
import {PLAYER} from '@upclass/shared/data/player.ts';
import {makeWard,mitigate} from './ward.mjs';
import {moves,inside} from '../warrior-play-v103/moves.mjs';
import {ease,clamp} from '../warrior-play-v99f/ink.mjs';

const first=WARRIOR_BASIC_COMBO[0].beats[0];
const d=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const percent=id=>value(id)/100;
const alive=m=>m&&m.hp>0&&m.mode!=='dead';
const direction=a=>({x:Math.cos(a),y:Math.sin(a)});
// Durations from the existing mock skill descriptions. No server balance is authored here.
export const times={rally:4,valor:10,quake:4,rest:5,riposte:4};
export function createTrial(server,map,radius,id,owner,notify){
  const me=server.players.get(id);
  const s={me,walkSpeed:PLAYER.walkSpeed,server,id,owner,time:0,guard:null,combo:0,contact:0,nextHeal:Infinity,ready:0,
    mobs:new Map(),party:new Map(),events:[],counts:{},basicIds:new Set(),refunded:new Set(),
    kick:-10,block:-10,heart:false,flashes:{}};
  const seconds=()=>server.now()/1000;
  function feedback(key,data={}){
    const entry={key,t:s.time,x:me.x,y:me.y,...data};
    s.events.push(entry);
    if(s.events.length>52)s.events.shift();
    s.counts[key]=(s.counts[key]||0)+1;
    s.flashes[key]=s.time;
    notify(key,entry);return entry;
  }
  function combat(){
    s.contact=seconds();s.nextHeal=s.contact+times.rest;
  }
  function step(now,dir,aliveHere){
    s.time=now/1000;
    const nowS=seconds();if(!learned('guard'))s.guard=null;if(!learned('valor'))s.party.clear();if(!learned('riposte'))s.ready=0;if(!learned('edge'))s.combo=0;
    const boostedHp=tonicActive(nowS);if(s.heart!==book.rank('heart')||boostedHp!==s.tonic){s.tonic=boostedHp;
      const extra=Math.round((me.maxHp-(s.hpExtra||0))*(percent('heart')+(boostedHp?tonicBonus/100:0)));
      const gainedHeart=book.rank('heart')>Number(s.heart);const diff=extra-(s.hpExtra||0);me.maxHp+=diff;if(me.hp>0)me.hp=Math.min(me.maxHp,Math.max(1,me.hp+diff));s.hpExtra=extra;s.heart=book.rank('heart');
      if(gainedHeart)feedback('heart',{extra});
    }
    s.events=s.events.filter(e=>s.time-e.t<2.1);
    for(const [m,status] of s.mobs){
      if(!alive(m)||server.monsters.get(m.id)!==m||Math.max(status.called||0,status.cracked||0,status.drill||0)<=nowS)s.mobs.delete(m);
    }
    for(const [player,end] of s.party)if(end<=nowS||player.hp<=0)s.party.delete(player);
    if(!aliveHere||me.hp<=0){
      s.guard=null;s.ready=0;s.nextHeal=Infinity;s.combo=0;s.events.length=0;s.mobs.clear();s.party.clear();return;
    }
    if(s.guard&&(nowS>=s.guard.until||book.rank('guard')!==s.guard.rank))s.guard=null;
    if(s.ready&&s.ready<=nowS)s.ready=0;
    if(learned('breather')&&nowS>=s.nextHeal&&me.hp<me.maxHp){
      const engaged=[...server.monsters.values()].some(m=>alive(m)&&(m.mode==='windup'||m.mode==='chase')&&d(m,me)<moves.rally.range);
      if(!engaged){
        const hp=me.hp;
        me.hp=Math.min(me.maxHp,me.hp+Math.ceil(me.maxHp*percent('breather')));
        feedback('breather',{amount:me.hp-hp});
      }
      s.nextHeal=nowS+times.rest;
    }
  }
  function incoming(m,p,amount){
    if(p!==me)return amount;
    combat();
    const blocked=!!s.guard&&seconds()<s.guard.until;
    s.kick=s.time;
    const result=blocked?mitigate(amount,s.guard):amount;
    s.lastHit={raw:amount,result,def:blocked?s.guard.def:100};
    if(blocked){s.block=s.time;feedback('block',{dir:direction(Math.atan2(m.y-p.y,m.x-p.x))})}
    if(learned('steadfast')&&p.hp>result)feedback('steadfast',{blocked});
    return result;
  }
  // This room has no normal stagger lock. Use the skill card's recovery factor on the rig.
  function recoil(){
    const u=clamp((s.time-s.kick)/(.32*(1-percent('steadfast'))));
    return Math.sin(u*Math.PI)*(1-u*.5);
  }
  function status(m){
    if(!s.mobs.has(m))s.mobs.set(m,{});
    return s.mobs.get(m);
  }
  function awake(m,now){
    const rec=s.mobs.get(m);
    if(server.brains.get(m.id)?.slam){
      if(rec)rec.drill=0;
      return true;
    }
    return !!rec&&Math.max(rec.called||0,rec.drill||0)>now/1000;
  }
  function focus(m,now){return awake(m,now)&&alive(me)?me:undefined}
  function drill(){
    if(me.hp<=0)return;
    const m=[...server.monsters.values()].filter(alive).sort((a,b)=>d(a,me)-d(b,me))[0];
    if(!m)return;
    // Allow one normally telegraphed attack from the closest dummy. No staged hit.
    const brain=server.brains.get(m.id);
    if(!brain.slam){
      status(m).drill=seconds()+times.rally;brain.slamReadyAt=server.now();
      feedback('drill',{target:m.id});
    }
  }
  function begin(key,cast){
    cast.last=0;cast.origin={x:cast.x,y:cast.y};
    cast.roster=[];
  }
  function apply(key,cast,mobs,log){
    const now=seconds();
    const targetList=mobs.map(m=>m.id);
    if(key==='guard'){
      if(!learned('guard')||me.hp<=0)return;
      s.guard=makeWard(now,s.time,book.rank('guard'),value('guard'),guardSecs());
      if(learned('pace'))s.counts.pace=(s.counts.pace||0)+1;
    }else if(key==='rally'){
      for(const m of mobs){
        const entry=status(m);
        entry.called=now+times.rally;entry.mark=s.time;
        m.facing=Math.atan2(me.y-m.y,me.x-m.x);
      }
    }else if(key==='quake'){
      for(const m of mobs)if(alive(m))status(m).cracked=now+times.quake;
    }else if(key==='valor'){
      for(const p of server.players.values()){
        if(inside('valor',cast,p)){
          s.party.set(p,now+valorSecs());cast.roster.push(p.id);
        }
      }
      log.allies=cast.roster;
    }else if(key==='storm'){
      (log.waves??=[]).push({at:log.contact,hits:targetList,x:me.x,y:me.y});
    }
    log.impact={x:cast.x,y:cast.y};
    feedback(key,{targets:targetList});
  }
  function advance(cast,t,dir){
    const dt=clamp((Math.min(t,1.13)-Math.max(.11,cast.last)));
    cast.last=t;
    if(!dt||(!dir.x&&!dir.y))return;
    const a=Math.atan2(dir.y,dir.x);
    const n=Math.ceil(dt*PLAYER.walkSpeed/6);
    for(let i=0;i<n;i++){
      const dist=dt*PLAYER.walkSpeed/n;
      const p=moveBody(map,me.x,me.y,Math.cos(a)*dist,Math.sin(a)*dist,radius);
      me.x=p.x;me.y=p.y;
    }
    cast.x=me.x;cast.y=me.y;
  }
  server.reviewAction=e=>{
    if(e.moveId==='warrior.skill1')s.sweepId=e.actionId;if(e.moveId==='warrior.basic'){
      s.basicIds.add(e.actionId);
      if(s.basicIds.size>24)s.basicIds.delete(s.basicIds.values().next().value);
    }
  };
  const damage=server.damageMonster.bind(server);
  server.damageMonster=(m,raw,crit,by,action,index)=>{
    if(!alive(m))return;
    const self=by===owner;
    const basic=self&&s.basicIds.delete(action);
    const interrupt=self&&action.startsWith('v101-')&&server.brains.get(m.id)?.slam;
    const from=self?me:[...server.players.values()].find(p=>p.id===by);
    const boosted=from&&s.party.get(from)>seconds();
    let total=raw*(self?demoDamage(action,s.sweepId===action):1)*(boosted?1+percent('valor'):1);
    if(self){
      combat();
      if(basic&&s.ready>seconds()){
        s.ready=0;total*=1+percent('riposte');
        feedback('counter',{x:m.x,y:m.y,dir:direction(me.facing)});
      }
    }
    damage(m,Math.round(total),crit,by,action,index);
    if(!self)return;
    if(learned('riposte')&&interrupt&&alive(m)){
      s.ready=seconds()+times.riposte;feedback('riposte');
    }
    if(learned('hunt')&&!alive(m)&&!s.refunded.has(action)){
      s.refunded.add(action);if(s.refunded.size>32)s.refunded.delete(s.refunded.values().next().value);
      const mp=server.mp;server.setMp(mp+value('hunt'));
      feedback('hunt',{amount:server.mp-mp});
    }
    if(learned('edge')&&basic&&++s.combo>=edgeHits()){
      s.combo=0;
      const next=[...server.monsters.values()].filter(o=>o!==m&&alive(o)&&d(o,m)<=moves.storm.range*2)
        .sort((a,b)=>d(m,a)-d(m,b))[0];
      if(next){
        feedback('edge',{x:m.x,y:m.y,to:{x:next.x,y:next.y}});
        server.damageMonster(next,Math.round(first.damage*percent('edge')),false,owner,action,index+1);
      }
    }
  };
  return Object.assign(s,{step,incoming,recoil,drill,awake,focus,begin,apply,advance,seconds});
}
