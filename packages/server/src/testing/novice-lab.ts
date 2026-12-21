import type { Client, Room } from "colyseus";
import { C2S, S2C, type PlayerProgress } from "@upclass/shared";
import { expToNextLevel } from "@upclass/shared/data/progression.ts";
import { applyExpGain } from "@upclass/shared/rules/progression.ts";
import { applyJobExpGain, jobExpFromBaseExp } from "@upclass/shared/rules/growth.ts";
import { getServices } from "../services.ts";
import type { GrowthSeat } from "../growth/room-growth.ts";
import { sendGrowth, growthLedger } from "../growth/room-growth.ts";
import { seatCombatStats } from "../growth/combat-stats.ts";
import { isRequestId } from "../shop/shop-service.ts";
import type { PlayerState } from "../rooms/state.ts";

type Constructor = new (...args: any[]) => Room;
interface Runtime { playerId: string; state: PlayerState; growth: GrowthSeat; saves?: Promise<unknown>; }

/** Only the dedicated tool installs this adapter. Rewards and allocations still use the real save ledger. */
export function wrapNoviceLab<T extends Constructor>(Base: T): T {
  if (process.env.UPCLASS_ENV === "production") throw new Error("Novice lab is local-only");
  return class extends Base {
    readonly noviceLab = true;
    override async onCreate(options: unknown) {
      await Base.prototype.onCreate?.call(this, options);
      this.onMessage(C2S.noviceLab, (client: Client, raw: unknown) => {
        const rt = (this as unknown as {runtimes: Map<string, Runtime>}).runtimes.get(client.sessionId);
        if (!rt?.growth.noviceProfile) return;
        const msg = raw as {requestId?: unknown; action?: unknown} | null;
        if (!msg || !isRequestId(msg.requestId) || (msg.action !== "level" && msg.action !== "to10")) {
          client.send(S2C.rejected, {reason:"bad-request"}); return;
        }
        const requestId=msg.requestId, action=msg.action;
        const run = async () => {
          await rt.growth.settleAllocations();
          const p=rt.state, from=p.level;
          const target=action === "to10" ? 10 : Math.min(10,p.level+1);
          let gained=-p.exp;
          for(let L=p.level;L<target;L++) gained+=expToNextLevel(L);
          if(target<=p.level) {sendGrowth(client,rt.growth,p.level);return;}
          const level=applyExpGain(p.level,p.exp,gained);
          const jobGained=jobExpFromBaseExp(gained);
          const job=applyJobExpGain(rt.growth.jobLevel,rt.growth.jobExp,jobGained);
          const saved: PlayerProgress=await getServices().save.applyKillReward({
            rewardId:`novice-lab:${rt.playerId}:${requestId}`,playerId:rt.playerId,
            expGained:gained,newLevel:level.level,newExp:level.exp,
            jobExpGained:jobGained,newJobLevel:job.jobLevel,newJobExp:job.jobExp,
            rewardJobId:rt.growth.jobId,
          });
          p.level=saved.level;p.exp=saved.exp;p.expToNext=expToNextLevel(p.level);
          // Read persisted job too: replayed reward IDs must not apply an extra job level.
          const stored=await growthLedger().loadGrowth(rt.playerId);
          rt.growth.jobLevel=stored.jobLevel;rt.growth.jobExp=stored.jobExp;p.jobLevel=stored.jobLevel;
          p.maxHp=seatCombatStats(rt.growth,p.level).maxHp;
          if(p.hp>0 && p.level>from)p.hp=p.maxHp;
          rt.growth.refreshNoviceMp(p.level);
          sendGrowth(client,rt.growth,p.level);
          if(p.level>from) client.send(S2C.reward,{playerId:rt.playerId,monsterId:"novice-lab",expGained:gained,level:p.level,exp:p.exp,expToNext:p.expToNext,leveledUp:true,jobExpGained:jobGained,jobLevel:stored.jobLevel,jobLeveledUp:job.leveledUp});
        };
        rt.saves=(rt.saves??Promise.resolve()).then(run).catch(err=>{
          console.error("[Novice lab] reward failed",err);
          client.send(S2C.rejected,{requestId,reason:"save-error"});
        });
      });
    }
  } as unknown as T;
}
