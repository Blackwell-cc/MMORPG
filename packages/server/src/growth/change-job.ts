import {CLASS_TRAINER} from "@upclass/shared/data/class-quest.ts";
import {FIRST_CLASSES,NOVICE,type FirstClass} from "@upclass/shared/data/novice.ts";
import {S2C,type ChangeJobResult} from "@upclass/shared";
import type {PlayerState} from "../rooms/state.ts";
import {isRequestId} from "../shop/shop-service.ts";
import {growthLedger,type GrowthSeat} from "./room-growth.ts";
import {seatCombatStats} from "./combat-stats.ts";

/** First-class change is durable; bonuses are derived from the saved job, never added to spent points. */
export async function changeFirstClass(client:{send(type:string,payload:unknown):void},seat:GrowthSeat,state:PlayerState,raw:unknown,ctx:{playerId:string;frozen:boolean;busy:boolean;trial?:boolean;lab?:boolean;onFailure?:(reason:string)=>void;mapId?:string;position?:{x:number;y:number}}):Promise<void>{
 const msg=raw as {requestId?:unknown;jobId?:unknown}|null;
 if(!msg||!isRequestId(msg.requestId)){client.send(S2C.rejected,{reason:"bad-request"});return;}
 const requestId=msg.requestId;
 const answer=(result:Omit<ChangeJobResult,"requestId"|"growth">)=>client.send(S2C.changeJobResult,{...result,requestId,growth:seat.snapshot(state.level)} satisfies ChangeJobResult);
 if(!ctx.lab && (!ctx.trial || ctx.mapId!==CLASS_TRAINER.mapId || !ctx.position || Math.hypot(ctx.position.x-CLASS_TRAINER.x,ctx.position.y-CLASS_TRAINER.y)>140)){answer({ok:false,reason:"not-ready"});return;}
 if(!seat.noviceProfile){answer({ok:false,reason:"not-ready"});return;}
 if(typeof msg.jobId!=="string"||!FIRST_CLASSES.includes(msg.jobId as FirstClass)){answer({ok:false,reason:"unknown-job"});return;}
 if(ctx.frozen){answer({ok:false,reason:"transferring"});return;}
 if(state.hp<=0){answer({ok:false,reason:"dead"});return;}
 if(ctx.busy){answer({ok:false,reason:"busy"});return;}
 if(state.level<NOVICE.changeLevel){answer({ok:false,reason:"not-ready"});return;}
 try{
  await seat.settleAllocations();
  const ledger=growthLedger();
  if(!ledger.changeFirstClass)throw Error("Class persistence unavailable");
  const out=await ledger.changeFirstClass({playerId:ctx.playerId,jobId:msg.jobId as FirstClass,level:state.level,requireTrial:!ctx.lab});
  if(!out.ok){ctx.onFailure?.(out.reason??"not-ready");answer({ok:false,reason:out.reason==="bag-full"?"not-ready":out.reason});return;}
  seat.jobId=out.growth.jobId;seat.jobLevel=out.growth.jobLevel;seat.jobExp=out.growth.jobExp;seat.record=out.growth.record;
  state.jobLevel=seat.jobLevel;
  state.novice=false;
  state.mageTrial=seat.jobId==="mage";state.archerTrial=seat.jobId==="archer";
  seat.trialRanged=state.mageTrial||state.archerTrial;seat.archerTrial=state.archerTrial;
  const before=state.maxHp,mpBefore=seat.maxMp;
  state.maxHp=seatCombatStats(seat,state.level).maxHp;
  if(!out.repeated)state.hp=Math.min(state.maxHp,state.hp+Math.max(0,state.maxHp-before));
  else state.hp=Math.min(state.hp,state.maxHp);
  seat.refreshNoviceMp(state.level);
  if(!out.repeated)seat.mp=Math.min(seat.maxMp,seat.mp+Math.max(0,seat.maxMp-mpBefore));
  seat.markDirty();answer({ok:true,repeated:out.repeated});
 }catch(err){console.error("[changeJob] save failed",err);ctx.onFailure?.("save-error");answer({ok:false,reason:"save-error"});}
}
