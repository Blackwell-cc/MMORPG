import {CLERIC_ADVANCE_RESULT,eligibleCleric,isClericPath,type ClericChoice} from "@upclass/shared/data/cleric-advance.ts";
import {advancementTrial} from "./cleric-advancement.ts";
import {FIRST_CLASSES,NOVICE,type FirstClass} from "@upclass/shared/data/novice.ts";
import {S2C,type ChangeJobResult} from "@upclass/shared";
import type {PlayerState} from "../rooms/state.ts";
import {isRequestId} from "../shop/shop-service.ts";
import {sendMainQuest} from "../main-quest/room-main-quest.ts";
import {growthLedger,type GrowthSeat} from "./room-growth.ts";
import {seatCombatStats} from "./combat-stats.ts";
import {classPathTalked} from "../world/world-services.ts";
import {classChangeLocked} from "@upclass/shared/data/class-path-quest.ts";
import {firstClassChanged} from "./class-change-hook.ts";

/**
 * First-class change is durable; bonuses are derived from the saved job, never added to spent points.
 * (G4.42) The ledger hands every spent stat point back in the same transaction. Lower VIT, INT or STR then only lowers the caps:
 * HP and MP are cut to the new maximum, and a bag over the new weight keeps every item (the usual overweight rule).
 */
export async function changeFirstClass(client:{send(type:string,payload:unknown):void},seat:GrowthSeat,state:PlayerState,raw:unknown,ctx:{playerId:string;frozen:boolean;busy:boolean;refreshGear?:()=>Promise<void>}):Promise<void>{
 const msg=raw as {requestId?:unknown;jobId?:unknown}|null;
 if(!msg||!isRequestId(msg.requestId)){client.send(S2C.rejected,{reason:"bad-request"});return;}
 const requestId=msg.requestId;
 // Field and town both serialize this packet behind pending saves and map transfers.
 if(isClericPath(msg.jobId)){
  const report=(result:ClericChoice)=>client.send(CLERIC_ADVANCE_RESULT,{...result,requestId});
  if(!advancementTrial())return report({ok:false,reason:"locked"});
  const path=msg.jobId;
  try{
   await seat.settleAllocations();
   if(ctx.frozen||ctx.busy||state.hp<=0||state.disconnected)return report({ok:false,reason:"busy"});
   if(!eligibleCleric(seat.jobId,state.level,seat.jobLevel))return report({ok:false,reason:"not-ready"});
   const ledger=growthLedger();
   if(!ledger.advanceCleric)return report({ok:false,reason:"locked"});
   const result=await ledger.advanceCleric(ctx.playerId,path);
   if(result.ok){seat.clericPath=result.path;seat.markDirty()}
   report(result);
  }catch(err){
   console.error("[cleric.advance] save failed",err);
   report({ok:false,reason:"save-error"});
  }
  return;
 }
 const answer=(result:Omit<ChangeJobResult,"requestId"|"growth">)=>client.send(S2C.changeJobResult,{...result,requestId,growth:seat.snapshot(state.level)} satisfies ChangeJobResult);
 if(!seat.noviceProfile){answer({ok:false,reason:"not-ready"});return;}
 if(typeof msg.jobId!=="string"||!FIRST_CLASSES.includes(msg.jobId as FirstClass)){answer({ok:false,reason:"unknown-job"});return;}
 if(ctx.frozen){answer({ok:false,reason:"transferring"});return;}
 if(state.hp<=0){answer({ok:false,reason:"dead"});return;}
 if(ctx.busy){answer({ok:false,reason:"busy"});return;}
 if(state.level<NOVICE.changeLevel){answer({ok:false,reason:"not-ready"});return;}
 // (G10.65) Novice must have talked to trainer Nadia first (saved quest row) · characters that already changed class are never locked.
 try{if(classChangeLocked(seat.jobId,await classPathTalked(ctx.playerId))){answer({ok:false,reason:"trainer"});return;}}
 catch{answer({ok:false,reason:"save-error"});return;}
 try{
  await seat.settleAllocations();
  const ledger=growthLedger();
  if(!ledger.changeFirstClass)throw Error("Class persistence unavailable");
  const out=await ledger.changeFirstClass({playerId:ctx.playerId,jobId:msg.jobId as FirstClass,level:state.level});
  if(!out.ok){answer({ok:false,reason:out.reason,...(out.bagNeed!==undefined?{bagNeed:out.bagNeed,bagFree:out.bagFree??0}:{})});return;}
  firstClassChanged(ctx.playerId); // (G11.104) รางวัลชวนเพื่อน
  seat.jobId=out.growth.jobId;seat.jobLevel=out.growth.jobLevel;seat.jobExp=out.growth.jobExp;seat.record=out.growth.record;
  state.jobLevel=seat.jobLevel;
  state.novice=false;
  seat.clericTrial=seat.jobId==="cleric";
  state.mageTrial=seat.jobId==="mage"||seat.clericTrial;
  state.clericTrial=seat.clericTrial;state.archerTrial=seat.jobId==="archer";
  state.assassinTrial=seat.jobId==="assassin";
  seat.trialRanged=state.mageTrial||state.archerTrial;seat.archerTrial=state.archerTrial;
  seat.assassinTrial=state.assassinTrial;
  const before=state.maxHp,mpBefore=seat.maxMp;
  state.maxHp=seatCombatStats(seat,state.level).maxHp;
  if(!out.repeated)state.hp=Math.min(state.maxHp,state.hp+Math.max(0,state.maxHp-before));
  else state.hp=Math.min(state.hp,state.maxHp);
  seat.refreshNoviceMp(state.level);
  if(!out.repeated)seat.mp=Math.min(seat.maxMp,seat.mp+Math.max(0,seat.maxMp-mpBefore));
  seat.markDirty();
  // (G7.107) Re-read the worn items under the new class: moved starter arms and gear the class cannot use leave state.gear.
  await ctx.refreshGear?.();
  answer({ok:true,repeated:out.repeated,...(out.repeated?{}:{statsRefunded:out.statsRefunded??0})});
  // (G10.80) The forge lesson opens with the first class: show it now, not after the next room change.
  await sendMainQuest(client,ctx.playerId).catch(err=>console.error("[changeJob] quest refresh failed",err));
 }catch(err){console.error("[changeJob] save failed",err);answer({ok:false,reason:"save-error"});}
}
