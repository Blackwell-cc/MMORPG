import {moveBodyNoSink} from "./monsters.ts";
import {apostateFull,apostatePower} from "@upclass/shared/data/cleric-ii.ts";
import { WINGS,dawnEnabled,dawnFull,dawnPower } from "@upclass/shared/data/cleric-ii.ts";
import { handleGrowthRequest } from "../growth/room-growth.ts";
import { elementMultiplier } from "@upclass/shared/rules/elements.ts";
// Shared field spells for the meadow and each hunting map.
// The normal action handler owns validation, the pose, release time and cancellation.
// Its one queued bolt is replaced by a spell when that same beat is due.
import type { Client } from "colyseus";
import { C2S, type AttackMessage } from "@upclass/shared";
import {
  CLERIC_SKILLS,
  LIGHT_EVENT,
  CLERIC_BASIC,
  CLERIC_CLOCK,
  SOLAR_PATH,
  type LightPoint,
  VERDICT_PATH,
  clericTip,
  solarPercent,
  verdictPercent,
  type LightFx,
} from "@upclass/shared/data/cleric.ts";
import { AIM_HEIGHT } from "@upclass/shared/data/mage.ts";
import { PARTY_BUFF_REACH } from "@upclass/shared/data/party.ts";
import { skillMpCost } from "@upclass/shared/rules/mana.ts";
import { lineOfSight } from "@upclass/shared/rules/skill-area.ts";
import { distance } from "@upclass/shared/rules/geometry.ts";

import type { BaseFieldRoom, PlayerRuntime } from "./FieldRoom.ts";
import { parseAttack } from "./validate.ts";
import { canCast, canShootAir } from "./mage.ts";
import { firePierce, pierceContacts, type PierceFlight } from "./pierce.ts";
import type { MonsterBrain } from "./monsters.ts";
import {
  book, inherited,
  between,
  spellId,
  keyOf,
  byId,
  radius,
  castMs,
  cooldownMs,
  recoveryMs,
  supports,
  type Id,
} from "@upclass/shared/data/cleric-plan.ts";
import { seatCombatStats, seatWardCap } from "../growth/combat-stats.ts";
import { castTimeFactor } from "@upclass/shared/rules/attack-speed.ts";
import { CLERIC_STATS } from "@upclass/shared/rules/cleric-stats.ts";

type Beat = BaseFieldRoom["pendingHits"][number];
type Spell = {
  id: string;
  key: Id;
  rank: number;
  mult: number;

  flight?: PierceFlight;
  echo?: boolean;
  start?: LightPoint;
  origin?: LightPoint;
  charged?: boolean;
  reflected?: boolean;
  hitCredit?: boolean;
  healCredit?: boolean;
  healed?: boolean;

  ally?: PlayerRuntime;
};
type Request = { msg: AttackMessage; spawn?: number; expires: number };
type Sin = {spawn:number;stacks:number;end:number;next:number;h:Beat};
type Stamp = { spawn: number; end: number };
type Area = {
  marked?: string;
  refresh?: number;
  caster: PlayerRuntime;
  h: Beat;
  spell: Spell;
  center: LightPoint;
  start: number;
  index: number;
};
type Ward = { owner: PlayerRuntime; end: number; hp: number; h: Beat; rank: number; mult: number };
const pt = (p: LightPoint) => ({ x: p.x, y: p.y });
const point = (m: MonsterBrain) => ({ x: m.state.x, y: m.state.y - (AIM_HEIGHT[m.def.codexKey ?? ""] ?? 30) });
const rankOf = (rt: PlayerRuntime, k: Id) => inherited(k) ? rt.growth.record.skillsLearned[spellId(k)] ?? 0 : 0;
const full = (rt: PlayerRuntime) => rt.growth.clericFull;
const living = (rt: PlayerRuntime) => rt.state.hp > 0 && !rt.state.disconnected;
// (G5.209) The shield covers the whole party. Only the blessing still picks one person.
const targetsAlly = (key: Id) => key === "blessing" || key === "shield";
const power = (rt: PlayerRuntime) => Math.max(1, seatCombatStats(rt.growth, rt.state.level).matk);
export function clericField(Base: typeof BaseFieldRoom) {
return class ClericField extends Base {
  // Curses are bound to a caster and a single monster life, never its respawn.
  private readonly sins = new Map<PlayerRuntime,Map<MonsterBrain,Sin>>();
  private readonly contracts = new WeakMap<PlayerRuntime,{until:number;rank:number;hits:number}>();
  private readonly delirium = new WeakMap<PlayerRuntime,{until:number;ready:number;hp:number}>();
  private readonly devourAt = new WeakMap<PlayerRuntime,number>();
  private pact(rt:PlayerRuntime){
    const b=this.contracts.get(rt);
    return b && b.until>this.now ? b : undefined;
  }
  private sin(rt:PlayerRuntime,m:MonsterBrain){
    const a=this.sins.get(rt)?.get(m);
    return a && a.spawn===m.spawnSeq && this.now<=a.end ? a : undefined;
  }
  private setSin(rt:PlayerRuntime,m:MonsterBrain,h:Beat,consume=false){
    const old=this.sin(rt,m);
    let map=this.sins.get(rt);
    if(!map)this.sins.set(rt,map=new Map());
    const stacks=consume?0:Math.min(3,(old?.stacks??0)+1);
    if(stacks)map.set(m,{spawn:m.spawnSeq,stacks,end:this.now+6000,next:old?.next??this.now+1000,h});
    else map.delete(m);
    this.fx({kind:"sin",id:"cleric.guilt",action:h.actionId,actor:rt.sessionId,target:m.id,point:point(m),stacks,ms:6000});
  }
  private guilt(m:MonsterBrain){
    let bonus=0;
    for(const rt of this.sins.keys()){
      const rank=rankOf(rt,"guilt");
      if(rank && this.present(rt) && this.sin(rt,m)?.stacks===3)
        bonus=Math.max(bonus,apostatePower(rank).guilt);
    }
    return bonus;
  }
  private drainLife(rt:PlayerRuntime,key:Id,percent:number,cap=100){
    const pact=this.pact(rt);
    const factor=(1+(pact?apostatePower(pact.rank).drain:0)/100)*
      ((this.delirium.get(rt)?.until??0)>this.now?1.5:1);
    this.restore(rt,rt,key,rt.state.maxHp*Math.min(cap,percent*factor)/100);
  }
  private reapDead(m:MonsterBrain){
    for(const [owner,map] of this.sins){
      if(!this.sin(owner,m))continue;
      map.delete(m);
      const r=rankOf(owner,"devour");
      if(!r || !this.present(owner) || (this.devourAt.get(owner)??0)>this.now)continue;
      this.devourAt.set(owner,this.now+2000);
      const p=apostatePower(r),g=owner.growth;
      const mana=Math.min(g.maxMp-g.mp,Math.max(1,Math.round(g.maxMp*p.mp/100)));
      g.mp+=mana;
      if(mana)g.markDirty();
      this.restore(owner,owner,"devour",owner.state.maxHp*p.hp/100,"MP +"+mana);
      this.fx({kind:"drain",actor:owner.sessionId,id:"cleric.devour",target:owner.sessionId,
        action:this.newActionId(),point:pt(owner.state),sources:[point(m)]});
    }
  }
  // The west pack in the solo QA meadow survives the full detonation combo.
  private readonly trainingLife = new WeakMap<MonsterBrain,number>();
  private tickSins(){
    if(process.env.UPCLASS_APOSTATE_PACK==="1" && this.cfg.playerSpawn.x===3840){
      for(let i=1;i<=8;i++){
        const m=this.monster("slime-"+i);
        if(m && m.alive && this.trainingLife.get(m)!==m.spawnSeq){
          this.trainingLife.set(m,m.spawnSeq);
          m.state.maxHp=m.state.hp=m.def.maxHp*10;
        }
      }
    }
    for(const rt of this.runtimes.values()){
      if(!rt.growth.clericTrial)continue;
      if(!this.present(rt)||this.duelOf(rt.sessionId)){
        this.contracts.delete(rt);this.sins.delete(rt);
        const guard=this.delirium.get(rt);
        if(guard)guard.until=0;
        continue;
      }
      const rank=rankOf(rt,"delirium");
      if(rank && rt.state.hp<rt.state.maxHp*.35 && (this.delirium.get(rt)?.ready??0)<=this.now){
        const hp=Math.max(1,Math.round(rt.state.maxHp*apostatePower(rank).shield/100));
        this.delirium.set(rt,{hp,until:this.now+5000,ready:this.now+35000});
        this.aid(rt,rt,"delirium",hp,5);
      }
    }
    for(const [rt,map] of this.sins){
      if(!this.present(rt)){this.sins.delete(rt);continue}
      for(const [m,a] of map){
        if(!m.alive||a.spawn!==m.spawnSeq||this["targets"](rt).get(m.id)!==m){map.delete(m);continue}
        while(m.alive && a.next<=this.now && a.next<=a.end){
          a.next+=1000;
          this.strike(rt,m,{...a.h,actionId:this.newActionId(),hitIndex:0},
            {key:"guilt",id:"cleric.guilt",rank:1,mult:1+rankOf(rt,"faith")*.02},20*a.stacks);
        }
        if(this.now>=a.end)map.delete(m);
      }
      if(!map.size)this.sins.delete(rt);
    }
  }
  private curseWave(rt:PlayerRuntime,h:Beat,s:Spell,center:LightPoint,index:number,preferred?:MonsterBrain){
    const k=s.key,p=apostatePower(s.rank);
    const moon=k==="bloodmoon",consume=k==="harvest" || (moon&&index===4);
    const [r,count]=k==="wail"?[205,6]:k==="grave"?[240,7]:moon?[345,12]:[266,8];
    const foes=this.nearbyFoes(rt,center,r,count,preferred,rt);
    const sources:LightPoint[]=[];
    let drained=0;
    this.pulse(rt,s,h,center,r,index);
    for(const foe of foes){
      const old=this.sin(rt,foe)?.stacks??0;
      const base=k==="wail"?p.wail:k==="grave"?p.grave:k==="harvest"?p.harvest+p.per*old:
        consume?p.finale+50*old:p.wave;
      const origin=point(foe);
      if(!this.strike(rt,foe,h,s,base,consume?old:0))continue;
      if(k==="grave" && foe.alive && !foe.def.boss){
        const body=foe.state;
        // Small substeps preserve collision against thin walls.
        const d=distance(center,body),len=Math.min(114,d*.65);
        for(let n=0;n<len;n+=6){
          const step=Math.min(len-n,6)/Math.max(1,d-n);
          const next=moveBodyNoSink(this.cfg.collision,body.x,body.y,(center.x-body.x)*step,(center.y-body.y)*step,foe.def.bodyRadius);
          body.x=next.x;body.y=next.y;
        }
        foe.root(this.now+p.root);
      }
      if(foe.alive && (!consume||old))this.setSin(rt,foe,h,consume);
      if(consume || (k==="wail" && old)){
        sources.push(origin);
        drained+=old;
      }
    }
    if(!sources.length)return;
    this.fx({kind:"drain",actor:rt.sessionId,target:rt.sessionId,id:s.id,
      action:h.actionId,point:pt(rt.state),sources});
    if(k==="wail")this.drainLife(rt,k,p.mend);
    else this.drainLife(rt,k,sources.length+drained*.5,moon?10:8);
  }
  private readonly blessings = new Map<PlayerRuntime,{rank:number;end:number}>();
  private readonly barriers = new Map<PlayerRuntime,Map<"nectar"|"refuge",{hp:number;end:number}>>();
  private readonly refugeReady = new WeakMap<PlayerRuntime,number>();
  private sunrise(t: PlayerRuntime) {
    const b=this.blessings.get(t);
    return b && b.end>this.now ? dawnPower(b.rank) : undefined;
  }
  private bless(rt:PlayerRuntime,s:Spell) {
    const b=dawnPower(s.rank);
    for(const t of this.friends(rt,rt.state,PARTY_BUFF_REACH)) {
      const old=this.blessings.get(t);
      if(old && old.end>this.now && old.rank>s.rank)continue;
      this.blessings.set(t,{rank:s.rank,end:this.now+b.seconds*1000});
      this.aid(rt,t,"sunrise",b.attack,b.seconds,"ฮีล +"+b.healing+"%");
    }
    this.spark(rt,"hit");
    this.spark(rt,"hit");
  }
  private barrier(rt:PlayerRuntime,t:PlayerRuntime,key:"refuge"|"nectar",hp:number) {
    if (hp<1 || this.duelOf(t.sessionId)) return;
    let store=this.barriers.get(t);
    if(!store)this.barriers.set(t,store=new Map());
    const seconds=key==="nectar"?6:5;
    const old=store.get(key);
    if(key==="nectar")
      hp=Math.min(Math.floor(.15*t.state.maxHp),hp+(old&&old.end>this.now?old.hp:0));
    store.set(key,{hp,end:this.now+seconds*1000});
    this.aid(rt,t,key,hp,seconds);
  }
  private clearDawn(t:PlayerRuntime) {
    if(this.blessings.delete(t))this.aid(t,t,"sunrise",0,0,"end");
    for(const k of this.barriers.get(t)?.keys()??[])this.aid(t,t,k,0,0,"end");
    this.barriers.delete(t);
  }
  private tickDawn() {
    for(const [t,b] of this.blessings) {
      if(!this.present(t))this.clearDawn(t);
      else if(this.now>=b.end)this.blessings.delete(t);
    }
    for(const [t,store] of this.barriers) {
      if(!this.present(t)){this.clearDawn(t);continue}
      for(const [k,b] of store)if(this.now>=b.end)store.delete(k);
      if(!store.size)this.barriers.delete(t);
    }
    for(const rt of this.runtimes.values()){
      if(!this.present(rt)||!rt.growth.clericTrial||this.duelOf(rt.sessionId))continue;
      const rank=rankOf(rt,"refuge");
      if(!rank)continue;
      for(const t of this.friends(rt,rt.state,PARTY_BUFF_REACH)){
        if(t.state.hp*10>=t.state.maxHp*3 || (this.refugeReady.get(t)??0)>this.now)continue;
        this.refugeReady.set(t,this.now+40000);
        this.barrier(rt,t,"refuge",Math.round(t.state.maxHp*dawnPower(rank).refuge/100));
      }
    }
  }
  private river(rt:PlayerRuntime,h:Beat,s:Spell,m:MonsterBrain) {
    const charged=this.spark(rt,"release");
    const stats=dawnPower(s.rank);
    this.pulse(rt,s,h,m.state,216,charged?1:0);
    const points:LightPoint[]=[];
    for(const foe of this.nearbyFoes(rt,m.state,216,5,m,rt)){
      if(this.strike(rt,foe,h,s,stats.river))points.push(point(foe));
    }
    const targets=this.friends(rt,rt.state,PARTY_BUFF_REACH)
      .sort((a,b)=>a.state.hp/a.state.maxHp-b.state.hp/b.state.maxHp).slice(0,3);
    for(const t of targets){
      const clean=charged?(this.cleanse(t,5)||this.cleanse(t,10)):"";
      this.heal(rt,t,s,stats.riverHeal*(charged?1.5:1),clean);
    }
    if(targets[0])this.returnFlow(rt,targets[0],s,h,points);
  }
  private tickDawnArea(field:Area,age:number){
    const {caster:rt,h,spell:s,center}=field;
    const cathedral=s.key==="cathedral",p=dawnPower(s.rank);
    const count=cathedral?6:s.charged?4:3, size=cathedral?345:247;
    while(field.index<count && age >= field.index*(cathedral?1000:480)){
      const i=field.index++,final=i===count-1;
      const beat={...h,hitIndex:i};
      this.pulse(rt,s,beat,center,size,final?5:i);
      const damage=cathedral?(final?p.finale:p.wave):p.chime;
      for(const foe of this.nearbyFoes(rt,center,size,cathedral?12:8,undefined,rt))
        this.strike(rt,foe,beat,s,damage);
      const team=cathedral?this.friends(rt,center,size):this.friends(rt,rt.state,PARTY_BUFF_REACH);
      for(const t of team)this.heal(rt,t,s,cathedral?25+5*s.rank:20+4*s.rank);
    }
    if(cathedral?age>=6000:field.index>=count)this.fields.delete(field);
  }
  private readonly sparks = new WeakMap<PlayerRuntime, {points:number; basics:number}>();
  private spark(rt:PlayerRuntime, event:"hit"|"basic"|"release"|"reset") {
    if (!dawnEnabled || !rt.growth.clericTrial) return false;
    const s=this.sparks.get(rt) ?? {points:0,basics:0};
    this.sparks.set(rt,s);
    const old=s.points;
    if (event==="release" && old<WINGS.charge) return false;
    if (event==="basic" && ++s.basics<3) return false;
    if (event==="reset" || event==="basic") s.basics=0;
    s.points=event==="release" || event==="reset"?0:Math.min(WINGS.charge,old+1);
    if (old!==s.points) this.fx({actor:rt.sessionId,kind:"faith",id:WINGS.id,action:"faith",value:s.points});
    return event==="release";
  }
  private readonly spells = new WeakMap<Beat, Spell>();
  private readonly marks = new WeakMap<PlayerRuntime, Map<string, Stamp>>();
  private readonly queue = new WeakMap<PlayerRuntime, Request>();
  private readonly casts = new WeakMap<PlayerRuntime, { request: string; ms: number; duration: number }>();
  private readonly wards = new Map<PlayerRuntime, Ward>();
  private readonly fields = new Set<Area>();
  private readonly ailments = new Map<PlayerRuntime, Map<"poison" | "burn", number>>();
  private readonly slows = new Map<
    MonsterBrain,
    { spawn: number; end: number; original: (now: number) => number }
  >();
  private readonly normal = this.messages[C2S.attack];
  constructor() {
    super();
    // Scope the defensive hook to this local subclass. Keep the game's ordinary
    // defence, dodge, damage, aggro and death pipelines for every attack.
    // Spells already snapshot Faith on cast. Apply it here only to ordinary staff bolts.
    // Retiming is scoped to the staff action for the validated request.
    // Keep the animation, actual release and busy period on one clock.
    const send = this["sendPlayerAction"].bind(this);
    this["sendPlayerAction"] = (rt, event) => {
      const cast = this.casts.get(rt);
      if (cast && cast.request === event.requestId) {
        const h = this["pendingHits"].at(-1);
        if (h?.actionId === event.actionId && h.sessionId === rt.sessionId) {
          h.at = event.resolvesAt = event.startedAt + cast.ms;
          rt.actionEndsAt = event.startedAt + cast.duration;
          // The basic staff transport encodes the entire clip in rate. Its
          // internal release frame is retimed separately by the skill rig.
          event.rate = CLERIC_CLOCK * CLERIC_BASIC.durationMs / cast.duration;
        }
      }
      send(rt, event);
    };
    const hit = this["hitMonster"].bind(this);
    this["hitMonster"] = (rt, m, h, factor = 1, group = false) => {
      const faith =
        full(rt) && h.move.moveId === CLERIC_BASIC.moveId && h.baseDamage === undefined ? rankOf(rt, "faith") : 0;
      const before=m.state.hp+m.state.shield;
      const pact=apostateFull && rt.growth.clericTrial && !this.duelOf(rt.sessionId) ? this.pact(rt) : undefined;
      const powerBonus=dawnFull?(this.sunrise(rt)?.attack??0):pact?apostatePower(pact.rank).pact:0;
      if(apostateFull && (rt.state.mageTrial||rt.growth.clericTrial))factor*=1+this.guilt(m)/100;
      const result=hit(rt, m, h, factor * (1 + 0.02 * faith) * (1+powerBonus/100), group);
      if(apostateFull && before>m.state.hp+m.state.shield){
        if(!m.alive)this.reapDead(m);
        if(pact && h.move.moveId===CLERIC_BASIC.moveId && h.baseDamage===undefined && !h.sourceSkillId && ++pact.hits%2===0 && m.alive)
          this.setSin(rt,m,h);
      }
      if (dawnEnabled && rt.growth.clericTrial && h.move.moveId===CLERIC_BASIC.moveId &&
          h.baseDamage===undefined && !h.sourceSkillId && before>m.state.hp+m.state.shield)
        this.spark(rt,"basic");
      return result;
    };
    const defend = this["defend"].bind(this);
    this["defend"] = (rt, damage, hp) => {
      const cut = this.reduction(rt);
      const result = defend(
        rt,
        cut ? Math.max(damage > 0 ? 1 : 0, Math.round((damage * (100 - cut)) / 100)) : damage,
        hp,
      );
      const ward = this.wards.get(rt);
      if (ward && this.present(ward.owner) && ward.end > this.now && living(rt)) {
        const amount = Math.min(result.amount - result.absorbed, ward.hp);
        result.absorbed += amount;
        ward.hp -= amount;
        if (!ward.hp) {
          this.wards.delete(rt);
          this.aid(ward.owner, rt, "heart", 0, 0, "break");
          if (ward.rank && this.present(ward.owner)) {
            const spell: Spell = { key: "heart", id: spellId("heart"), rank: ward.rank, mult: ward.mult };
            this.pulse(ward.owner, spell, ward.h, rt.state, radius.heart, 0);
            for (const m of this.nearbyFoes(ward.owner, rt.state, radius.heart, 4))
              this.strike(ward.owner, m, { ...ward.h, hitIndex: 1 }, spell, 40 + 20 * ward.rank);
          }
        }
      }
      const guard=this.delirium.get(rt);
      if(guard && guard.until>this.now && guard.hp && result.amount>result.absorbed){
        const soak=Math.min(guard.hp,result.amount-result.absorbed);
        result.absorbed+=soak;
        guard.hp-=soak;
        this.aid(rt,rt,"delirium",guard.hp,(guard.until-this.now)/1000,"sync");
      }
      const store=this.barriers.get(rt);
      if(store) for(const [key,b] of store){
        if(b.end<=this.now || result.amount<=result.absorbed)continue;
        const soak=Math.min(b.hp,result.amount-result.absorbed);
        result.absorbed+=soak;
        b.hp-=soak;
        if(!b.hp)store.delete(key);
        this.aid(rt,rt,key,b.hp,(b.end-this.now)/1000,b.hp?"sync":"end");
      }
      return result;
    };
    const learn = this.messages[C2S.learnSkills];
    this.messages[C2S.learnSkills] = async (client, raw) => {
      const rt = this.runtimes.get(client.sessionId);
      if (!rt?.growth.clericLight) return learn(client, raw);
      await handleGrowthRequest("skills", client, rt.growth, raw, {
        playerId: rt.playerId,
        level: rt.state.level,
        room: "FieldRoom",
        frozen: this.exits.isFrozen(rt.playerId, this["readClock"]()),
      });
    };
    const cancel = this.messages[C2S.mageCancel];
    this.messages[C2S.mageCancel] = (client) => {
      const rt = this.runtimes.get(client.sessionId);
      if (rt) this.queue.delete(rt);
      cancel(client);
    };
    this.messages[C2S.attack] = (client, raw) => {
      const rt = this.runtimes.get(client.sessionId),
        msg = parseAttack(raw);
      if (!rt?.growth.clericLight || !msg) return this.normal(client, raw);
      const id = msg.skillId,
        def = id && (full(rt) ? book : CLERIC_SKILLS).get(id);
      if (msg.kind==="skill" && id && def && !def.inGame) return this["reject"](client,msg.requestId,"not-learned");
      if (msg.kind !== "skill" || !id || !def || def.kind === "passive") {
        if (msg.kind === "basic" && this.queue.has(rt)) return this["reject"](client, msg.requestId, "busy");
        return this.normal(client, raw);
      }
      const now = (this.now = this["readClock"]()),
        duel = this.syncDuel(rt),
        key = keyOf(id),
        support = supports.includes(key);
      // (G11.97) ประลอง: ก่อนเริ่ม หลังได้ผล และตอนติดสตัน ร่ายไม่ได้ (กติกาเดียวกับทุกอาชีพ)
      if (duel && (!duel.ready(now) || duel.stunUntil > now)) return this["reject"](client, msg.requestId, "busy");
      const m = support ? undefined : this["targets"](rt).get(msg.targetId ?? "");
      if (
        !(support
          ? canShootAir(rt.state, now) && this.recipient(rt, msg, key)
          : canCast(rt.state, m, this.cfg.sight, now))
      )
        return this["reject"](client, msg.requestId, "mage-no-target");
      const waiting = this.queue.get(rt);
      if (waiting?.msg.requestId === msg.requestId) return;
      if ((rt.skillReadyAt.get(id) ?? 0) - now > 180) return this["reject"](client, msg.requestId, "cooldown");
      if (waiting || rt.actionEndsAt - now > 1200) return this["reject"](client, msg.requestId, "busy");
      if (!rankOf(rt, key)) return this["reject"](client, msg.requestId, "not-learned");
      if (rt.growth.mp < skillMpCost(id, rankOf(rt, key))) return this["reject"](client, msg.requestId, "no-mp");
      rt.buffered = null;
      this.queue.set(rt, { msg, spawn: m?.spawnSeq, expires: now + 1250 });
      this.tryCast(rt, client, now);
    };
  }
  private present(rt: PlayerRuntime) {
    return this.runtimes.get(rt.sessionId) === rt && living(rt);
  }
  /** (G11.97) เริ่มหรือจบประลอง: คิวร่าย พื้นเวท โล่ และตราที่ค้างของคนนี้หายหมด จึงไม่ไปโดนหรือช่วยใครข้ามช่วง */
  protected override syncDuel(rt: PlayerRuntime) {
    const before = this["duels"].get(rt);
    const duel = super.syncDuel(rt);
    if (before !== duel) {
      this.queue.delete(rt);
      this.marks.delete(rt);
      this.spark(rt,"reset");
      if(dawnFull)this.clearDawn(rt);
      for (const field of this.fields) if (field.caster === rt) this.dropField(field);
      for (const [t, ward] of this.wards) if (t === rt || ward.owner === rt) this.dropWard(t, ward);
    }
    return duel;
  }
  private dropField(field: Area) {
    if (field.spell.key === "temple") this.markSlowed(field, [], 0);
    this.fields.delete(field);
  }
  private dropWard(t: PlayerRuntime, ward: Ward) {
    this.wards.delete(t);
    this.aid(ward.owner, t, "shield", 0, 0, "end");
  }
  private friends(rt: PlayerRuntime, center: LightPoint, reach: number) {
    return this.partyNear(rt, center, reach);
  }
  private recipient(rt: PlayerRuntime, msg: AttackMessage, key: Id) {
    if (key !== "blessing" || msg.targetId === rt.sessionId || this.duelOf(rt.sessionId)) return rt;
    const near = this.friends(rt, rt.state, PARTY_BUFF_REACH);
    if (msg.targetId) return near.find((t) => t.sessionId === msg.targetId);
    // (G5.209) No friend chosen: whoever is hurt the most. A tie keeps it on the caster, who is first in the list.
    const life = (t: PlayerRuntime) => t.state.hp / t.state.maxHp;
    return near.reduce((low, t) => (life(t) < life(low) ? t : low), rt);
  }
  protected override flushBuffered(rt: PlayerRuntime) {
    this.syncDuel(rt);
    if (this.queue.has(rt)) this.tryCast(rt, this.clients.getById(rt.sessionId), this.now);
    super.flushBuffered(rt);
  }
  private tryCast(rt: PlayerRuntime, client: Client | undefined, now: number) {
    const q = this.queue.get(rt);
    if (!q) return;
    const msg = q.msg,
      id = msg.skillId!,
      key = keyOf(id),
      support = supports.includes(key),
      def = byId[key];
    const duel = this["duels"].get(rt);
    if (duel && (!duel.ready(now) || duel.stunUntil > now)) {
      this.queue.delete(rt);
      return;
    }
    const m = support ? undefined : this["targets"](rt).get(msg.targetId!);
    if (!client || q.expires < now || !this.present(rt) || (!support && (!m || m.spawnSeq !== q.spawn))) {
      this.queue.delete(rt);
      return;
    }
    if (now < Math.max(rt.actionEndsAt, rt.skillReadyAt.get(id) ?? 0)) return;
    this.queue.delete(rt);
    const rank = rankOf(rt, key),
      cost = skillMpCost(id, rank);
    const ally = support ? this.recipient(rt, msg, key) : undefined;
    if (!rank || rt.growth.mp < cost || (support && !ally)) return;
    const before = this["pendingHits"].length;
    // (G5.129) DEX of a Novice-line Cleric shortens the prayer and the cooldown, the same rule as Mage spells. The follow-through stays.
    const quick = castTimeFactor(seatCombatStats(rt.growth, rt.state.level));
    const ms = Math.round(castMs(key, rankOf(rt, "haste")) * quick);
    this.casts.set(rt, { request: msg.requestId, ms, duration: ms + recoveryMs(key) });
    try {
      const aim = ally?.state;
      this.normal(client, {
        ...msg, kind: "basic", skillId: undefined, targetId: m?.id,
        ...(aim ? { aimX: aim.x, aimY: aim.y } : {}),
      });
    } finally {
      this.casts.delete(rt);
    }
    const h = this["pendingHits"][before];
    if (!h || h.sessionId !== rt.sessionId || !(support ? h.air : h.mage && h.targetId === m?.id)) return;
    const mult = 1 + rankOf(rt, "faith") * 0.02;
    const spell: Spell = { id, key, rank, mult, ally };
    rt.growth.mp -= cost;
    rt.growth.markDirty();
    const cd = Math.round(cooldownMs(key, rankOf(rt, "bell")) * quick);
    rt.skillReadyAt.set(id, this.now + cd);
    this.fx({
      kind: "cast",
      actor: rt.sessionId,
      action: h.actionId,
      id,
      ms,
      cd,
      // Cue the locked target during the wind-up. Only strike events confirm hits.
      focus: key === "verdict" && m ? this.area(rt, m).map((t) => t.id)
        : m && (key==="harvest" || key==="wail") ? [m.id] : [],
    });
    this.spells.set(h, spell);
  }
  private fx(e: LightFx) {
    this.broadcast(LIGHT_EVENT, e);
  }
  // Transmit only confirmed contacts, even when the monster dies on this hit.
  private returnFlow(owner: PlayerRuntime, recipient: PlayerRuntime, s: Spell, h: Beat, sources: LightPoint[]) {
    if (!sources.length) return;
    this.fx({
      kind: "drain",
      actor: owner.sessionId,
      id: s.id,
      action: h.actionId,
      point: pt(recipient.state),
      target: recipient.sessionId,
      sources,
    });
  }
  private markSlowed(field: Area, targets: string[], ms: number) {
    const signature = targets.join("|");
    if (signature === field.marked && (!targets.length || this.now < (field.refresh ?? 0))) return;
    field.marked = signature;
    field.refresh = this.now + 500;
    this.fx({
      kind: "slow",
      actor: field.caster.sessionId,
      action: field.h.actionId,
      id: field.spell.id,
      targets,
      ms: Math.min(650, ms),
    });
  }
  private aid(owner: PlayerRuntime, t: PlayerRuntime, key: Id, value: number, seconds = 0, bonus = "") {
    this.fx({
      kind: "aid",
      actor: owner.sessionId,
      target: t.sessionId,
      id: spellId(key),
      action: this.newActionId(),
      point: pt(t.state),
      value,
      seconds,
      bonus,
    });
  }
  private restore(rt: PlayerRuntime, t: PlayerRuntime, key: Id, raw: number, bonus = "") {
    if (!this.present(t)) return;
    if(dawnFull)raw*=1+(this.sunrise(rt)?.healing??0)/100;
    // (G11.97 G11.98) เลือดประลองเท่านั้น และลดตามสัดส่วนดาเมจประลอง · เลือดจริงไม่เปลี่ยน
    const duel = this["duels"].get(t);
    if (duel) return this.aid(rt, t, key, duel.heal(raw, this.now), 0, bonus);
    const amount = Math.max(0, Math.min(t.state.maxHp - t.state.hp, Math.round(raw)));
    if (amount > 0) {
      t.state.hp += amount;
      this.countBossHeal(rt, t, amount);
    }
    this.aid(rt, t, key, amount, 0, bonus);
    const nectar=dawnFull && rankOf(rt,"nectar");
    if(nectar && raw>amount)this.barrier(rt,t,"nectar",Math.round((raw-amount)*dawnPower(nectar).nectar/100));
  }
  private mercy(rt: PlayerRuntime, t: PlayerRuntime, actual: number) {
    const rank = rankOf(rt, "mercy");
    if (rt !== t && rank && actual > 0 && rt.state.hp < rt.state.maxHp)
      this.restore(rt, rt, "mercy", actual * 0.04 * rank);
  }
  private heal(rt: PlayerRuntime, t: PlayerRuntime, s: Spell, pct: number, removed = "") {
    const life = () => this["duels"].get(t)?.self ?? t.state;
    const spring = rankOf(rt, "spring"),
      low = life().hp < life().maxHp * 0.35;
    const value = ((power(rt) * pct) / 100) * s.mult * (1 + spring * (low ? 0.09 : 0.04)),
      hp = life().hp;
    this.restore(
      rt,
      t,
      s.key,
      value,
      [removed, spring && low ? "น้ำพุแห่งชีวิต" : ""].filter(Boolean).join(" · "),
    );
    if (dawnEnabled && !s.healCredit && life().hp>hp) {
      s.healCredit=true;
      this.spark(rt,"hit");
    }
    this.mercy(rt, t, life().hp - hp);
  }
  // Player ailments are server-owned. No extra debuffs are placed on meadow monsters.
  applyAilment(sid: string, key: "poison" | "burn", ms: number) {
    const rt = this.runtimes.get(sid);
    if (!rt || !this.present(rt) || this.duelOf(sid)) return;
    const a = this.ailments.get(rt) ?? new Map();
    a.set(key, this.now + ms);
    this.ailments.set(rt, a);
  }
  private cleanse(t: PlayerRuntime, r: number) {
    const a = this.ailments.get(t),
      text: string[] = [];
    if (a && r >= 5 && (a.get("poison") ?? 0) > this.now) {
      a.delete("poison");
      text.push("ล้างพิษ");
    }
    if (a && r >= 10 && (a.get("burn") ?? 0) > this.now) {
      a.delete("burn");
      text.push("ดับไฟ");
    }
    return text.join(" · ");
  }
  private giveWard(rt: PlayerRuntime, t: PlayerRuntime, h: Beat, s: Spell) {
    const rank = rankOf(rt, "heart");
    const hp = Math.max(
      1,
      Math.min(
        Math.floor((t.state.maxHp * seatWardCap(rt.growth)) / 100),
        Math.round(((power(rt) * between(s.rank, 100, 220)) / 100) * s.mult * (1 + 0.05 * rank)),
      ),
    );
    const old = this.wards.get(t);
    if (old && old.end > this.now && old.hp >= hp) {
      if (t === rt) this.aid(rt, t, "shield", 0, 0, "โล่เดิมแข็งแกร่งกว่า");
      return;
    }
    const added = old && old.end > this.now ? hp - old.hp : hp;
    this.wards.set(t, { owner: rt, hp, rank, mult: s.mult, h, end: this.now + 8000 });
    this.aid(rt, t, "shield", hp, 8);
    this.mercy(rt, t, added);
  }
  /** caster = คนร่าย: กำลังประลอง = คู่ประลองคนเดียว · owner = ต้องมองเห็นจากคนร่ายด้วย */
  private nearbyFoes(caster: PlayerRuntime, center: LightPoint, r: number, n: number, preferred?: MonsterBrain, owner?: PlayerRuntime) {
    const pool = [...this["targets"](caster).values()].filter(
      (m) =>
        m.alive &&
        !m.shieldedFrom(center) &&
        distance(center, m.state) <= r &&
        lineOfSight(this.cfg.sight, center, m.state) &&
        (!owner || lineOfSight(this.cfg.sight, owner.state, m.state)),
    );
    const priority = (m: MonsterBrain) => (m === preferred ? 2 : owner && this.active(owner, m) ? 1 : 0);
    return pool
      .sort(
        (a, b) =>
          priority(b) - priority(a) ||
          distance(a.state, center) - distance(b.state, center) ||
          a.id.localeCompare(b.id),
      )
      .slice(0, n);
  }
  private slow(m: MonsterBrain) {
    const prior = this.slows.get(m);
    if (prior && prior.spawn === m.spawnSeq) {
      prior.end = this.now + 1500;
      return;
    }
    const data = { spawn: m.spawnSeq, end: this.now + 1500, original: prior?.original ?? m["frostSpeed"] };
    this.slows.set(m, data);
    Reflect.set(m, "frostSpeed", (now: number) =>
      Math.min(data.original.call(m, now), data.spawn === m.spawnSeq && data.end > now ? 0.8 : 1),
    );
  }
  private pulse(rt: PlayerRuntime, s: Spell, h: Beat, center: LightPoint, size: number, index: number) {
    this.fx({ kind: "pulse", id: s.id, actor: rt.sessionId, action: h.actionId, point: pt(center), size, index });
  }
  private reduction(rt: PlayerRuntime) {
    let cut = 0;
    for (const { caster, spell, center, start } of this.fields) {
      if (
        (spell.key === "temple" || spell.key === "cathedral") &&
        this.present(caster) &&
        this.now < start + 6000 &&
        this.friends(caster, center, spell.key === "cathedral" ? 345 : radius.temple).includes(rt)
      )
        cut = Math.max(cut, between(spell.rank, 10, 20, 5));
    }
    return cut;
  }
  private tickFields() {
    if(dawnFull)this.tickDawn();
    if(apostateFull)this.tickSins();
    for (const [m, d] of this.slows)
      if (this.now >= d.end || !m.alive || m.spawnSeq !== d.spawn) {
        Reflect.deleteProperty(m, "frostSpeed");
        this.slows.delete(m);
      }
    for (const [t, ward] of this.wards)
      if (this.now >= ward.end || !this.present(t) || !this.present(ward.owner)) this.dropWard(t, ward);
    for (const [t, a] of this.ailments) {
      for (const [k, end] of a) if (end <= this.now) a.delete(k);
      if (!a.size || !this.present(t)) this.ailments.delete(t);
    }
    for (const field of this.fields) {
      const { caster: rt, h, spell: s, center, start } = field;
      if (!this.present(rt) || this["duels"].get(rt)?.ready(this.now) === false) {
        this.dropField(field);
        continue;
      }
      const age = this.now - start,
        r = s.rank;
      if(s.key==="bloodmoon"){
        while(field.index<=4 && age>=1000*field.index){
          const i=field.index++;
          this.curseWave(rt,{...h,hitIndex:i},s,center,i);
        }
        if(field.index>4)this.fields.delete(field);
        continue;
      }
      if(s.key==="chime" || s.key==="cathedral"){
        this.tickDawnArea(field,age);
        continue;
      }
      if (s.key === "temple") {
        if (age >= 6000) {
          this.dropField(field);
          continue;
        }
        const affected = this.nearbyFoes(rt, center, radius.temple, Infinity);
        for (const m of affected) m.lanceChill(Math.min(start + 6000, this.now + 120));
        this.markSlowed(
          field,
          affected.map((m) => m.id),
          6000 - age,
        );
        if (field.index) continue;
        this.pulse(rt, s, h, center, radius.temple, field.index++);
        for (const m of affected.slice(0, 6)) this.strike(rt, m, h, s, 125 + 25 * r);
        continue;
      }
      const sun = s.key === "sun",
        count = sun ? 3 : 5,
        size = sun ? radius.sun : radius.tide;
      while (field.index < count && age >= (sun ? field.index * 450 : (field.index + 1) * 1000)) {
        const i = field.index++,
          beat = { ...h, hitIndex: i };
        this.pulse(rt, s, beat, center, size, i);
        const contacts: LightPoint[] = [];
        for (const t of this.nearbyFoes(rt, center, size, sun ? 8 : 6, undefined, sun ? rt : undefined)) {
          const origin = point(t);
          if (this.strike(rt, t, beat, s, sun ? 85 + 15 * r : 25 + 5 * r) && !sun) contacts.push(origin);
        }
        if (!sun) {
          const recipients = this.friends(rt, center, size);
          // One flow per monster, never multiply streams by party size.
          const receiver = recipients.includes(rt) ? rt : recipients[0];
          if (receiver) this.returnFlow(rt, receiver, s, beat, contacts);
          for (const friend of recipients) this.heal(rt, friend, s, between(r, 35, 65, 5));
        }
      }
      if (field.index >= count) this.fields.delete(field);
    }
  }
  protected override resolveDueHits() {
    const due: Beat[] = [];
    if (this["pendingHits"].some((h) => this.spells.has(h) && h.at <= this.now)) {
      this["pendingHits"] = this["pendingHits"].filter((h) => {
        if (h.at > this.now || !this.spells.has(h)) return true;
        due.push(h);
        return false;
      });
    }
    super.resolveDueHits();
    for (const h of due) {
      const rt = this.runtimes.get(h.sessionId),
        s = this.spells.get(h)!;
      if (!rt || !this.present(rt) || this["duels"].get(rt)?.ready(this.now) === false) continue;
      const m = this["targets"](rt).get(h.targetId!),
        p = rt.state,
        common = { actor: rt.sessionId, action: h.actionId, id: s.id };
      const wing=s.key==="wings", path=wing?WINGS.path:SOLAR_PATH;
      if (!s.flight) {
        if (targetsAlly(s.key)) {
          // Re-evaluate the original recipient on release. Never transfer a
          // cancelled, out-of-range or departed ally's blessing to the caster.
          const ally = s.ally;
          if (!ally || !canShootAir(p, this.now) ||
              (ally !== rt && !this.friends(rt, p, PARTY_BUFF_REACH).includes(ally))) continue;
          if (s.key === "blessing") {
            const removed = this.cleanse(ally, s.rank);
            this.heal(rt, ally, s, between(s.rank, 120, 250), removed);
          } else for (const mate of this.friends(rt, p, PARTY_BUFF_REACH)) this.giveWard(rt, mate, h, s);
          continue;
        }
        if(s.key==="pact"){
          if(!canShootAir(p,this.now) || this.duelOf(rt.sessionId))continue;
          const boost=apostatePower(s.rank);
          p.hp=Math.max(1,p.hp-Math.max(1,Math.round(.05*p.maxHp)));
          this.contracts.set(rt,{rank:s.rank,hits:0,until:this.now+boost.seconds*1000});
          this.aid(rt,rt,"pact",boost.pact,boost.seconds,"ดูดชีวิต +"+boost.drain+"%");
          continue;
        }
        if(s.key==="sunrise" || s.key==="cathedral"){
          if(!canShootAir(p,this.now))continue;
          if(s.key==="sunrise")this.bless(rt,s);
          else {
            this.fields.add({caster:rt,h,spell:s,center:pt(p),start:this.now,index:0});
            this.pulse(rt,s,h,p,345,-1);
          }
          continue;
        }
        if (s.key === "temple" || s.key === "tide") {
          if (!canShootAir(p, this.now)) continue;

          this.fields.add({ caster: rt, h, spell: s, center: pt(p), start: this.now, index: 0 });
          if (s.key === "tide") this.pulse(rt, s, h, p, radius.tide, -1);
          continue;
        }
        if (!canCast(p, m, this.cfg.sight, this.now) || m.spawnSeq !== h.mage?.spawn) continue;

        if(s.key==="wail"||s.key==="grave"||s.key==="harvest"){
          this.curseWave(rt,h,s,pt(m.state),0,m);
          continue;
        }
        if(s.key==="bloodmoon"){
          this.fields.add({caster:rt,h,spell:s,center:pt(m.state),start:this.now,index:0});
          continue;
        }
        if(s.key==="river"){ this.river(rt,h,s,m);continue; }
        if(s.key==="chime"){
          s.charged=this.spark(rt,"release");
          this.fields.add({caster:rt,h,spell:s,center:pt(m.state),start:this.now,index:0});
          continue;
        }
        if (s.key === "sun") {
          this.fields.add({ caster: rt, h, spell: s, center: pt(m.state), start: this.now, index: 0 });
          continue;
        }
        if (s.key === "verdict") {
          for (const t of this.area(rt, m)) this.strike(rt, t, h, s, verdictPercent(s.rank));
          continue;
        }
        if (s.key === "stream" || s.key === "rupture") {
          const water = s.key === "stream",
            size = radius[s.key];
          this.pulse(rt, s, h, m.state, size, 0);
          const contacts: LightPoint[] = [];
          for (const target of this.nearbyFoes(rt, m.state, size, water ? 3 : 4, m, rt)) {
            const origin = point(target);
            if (this.strike(rt, target, h, s, water ? between(s.rank, 100, 175) : between(s.rank, 115, 195))) {
              if (water) contacts.push(origin);
              if (!water && target.alive) this.slow(target);
            }
          }
          if (water && contacts.length) {
            const friends = this.friends(rt, p, 360).sort(
              (a, b) => a.state.hp / a.state.maxHp - b.state.hp / b.state.maxHp,
            );
            if (friends[0]) {
              this.returnFlow(rt, friends[0], s, h, contacts);
              this.heal(rt, friends[0], s, between(s.rank, 20, 45));
            }
          }
          continue;
        }
        s.flight = firePierce(p, m.state, this.cfg.sight, h.at, 1, path);
        s.start=pt(p);
        s.origin=clericTip(p, m.state, m.def.codexKey, !!p.gear.get("right-hand"));
        // Freeze the ray on release. An echo is already in flight even if the
        // original target dies, the player turns or the attack lock changes.
        if (wing && this.spark(rt,"release")) {
          const at=h.at+WINGS.echoMs, f=s.flight;
          const replay={...h,at,hitIndex:1,actionId:h.actionId+":echo",mage:{...h.mage!,
            shot:{x:f.ray.x,y:f.ray.y,lastAt:at,traveled:0}}};
          this.spells.set(replay,{...s,echo:true,flight:{...f,releasedAt:at,pierced:new Set()}});
          this["pendingHits"].push(replay);
        }
      }
      if (s.origin) {
        const { dx, dy, length } = s.flight.ray;
        this.fx({
          ...common,
          kind: "ray",
          origin:s.origin,
          ...(wing ? {echo:!!s.echo,start:s.start!} : {}),
          dx,
          dy,
          length,
        });
        delete s.origin;
      }
      const f = s.flight;
      for (const { m: contact } of pierceContacts(
        f,
        this.now,
        this["targets"](rt).values(),
        this.cfg.sight,
        path,
      )) {
        f.pierced.add(contact.id);
        this.strike(rt, contact, h, s, wing ? WINGS.damage(s.rank) * (s.echo ? 0.5 : 1) : solarPercent(s.rank));
      }
      if (f.traveled < f.ray.length && f.pierced.size < path.targets) {
        h.at = this.now;
        // A released shaft survives cancelling the lock, just like the native bolt.
        h.mage!.shot = {
          x: f.ray.x + f.ray.dx * f.traveled,
          y: f.ray.y + f.ray.dy * f.traveled,
          lastAt: this.now,
          traveled: f.traveled,
        };
        this["pendingHits"].push(h);
      } else this.fx({ ...common, kind: "end" });
    }
    this.tickFields();
  }
  private area(rt: PlayerRuntime, m: MonsterBrain) {
    const p = rt.state;
    const around = [...this["targets"](rt).values()].filter(
      (t) =>
        t !== m &&
        t.alive &&
        !t.shieldedFrom(p) &&
        distance(t.state, m.state) <= VERDICT_PATH.radius &&
        lineOfSight(this.cfg.sight, p, t.state) &&
        lineOfSight(this.cfg.sight, m.state, t.state),
    );
    around.sort(
      (a, b) =>
        Number(this.active(rt, b)) - Number(this.active(rt, a)) ||
        distance(a.state, m.state) - distance(b.state, m.state) ||
        a.id.localeCompare(b.id),
    );

    return [m, ...around.slice(0, VERDICT_PATH.targets - 1)];
  }
  private active(rt: PlayerRuntime, m: MonsterBrain) {
    const stamp = this.marks.get(rt)?.get(m.id);
    return !!stamp && stamp.spawn === m.spawnSeq && stamp.end > this.now;
  }
  private strike(rt: PlayerRuntime, m: MonsterBrain, h: Beat, s: Spell, base: number, stacks=0) {
    if (!m.alive || m.shieldedFrom(rt.state)) return false;
    const solar = s.key === "lance" || s.key === "wings",
      light = solar || s.key === "verdict" || s.key === "sun" || s.key==="chime";
    const prior = light && this.active(rt, m),
      combo = prior && (s.key === "verdict" || (s.key === "sun" && h.hitIndex === 2) || (s.key==="chime" && h.hitIndex===(s.charged?3:2)));
    const seal = rankOf(rt, "seal");
    const pct = (base + (combo ? (s.key==="chime"?100:VERDICT_PATH.combo) : 0)) * s.mult * (prior ? 1 + 0.03 * seal : 1);
    const before = m.state.hp + m.state.shield,
      at = point(m);
    // FieldRoom sees the neutral staff move. Use the existing table once for water / earth.
    const element = byId[s.key].element;
    const factor = element === "water" || element === "earth" || element === "dark" ? elementMultiplier(element, m.def.element) : 1;
    this["hitMonster"](
      rt,
      m,
      { ...h, sourceSkillId: s.id, at: this.now, targetId: m.id, baseDamage: Math.round((CLERIC_STATS.spellPower * pct) / 100) },
      factor,
    );
    if (before <= m.state.hp + m.state.shield) return false;
    if (dawnEnabled && !s.echo && !s.hitCredit) {
      s.hitCredit=true;
      this.spark(rt,"hit");
    }
    let stamps = this.marks.get(rt);
    if (!stamps) {
      stamps = new Map();
      this.marks.set(rt, stamps);
    }
    for (const [id, v] of stamps) if (v.end <= this.now) stamps.delete(id);
    const mark = (solar || (prior && !combo)) && m.alive;
    if (solar && m.alive) stamps.set(m.id, { spawn: m.spawnSeq, end: this.now + SOLAR_PATH.markMs });
    if (combo || !m.alive) stamps.delete(m.id);
    if (combo && seal && !s.healed) {
      s.healed = true;
      const hp = rt.state.hp;
      this.restore(rt, rt, "seal", (rt.state.maxHp * (seal + 1)) / 200, "ตราลงทัณฑ์");
      if (rt.state.hp > hp) this.spark(rt, "hit");
    }
    this.fx({
      kind: "strike",
      actor: rt.sessionId,
      id: s.id,
      action: h.actionId,
      target: m.id,
      combo,
      ...(stacks ? {stacks} : {}),
      mark,
      point: at,
    });
    const reflect=dawnFull && combo && !s.reflected && rankOf(rt,"reflection");
    if(reflect) {
      s.reflected=true;
      const ripple:Spell={id:spellId("reflection"),key:"reflection",rank:reflect,mult:s.mult,hitCredit:true};
      this.pulse(rt,ripple,h,m.state,162,0);
      for(const other of this.nearbyFoes(rt,m.state,162,8,undefined,rt))
        this.strike(rt,other,{...h,hitIndex:10},ripple,dawnPower(reflect).reflection);
    }
    return true;
  }
}
}
