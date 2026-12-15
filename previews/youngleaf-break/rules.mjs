// Server-side trial. Only the server calls impact() after it has confirmed contact.
import {readFileSync} from 'node:fs';
import {GROWTH,SKILL_BY_ID,STAT_IDS} from '../../packages/shared/src/data/growth.ts';
import {playerMaxHp} from '../../packages/shared/src/data/progression.ts';
import {WARRIOR_BASIC_COMBO,WARRIOR_SKILL1,WARRIOR_COMBAT} from '../../packages/shared/src/data/warrior.ts';
import {rollPlayerDamage} from '../../packages/shared/src/rules/combat.ts';

export const keys=['leaf-slime','puffcap','sprout-bun','pebble-crab','acorn-beetle','rookie-goblin'];
export const moves=[...WARRIOR_BASIC_COMBO,WARRIOR_SKILL1];
export const start={stats:GROWTH.stats.base,points:GROWTH.statPoints.start,hp:playerMaxHp(1),mp:GROWTH.mp.max,
  mpCost:SKILL_BY_ID.get(WARRIOR_SKILL1.moveId).mpCost,formula:GROWTH.statFormula.mode};
export function validate({schemaVersion,design:{level,combat:c,animations},key}){
  const {max,stunMs,bonusPct}=c.shield;
  const values=[level,max,stunMs,bonusPct,c.maxHp,c.basicDamage,c.chaseSpeed,c.windupMs,c.attackPeriodMs,...STAT_IDS.map(k=>c.stats[k])];
  if(schemaVersion!==2||!key||!Number.isSafeInteger(c.exp)||c.exp<0||
     values.some(v=>!Number.isSafeInteger(v)||v<=0)||c.attackPeriodMs<=c.windupMs||
     typeof animations.stun!=='string'||!animations.stun.trim())
    throw Error('Incomplete monster profile: '+key);
}
export const records=keys.map(k=>{
  const rec=JSON.parse(readFileSync(new URL('../../data/Monster/'+k+'.json',import.meta.url)));
  validate(rec);return rec;
});

export class Guard {
  constructor(c){
    this.c=c;
    this.reset();
  }
  reset(){
    this.hp=this.c.maxHp; this.shield=this.c.shield.max;this.until=0;
    this.contacts=new Set();
  }
  stunned(at){return this.hp>0 && at<this.until}
  impact(id,damage,at){
    if(!this.hp || this.contacts.has(id)||!Number.isSafeInteger(damage)||damage<=0)return null;
    this.contacts.add(id);
    const bonus=this.stunned(at)?this.c.shield.bonusPct:0;
    const absorbed=Math.min(this.shield,damage);
    this.shield-=absorbed;
    const dealt=Math.min(this.hp,Math.round((damage-absorbed)*(100+bonus)/100));
    this.hp-=dealt;
    const broke=absorbed>0 && this.shield===0;
    if(broke&&this.hp)this.until=at+this.c.shield.stunMs;
    if(!this.hp)this.until=0;
    return {id,at,damage,absorbed,dealt,bonus,broke,hp:this.hp,shield:this.shield,until:this.until};
  }
}

// Fixed-distance single-target arena. Inputs carry no level, clock, damage or HP.
export class Fight {
  constructor(index,level=1,rng=Math.random){
    this.index=index;this.level=level;this.rng=rng;
    this.guard=new Guard(records[index].design.combat);
    this.events=[];this.playerHp=playerMaxHp(level);this.mp=start.mp;
    this.now=0;this.ready=0;this.skillReady=0;this.chain=0;
    this.next=Infinity;this.pending=null;this.enemy=null;this.serial=0;
  }
  get alive(){return this.guard.hp>0&&this.playerHp>0}
  log(kind,at,props){this.events.push({kind,at,...props})}
  input(cmd,at){
    this.advance(at);
    if(!this.alive||at<this.ready||!['basic','skill'].includes(cmd))return false;
    const skill=cmd==='skill';
    if(skill&&(at<this.skillReady||this.mp<start.mpCost))return false;
    const n=skill?3:at>this.ready+WARRIOR_COMBAT.comboWindowMs?0:this.chain;
    const move=moves[n], beat=move.beats[0],id=++this.serial;
    this.pending={id,at:at+beat.atMs,beat};
    this.ready=at+move.durationMs;
    this.chain=skill?0:(n+1)%3;
    if(skill){this.skillReady=at+move.cooldownMs;this.mp-=start.mpCost}
    this.log('swing',at,{id,n,mp:this.mp});
    return true;
  }
  advance(now){
    if(!Number.isFinite(now)||now<this.now)throw Error('Clock moved backwards');
    this.now=now;
    const g=this.guard,c=g.c;
    while(this.alive){
      const at=Math.min(this.pending?.at??Infinity,this.enemy?.at??Infinity,this.next);
      if(at>now)return;
      // At an exact tie, the player's break can interrupt the pending monster hit.
      if(this.pending?.at===at){
        const {id,beat}=this.pending;this.pending=null;
        const r=rollPlayerDamage({level:this.level,baseDamage:beat.damage,rng:this.rng,
          criticalChance:WARRIOR_COMBAT.criticalChance,criticalMultiplier:WARRIOR_COMBAT.criticalMultiplier});
        const hit=g.impact(id,r.damage,at);
        this.log('hit',at,{...hit,critical:r.critical});
        if(!g.hp||hit.broke){
          if(this.enemy)this.log('cancel',at,{id:this.enemy.id});
          this.enemy=null;this.next=g.hp?g.until:Infinity;
        }else if(!this.enemy && this.next===Infinity)this.next=at;
      }else if(this.enemy?.at===at){
        if(!g.stunned(at)){
          const damage=Math.min(this.playerHp,c.basicDamage);
          this.playerHp-=damage;this.log('counter',at,{damage,playerHp:this.playerHp});
        }
        this.enemy=null;
      }else{
        if(g.stunned(at)){this.next=g.until;continue}
        this.enemy={id:++this.serial,at:at+c.windupMs};
        this.log('windup',at,{id:this.enemy.id,contact:this.enemy.at});
        this.next=at+c.attackPeriodMs;
      }
    }
  }
}
export function trial(index,level=1,pattern='basic',rng=()=>1){
  const f=new Fight(index,level,rng);
  let at=600;
  while(f.alive&&at<30000){
    const skill=pattern==='burst'&&f.guard.stunned(at)&&at>=f.skillReady;
    f.input(skill?'skill':'basic',at);
    at=f.ready+(pattern==='slow'?300:0);
    f.advance(at);
  }
  return f;
}
