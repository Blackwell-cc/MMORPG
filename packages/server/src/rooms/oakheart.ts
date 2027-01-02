import {LOTUS_COMBAT,LOTUS_MOVES,LOTUS_HOME,lotusBudget,cheekLanes,lotusPetals} from "@upclass/shared/data/pollen-lotus.ts";
import {GEODE_COMBAT,GEODE_MOVES,GEODE_HOME,geodeBudget,ridgeRows} from "@upclass/shared/data/crystal-geode.ts";
import {COBRA_COMBAT,COBRA_MOVES,COBRA_HOME,cobraBudget,leafFan} from "@upclass/shared/data/amber-cobra.ts";
import {MARSHAL_COMBAT,MARSHAL_MOVES,MARSHAL_HOME,marshalBudget,waveBand} from "@upclass/shared/data/mill-marshal.ts";
import {BELL_COMBAT,BELL_MOVES,BELL_HOME,bellLanes,bellBudget} from "@upclass/shared/data/bell-bison.ts";
import {BASTION_HOME,BASTION_COMBAT,BASTION_MOVES,bastionBudget} from "@upclass/shared/data/bastion.ts";
import {BOAR_COMBAT,BOAR_MOVES,boarBudget} from "@upclass/shared/data/furnace-boar.ts";
import {DEW_HOME,DEW_COMBAT, DEW_MOVES, dewBudget} from "@upclass/shared/data/dewdrop.ts";
import {WASP_HOME,WASP_MOVES,WASP_COMBAT,waspBudget,crossFirst,crossOther} from "@upclass/shared/data/glasswing.ts";
import {PINE_HOME,PINE_COMBAT,PINE_MOVES,pineBudget} from "@upclass/shared/data/twinpine.ts";
import {LOTUS_ATTACKS,GEODE_ATTACKS,COBRA_ATTACKS,MARSHAL_ATTACKS,BELL_ATTACKS,BASTION_ATTACKS,PINE_ATTACKS,WASP_ATTACKS,DEW_ATTACKS, BOAR_ATTACKS} from "@upclass/shared/data/slime.ts";
import {QUEEN_COMBAT,QUEEN_MOVES,QUEEN_SPAWN} from "@upclass/shared/data/queen.ts";
import {QUEEN_ATTACKS} from "@upclass/shared/data/slime.ts";
import {queenAim} from "./queen.ts";
import { randomUUID } from "node:crypto";
import type { AreaShape } from "@upclass/shared";
import {GUARDIAN_MOVES,GUARDIAN_COMBAT,guardianBudget} from "@upclass/shared/data/guardian.ts";
import { OAK_ID, OAK_MOVES, OAK_COMBAT, oakBudget } from "@upclass/shared/data/oakheart.ts";
import { GUARDIAN_ATTACKS, OAK_ATTACKS } from "@upclass/shared/data/slime.ts";
import { LOTUS_FIELD, GEODE_FIELD, COBRA_FIELD, MARSHAL_FIELD, BELL_FIELD, BASTION_FIELD, PINE_FIELD, WASP_FIELD, DEW_FIELD, BOAR_FIELD, BOSS_ARENA, GUARDIAN_FIELD, OAK_FIELD, QUEEN_FIELD, type FieldBossDef } from "@upclass/shared/data/field-bosses.ts";
import { PLAYER } from "@upclass/shared/data/player.ts";
import { angleTo, distance, isInArea, type Point } from "@upclass/shared/rules/geometry.ts";
import { isBlocked, moveBody, nearestFree, type CollisionWorld } from "@upclass/shared/rules/collision.ts";
import { MonsterBrain, type MonsterHost } from "./monsters.ts";

const minute = 60000;
export const clearings = OAK_FIELD.homes;
type Visit = { id:string; site:number; spot?:number; arrives:number; ends:number; engaged:boolean };
type Calendar = { next:number; rolls:number; lastSite?:number; visit?:Visit };
export interface OakStore {
  read(guardian?:boolean,queen?:boolean,boar?:boolean,dewdrop?:boolean,hornet?:boolean,pine?:boolean,bastion?:boolean,bell?:boolean,marshal?:boolean,cobra?:boolean,geode?:boolean,lotus?:boolean): Calendar | undefined;
  write(value:Calendar,guardian?:boolean,queen?:boolean,boar?:boolean,dewdrop?:boolean,hornet?:boolean,pine?:boolean,bastion?:boolean,bell?:boolean,marshal?:boolean,cobra?:boolean,geode?:boolean,lotus?:boolean):void;
  account(playerId:string):string;
}

// One server process owns a world. All instances of meadow share the same
// calendar and only the chosen room can update the active encounter.
export class OakCalendar {
  data:Calendar;
  owner?:string;
  constructor(private store?:OakStore,readonly guardian=false,readonly queen=false,readonly boar=false,readonly dewdrop=false,readonly hornet=false,readonly pine=false,readonly bastion=false,readonly bell=false,readonly marshal=false,readonly cobra=false,readonly geode=false,readonly lotus=false) {
    if(lotus && (guardian||boar||queen||dewdrop||hornet||pine||bastion||bell||marshal||cobra||geode))throw Error("Lotus requires its own calendar");
    if(geode && (guardian||boar||queen||dewdrop||hornet||pine||bastion||bell||marshal||cobra))throw Error("Geode requires its own calendar");
    if(cobra && (guardian||boar||queen||dewdrop||hornet||pine||bastion||bell||marshal))throw Error("Cobra requires its own calendar");
    if(marshal && (guardian||boar||queen||dewdrop||hornet||pine||bastion||bell))throw Error("Marshal requires its own calendar");
    if(bell && (guardian||boar||queen||dewdrop||hornet||pine||bastion))throw Error("Bell requires its own calendar");
    if(bastion && (guardian||boar||queen||dewdrop||hornet||pine))throw Error("Bastion requires its own calendar");
    if(pine && (guardian||boar||queen||dewdrop||hornet))throw Error("Twinpine requires its own calendar");
    if(hornet && (guardian||boar||queen||dewdrop))throw Error("Glasswing requires its own calendar");
    if(dewdrop && (boar||queen||guardian))throw Error("Dewdrop requires its own calendar");
    if(boar && (queen||guardian))throw Error("Watchtower requires its own calendar");
    const saved=store?.read(guardian,queen,boar,dewdrop,hornet,pine,bastion,bell,marshal,cobra,geode,lotus) ?? {next:0,rolls:0};
    if(saved.visit?.spot!==undefined){
      const {spot,...visit}=saved.visit;
      saved.visit={...visit,site:spot};
    }
    this.data=saved;
  }
  // (G6.200 แชมป์) รุ่นก่อนหน้ารู้จักบอสรองจุดเดียว (site 0) · เก็บจุดจริงใน spot เพื่อให้ถอยรุ่นได้โดยห้องไม่ล้ม
  private persist(data:Calendar){
    const value=this.hourly && data.visit ? {...data,visit:{...data.visit,site:0,spot:data.visit.site}} : data;
    this.store?.write(value,this.guardian,this.queen,this.boar,this.dewdrop,this.hornet,this.pine,this.bastion,this.bell,this.marshal,this.cobra,this.geode,this.lotus);
  }
  get homes():readonly Point[]{return this.boss.homes;}
  get hourly(){return this.lotus || this.geode || this.cobra || this.marshal || this.bell || this.bastion || this.pine || this.dewdrop || this.hornet;}
  /** (G12.35) แถวของบอสตัวนี้ในทะเบียนกลาง data/field-bosses.ts */
  get boss():FieldBossDef{return this.lotus?LOTUS_FIELD:this.geode?GEODE_FIELD:this.cobra?COBRA_FIELD:this.marshal?MARSHAL_FIELD:this.bell?BELL_FIELD:this.bastion?BASTION_FIELD:this.pine?PINE_FIELD:this.hornet?WASP_FIELD:this.dewdrop?DEW_FIELD:this.boar?BOAR_FIELD:this.queen?QUEEN_FIELD:this.guardian?GUARDIAN_FIELD:OAK_FIELD;}
  // One visit per world, from first active room until defeat. Never reroll on a normal kill.
  tickHourly(now:number,rng=Math.random,players:Iterable<Point>=[]){
    if(!this.hourly || this.data.visit || this.data.next>now)return;
    const sites=this.homes;
    const options=sites.map((_,i)=>i).filter(i=>sites.length===1 || i!==this.data.lastSite);
    const nearby=Array.from(players);
    const quiet=options.filter(i=>nearby.every(p=>distance(p,sites[i]!)>BOSS_ARENA));
    const pool=quiet.length ? quiet : options;
    const site=pool[Math.floor(rng()*pool.length)]!;
    const value={...this.data,visit:{id:randomUUID(),site,arrives:now,ends:Number.MAX_SAFE_INTEGER,engaged:false}};
    this.persist(value);
    this.data=value;
  }
  defeat(now:number, room:string, rng:()=>number) {
    const d=this.data;
    if(this.hourly || d.visit || now<d.next)return false;
    d.next=(Math.floor(now/minute)+1)*minute;
    const early=d.rolls++<(this.queen?QUEEN_SPAWN.firstRolls:180);
    const chance=this.boar?(early?BOAR_COMBAT.initialChancePct:BOAR_COMBAT.lateChancePct)/100:this.queen?(early?QUEEN_SPAWN.initialChancePct:QUEEN_SPAWN.lateChancePct)/100
      :(this.guardian ? .004 : .005)*(early?1:3);
    const success=rng()<chance;
    if(success){
      const arrives=now+(this.queen?QUEEN_SPAWN.warningSeconds*1000:minute);
      const ends=arrives+(this.queen?QUEEN_SPAWN.idleSeconds*1000:7*minute);
      d.visit={id:randomUUID(),site:this.boss.homes.length>1?Math.floor(rng()*this.boss.homes.length):0,arrives,ends,engaged:false};
      this.owner=room;
    }
    this.persist(d);
    return success;
  }
  engage(now:number){
    const visit=this.data.visit;
    if(!visit || visit.engaged)return;
    visit.engaged=true;
    if(!this.hourly)visit.ends=now+(this.queen?QUEEN_SPAWN.combatSeconds*1000:480000);
    this.persist(this.data);
  }
  finish(now:number){
    const cooldown=this.boss.everyMs ?? (this.queen?QUEEN_SPAWN.cooldownMinutes:60)*minute;
    const next:Calendar={next:now+cooldown,rolls:0};
    if(this.hourly && this.data.visit)next.lastSite=this.data.visit.site;
    this.persist(next);
    this.data=next;
    delete this.owner;
  }
}
// Injected by the local room only. No shared world store or real player rewards.
export class LotusPracticeCalendar extends OakCalendar {
  constructor(){super(undefined,false,false,false,false,false,false,false,false,false,false,false,true);}
  override get homes(){return [LOTUS_HOME];}
}
export class GeodePracticeCalendar extends OakCalendar {
  constructor(){super(undefined,false,false,false,false,false,false,false,false,false,false,true);}
  override get homes(){return [GEODE_HOME];}
}
export class CobraPracticeCalendar extends OakCalendar {
  constructor(){super(undefined,false,false,false,false,false,false,false,false,false,true);}
  override get homes(){return [COBRA_HOME];}
}
export class MarshalPracticeCalendar extends OakCalendar {
  constructor(){super(undefined,false,false,false,false,false,false,false,false,true);}
  override get homes(){return [MARSHAL_HOME];}
}
export class BellPracticeCalendar extends OakCalendar {
  constructor(){super(undefined,false,false,false,false,false,false,false,true);}
  override get homes(){return [BELL_HOME];}
}
export class BastionPracticeCalendar extends OakCalendar {
  constructor(){super(undefined,false,false,false,false,false,false,true);}
  override get homes(){return [BASTION_HOME];}
}
export class MiniPracticeCalendar extends OakCalendar {
  constructor(kind:"pine"|"hornet"|"dew"){
    super(undefined,false,false,false,kind==="dew",kind==="hornet",kind==="pine");
  }
  override get homes(){return [this.pine?PINE_HOME:this.hornet?WASP_HOME:DEW_HOME];}
}
export class PinePracticeCalendar extends MiniPracticeCalendar {
  constructor(){super("pine");}
}

function hourlyWorld(kind:"lotus"|"geode"|"cobra"|"marshal"|"bell"|"bastion"|"pine"|"hornet"|"dew"){
  const worlds=new WeakMap<object,OakCalendar>();
  return (services:{oak?:OakStore;save:object})=>{
    let world=worlds.get(services.save);
    if(!world){
      world=new OakCalendar(services.oak,false,false,false,kind==="dew",kind==="hornet",kind==="pine",kind==="bastion",kind==="bell",kind==="marshal",kind==="cobra",kind==="geode",kind==="lotus");
      worlds.set(services.save,world);
    }
    return world;
  };
}
export const lotusFor=hourlyWorld("lotus");
export const geodeFor=hourlyWorld("geode");
export const cobraFor=hourlyWorld("cobra");
export const marshalFor=hourlyWorld("marshal");
export const bellFor=hourlyWorld("bell");
export const bastionFor=hourlyWorld("bastion");
export const twinpineFor=hourlyWorld("pine");
export const glasswingFor=hourlyWorld("hornet");
export const dewdropFor=hourlyWorld("dew");
const towerWorlds=new WeakMap<object,OakCalendar>();
const stairsWorlds=new WeakMap<object,OakCalendar>();
const meadowWorlds=new WeakMap<object,OakCalendar>(), hollowWorlds=new WeakMap<object,OakCalendar>();
export function calendarFor(services:{oak?:OakStore;save:object},guardian=false,queen=false,boar=false){
  const worlds=boar?towerWorlds:queen?stairsWorlds:guardian?hollowWorlds:meadowWorlds;
  let world=worlds.get(services.save);
  if(!world){world=new OakCalendar(services.oak,guardian,queen,boar);worlds.set(services.save,world);}
  return world;
}

// Include a half-second for reaction and require a continuous walkable route.
export function canEscapeOak(world:CollisionWorld,area:AreaShape,p:Point,windupMs:number,other?:AreaShape,third?:AreaShape,inner=0,extra?:readonly AreaShape[]){
  const r=PLAYER.bodyRadius;
  const inside=(x:number,y:number)=>Math.hypot(x-area.x,y-area.y)+r>=inner && isInArea(area,x,y,r) || (other && isInArea(other,x,y,r)) || (third && isInArea(third,x,y,r)) || extra?.some(zone=>isInArea(zone,x,y,r));
  if(!inside(p.x,p.y))return true;
  const max=(windupMs-500)*PLAYER.bossEscapeSpeed/1000;
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,dx=Math.cos(a),dy=Math.sin(a);
    for(let l=5;l<=max;l+=5){
      const x=p.x+l*dx,y=p.y+l*dy;
      if(isBlocked(world,x,y,r))break;
      if(!inside(x,y))return true;
    }
  }
  return false;
}

export class OakBrain extends MonsterBrain {
  private tunnel?:Point;
  private secondFist=false;
  private salvo=false;
  private stage=0;
  private lastSkill=-1;
  private returnPass=false;
  private followPine?:{index:2|4;aim:number};
  private freeAt=0;
  private cooldown=[0,0,0,0,0];
  private aloneSince:number|undefined;

  private actionIndex=0;
  private openedAt?:number;
  constructor(private host:MonsterHost, readonly calendar:OakCalendar, readonly visit:Visit){
    const p=calendar.homes[visit.site]!;
    const def=calendar.boss.type;
    super(def.typeId,def,nearestFree(host.collision,p.x,p.y,def.bodyRadius),host,null,undefined,true);
  }
  override knockBack(_world:CollisionWorld){return {x:this.state.x,y:this.state.y};}
  override interrupt(){return false;}
  override root(){}
  override taunt(){}
  override stun(until:number){
    this.returnPass=false; delete this.followPine; delete this.tunnel; this.salvo=false; this.secondFist=false;
    if(this.attack)this.cooldown[this.actionIndex]=this.host.now+this.attack.move.cooldownMs;
    super.stun(until);
  }
  /** (G6.152) HP each healer really restored to fighters. Kept apart from damageBy, so damage totals stay the same. */
  readonly healedBy=new Map<string,number>();
  /** (G6.155) People who hit this boss on purpose and stayed in the arena. Their area hits count, see boss-aim.ts. */
  readonly meant=new Set<string>();
  isFighter(id:string){return this.damageBy.has(id) || this.healedBy.has(id);}
  /** Everyone in the fight: people who hit the boss, then people who only healed them. */
  fighterIds(){return new Set([...this.damageBy.keys(),...this.healedBy.keys()]);}
  contribution(id:string){return (this.damageBy.get(id)??0)+(this.healedBy.get(id)??0);}
  /** The room has checked the party, the arena and the overheal. The first heal joins the fight like a first hit. */
  onHealed(id:string,healedId:string,amount:number){
    if(amount<=0 || !this.alive || id===healedId || !this.isFighter(healedId))return;
    this.join(id);
    this.healedBy.set(id,(this.healedBy.get(id)??0)+amount);
  }
  override onDamaged(id:string,sid:string,amount:number){
    if(amount<=0)return;
    if(this.calendar.queen&&!this.damageBy.size){
      // Lock group size at the first hit, never heal on player death or departure.
      const n=Array.from(this.host.targetablePlayers()).filter(([,p])=>distance(p,this.home)<=BOSS_ARENA).length;
      const s=this.state, factor=1+.15*Math.max(0,n-1);
      const hp=Math.round(QUEEN_COMBAT.maxHp*factor),shield=Math.round(QUEEN_COMBAT.shield.max*factor);
      s.hp+=hp-s.maxHp; s.maxHp=hp;
      s.shield+=shield-s.shieldMax; s.shieldMax=shield;
    }
    this.join(id);
    this.calendar.engage(this.host.now);
    this.damageBy.set(id,(this.damageBy.get(id)??0)+amount);
    this.meant.add(id);
    this.targetSession=sid;
    const s=this.state;
    const stage=this.calendar.hourly?(s.hp<=s.maxHp*.5?1:0):s.hp<=s.maxHp*.4?2:s.hp<=s.maxHp*.7?1:0;
    if(stage>this.stage && this.alive){
      this.stage=stage;
      s.shield=s.shieldMax;
      if(this.calendar.queen)this.phasePending=true;

    }
  }
  private join(id:string){
    if(!this.calendar.queen && !this.isFighter(id) && this.alive){
      this.openedAt??=this.host.now;
      const config=this.calendar.lotus?LOTUS_COMBAT:this.calendar.geode?GEODE_COMBAT:this.calendar.cobra?COBRA_COMBAT:this.calendar.marshal?MARSHAL_COMBAT:this.calendar.bell?BELL_COMBAT:this.calendar.bastion?BASTION_COMBAT:this.calendar.pine?PINE_COMBAT:this.calendar.hornet?WASP_COMBAT:this.calendar.dewdrop?DEW_COMBAT:this.calendar.boar?BOAR_COMBAT:this.calendar.guardian?GUARDIAN_COMBAT:OAK_COMBAT;
      if(this.host.now-this.openedAt<config.openingMs){
        // Preserve percentage progress, including a fully broken shield.
        const s=this.state, next=(this.calendar.lotus?lotusBudget:this.calendar.geode?geodeBudget:this.calendar.cobra?cobraBudget:this.calendar.marshal?marshalBudget:this.calendar.bell?bellBudget:this.calendar.bastion?bastionBudget:this.calendar.pine?pineBudget:this.calendar.hornet?waspBudget:this.calendar.dewdrop?dewBudget:this.calendar.boar?boarBudget:this.calendar.guardian?guardianBudget:oakBudget)(this.fighterIds().size+1);
        s.hp=Math.max(1,Math.floor(s.hp*next.maxHp/s.maxHp));
        s.shield=Math.floor(s.shield*next.shieldMax/s.shieldMax);
        Object.assign(s,next);
      }
    }
  }
  private phasePending=false;
  private resetArena(){
    this.resetControl();
    this.phasePending=false;
    this.openedAt=undefined;
    this.returnPass=false; delete this.followPine; delete this.tunnel; this.salvo=false; this.secondFist=false;
    if(this.calendar.lotus)Object.assign(this.state,lotusBudget(1));
    if(this.calendar.geode)Object.assign(this.state,geodeBudget(1));
    if(this.calendar.cobra)Object.assign(this.state,cobraBudget(1));
    if(this.calendar.marshal)Object.assign(this.state,marshalBudget(1));
    if(this.calendar.bell)Object.assign(this.state,bellBudget(1));
    if(this.calendar.bastion)Object.assign(this.state,bastionBudget(1));
    if(this.calendar.pine)Object.assign(this.state,pineBudget(1));
    if(this.calendar.hornet)Object.assign(this.state,waspBudget(1));
    if(this.calendar.dewdrop)Object.assign(this.state,dewBudget(1));
    if(this.calendar.boar)Object.assign(this.state,boarBudget(1));
    if(this.calendar.guardian)Object.assign(this.state,guardianBudget(1));
    if(this.def.typeId===OAK_ID)Object.assign(this.state,oakBudget(1));
    if(this.calendar.queen){this.state.maxHp=QUEEN_COMBAT.maxHp;this.state.shieldMax=QUEEN_COMBAT.shield.max;}
    const s=this.state;
    Object.assign(s,{x:this.home.x,y:this.home.y,hp:s.maxHp,shield:s.shieldMax,mode:"idle",stunUntil:0});
    this.attack=null;
    this.targetSession=null;
    this.damageBy.clear();
    this.healedBy.clear();
    this.meant.clear();
    this.cooldown.fill(0);
    this.freeAt=this.stage=0;

    this.lastSkill=-1;
    this.aloneSince=undefined;
    this.spawnSeq++;
  }
  private updateLotus(host:MonsterHost,dt:number,targets:[string,Point][]){
    const {now}=host,s=this.state;
    if(this.attack){
      const a=this.attack,i=this.actionIndex,def=LOTUS_MOVES[i]!;
      if(def.id==="bloom" && a.area?.shape==="circle" && a.locked){
        const t=Math.max(0,Math.min(1,1-(a.resolvesAt-now)/def.airMs));
        s.x=a.locked.x+(a.area.x-a.locked.x)*t;
        s.y=a.locked.y+(a.area.y-a.locked.y)*t;
      }
      if(now<a.resolvesAt)return;
      if(def.id==="jets" && a.area?.shape==="rect"){
        const sweep=a.bossSweep??={from:0,to:0,hit:new Set<string>()};
        const lanes=cheekLanes(a.area);
        // Reuse the hit ledger even when a slow frame crosses both deadlines.
        while(sweep.to<2 && now>=a.resolvesAt+sweep.to*def.travelMs){
          host.resolveMonsterAttack(this,{...a,area:lanes[sweep.to++]!});
        }
        if(sweep.to<2)return;
      }else if(def.id==="bloom" && a.area?.shape==="circle"){
        a.bossSweep={from:0,to:0,hit:new Set<string>()};
        for(const area of [a.area,...lotusPetals(a.area)])host.resolveMonsterAttack(this,{...a,area});
      }else host.resolveMonsterAttack(this,a);
      this.attack=null;
      this.cooldown[i]=now+def.cooldownMs;
      this.freeAt=now+def.recoveryMs;
      s.mode="idle";
      return;
    }
    if(now<this.freeAt || !targets.length)return;
    const [sid,p]=targets[0]!,d=distance(s,p),angle=angleTo(s,p);
    this.targetSession=sid;
    s.facing=angle;
    for(const i of this.lastSkill===1?[2,1,0]:[1,2,0]){
      const def=LOTUS_MOVES[i]!,move=LOTUS_ATTACKS[i]!;
      if(now<this.cooldown[i]! || d>def.reach)continue;
      let area:AreaShape;
      if(def.id==="bloom"){
        // Lock a walkable landing before telling clients. Interruptions leave the frog on valid ground.
        let length=0;
        while(length<d){
          const next=Math.min(d,length+5);
          const x=s.x+Math.cos(angle)*next,y=s.y+Math.sin(angle)*next;
          if(distance(this.home,{x,y})>LOTUS_COMBAT.leash || isBlocked(host.collision,x,y,this.def.bodyRadius+3))break;
          length=next;
        }
        if(d-length>def.radius)continue;
        area={shape:"circle",x:s.x+Math.cos(angle)*length,y:s.y+Math.sin(angle)*length,radius:def.radius};
      }else if(def.id==="jets"){
        area={shape:"rect",x:s.x,y:s.y,angle,length:def.reach,width:def.width};
      }else area={shape:"cone",x:s.x,y:s.y,angle,radius:def.reach,spread:def.spread};
      const petals=area.shape==="circle"?lotusPetals(area):undefined;
      if(targets.some(([,v])=>!canEscapeOak(host.collision,area,v,def.windupMs,undefined,undefined,0,petals))){
        this.cooldown[i]=now+400;
        continue;
      }
      this.actionIndex=i;
      if(i)this.lastSkill=i;
      const actionId=host.newActionId(),resolvesAt=now+def.windupMs;
      s.mode="windup";
      this.attack={actionId,move,startedAt:now,resolvesAt,targetSession:sid,area,angle,locked:{x:s.x,y:s.y}};
      host.broadcastAction({actionId,actorId:this.id,actorKind:"monster",moveId:move.moveId,
        startedAt:now,resolvesAt,targetId:sid,area,angle});
      return;
    }
    s.mode=d>108?"chase":"idle";
    if(d>108){
      const step=Math.min(d-108,dt*this.def.chaseSpeed);
      const pos=moveBody(host.collision,s.x,s.y,Math.cos(angle)*step,Math.sin(angle)*step,this.def.bodyRadius);
      if(distance(this.home,pos)<=LOTUS_COMBAT.leash){s.x=pos.x;s.y=pos.y;}
    }
  }
  private updateGeode(host:MonsterHost,dt:number,targets:[string,Point][]){
    const {now}=host,s=this.state;
    if(this.attack){
      const a=this.attack;
      if(now<a.resolvesAt)return;
      const i=this.actionIndex,def=GEODE_MOVES[i]!;
      if(def.id==="ridges" && a.area?.shape==="rect"){
        const sweep=a.bossSweep??={from:0,to:0,hit:new Set<string>()};
        const rows=ridgeRows(a.area);
        // Catch up after a slow frame, sharing the hit set for the whole skill.
        while(sweep.to<rows.length && now>=a.resolvesAt+sweep.to*def.stepMs){
          host.resolveMonsterAttack(this,{...a,area:rows[sweep.to++]!});
        }
        if(sweep.to<rows.length)return;
      }else host.resolveMonsterAttack(this,a);
      this.attack=null;
      this.cooldown[i]=now+def.cooldownMs;
      this.freeAt=now+def.recoveryMs;
      s.mode="idle";
      return;
    }
    if(now<this.freeAt || !targets.length)return;
    const [sid,p]=targets[0]!,d=distance(s,p),angle=angleTo(s,p);
    this.targetSession=sid;
    s.facing=angle;
    for(const i of this.lastSkill===1?[2,1,0]:[1,2,0]){
      const def=GEODE_MOVES[i]!,move=GEODE_ATTACKS[i]!;
      if(now<this.cooldown[i]! || d>def.reach)continue;
      // Bias the warning towards the raised claw. Lock direction at cast start.
      const area:AreaShape=def.id==="ridges"
        ? {shape:"rect",x:s.x,y:s.y,angle,length:def.reach,width:def.width}
        : {shape:"cone",x:s.x,y:s.y,angle:angle+(def.id==="crush"?(Math.cos(angle)>=0?-.35:.35):0),radius:def.reach,spread:def.spread};
      const rows=area.shape==="rect"?ridgeRows(area):[area] as const;
      if(targets.some(([,v])=>!canEscapeOak(host.collision,rows[0],v,def.windupMs,rows[1],rows[2]))){
        this.cooldown[i]=now+400;
        continue;
      }
      this.actionIndex=i;
      if(i)this.lastSkill=i;
      const actionId=host.newActionId(),resolvesAt=now+def.windupMs;
      s.mode="windup";
      this.attack={actionId,move,startedAt:now,resolvesAt,targetSession:sid,area,angle};
      host.broadcastAction({actionId,actorId:this.id,actorKind:"monster",moveId:move.moveId,
        startedAt:now,resolvesAt,targetId:sid,area,angle});
      return;
    }
    s.mode=d>116?"chase":"idle";
    if(d>116){
      const step=Math.min(d-116,dt*this.def.chaseSpeed);
      const pos=moveBody(host.collision,s.x,s.y,Math.cos(angle)*step,Math.sin(angle)*step,this.def.bodyRadius);
      s.x=pos.x;s.y=pos.y;
    }
  }
  private updateCobra(host:MonsterHost,dt:number,targets:[string,Point][]){
    const {now}=host,s=this.state;
    if(this.attack){
      const a=this.attack;
      if(now<a.resolvesAt)return;
      const i=this.actionIndex,def=COBRA_MOVES[i]!;
      if(def.id==="roots"){
        const sweep=a.bossSweep??={from:0,to:0,hit:new Set<string>()};
        sweep.from=sweep.to;
        sweep.to=Math.min(now-a.resolvesAt,def.travelMs);
        host.resolveMonsterAttack(this,a);
        if(sweep.to<def.travelMs)return;
      }else host.resolveMonsterAttack(this,a);
      this.attack=null;
      this.cooldown[i]=now+def.cooldownMs;
      this.freeAt=now+def.recoveryMs;
      s.mode="idle";
      return;
    }
    if(now<this.freeAt || !targets.length)return;
    const [sid,p]=targets[0]!,d=distance(s,p),angle=angleTo(s,p);
    this.targetSession=sid;
    s.facing=angle;
    for(const i of this.lastSkill===1?[2,1,0]:[1,2,0]){
      const def=COBRA_MOVES[i]!,move=COBRA_ATTACKS[i]!;
      if(now<this.cooldown[i]! || d>def.reach)continue;
      // The opening in the thorn ring stays a fixed angle away from the initial target.
      const roots=def.id==="roots";
      const area:AreaShape={shape:"cone",x:s.x,y:s.y,angle:roots?angle+1.12-Math.PI:angle,radius:def.reach,spread:def.spread};
      const fan=def.id==="fan"?leafFan(area):undefined;
      if(targets.some(([,v])=>!canEscapeOak(host.collision,area,v,def.windupMs,fan?.[1],fan?.[2],roots?def.inner:0))){
        this.cooldown[i]=now+400;
        continue;
      }
      this.actionIndex=i;
      if(i)this.lastSkill=i;
      const actionId=host.newActionId(),resolvesAt=now+def.windupMs;
      s.mode="windup";
      this.attack={actionId,move,startedAt:now,resolvesAt,targetSession:sid,area,angle};
      host.broadcastAction({actionId,actorId:this.id,actorKind:"monster",moveId:move.moveId,
        startedAt:now,resolvesAt,targetId:sid,area,angle});
      return;
    }
    s.mode=d>116?"chase":"idle";
    if(d>116){
      const step=Math.min(d-116,dt*this.def.chaseSpeed);
      const pos=moveBody(host.collision,s.x,s.y,Math.cos(angle)*step,Math.sin(angle)*step,this.def.bodyRadius);
      s.x=pos.x;s.y=pos.y;
    }
  }
  private updateMarshal(host:MonsterHost,dt:number,targets:[string,Point][]){
    const {now}=host,s=this.state;
    if(this.attack){
      const a=this.attack;
      if(now<a.resolvesAt)return;
      const i=this.actionIndex,def=MARSHAL_MOVES[i]!;
      if(def.shape==="circle" && a.area?.shape==="circle"){
        const sweep=a.bossSweep??={from:0,to:0,hit:new Set<string>()};
        sweep.from=sweep.to;
        sweep.to=Math.min(now-a.resolvesAt,def.travelMs);
        host.resolveMonsterAttack(this,{...a,area:{...a.area,...waveBand(sweep.to,sweep.from)}});
        if(sweep.to<def.travelMs)return;
      }else{
        host.resolveMonsterAttack(this,a);
      }
      this.attack=null;
      this.cooldown[i]=now+def.cooldownMs;
      this.freeAt=now+def.recoveryMs;
      this.secondFist=i===1;
      s.mode="idle";
      return;
    }
    if(now<this.freeAt || !targets.length)return;
    // Retarget the second punch, then lock direction until that fist lands.
    const [sid,p]=targets[0]!,d=distance(s,p),angle=angleTo(s,p);
    this.targetSession=sid;
    s.facing=angle;
    const order=this.lastSkill===1?[3,1,0]:[1,3,0];
    if(this.secondFist)order.unshift(2);
    this.secondFist=false;
    for(const i of order){
      const def=MARSHAL_MOVES[i]!,move=MARSHAL_ATTACKS[i]!;
      if(now<this.cooldown[i]! || d>def.reach)continue;
      let area:AreaShape;
      if(def.shape==="rect"){
        let length=0;
        for(let n=4;n<=def.reach;n+=4){
          if(isBlocked(host.collision,s.x+Math.cos(angle)*n,s.y+Math.sin(angle)*n,8))break;
          length=n;
        }
        if(length<d-PLAYER.bodyRadius)continue;
        area={shape:"rect",x:s.x,y:s.y,angle,length,width:def.width};
      }else if(def.shape==="circle"){
        area={shape:"circle",x:s.x,y:s.y,radius:def.reach,innerRadius:def.inner};
      }else area={shape:"cone",x:s.x,y:s.y,angle,radius:def.reach,spread:def.spread};
      if(targets.some(([,v])=>!canEscapeOak(host.collision,area,v,def.windupMs))){
        this.cooldown[i]=now+400;
        continue;
      }
      this.actionIndex=i;
      if(i===1 || i===3)this.lastSkill=i;
      const actionId=host.newActionId(),resolvesAt=now+def.windupMs;
      s.mode="windup";
      this.attack={actionId,move,startedAt:now,resolvesAt,targetSession:sid,area,angle};
      host.broadcastAction({actionId,actorId:this.id,actorKind:"monster",moveId:move.moveId,
        startedAt:now,resolvesAt,targetId:sid,area,angle});
      return;
    }
    s.mode=d>116?"chase":"idle";
    if(d>116){
      const step=Math.min(d-116,dt*this.def.chaseSpeed);
      const pos=moveBody(host.collision,s.x,s.y,Math.cos(angle)*step,Math.sin(angle)*step,this.def.bodyRadius);
      s.x=pos.x;s.y=pos.y;
    }
  }
  private updateBell(host:MonsterHost,dt:number,targets:[string,Point][]){
    const {now}=host,s=this.state;
    if(this.attack){
      if(now<this.attack.resolvesAt)return;
      const attack=this.attack,def=BELL_MOVES[this.actionIndex]!;
      this.attack=null;
      this.cooldown[this.actionIndex]=now+def.cooldownMs;
      this.freeAt=now+def.recoveryMs;
      s.mode="idle";
      host.resolveMonsterAttack(this,attack);
      return;
    }
    if(now<this.freeAt || !targets.length)return;
    const [sid,p]=targets[0]!,d=distance(s,p),angle=angleTo(s,p);
    this.targetSession=sid;
    s.facing=angle;
    const ready=(i:number)=>now>=this.cooldown[i]! && d<=BELL_MOVES[i]!.reach;
    // Prefer the opposite skill. When one is blocked, try another instead of
    // forcing a player into a cliff or getting stuck in a windup loop.
    for(const i of this.lastSkill===1?[2,1,0]:[1,2,0]){
      if(!ready(i))continue;
      const def=BELL_MOVES[i]!,move=BELL_ATTACKS[i]!;
      const area:AreaShape=def.shape==="cone"?
        {shape:"cone",x:s.x,y:s.y,radius:def.reach,angle,spread:def.spread}:
        {shape:"rect",x:s.x,y:s.y,length:def.reach,angle,width:def.width};
      const lanes=area.shape==="rect"?bellLanes(area):[area];
      if(targets.some(([,v])=>!canEscapeOak(host.collision,area,v,def.windupMs,lanes[1],lanes[2]))){
        this.cooldown[i]=now+500;
        continue;
      }
      this.actionIndex=i;
      if(i!==0)this.lastSkill=i;
      const actionId=host.newActionId(),resolvesAt=now+def.windupMs;
      s.mode="windup";
      this.attack={actionId,move,startedAt:now,resolvesAt,targetSession:sid,area,angle};
      host.broadcastAction({actionId,actorId:this.id,actorKind:"monster",moveId:move.moveId,
        startedAt:now,resolvesAt,targetId:sid,area,angle});
      return;
    }
    s.mode=d>105?"chase":"idle";
    if(d>105){
      const step=Math.min(d-105,dt*this.def.chaseSpeed);
      const pos=moveBody(host.collision,s.x,s.y,Math.cos(angle)*step,Math.sin(angle)*step,this.def.bodyRadius);
      s.x=pos.x;s.y=pos.y;
    }
  }
  private updateBastion(host:MonsterHost,dt:number,targets:[string,Point][]){
    const s=this.state,now=host.now,a=this.attack;
    if(a){
      const i=this.actionIndex,def=BASTION_MOVES[i]!;
      if(i===1 && a.area && a.area.shape==="circle" && this.tunnel){
        // The destination was swept against terrain before broadcasting. Move the
        // authoritative body as the ridge travels, so a stun stops it in place.
        const u=Math.max(0,Math.min(1,((now-a.startedAt)/def.windupMs-.25)/.64));
        const f=u*u*(3-2*u);
        s.x=this.tunnel.x+(a.area.x-this.tunnel.x)*f;
        s.y=this.tunnel.y+(a.area.y-this.tunnel.y)*f;
      }
      if(now<a.resolvesAt)return;
      this.attack=null;
      delete this.tunnel;
      this.cooldown[i]=now+def.cooldownMs;
      this.freeAt=now+def.recoveryMs;
      this.salvo=i===2;
      if(i===1 || i===3){
        const other=i===1?2:1;
        this.cooldown[other]=Math.max(this.cooldown[other]!,now+1450);
      }
      s.mode="idle";
      host.resolveMonsterAttack(this,a);
      return;
    }
    if(now<this.freeAt || !targets.length)return;
    const follow=this.salvo;
    this.salvo=false;
    const [sid,p]=(follow?[...targets].reverse().find(([,v])=>distance(s,v)<=BASTION_MOVES[3].reach):undefined)??targets[0]!;
    const d=distance(s,p),angle=angleTo(s,p);
    s.facing=angle;
    this.targetSession=sid;
    const ready=(i:number)=>now>=this.cooldown[i]! && d<=BASTION_MOVES[i]!.reach;
    const i=follow && ready(3)?3:ready(1) && this.lastSkill!==1?1:ready(2)?2:ready(0)?0:-1;
    if(i===-1){
      s.mode=d>98?"chase":"idle";
      if(d>98){
        const step=Math.min(d-98,dt*this.def.chaseSpeed);
        const pos=moveBody(host.collision,s.x,s.y,Math.cos(angle)*step,Math.sin(angle)*step,this.def.bodyRadius);
        if(distance(pos,this.home)<=this.def.leashRadius){s.x=pos.x;s.y=pos.y;}
      }
      return;
    }
    const def=BASTION_MOVES[i]!,move=BASTION_ATTACKS[i]!;
    let area:AreaShape;
    if(def.shape==="cone"){
      area={shape:"cone",x:s.x,y:s.y,radius:def.reach,angle,spread:def.spread};
    }else if(i===1){
      let x=s.x,y=s.y;
      for(let l=4;l<=d-74;l+=4){
        const nx=s.x+Math.cos(angle)*l,ny=s.y+Math.sin(angle)*l;
        if(distance({x:nx,y:ny},this.home)>this.def.leashRadius || isBlocked(host.collision,nx,ny,this.def.bodyRadius))break;
        x=nx;y=ny;
      }
      if(distance({x,y},p)>def.radius-12){this.cooldown[i]=now+800;return;}
      area={shape:"circle",x,y,radius:def.radius};
    }else area={shape:"circle",x:p.x,y:p.y,radius:def.radius};
    if(targets.some(([,v])=>!canEscapeOak(host.collision,area,v,def.windupMs))){
      this.cooldown[i]=now+500;
      return;
    }
    if(i===1)this.tunnel={x:s.x,y:s.y};
    if(i>0)this.lastSkill=i;
    this.actionIndex=i;
    const actionId=host.newActionId(),resolvesAt=now+def.windupMs;
    s.mode="windup";
    this.attack={actionId,move,startedAt:now,resolvesAt,targetSession:sid,area,angle};
    host.broadcastAction({actionId,actorId:this.id,actorKind:"monster",moveId:move.moveId,startedAt:now,resolvesAt,targetId:sid,area,angle});
  }
  private updatePine(host:MonsterHost,dt:number,targets:[string,Point][]){
    const {now}=host,s=this.state;
    if(this.attack){
      if(now<this.attack.resolvesAt)return;
      const attack=this.attack,i=this.actionIndex,move=PINE_MOVES[i]!;
      this.attack=null;
      this.cooldown[i]=now+move.cooldownMs;
      this.freeAt=now+move.recoveryMs;
      if(i===1)this.followPine={index:2,aim:(attack.angle??s.facing)+.66};
      if(i===3) this.followPine={index:4,aim:attack.angle??s.facing};
      if(i===2 || i===4){
        const other=i===2?3:1;
        this.cooldown[other]=Math.max(this.cooldown[other]!,now+2200);
      }
      s.mode="idle";
      host.resolveMonsterAttack(this,attack);
      return;
    }
    if(now<this.freeAt || !targets.length)return;
    const follow=this.followPine;
    delete this.followPine;
    const [sid,p]=(follow?.index===4?[...targets].reverse().find(([,v])=>distance(s,v)<=PINE_MOVES[4].reach):undefined)??targets[0]!;
    const d=distance(s,p),aim=angleTo(s,p);
    s.facing=aim;
    this.targetSession=sid;
    const ready=(k:number)=>now>=this.cooldown[k]! && d<=PINE_MOVES[k]!.reach;
    const i:number=follow?.index===2?2:follow?.index===4 && ready(4)?4:
      ready(1) && this.lastSkill!==1?1:ready(3) && (this.lastSkill!==3 || d>PINE_MOVES[1].reach)?3:ready(0)?0:-1;
    if(i<0){
      s.mode=d>87?"chase":"idle";
      if(d>87){
        const step=Math.min(d-87,dt*this.def.chaseSpeed);
        const pos=moveBody(host.collision,s.x,s.y,Math.cos(aim)*step,Math.sin(aim)*step,this.def.bodyRadius);
        s.x=pos.x;s.y=pos.y;
      }
      return;
    }
    // The second sweep mirrors the first around the original aim. Each pinecone locks afresh.
    const angle=i===1?aim-.66:i===2?follow!.aim+.66:aim;
    const def=PINE_MOVES[i]!,move=PINE_ATTACKS[i]!;
    const area:AreaShape=def.shape==="circle"?{shape:"circle",x:p.x,y:p.y,radius:def.radius}:
      {shape:"cone",x:s.x,y:s.y,radius:def.reach,angle,spread:def.spread};
    if(targets.some(([,v])=>!canEscapeOak(host.collision,area,v,def.windupMs))){
      this.cooldown[i]=now+600;
      return;
    }
    this.actionIndex=i;
    if(i===1 || i===3)this.lastSkill=i;
    const actionId=host.newActionId(),resolvesAt=now+def.windupMs;
    s.mode="windup";
    this.attack={actionId,move,startedAt:now,resolvesAt,targetSession:sid,area,angle};
    host.broadcastAction({actionId,actorId:this.id,actorKind:"monster",moveId:move.moveId,
      startedAt:now,resolvesAt,targetId:sid,area,angle});
  }
  override update(host:MonsterHost,dt:number){
    if(!this.alive || !this.damageBy.size)return;
    const {now}=host,s=this.state;
    const players=Array.from(host.targetablePlayers()).filter(([,p])=>distance(p,this.home)<=BOSS_ARENA);
    const fighters=new Set(Array.from(this.fighterIds(),id=>host.sessionOfPlayer(id)));
    if(!players.some(([sid])=>fighters.has(sid))){
      if(this.aloneSince===undefined){
        this.attack=null;
        s.mode=now<s.stunUntil?"stunned":"idle";
        this.returnPass=false; delete this.followPine; delete this.tunnel; this.salvo=false; this.secondFist=false;
        this.aloneSince=now;
      }
      if(now-this.aloneSince>=20000)this.resetArena();
      return;
    }
    this.aloneSince=undefined;
    if(now<s.stunUntil)return;
    if(s.mode==="stunned")s.mode="idle";
    s.stunUntil=0;
    if(this.calendar.queen){
      const targets=players.filter(([sid])=>fighters.has(sid)).sort((a,b)=>distance(s,a[1])-distance(s,b[1]));
      return this.updateQueen(host,dt,targets);
    }
    if(this.calendar.lotus || this.calendar.geode || this.calendar.cobra || this.calendar.marshal || this.calendar.bell || this.calendar.bastion || this.calendar.pine){
      const targets=players.filter(([sid])=>fighters.has(sid)).sort((a,b)=>distance(s,a[1])-distance(s,b[1]));
      if(this.calendar.lotus)return this.updateLotus(host,dt,targets);
      if(this.calendar.geode)return this.updateGeode(host,dt,targets);
      if(this.calendar.cobra)return this.updateCobra(host,dt,targets);
      if(this.calendar.marshal)return this.updateMarshal(host,dt,targets);
      if(this.calendar.bell)return this.updateBell(host,dt,targets);
      if(this.calendar.bastion)return this.updateBastion(host,dt,targets);
      return this.updatePine(host,dt,targets);
    }
    const boar=this.calendar.boar;
    const dew=this.calendar.dewdrop;
    const wasp=this.calendar.hornet;
    const moves=wasp?WASP_MOVES:dew?DEW_MOVES:boar?BOAR_MOVES:this.calendar.guardian?GUARDIAN_MOVES:OAK_MOVES;
    const dash=wasp?WASP_COMBAT:dew?DEW_COMBAT:boar?BOAR_COMBAT:OAK_COMBAT;
    if(this.attack){
      if(now<this.attack.resolvesAt)return;
      const attack=this.attack;
      if(!this.calendar.guardian && attack.area?.shape==="rect" && !(wasp && this.actionIndex===1)){
        const line=attack.area;
        const sweep=attack.bossSweep??={from:0,to:0,hit:new Set<string>()};
        sweep.from=sweep.to;
        sweep.to=line.length*Math.min(1,(now-attack.resolvesAt)/dash.dashMs);
        const dx=Math.cos(line.angle),dy=Math.sin(line.angle);
        s.x=line.x+sweep.to*dx;s.y=line.y+sweep.to*dy;
        if(sweep.to>sweep.from)host.resolveMonsterAttack(this,{...attack,area:{
          ...line,x:line.x+sweep.from*dx,y:line.y+sweep.from*dy,length:sweep.to-sweep.from
        }});
        if(sweep.to<line.length)return;
        if(boar){
          // One delayed pulse on the locked lane. Stun or BREAK clears this.attack before ignition.
          if(now<attack.resolvesAt+dash.dashMs+BOAR_COMBAT.afterburnMs)return;
          host.resolveMonsterAttack(this,{...attack,bossSweep:undefined,
            sweep:{pass:1,distance:line.length,turn:0,hit:new Set<string>()}});
        }
      }else host.resolveMonsterAttack(this,attack);
      this.attack=null;
      this.cooldown[this.actionIndex]=now+attack.move.cooldownMs;
      if(wasp){
        this.returnPass=this.actionIndex===2;
        if(this.actionIndex===1)this.cooldown[2]=Math.max(this.cooldown[2]!,now+2350);
        if(this.actionIndex>=2)this.cooldown[1]=Math.max(this.cooldown[1]!,now+2200);
      }
      if(dew && this.actionIndex>0){
        const other=3-this.actionIndex;
        this.cooldown[other]=Math.max(this.cooldown[other]!,now+2400);
      }
      this.freeAt=now+moves[this.actionIndex]!.recoveryMs;
      s.mode="idle";
      return;
    }
    if(now<this.freeAt)return;
    const targets=players.filter(([sid])=>fighters.has(sid)).sort((a,b)=>distance(s,a[1])-distance(s,b[1]));
    let [sid,p]=targets[0]!;
    const d=distance(s,p);
    // Resolve obstacle and leash limits before publishing the charge lane.
    const roll=wasp?WASP_MOVES[2]:dew?DEW_MOVES[2]:boar?BOAR_MOVES[2]:OAK_MOVES[2];
    let length=0;
    const far=!this.calendar.guardian && (this.returnPass || (now>=this.cooldown[2]! && this.lastSkill!==2)) &&
      [...targets].reverse().find(([,v])=>{
        const dist=distance(s,v);
        if(dist>roll.reach)return false;
        const a=angleTo(s,v),end=Math.min(roll.reach,dist+dash.dashOverrun);
        length=0;
        for(let t=4;t<=end;t+=4){
          const x=s.x+t*Math.cos(a),y=s.y+t*Math.sin(a);
          if(distance({x,y},this.home)>this.def.leashRadius || isBlocked(host.collision,x,y,this.def.bodyRadius))break;
          length=t;
        }
        return length>=Math.max(wasp?100:40,dist-12);
      });
    const ready=(i:number)=>now>=this.cooldown[i]! && (i===0 || this.lastSkill!==i);
    let i=-1;
    if(wasp){
      const follow=this.returnPass;
      this.returnPass=false;
      if(follow && far){[sid,p]=far;i=3;}
      else if(d<=WASP_MOVES[1].reach && ready(1))i=1;
      else if(far && ready(2)){[sid,p]=far;i=2;}
      else if(d<=WASP_MOVES[0].reach && ready(0))i=0;
    }else if(dew){
      if(d<=DEW_MOVES[1].radius && ready(1))i=1;
      else if(far && ready(2)){[sid,p]=far;i=2;}
      else if(d<=DEW_MOVES[0].reach && ready(0))i=0;
    }else if(this.calendar.guardian){
      const [fist,fault,rings,,uproot]=GUARDIAN_MOVES;
      if(this.stage===2 && d<=uproot.radius && ready(4))i=4;
      else if(this.stage>=1 && ready(3))i=3;
      else if(ready(2) && targets.some(([,v])=>distance(s,v)>=rings.innerRadius && distance(s,v)<=rings.outerRadius))i=2;
      else if(ready(1)){
        // The roots stop at the first solid obstacle. Publish that same length to all clients.
        const target=[...targets].reverse().find(([,v])=>{
          const dist=distance(s,v);
          if(dist>fault.reach)return false;
          const a=angleTo(s,v);
          length=0;
          for(let t=4;t<=fault.reach;t+=4){
            const x=s.x+t*Math.cos(a),y=s.y+t*Math.sin(a);
            if(distance({x,y},this.home)>this.def.leashRadius || isBlocked(host.collision,x,y,4))break;
            length=t;
          }
          return length>=Math.max(40,dist);
        });
        if(target){[sid,p]=target;i=1;}
      }
      if(i<0 && d<=fist.reach && ready(0))i=0;
    }else if(boar){
      const [tusks,stomp,,marks,ring]=BOAR_MOVES;
      if(this.stage+1>=ring.phase && ready(4) && targets.some(([,v])=>distance(s,v)<=ring.outerRadius))i=4;
      else if(this.stage+1>=marks.phase && ready(3))i=3;
      else if(far && distance(s,far[1])>tusks.reach){[sid,p]=far;i=2;}
      else if(d<=tusks.reach && ready(0))i=0;
      else if(d<=stomp.radius && ready(1))i=1;
      else if(far){[sid,p]=far;i=2;}
    }else if(this.stage+1>=OAK_MOVES[3].phase && ready(3)){
      // Aim at the biggest group of fighters. People hunting nearby who never hit the boss are not chosen.
      const count=(v:Point)=>targets.filter(([,other])=>distance(v,other)<=OAK_MOVES[3].radius).length;
      [sid,p]=[...targets].sort((a,b)=>count(b[1])-count(a[1]))[0]!;
      i=3;
    }else if(d<=OAK_MOVES[1].radius && ready(1))i=1;
    else if(far && ready(2)){[sid,p]=far;i=2;}
    else if(d<=OAK_MOVES[0].reach && ready(0))i=0;
    const angle=angleTo(s,p);
    s.facing=angle;
    this.targetSession=sid;
    if(i<0){
      s.mode=d>76?"chase":"idle";
      if(d>76){
        const step=Math.min(d-76,dt*this.def.chaseSpeed);
        const pos=moveBody(host.collision,s.x,s.y,Math.cos(angle)*step,Math.sin(angle)*step,this.def.bodyRadius);
        s.x=pos.x;s.y=pos.y;
      }
      return;
    }
    const def=moves[i]!;
    const move=(wasp?WASP_ATTACKS:dew?DEW_ATTACKS:boar?BOAR_ATTACKS:this.calendar.guardian?GUARDIAN_ATTACKS:OAK_ATTACKS)[i]!,pos={x:s.x,y:s.y};
    const area:AreaShape=wasp && i===1 ? crossFirst(p.x,p.y,angle) : def.shape==="rect"?{...pos,shape:"rect",angle,length,width:def.width}:
      def.shape==="cone"?{...pos,shape:"cone",angle,radius:def.reach,spread:def.angleDeg*Math.PI/180}:
      {shape:"circle",x:i===3?p.x:s.x,y:i===3?p.y:s.y,radius:"outerRadius" in def?def.outerRadius:def.radius};
    // Freeze both marks at windup. A shared action deals only one hit in their overlap.
    if(area.shape==="circle" && def.shape==="annulus")area.innerRadius=def.innerRadius;
    if(area.shape==="circle" && def.shape==="circles" && targets.length>1){
      const second=targets.at(-1)![1];area.second={x:second.x,y:second.y};
    }
    const extra=wasp && i===1 && area.shape==="rect"?crossOther(area):undefined;
    if(targets.some(([,v])=>!canEscapeOak(host.collision,area,v,def.windupMs,extra))){
      // Retry shortly rather than casting an unavoidable pattern against terrain.
      this.cooldown[i]=now+750;
      return;
    }
    if(i>0)this.lastSkill=wasp && i===3?2:i;
    this.actionIndex=i;
    const actionId=host.newActionId(),resolvesAt=now+def.windupMs;
    this.attack={actionId,move,startedAt:now,resolvesAt,targetSession:sid,area,angle};
    s.mode="windup";
    host.broadcastAction({actionId,actorId:this.id,actorKind:"monster",moveId:move.moveId,
      startedAt:now,resolvesAt,targetId:sid,area,angle});
  }
  private updateQueen(host:MonsterHost,dt:number,targets:[string,Point][]){
    const s=this.state,now=host.now,a=this.attack;
    if(a){
      if(now<a.resolvesAt)return;
      const move=QUEEN_MOVES[this.actionIndex]!;
      if(!a.landed){
        a.landed=true;
        this.cooldown[this.actionIndex]=now+move.cooldownMs;
      }
      if(move.id==="glide" && a.area?.shape==="circle" && a.area.queen){
        const {length,angle}=a.area.queen;
        const sweep=a.bossSweep??={from:0,to:0,hit:new Set<string>()};
        sweep.from=sweep.to;
        sweep.to=length*Math.min(1,(now-a.resolvesAt)/move.dashMs);
        s.x=a.area.x+sweep.to*Math.cos(angle); s.y=a.area.y+sweep.to*Math.sin(angle);
        host.resolveMonsterAttack(this,a);
        if(sweep.to<length)return;
      }else host.resolveMonsterAttack(this,a);
      this.attack=null; s.mode="idle"; this.freeAt=now+move.recoveryMs;
      return;
    }
    if(this.phasePending){
      this.phasePending=false; this.freeAt=now+2700; s.mode="idle";return;
    }
    if(now<this.freeAt)return;
    const walk=(p:Point)=>{
      const angle=angleTo(s,p),step=Math.min(distance(s,p),dt*this.def.chaseSpeed);
      const q=moveBody(host.collision,s.x,s.y,Math.cos(angle)*step,Math.sin(angle)*step,this.def.bodyRadius);
      if(distance(q,this.home)>800||distance(q,s)<.001)return false;
      s.x=q.x;s.y=q.y;s.mode="chase";s.facing=angle;return true;
    };
    for(const i of [4,3,1,2,0]){
      const spec=QUEEN_MOVES[i]!;
      if(this.stage+1<spec.phase||now<this.cooldown[i]!||(i&&this.lastSkill===i))continue;
      if(i===4&&distance(s,this.home)>2){
        if(walk(this.home))return;
        this.cooldown[i]=now+1000;continue;
      }
      const aim=queenAim(i,s,targets,host.collision,this.home);
      if(!aim)continue;
      const {area,sid}=aim,angle=area.queen.angle;
      const move=QUEEN_ATTACKS[i]!,actionId=host.newActionId(),resolvesAt=now+spec.windupMs;
      this.actionIndex=this.lastSkill=i; this.targetSession=sid;
      this.attack={actionId,move,startedAt:now,resolvesAt,targetSession:sid,area,angle};
      s.mode="windup";s.facing=angle;
      host.broadcastAction({actionId,actorId:this.id,actorKind:"monster",moveId:move.moveId,startedAt:now,resolvesAt,targetId:sid,area,angle});
      return;
    }
    if(distance(s,targets[0]![1])<=90 || !walk(targets[0]![1]))s.mode="idle";
  }
}
