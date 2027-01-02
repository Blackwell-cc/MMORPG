import type { MapLink } from "@upclass/shared/data/maps.ts";
import { ring, gateStatus, type Range, type GateView } from "./paint-village.ts";
import { drawGateSign, type SignFace, type SignHooks } from "./gate-sign.ts";

// Training recommendations only. Server links govern travel.
export const suggested: Record<string,Range | undefined> = {
  "cloudwing-ridge-01":[50,64], "whitecrown-glacier-01":[60,75], "winterstorm-pass-01":[44,49], "shadowveil-pavilion-01":[45,57], "embercliff-flats-01":[47,58], "frostglass-basin-01":[42,51], "jadecrag-valley-01":[43,53], "spirit-wreck-01":[39,47], "ironwhorl-quarry-01":[36,44], "thunder-plateau-01":[39,48], "moon-mirror-01":[38,46], "wind-rise-01":[36,42], "pollen-bells-01":[8,12], "wildwood-01":[16,20], "sun-ruins-01":[14,18], "plum-ridge-01":[40,49], "bell-pines-01":[36,43],
  "windmill-bluff-01":[31,37], "amber-root-01":[36,42], "crystal-cavern-01":[10,17],
  "forest-stairs-01":[16,22], "watchtower-01":[21,27], "caravan-camp-01":[26,32], "hollowwood-01":[10,17],
};
const HALF = 121;

// The label as one picture around its centre. Place, size and fade: gate-sign.ts.
function labelFace(g:MapLink, range:Range|undefined, ink:string):SignFace {
  const open=g.to!==null;
  return {key:[g.id,g.to,g.label,range?.join("–"),ink].join("|"),half:HALF,tall:22,draw:ctx=>{
      ctx.beginPath();ctx.roundRect(-HALF,-22,HALF*2,44,13);
      ctx.fillStyle=open?"#083d33f5":"#11242af5";ctx.fill();
      ctx.lineWidth=1.6;ctx.strokeStyle=ink;ctx.stroke();
      ctx.fillStyle=ink;ctx.font='600 18px "Prompt", "Leelawadee UI", sans-serif';
      ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillText(open ? (range ? g.label+" · แนะนำ Lv."+range.join("–") : g.label) : g.label+" · ยังไม่เปิด",11,1,HALF*2-52);
      ctx.translate(-HALF+25,0);
      if (open) {
        if(g.to !== "town-01") {
          if(g.id === "seabed-lamps" || g.id === "ore-road" || g.id === "storm-road" || g.id === "moon-stones" || g.id === "wind-lamps" || g.id === "pollen-path" || g.id === "wildwood" || g.id === "ruins" || g.id === "trail" || g.id === "meadow-pass" || g.id === "hollow-gate" || g.id === "tower-road" || g.id === "camp-pass") ctx.rotate(Math.PI);
          if(g.id === "wheat-road" || g.id === "camp-road" || g.id === "tower-pass" || g.id === "pollen-lanterns" || g.id === "sun-banners" || g.id === "wind-pennants" || g.id === "plum-pass" || g.id === "reserve-gate" || g.id === "crystal-cave" || g.id === "north-bridge" || g.id === "amber-bridge" || g.to==="hollowwood-01" && g.id==="moss-pass") ctx.rotate(-Math.PI/2);
          if(g.id === "wreck-south" || g.id === "mine-descent" || g.id === "thunder-pass" || g.id === "mill-lights" || g.id === "bells-path" || g.id === "wind-descent" || g.id === "root-arch" || g.id === "meadow-towers" || g.id === "amber-arch" || g.id === "south-bridge" || g.id === "mill-bridge" || g.to==="forest-stairs-01" && g.id==="moss-pass") ctx.rotate(Math.PI/2);
          ctx.beginPath();ctx.moveTo(-9,0);ctx.lineTo(8,0);ctx.moveTo(1,-7);ctx.lineTo(8,0);ctx.lineTo(1,7);
          ctx.lineWidth=3;ctx.lineCap="round";ctx.stroke();
        } else {
          ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(0,-9);ctx.lineTo(10,0);
          ctx.lineTo(7,0);ctx.lineTo(7,8);ctx.lineTo(-7,8);ctx.lineTo(-7,0);ctx.fill();
        }
      } else {
        ctx.beginPath();ctx.arc(0,-2,5,Math.PI,2*Math.PI);ctx.lineWidth=2.5;ctx.stroke();
        ctx.fillRect(-7,-2,14,11);ctx.fillStyle="#11242a";ctx.fillRect(-1,1,2,5);
      }
  }};
}

export function paintMeadow(ctx:CanvasRenderingContext2D, phase:"floor"|"sign", links:readonly MapLink[],
  view:GateView, player:{x:number;y:number;level?:number}, zoom:number, seconds:number, hooks?:SignHooks) {
  const w=view.width*zoom, h=view.height*zoom;
  for (const g of links) {
    if (g.id==="cave") continue; // Existing interior dungeon keeps its own marker.
    const x=(g.x-view.x)*zoom, y=(g.y-view.y)*zoom;
    const open=g.to!==null;
    const range = g.to ? suggested[g.to] : undefined;
    const ink=open ? (range ? gateStatus(player.level ?? 0,range).ink : "#90ffdc") : "#ffdb91";
    if (phase==="sign") {
      drawGateSign(ctx,g,labelFace(g,range,ink),{x:view.x,y:view.y,w:view.width,h:view.height},player,zoom,hooks);
      continue;
    }
    if(x < -g.radius*zoom || y < -g.radius*zoom || x>w+g.radius*zoom || y>h+g.radius*zoom) continue;
    ctx.save();
    ctx.translate(g.x,g.y);
    ring(ctx,g.radius,ink,seconds,Math.hypot(player.x-g.x,player.y-g.y)<=g.radius);
    ctx.restore();
  }
}
