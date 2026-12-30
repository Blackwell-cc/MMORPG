import {kit,budget} from "./tuning.mjs";
import {FOREST_STAIRS} from "../../packages/shared/src/data/maps.ts";
import {PLAYER} from "../../packages/shared/src/data/player.ts";
import {DASH} from "../../packages/shared/src/data/dash.ts";
import {WARRIOR_BASIC_COMBO,WARRIOR_SKILL1} from "../../packages/shared/src/data/warrior.ts";
import {noviceCombat,monsterArmorFactor,noviceDefenseFactor} from "../../packages/shared/src/rules/novice.ts";
import {gearStatTotals} from "../../packages/shared/src/rules/gear-stats.ts";
import {basicPower} from "../../packages/shared/src/rules/class-opening.ts";
import {attackRate} from "../../packages/shared/src/rules/attack-speed.ts";
import {rollPlayerDamage} from "../../packages/shared/src/rules/combat.ts";
import {applyShieldHit} from "../../packages/shared/src/rules/monster-shield.ts";
import {compileCollision,isBlocked} from "../../packages/shared/src/rules/collision.ts";

const {home,combat:cfg,moves}=kit, world=compileCollision(FOREST_STAIRS);
const gear=gearStatTotals([{itemTypeId:"fs-ember-blade", quality:{instanceId:"practice",grade:"common",options:[]}}]);
const stats=noviceCombat(22,"warrior",{str:27,vit:5},gear);
const armor=monsterArmorFactor(22,stats.penetrationPct,cfg.defense);
const {min,max,abs,cos,sin,atan2,hypot,PI}=Math;
const dist=(p,q)=>hypot(p.x-q.x,p.y-q.y), dir=(p,q)=>atan2(q.y-p.y,q.x-p.x);
const offset=(p,a,l)=>({x:p.x+l*cos(a),y:p.y+l*sin(a)});
const open=(p,r)=>dist(p,home)<=cfg.leashRadius&&!isBlocked(world,p.x,p.y,r);
const body=PLAYER.bodyRadius;
const formation=id=>PI+[0,2,-2,1,-1][id]*PI/3;
const artIndex=[1,2,3,5,7];
export const tick=20;
function travel(p,a,l,r){
 for(let i=0;i<l;i+=4){
  const q=offset(p,a,min(4,l-i));
  if(open(q,r))Object.assign(p,q);
  else if(open({x:p.x,y:q.y},r))p.y=q.y;
  else if(open({x:q.x,y:p.y},r))p.x=q.x;
  else break;
 }
}
// Oriented footprint fixed at windup. Only the swept portion of a dash can hit.
export function touches(c,p,from=0,to=c.length){
 const m=moves[c.id],dx=p.x-c.x,dy=p.y-c.y;
 const x=dx*cos(c.a)+dy*sin(c.a),y=dy*cos(c.a)-dx*sin(c.a);
 const r=hypot(x,y);
 if(c.id===3)return c.marks.some(mark=>dist(p,mark)<=m.radius+body);
 if(c.id===2)return x>=from-body&&x<=to+body&&abs(y)<=m.width/2+body;
 if(c.id===1)return m.anglesDeg.some(angle=>{
  const a=angle*PI/180,u=x-m.centerDistance;
  return abs(u*cos(a)+y*sin(a))<=m.length/2+body&&abs(y*cos(a)-u*sin(a))<=m.width/2+body;
 });
 const half=(m.angleDeg??m.sectorDeg)*PI/360,axis=c.id===4?abs(x):x;
 return r<=(m.reach??m.outerRadius)+body&&r>=(m.innerRadius??0)-body&&
   (r<=body||atan2(abs(y),axis)<=half+Math.asin(body/r));
}
// Each circle is fixed, spaced and shared by all targets. Place the owner's first.
export function aim(id,b,players){
 const m=moves[id],far=[...players].sort((p,q)=>dist(b,q)-dist(b,p));
 const possible=id===2?far:players;
 for(const p of possible){
  const a=dir(b,p);
  const c={id,a,x:b.x,y:b.y,length:0,hits:[]};
  if(id===3){
   c.marks=[];
   for(const q of [players[0],...far]){
    if(c.marks.length===m.maxTargets)break;
    if(c.marks.every(mark=>dist(q,mark)>=m.minSpacing))c.marks.push({x:q.x,y:q.y});
   }
  }
  if(id===2){
   const end=min(m.reach,dist(p,b)+108);
   for(let l=4;l<=end&&open(offset(b,a,l),cfg.bodyRadius);l+=4)c.length=l;
   if(c.length<40)continue;
  }
  if(id!==4&&!touches(c,p))continue;
  // Require at least one exit with 500ms to react, without spending dash.
  if(players.every(q=>escape(c,q)))return c;
 }
}
export function escape(c,p){
 if(!touches(c,p))return {x:p.x,y:p.y};
 const limit=PLAYER.walkSpeed*(moves[c.id].windupMs-500)/1000;
 let best,shortest=limit+1;
 for(let i=0;i<24;i++){
  const a=c.a+PI/2+i*PI/12;
  for(let l=6;l<shortest;l+=6){
   const q=offset(p,a,l);
   if(!open(q,body))break;
   if(!touches(c,q)){best=q;shortest=l;break}
  }
 }
 return best;
}
export class Arena{
 constructor(phase=1,power=1,size=1){
  this.size=size;Object.assign(this,budget(size));
  this.startPhase=phase;this.power=power;this.phase=phase;
  this.t=0;this.timer=kit.spawn.combatSeconds*1000;
  this.status='ready';this.events=[];this.cd=moves.map(()=>0);
  this.p={id:0,x:home.x-185,y:home.y,hp:stats.maxHp,max:stats.maxHp,face:1,q:0,e:0,dash:0,lastHit:0};
  this.team=Array.from({length:size-1},(_,i)=>({...this.p,id:i+1,combo:i%3,...offset(home,formation(i+1),185)}));
  this.b={x:home.x,y:home.y,hp:Math.round(this.maxHp*[0,1,.7,.4][phase]),shield:this.maxShield,stunUntil:0,stride:0,stepAt:-1000,dx:0,dy:0};
  this.input={};this.last=-1;this.combo=0;this.until=0;this.breaks=0;
 }
 start(){this.status='playing';this.effect(this.phase===1?0:this.phase===2?4:6,this.phase===1?3500:2600)}
 effect(i,ms){this.cast=null;this.scene={i,start:this.t,end:this.t+ms}}
 message(what){
  if(this.status!=='playing')return;
  const p=this.p,t=this.t;
  if(what.key==='move'){
   this.input={x:Math.sign(Number(what.x))||0,y:Math.sign(Number(what.y))||0,fire:!!what.fire};
   if(this.input.x||this.input.y)p.goal=null;
  }
  if(what.key==='go'&&[what.x,what.y].every(Number.isFinite))p.goal={x:what.x,y:what.y};
  if(what.key==='hit'||what.key==='q'){
   this.queue=what.key;this.until=t+250;
  }
  if(what.key==='heal'&&t>=p.e&&p.hp<p.max){
   const amount=min(p.max-p.hp,Math.ceil(.45*p.max));
   p.e=t+10000;p.hp+=amount;this.pop(p,'+'+amount,'heal');
  }
  if(what.key==='dash'&&t>=p.dash){
   const {x,y}=this.input;
   p.angle=x||y?atan2(y,x):p.goal?dir(p,p.goal):dir(this.b,p);
   p.goal=null;p.dash=t+DASH.cooldownMs;p.roll=t+DASH.durationMs;p.safe=t+DASH.invulnerableMs;
   p.swing=null;
  }
 }
 pop(obj,text,kind,extra){this.events.push({t:this.t,x:obj.x,y:obj.y,text,kind,...extra})}
 damage(p=this.p){
  const {t,b}=this,s=p.swing,beat=s.move.beats[0];
  s.done=true;
  if(dist(p,b)>beat.reach+cfg.bodyRadius||this.scene?.i===0){
   this.pop(p,this.scene?.i===0?'กำลังก่อตัว':'ไกลเกินไป','miss');return;
  }
  const roll=rollPlayerDamage({baseDamage:s.row===5?beat.damage:basicPower('warrior',s.move.moveId,beat.damage),
   level:22,rng:Math.random,criticalChance:stats.critPct/100,criticalMultiplier:stats.critDamagePct/100,attackFactor:stats.atk/10});
  const hit=applyShieldHit(b,cfg.shield,Math.round(armor*roll.damage)*(p===this.p?this.power:1),t,0,cfg.shield.splitPct);
  if(hit.credit>0)this.pop(b,p.id?'':hit.credit.toLocaleString('en-US'),roll.critical?'crit':'hit',{
   from:p.id,angle:dir(p,b),sweep:s.row===5,broke:hit.broke,exposed:hit.bonusPct>0
  });
  Object.assign(b,{hp:hit.hpAfter,shield:hit.shieldAfter,stunUntil:hit.stunUntil});
  this.engaged=true;
  if(hit.killed){this.effect(9,4950);this.status='victory';return}
  if(hit.broke){
   if(this.cast&&!this.cast.released)this.cd[this.cast.id]=t+moves[this.cast.id].cooldownMs;
   this.effect(8,cfg.shield.stunMs);this.breaks++;
  }
  if(this.phase<3&&b.hp<=this.maxHp*cfg.shield.refillAtHpPct[this.phase-1]/100){
   this.phase++;b.shield=this.maxShield;this.transition=this.phase===2?4:6;
  }
 }
 hero(){
  const {p,b,t,input}=this;
  if(t>=p.lastHit+PLAYER.regenDelayMs&&t%1000===0)p.hp=min(p.max,p.hp+Math.ceil(p.max*PLAYER.regenPerSecond));
  if(t<=p.roll){travel(p,p.angle,DASH.distance*tick/DASH.durationMs,body);return}
  if(p.swing&&t>=p.swing.end)p.swing=null;
  if(!p.swing&&(t<=this.until||input.fire)){
   const skill=t<=this.until&&this.queue==='q'&&p.q<=t;
   const move=skill?WARRIOR_SKILL1:WARRIOR_BASIC_COMBO[this.combo];
   const speed=skill?1:attackRate(stats);
   p.swing={start:t,at:t+move.beats[0].atMs/speed,end:t+move.durationMs/speed,move,row:skill?5:2+this.combo};
   if(skill)p.q=t+move.cooldownMs;
   this.combo=skill?0:(this.combo+1)%3;this.until=0;
  }
  if(p.goal&&dist(p,p.goal)<5)p.goal=null;
  p.walk=!!(input.x||input.y||p.goal);
  if(p.walk){
   const a=p.goal?dir(p,p.goal):atan2(input.y,input.x);
   const previous={x:p.x,y:p.y};
   travel(p,a,PLAYER.walkSpeed*tick/1000*(p.swing?PLAYER.attackMoveFactor:1),body);
   if(dist(previous,p)<.01)p.goal=null;
   if(abs(cos(a))>.01)p.face=Math.sign(cos(a));
  }
  if(p.swing){
   p.face=b.x>=p.x?1:-1;
   if(!p.swing.done&&t>=p.swing.at)this.damage();
  }
 }
 // Practice companions use the Warrior's unboosted combo, range and armor.
 allies(){
  const {t,b,cast}=this;
  for(const ally of this.team){
   if(!ally.hp||!this.engaged||this.status!=='playing')continue;
   if(ally.hp<ally.max*.62&&ally.e<=t){
    ally.hp=min(ally.max,ally.hp+Math.ceil(.45*ally.max));ally.e=t+10000;
   }
   if(t>=ally.lastHit+PLAYER.regenDelayMs&&t%1000===0)ally.hp=min(ally.max,ally.hp+Math.ceil(ally.max*PLAYER.regenPerSecond));
   const threatened=cast&&!cast.resolved&&t-cast.start>=300+ally.id*65;
   let goal=offset(b,formation(ally.id),185);
   if(threatened){
    if(touches(cast,ally)){
     const exit=escape(cast,ally);
     if(exit)goal=offset(exit,dir(ally,exit),10);
    }else goal=ally;
   }
   if(ally.swing&&t>=ally.swing.end)ally.swing=null;
   ally.walk=dist(ally,goal)>6;
   if(ally.walk)travel(ally,dir(ally,goal),PLAYER.walkSpeed*tick/1000*(ally.swing?PLAYER.attackMoveFactor:1),body);
   ally.face=b.x>=ally.x?1:-1;
   if(!ally.swing&&(!threatened||!touches(cast,ally))&&dist(ally,b)<=230){
    const move=WARRIOR_BASIC_COMBO[ally.combo],speed=attackRate(stats);
    ally.swing={start:t,at:t+move.beats[0].atMs/speed,end:t+move.durationMs/speed,move,row:2+ally.combo};
    ally.combo=(ally.combo+1)%3;
   }
   if(ally.swing&&!ally.swing.done&&t>=ally.swing.at)this.damage(ally);
  }
 }
 walkTo(goal){
  const {b,t}=this;
  const before={x:b.x,y:b.y},a=dir(b,goal);
  travel(b,a,min(dist(goal,b),cfg.moveSpeed*tick/1000),cfg.bodyRadius);
  const step=dist(before,b);
  if(step>.01){
   b.stride+=step;
   b.stepAt=t;
   b.dx=(b.x-before.x)/step;b.dy=(b.y-before.y)/step;
  }
  return step;
 }
 bot(){
  const {p,b,t,cast:c}=this;
  if(this.scene){
   if(t<this.scene.end)return;
   this.scene=null;
  }
  if(c){
   const m=moves[c.id];
   if(t<c.at)return;
   if(!c.released){c.released=true;this.cd[c.id]=t+m.cooldownMs;this.last=c.id}
   const from=c.traveled||0;
   if(c.id===2){
    c.traveled=c.length*min(1,(t-c.at+tick)/m.dashMs);
    Object.assign(b,offset(c,c.a,c.traveled));
   }
   if(!c.resolved){
    for(const target of [p,...this.team]){
     if(!target.hp||c.hits.includes(target.id)||!touches(c,target,from,c.traveled))continue;
     c.hits.push(target.id);
     if(t<target.safe)this.pop(target,'หลบ','miss');
     else{
      const amount=Math.round(m.damage*noviceDefenseFactor(stats.def));
      target.hp=max(0,target.hp-amount);target.lastHit=t;
      this.pop(target,'−'+amount,'hurt',{target:target.id,amount,angle:c.id===2?c.a:dir(b,target)});
      if(!target.hp&&target===p){this.status='lost';this.endFx=t+860}
     }
    }
    if(c.id!==2||c.traveled===c.length)c.resolved=true;
   }
   if(t>=c.end)this.cast=null;
   return;
  }
  if(this.transition){this.effect(this.transition,2700);this.transition=null;return}
  if(!this.engaged)return;
  for(const id of [4,3,1,2,0]){
   const m=moves[id];
   if(this.phase<m.phase||t<this.cd[id]||(id&&this.last===id))continue;
   if(id===4&&dist(b,home)>2){
    const before=dist(b,home);
    this.walkTo(home);
    if(dist(b,home)<before)return;
    this.cd[id]=t+m.cooldownMs;continue;
   }
   const aimAt=aim(id,b,[p,...this.team.filter(q=>q.hp>0)]);if(!aimAt)continue;
   this.cast={...aimAt,i:artIndex[id],start:t,at:t+m.windupMs,end:t+m.windupMs+(m.dashMs||0)+m.recoveryMs};
   return;
  }
  const gap=dist(p,b);
  if(gap>cfg.bodyRadius+body)this.walkTo(p);
  else if(gap>1)this.walkTo(offset(p,dir(p,b)+.55,106));
 }
 step(){
  if(this.status==='victory'||this.status==='lost'){
   if(this.t<(this.status==='lost'?this.endFx:this.scene.end))this.t+=tick;
   this.events=this.events.filter(e=>this.t-e.t<850);
   return;
  }
  if(this.status!=='playing')return;
  this.t+=tick;
  this.events=this.events.filter(e=>this.t-e.t<850);
  if(this.engaged&&(this.timer-=tick)<=0){this.status='timeout';this.cast=null;return}
  this.hero();this.allies();if(this.status==='playing')this.bot();
 }
}
