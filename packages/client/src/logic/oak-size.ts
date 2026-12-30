import { toWorld } from "../art/world/units.ts";

// Shared by the sprite and pointer selection only. Combat uses server distances.
export const OAK_SCALE=1.5;
export const OAK_BODY_HEIGHT=149*OAK_SCALE;
const height=toWorld(OAK_BODY_HEIGHT);
export function onOakBody(dx:number,dy:number){
  return Math.hypot(dx/(height*.60),(dy-height*.44)/(height*.47))<1;
}
