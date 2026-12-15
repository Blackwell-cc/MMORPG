// Isolated FakeLink effects. This is a timing/feedback study, never a combat table.
import {moveBody} from '@upclass/shared/rules/collision.ts';
import {WARRIOR_BASIC_COMBO,WARRIOR_COMBAT} from '@upclass/shared/data/warrior.ts';
import {PLAYER} from '@upclass/shared/data/player.ts';
import {SLIME_LEAF} from '@upclass/shared/data/slime.ts';
import {ease,clamp} from '../warrior-play-v99f/ink.mjs';
import {moves,melee,span} from './moves.mjs';

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const living=m=>m?.hp>0&&m.mode!=='dead';
const direction=a=>({x:Math.cos(a),y:Math.sin(a)});
const base=[...WARRIOR_BASIC_COMBO];
const speed=ms=>Math.round(ms*.8);
const quick=base.map(m=>({...m,durationMs:speed(m.durationMs),cooldownMs:speed(m.cooldownMs),
  beats:m.beats.map(b=>({...b,atMs:speed(b.atMs),swingAtMs:speed(b.swingAtMs)}))}));
const tickRate=PLAYER.walkSpeed;
export function guards(guard,me,p,m){
  if(!guard)return false;
  const {x,y}=guard.dir;
  const side=(p.x-me.x)*x+(p.y-me.y)*y;
  return (m.x-me.x)*x+(m.y-me.y)*y>=0&&side<=1&&dist(me,p)<=melee;
}
function move(map,p,dx,dy,radius){
  const n=Math.ceil(Math.hypot(dx,dy)/5);
  for(let i=0;i<n;i++){
    const next=moveBody(map,p.x,p.y,dx/n,dy/n,radius);
    p.x=next.x;p.y=next.y;
  }
}
export function createClass(server,map,radius,id,owner,job,notify){
  const me=server.players.get(id),now=()=>server.now()/1000;
  const s={server,me,job,now,time:0,counts:{},flashes:{},events:[],guard:null,wards:new Map(),
    pulls:new Map(),drills:new Map(),charge:0,comboEnd:0,honed:0,run:0,reflect:false,brace:-10,lastBlock:-10,releaseAt:-10};
  let lastAction='',cast=null,fast=false;
  const basics=new Set();
  function tempo(on){
    if(fast===on)return;
    // Only the local preview imports this instance. Use replacement rows so an
    // already queued swing keeps its original key times through buff expiry.
    fast=on;WARRIOR_BASIC_COMBO.splice(0,base.length,...(on?quick:base));
  }
  function event(key,detail={}){
    const e={key,t:s.time,x:me.x,y:me.y,...detail};
    s.flashes[key]=s.time;s.counts[key]=(s.counts[key]||0)+1;
    s.events.push(e);notify(e);
  }
  function release(){
    if(!s.guard)return false;
    s.releaseAt=s.time;s.guard=null;return true;
  }
  function reset(){
    s.guard=cast=null;s.reflect=false;s.honed=s.run=s.charge=s.comboEnd=0;s.brace=s.lastBlock=s.releaseAt=-10;
    s.wards.clear();s.pulls.clear();s.drills.clear();s.events.length=0;s.flashes={};basics.clear();tempo(false);
  }
  function step(ms,dir,live,free){
    const time=now();s.time=ms/1000;
    if(!live||!living(me)){reset();return}
    if(s.honed<=time&&free)tempo(false);
    if(s.guard){
      if(s.guard.end<=time)release();
      else if(dir.x||dir.y)s.guard.dir=direction(Math.atan2(dir.y,dir.x));
    }
    if(s.charge<3&&s.comboEnd<time)s.charge=0;
    s.events=s.events.filter(e=>s.time-e.t<1.5);
    for(const [p,end] of s.wards)if(p.hp<=0||end<=time)s.wards.delete(p);
    for(const [m,end] of s.drills)if(end<=time||!living(m)||server.monsters.get(m.id)!==m)s.drills.delete(m);
    for(const [m,p] of s.pulls){
      if(!living(m)||server.monsters.get(m.id)!==m||time>=p.end){s.pulls.delete(m);continue}
      const part=ease((time-p.start)/.404),amount=part-p.part;
      if(amount>0)move(map,m,p.dx*amount,p.dy*amount,SLIME_LEAF.bodyRadius);
      p.part=part;
    }
  }
  function drill(){
    if(!living(me))return;
    const m=[...server.monsters.values()].filter(living).sort((a,b)=>dist(me,a)-dist(me,b))[0];
    if(!m)return;
    const brain=server.brains.get(m.id);
    if(brain&&!brain.slam){
      s.drills.set(m,now()+4);brain.slamReadyAt=server.now();event('drill',{id:m.id});
    }
  }
  function awake(m){
    if(server.brains.get(m.id)?.slam){s.drills.delete(m);return true}
    return s.drills.has(m)||s.pulls.has(m);
  }
  function incoming(m,p,raw){
    let result=raw;
    if(guards(s.guard,me,p,m)){
      s.lastBlock=s.time;
      event('block',{x:p.x,y:p.y,dir:s.guard.dir});
      if(!s.reflect){s.reflect=true;event('guardlight')}
      // For visual review one intercepted hit fully deflects. No live mitigation formula.
      result=0;
    }else if(s.wards.get(p)>now()){
      s.wards.delete(p);event('absorb',{x:p.x,y:p.y});result=0;
    }
    if(s.job==='paladin'&&p===me){s.brace=s.time;event('anchor')}
    return result;
  }
  function begin(key,c){
    release();cast=c;c.kind=key;c.from={x:c.x,y:c.y};c.progress=0;
    if(s.job==='blade'&&key!=='honed'&&s.charge>=3){
      c.charged=true;s.charge=0;event('release');
    }
    if(key==='dawn'&&s.reflect){c.charged=true;s.reflect=false;event('release')}
  }
  function advance(c,t){
    const part=ease((t-.107)/.221),amount=melee*.68*(part-c.progress);
    if(amount>0)move(map,me,c.dx*amount,c.dy*amount,radius);
    c.progress=part;c.x=me.x;c.y=me.y;
  }
  function apply(key,c,mobs,log){
    const time=now();
    const hits=mobs.map(m=>m.id);
    (log.waves??=[]).push({at:log.contact,hits,x:c.x,y:c.y});
    log.charged=!!c.charged;
    if(key==='honed'){s.honed=time+span.honed;tempo(true)}
    if(key==='rampart')s.guard={start:s.time,end:time+span.rampart,dir:{x:c.dx,y:c.dy}};
    if(key==='safeguard'){
      log.allies=[];
      for(const p of server.players.values()){
        if(!living(p)||Math.hypot(p.x-c.x,(p.y-c.y)/.68)>moves.safeguard.range)continue;
        s.wards.set(p,time+span.safeguard);log.allies.push(p.id);
        event('protect',{x:p.x,y:p.y});
      }
    }
    if(key==='command'){
      log.pulled=[];
      for(const m of mobs){
        if(!living(m)||m.mode==='windup'||server.brains.get(m.id)?.slam)continue;
        const length=dist(me,m)||1,k=Math.max(0,1-melee*.54/length);
        m.facing=Math.atan2(me.y-m.y,me.x-m.x);
        s.pulls.set(m,{start:time,end:time+span.command,part:0,x:m.x,y:m.y,
          dx:(me.x-m.x)*k,dy:(me.y-m.y)*k});log.pulled.push(m.id);
      }
    }
    if(s.job==='blade'&&hits.length&&!c.connected){
      c.connected=true;event('flow');
    }
    if(key==='finish'&&mobs.length&&mobs[0].hp<=0){
      s.run=time+span.pursuit;event('pursuit');
    }
    event(key);
  }
  server.reviewAction=e=>{
    if(e.moveId==='warrior.basic'){
      basics.add(e.actionId);if(basics.size>24)basics.delete(basics.values().next().value);
    }
    release();
  };
  const damage=server.damageMonster.bind(server);
  server.damageMonster=(m,raw,crit,by,action,index)=>{
    if(by===owner&&living(m)){
      if(basics.delete(action)&&s.job==='blade'&&s.charge<3){
        s.charge++;s.comboEnd=now()+WARRIOR_COMBAT.comboWindowMs/1000+1;
        if(s.charge===3)event('rhythm');
      }
      if(cast?.id===action){
        const main=lastAction!==action;
        if(!main&&moves[cast.kind].shape==='point')raw=Math.ceil(raw*.5);
        if(main&&cast.kind==='finish'&&m.hp<=raw*2)raw=m.hp;
        if(cast.charged)raw+=base[0].beats[0].damage;
        lastAction=action;
      }
    }
    damage(m,raw,crit,by,action,index);
  };
  return Object.assign(s,{step,drill,awake,incoming,begin,advance,apply,release,reset,
    focus:m=>awake(m)&&living(me)?me:undefined,
    pace:(normal,walk)=>s.guard?Math.min(normal,walk):s.run>now()?normal*1.22:normal,
    kick:()=>Math.sin(clamp((s.time-s.lastBlock)/.23)*Math.PI),
    chain:(c,t)=>!!c.connected&&t>=c.skill.durationS-span.flow});
}
