import type { MapLink } from "@upclass/shared/data/maps.ts";
import { ring, gateStatus, type Range, type GateView, type SignAvoid } from "./paint-village.ts";
import { dodgeSign, signBox } from "./sign-dodge.ts";

// Training recommendations only. Server links govern travel.
export const suggested: Record<string,Range | undefined> = {
  "shadowveil-pavilion-01":[39,44], "embercliff-flats-01":[30,35], "frostglass-basin-01":[36,41], "spirit-wreck-01":[34,39], "ironwhorl-quarry-01":[32,37], "thunder-plateau-01":[27,32], "moon-mirror-01":[12,16], "wind-rise-01":[10,14], "pollen-bells-01":[8,12], "wildwood-01":[16,20], "sun-ruins-01":[14,18], "plum-ridge-01":[12,16], "bell-pines-01":[11,15],
  "windmill-bluff-01":[31,37], "amber-root-01":[36,42], "crystal-cavern-01":[8,10],
  "forest-stairs-01":[16,22], "watchtower-01":[21,27], "caravan-camp-01":[26,32], "hollowwood-01":[10,17],
};
const clamp = (x:number, lo:number, hi:number) => Math.max(lo, Math.min(x, hi));

// Screen-space label beside the approach. Leave the corners to the minimap, portrait and hotbar.
export function meadowLabelPosition(x:number, y:number, w:number, h:number, heroX:number, heroY:number) {
  const half = Math.min(121, w / 2 - 8);
  const top = Math.min(164, h * .33);
  const bottom = Math.max(top, h - Math.min(166, h * .32));
  const near = (u:number,v:number) => Math.abs(heroX-u)<half+50 && v>heroY-175 && v<heroY+48;
  const sign = x < w/2 ? 1 : -1;
  const candidates = [
    [x, y-222], [x+sign*222,y-115], [x-sign*222,y-115], [x,y+115], [x,heroY-196],
  ] as const;
  for(const [a,b] of candidates){
    const v=clamp(b,top,bottom);
    const left=w>=960 && v<225 ? 330 : 12;
    const right=w>=960 && v<378 ? 350 : 12;
    const u=clamp(a,half+left,w-half-right);
    if (Math.abs(u-x)<half+20 && Math.abs(v-y)<70) continue;
    if (!near(u,v)) return {x:u,y:v,half};
  }
  return {x:clamp(x,half+8,w-half-8),y:top,half};
}

export function paintMeadow(ctx:CanvasRenderingContext2D, phase:"floor"|"sign", links:readonly MapLink[],
  view:GateView, player:{x:number;y:number;level?:number}, zoom:number, seconds:number, avoid?:SignAvoid) {
  const w=view.width*zoom, h=view.height*zoom;
  for (const g of links) {
    if (g.id==="cave") continue; // Existing interior dungeon keeps its own marker.
    const x=(g.x-view.x)*zoom, y=(g.y-view.y)*zoom;
    if(x < -g.radius*zoom || y < -g.radius*zoom || x>w+g.radius*zoom || y>h+g.radius*zoom) continue;
    const open=g.to!==null;
    const range = g.to ? suggested[g.to] : undefined;
    const ink=open ? (range ? gateStatus(player.level ?? 0,range).ink : "#90ffdc") : "#ffdb91";
    ctx.save();
    ctx.translate(g.x,g.y);
    if (phase==="floor") {
      ring(ctx,g.radius,ink,seconds,Math.hypot(player.x-g.x,player.y-g.y)<=g.radius);
    } else if(x>=0 && y>=0 && x<=w && y<=h && w>=240) {
      let p=meadowLabelPosition(x,y,w,h,(player.x-view.x)*zoom,(player.y-view.y)*zoom);
      if (avoid?.frames.length) {
        // (G9.25 G9.30 แชมป์) ตำแหน่งที่เลือกไว้ทับกรอบ HUD จริง (ขนาด HUD เปลี่ยนได้): ย้ายใต้วงก่อน แล้วเลื่อนข้าง
        const extent={half:p.half,top:-24,bottom:24};
        const hx=(player.x-view.x)*zoom, hy=(player.y-view.y)*zoom;
        const place=dodgeSign({at:p,below:{x,y:y+g.radius*.9*zoom+30},extent,frames:avoid.frames,
          keepClear:[{x:hx-60*zoom,y:hy-200*zoom,w:120*zoom,h:225*zoom}],screen:{width:w,height:h}});
        avoid.onPlaced?.(g.id,signBox(place,extent),place.how);
        p={x:place.x,y:place.y,half:p.half};
      }
      ctx.scale(1/zoom,1/zoom);
      ctx.translate(p.x-x,p.y-y);
      ctx.beginPath();ctx.roundRect(-p.half,-22,p.half*2,44,13);
      ctx.fillStyle=open?"#083d33f5":"#11242af5";ctx.fill();
      ctx.lineWidth=1.6;ctx.strokeStyle=ink;ctx.stroke();
      ctx.fillStyle=ink;ctx.font='600 18px "Prompt", "Leelawadee UI", sans-serif';
      ctx.textAlign="center";ctx.textBaseline="middle";
      ctx.fillText(open ? (range ? g.label+" · แนะนำ Lv."+range.join("–") : g.label) : g.label+" · ยังไม่เปิด",11,1,p.half*2-52);
      ctx.translate(-p.half+25,0);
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
    }
    ctx.restore();
  }
}
