import type { DatabaseSync } from "node:sqlite";
import { BATTLE_PASS_LEVELS,BATTLE_PASS_XP,BP_DAY,BP_THAI_OFFSET,PASS_MISSIONS,passPeriods,passRewards,passSeason,type BattlePassAction,type BattlePassKill,type BattlePassState,type PassChoice,type PassMetric,type PassPeriod,type PassResult,type PassReward,type PassSeason } from "@upclass/shared/battle-pass.ts";

interface Counts {kills:number;loot:number;species:string[];dailyDone:number}
interface RecordState {xp:number;day:number;week:number;daily:Counts;weekly:Counts;season:Counts;claimed:number[]}
const empty=():Counts=>({kills:0,loot:0,species:[],dailyDone:0});
const metric=(counts:Counts,key:PassMetric):number=>key==="species"?counts.species.length:counts[key];
export function configuredPassSeason(raw=process.env.UPCLASS_BATTLE_PASS_START):PassSeason|undefined {
  if (!raw) return undefined;
  const start = Date.parse(raw);
  const thaiTime = start + BP_THAI_OFFSET;
  const day = Math.floor(thaiTime / BP_DAY);
  if (!Number.isFinite(start) || thaiTime % BP_DAY !== 0 || (day + 3) % 7 !== 0) return undefined;
  return passSeason(start);
}
export class BattlePassLedger {
  constructor(private readonly db:DatabaseSync,private readonly atomic:<T>(fn:()=>T)=>T,private readonly accountOf:(id:string)=>string,
    private readonly eligible:(id:string)=>boolean,private readonly grant:(id:string,season:string,level:number,rewards:readonly PassReward[])=>"claimed"|"mailed",
    readonly season:PassSeason|undefined=configuredPassSeason(),private readonly now=Date.now){
    db.exec(`CREATE TABLE IF NOT EXISTS battle_pass_progress(account_key TEXT NOT NULL, season_id TEXT NOT NULL, progress_json TEXT NOT NULL, PRIMARY KEY(account_key,season_id)) STRICT;
      CREATE TABLE IF NOT EXISTS battle_pass_kills(account_key TEXT NOT NULL, season_id TEXT NOT NULL, event_id TEXT NOT NULL, PRIMARY KEY(account_key,season_id,event_id)) STRICT;`);
  }
  private availability(now:number):BattlePassState["availability"] {return !this.season?"preview":now<this.season.startAt?"upcoming":now>=this.season.endAt?"ended":"active";}
  private read(account:string,now:number):RecordState {
    const periods=this.season?passPeriods(this.season,now):{day:0,week:0};
    const row=this.season&&this.db.prepare("SELECT progress_json FROM battle_pass_progress WHERE account_key=? AND season_id=?").get(account,this.season.id);
    const r:RecordState=row?JSON.parse(String(row.progress_json)):{xp:0,day:periods.day,week:periods.week,daily:empty(),weekly:empty(),season:empty(),claimed:[]};
    if(r.day!==periods.day){r.day=periods.day;r.daily=empty();}if(r.week!==periods.week){r.week=periods.week;r.weekly=empty();}return r;
  }
  private write(account:string,r:RecordState):void {this.db.prepare(`INSERT INTO battle_pass_progress(account_key,season_id,progress_json) VALUES(?,?,?) ON CONFLICT(account_key,season_id) DO UPDATE SET progress_json=excluded.progress_json`).run(account,this.season!.id,JSON.stringify(r));}
  private accrue(r:RecordState,kind:"kills"|"loot",amount:number,species?:string):void {
    const before=PASS_MISSIONS.map(m=>metric(r[m.period],m.metric)>=m.goal);
    for(const period of ["daily","weekly","season"] as const){
      const c=r[period],rules=PASS_MISSIONS.filter(m=>m.period===period);const cap=rules.find(m=>m.metric===kind)?.goal??0;
      c[kind]=Math.min(cap,c[kind]+amount);
      const speciesCap=rules.find(m=>m.metric==="species")?.goal??0;
      if(species&&c.species.length<speciesCap&&!c.species.includes(species))c.species.push(species);
    }
    const newlyDaily=PASS_MISSIONS.filter((m,i)=>m.period==="daily"&&!before[i]&&metric(r.daily,m.metric)>=m.goal).length;
    r.season.dailyDone=Math.min(15,r.season.dailyDone+newlyDaily);
    const earned=PASS_MISSIONS.reduce((xp,m,i)=>xp+(!before[i]&&metric(r[m.period],m.metric)>=m.goal?m.xp:0),0);
    r.xp=Math.min(BATTLE_PASS_LEVELS*BATTLE_PASS_XP,r.xp+earned);
  }
  /** Called inside the same durable transaction as a newly committed kill reward. */
  recordKill(id:string,fact:BattlePassKill,level:number):void {
    const now=this.now();if(this.availability(now)!=="active"||!this.eligible(id)||Math.abs(level-fact.monsterLevel)>10)return;
    const account=this.accountOf(id),r=this.read(account,now);
    const prior=JSON.stringify(r);this.accrue(r,"kills",1,fact.species);if(JSON.stringify(r)===prior)return;
    const inserted=this.db.prepare("INSERT OR IGNORE INTO battle_pass_kills(account_key,season_id,event_id) VALUES(?,?,?)").run(account,this.season!.id,fact.eventId);
    if(Number(inserted.changes)===1)this.write(account,r);
  }
  /** Called after a newly committed, real ground pickup (pickup ledger already deduplicates). */
  recordLoot(id:string,qty:number):void {
    const now=this.now();if(this.availability(now)!=="active"||!this.eligible(id)||qty<1)return;
    const account=this.accountOf(id),r=this.read(account,now);
    const prior=JSON.stringify(r);this.accrue(r,"loot",qty);if(JSON.stringify(r)!==prior)this.write(account,r);
  }
  state(id:string,result?:BattlePassState["result"]):BattlePassState {
    const now=this.now(),account=this.accountOf(id),r=this.read(account,now),periods=this.season?passPeriods(this.season,now):{dailyEndsAt:0,weeklyEndsAt:0};
    return {season:this.season,availability:this.availability(now),unlocked:this.eligible(id),xp:r.xp,level:Math.floor(r.xp/BATTLE_PASS_XP),premium:false,now,...periods,claimed:r.claimed,
      missions:PASS_MISSIONS.map(m=>{const progress=metric(r[m.period],m.metric);return {...m,progress,done:progress>=m.goal};}),...(result&&{result})};
  }
  act(id:string,action:BattlePassAction):BattlePassState {
    if(action.action==="status")return this.state(id);
    if(action.action==="premium")return this.state(id,{status:"premium-locked",levels:[]});
    return this.atomic(()=>{
      const now=this.now(),available=this.availability(now);if(available!=="active"||!this.eligible(id))return this.state(id,{status:"locked",levels:[]});
      const account=this.accountOf(id),r=this.read(account,now),max=Math.floor(r.xp/BATTLE_PASS_XP);
      const requested=action.action==="claim"?[action.level]:Array.from({length:max},(_,i)=>i+1);
      if(requested.some(n=>!Number.isInteger(n)||n<1||n>max))return this.state(id,{status:"locked",levels:[]});
      const levels:number[]=[];let mailed=false,choiceNeeded=false;
      for(const level of requested){if(r.claimed.includes(level))continue;const rewards=passRewards(level,action.action==="claim"?action.choice:undefined);if(!rewards){choiceNeeded=true;continue;}
        if(this.grant(id,this.season!.id,level,rewards)==="mailed")mailed=true;r.claimed.push(level);levels.push(level);}
      if(levels.length)this.write(account,r);
      const status:PassResult=levels.length?(mailed?"mailed":"claimed"):choiceNeeded?"choice-needed":"already-claimed";
      return this.state(id,{status,levels});
    });
  }
}
