// Standalone design test. Contact and miss decisions belong to the server.
// The simulator below assumes a stationary warrior and a single opponent.
import {readFileSync} from 'node:fs';
import {Guard,moves,start} from '../../../previews/youngleaf-break/rules.mjs';
import {profile} from '../../../previews/youngleaf-hunt/bands.mjs';
import {MAX_LEVEL,playerMaxHp} from '@upclass/shared/data/progression.ts';
import {rollPlayerDamage} from '@upclass/shared/rules/combat.ts';
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url)));
export const catalog=read('index.json');
export const roster=catalog.files.map(read);
export const goblin=read(catalog.reference);

export class Encounter{
  constructor(record,level){
    this.record=profile(record,level);
    const {combat,ability}=this.record.design;
    this.c=combat;
    this.guard=new Guard(combat);
    this.ability=ability;
    this.next=Infinity;
    this.attack=null;
    this.exposedUntil=0;
    this.time=0;
  }
  get hiddenLegs(){
    return this.guard.hp>0 && this.ability?.idleOnly===true && this.next===Infinity;
  }
  shieldPercent(t){
    if(this.ability?.id!=='layered-scales'||!this.guard.shield)return 100;
    if(t<this.exposedUntil)return this.ability.missShieldPct;
    if(this.attack && t>=this.attack.start+this.ability.rollStartsMs)return this.ability.rollingShieldPct;
    return 100;
  }
  observe(t){
    if(!Number.isFinite(t)||t<this.time)throw Error('invalid time');
    this.time=t;
  }
  hit(id,damage,t){
    this.observe(t);
    if(!Number.isSafeInteger(damage)||damage<1)return null;
    const g=this.guard,rate=this.shieldPercent(t);
    // Round only the shield loss. Any remaining input reaches HP at its normal rate.
    const cost=Math.ceil((g.shield*100-50)/rate);
    const adjusted=!g.shield?damage:damage>=cost?g.shield+damage-cost:Math.round(damage*rate/100);
    const h=g.impact(id,adjusted,t);
    if(!h)return null;
    if(h.broke||!g.hp){
      this.attack=null;
      this.exposedUntil=0;
      this.next=g.hp?g.until:Infinity;
    }else if(this.next===Infinity)this.next=t;
    return {...h,rawDamage:damage,shieldPct:rate};
  }
  begin(t){
    this.observe(t);
    if(this.attack||t<this.next||t<this.exposedUntil||!this.guard.hp||this.guard.stunned(t))return false;
    this.attack={start:t,at:t+this.c.windupMs,beat:1};
    this.next=t+this.c.attackPeriodMs;
    return true;
  }
  resolve(t,connected){
    this.observe(t);
    const a=this.attack,p=this.ability;
    if(!a||t<a.at)return null;
    this.attack=null;
    if(a.beat===1){
      if(!connected && p?.missRecoveryMs){
        this.exposedUntil=t+p.missRecoveryMs;
        this.next=Math.max(this.next,this.exposedUntil);
      }
      if(connected && p?.requiresFirstHit)this.attack={start:t,at:t+p.followupAfterMs,beat:2};
    }
    return {beat:a.beat,damage:connected?(a.beat===1?this.c.basicDamage:this.c.followupDamage):0};
  }
}

export function trial(record,level,{actor=Math.min(level,MAX_LEVEL),dodgeFirst=false,skill=false,delay=0}={}){
  if(actor>MAX_LEVEL||actor<1)throw Error('outside player cap');
  const encounter=new Encounter(record,level),g=encounter.guard;
  let hp=playerMaxHp(actor),time=0,ready=0,contact=Infinity,pending,chain=0,mp=start.mp,spent=false;
  let hits=0,breakAt=0,first=true,received=0;
  while(g.hp&&hp>0&&time<30000){
    // Resolve simultaneous hits before counters as in the Meadow trial.
    time=Math.min(ready,contact,encounter.attack?.at??encounter.next);
    if(time===contact){
      const {damage}=rollPlayerDamage({level:actor,baseDamage:pending.damage,rng:()=>1,criticalChance:0,criticalMultiplier:1});
      const result=encounter.hit(++hits,damage,time);
      if(result.broke)breakAt=hits;
      contact=Infinity;
    }else if(time===ready){
      const use=skill&&!spent&&g.stunned(time)&&mp>=start.mpCost;
      const move=moves[use?3:chain];
      if(use){mp-=start.mpCost;spent=true}
      chain=use?0:(chain+1)%3;
      pending=move.beats[0];
      contact=time+pending.atMs;ready=time+move.durationMs+delay;
    }else if(encounter.attack){
      const event=encounter.resolve(time,!(dodgeFirst&&first));
      first=false;
      hp=Math.max(0,hp-event.damage);
      if(event.damage)received++;
    }else if(!encounter.begin(time))throw Error('unexpected enemy state');
  }
  return {actor,won:g.hp===0,hits,breakAt,ms:time,hp,lost:playerMaxHp(actor)-hp,received,spent};
}
