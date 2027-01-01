import { getServices } from "../services.ts";
import type { PlayerState } from "./state.ts";
import { readFashion } from "@upclass/shared/fashion.ts";
export function loadFashion(state:PlayerState, playerId:string):void {
  state.fashion=JSON.stringify(getServices().fashion?.read(playerId) ?? readFashion(undefined));
}
export function changeFashion(state:PlayerState, playerId:string, raw:unknown):void {
  // The authenticated seat supplies identity; visual selection never changes combat.
  if (state.disconnected || state.hp<=0) return;
  const settings=getServices().fashion?.write(playerId,raw);
  if (settings) state.fashion=JSON.stringify(settings);
}
