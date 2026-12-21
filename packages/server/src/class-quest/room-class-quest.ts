import { CLASS_QUEST_STATE, CLASS_QUEST_RESULT, type ClassQuestAction } from "@upclass/shared/data/class-quest.ts";
import { getServices } from "../services.ts";
import { isRequestId } from "../shop/shop-service.ts";
import { changeFirstClass } from "../growth/change-job.ts";
import type { GrowthSeat } from "../growth/room-growth.ts";
import type { PlayerState } from "../rooms/state.ts";

type Peer = { send(type: string, payload: unknown): void };
export async function sendClassQuest(client: Peer, playerId: string, open = false) {
  const service = getServices().classQuest;
  if (service) client.send(CLASS_QUEST_STATE, { ...await service.view(playerId), open });
}

/** Rooms serialize this with the player's saves, then refresh persisted progression and equipment. */
export async function handleClassQuest(
  client: Peer,
  raw: unknown,
  rt: { playerId: string; state: PlayerState; growth: GrowthSeat },
  ctx: { mapId: string; frozen: boolean; busy: boolean },
) {
  const msg = raw as ClassQuestAction;
  if (!msg || !isRequestId(msg.requestId)) return;
  const service = getServices().classQuest;
  if (!service) return;
  let result: { ok: boolean; reason?: string; repeated?: boolean } = {
    ok: false, reason: ctx.frozen ? "transferring" : rt.state.hp <= 0 ? "dead" : "busy",
  };
  if (!ctx.frozen && !ctx.busy && rt.state.hp > 0) {
    try {
      result = await service.act(rt.playerId, msg, ctx.mapId, rt.state);
      if (result.ok && msg.action === "change") {
        const before = rt.growth.jobId;
        let failure: string | undefined;
        await changeFirstClass(client, rt.growth, rt.state, msg, {
          playerId: rt.playerId, frozen: ctx.frozen, busy: ctx.busy, trial: true,
          onFailure: reason => { failure = reason; }, mapId: ctx.mapId, position: rt.state,
        });
        result = {
          ok: rt.growth.jobId === msg.jobId,
          repeated: before === msg.jobId,
          reason: rt.growth.jobId === msg.jobId ? undefined : failure ?? "not-ready",
        };
      }
    } catch (error) {
      console.error("[classQuest] save failed", error);
      result = { ok: false, reason: "save-error" };
    }
  }
  client.send(CLASS_QUEST_RESULT, { requestId: msg.requestId, ...result, view: await service.view(rt.playerId) });
  await sendClassQuest(client, rt.playerId);
}
