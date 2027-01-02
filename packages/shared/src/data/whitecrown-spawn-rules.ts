import {WHITE_CROWN_BASE} from "./whitecrown-glacier.generated.ts";
import {FARM_BASE_RULES} from "./farm-crowd.ts";
import type {CrowdRules} from "./field-crowd.ts";

// Large ice landmarks extend well beyond their ground colliders. Keep monster
// bodies and their short idle wander clear of the full visible footprint.
const avoid=WHITE_CROWN_BASE.props.flatMap(p=>{
 const def=WHITE_CROWN_BASE.defs?.[p.id];
 if(!def || def.height<250)return [];
 const half=Math.max(def.height*.55,...def.colliders.map(c=>Math.abs(c.dx)+("w" in c?c.w/2:c.r)));
 return [{x0:p.x-half-55,x1:p.x+half+55,y0:p.y-def.height-40,y1:p.y+55}];
});
export const WHITECROWN_CROWD_RULES:CrowdRules={...FARM_BASE_RULES,edge:{top:330,bottom:380,side:350},clearance:76,spawnSafe:480,gateSafe:380,canopy:{minHeight:200,halfWidth:.45,up:1,down:45},avoid};
