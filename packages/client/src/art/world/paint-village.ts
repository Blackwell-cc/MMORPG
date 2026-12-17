import type { MapLink } from "@upclass/shared/data/maps.ts";
import { dodgeSign, signBox, type ScreenBox, type SignExtent, type SignPlace } from "./sign-dodge.ts";

export type Range = readonly [number,number];
export type Ranges = Readonly<Record<string,Range | undefined>>;
type Ctx = CanvasRenderingContext2D;
export type GateView = {x:number;y:number;width:number;height:number};
export type Hero = {x:number;y:number;level:number};
export const DANGER_GAP = 4;

export function fieldRange(ids:readonly string[], types:Readonly<Record<string,{level?:number}>>):Range|undefined {
  const levels = ids.map(id=>types[id]?.level);
  if (!levels.length || levels.some(n=>!Number.isSafeInteger(n) || !n || n<1)) return;
  return [Math.min(...levels as number[]),Math.max(...levels as number[])];
}

// Advisory only. Permissions and travel come from the server, independently of colour.
export function gateStatus(level:number, range?:Range) {
  if (!range || !(range[0]>0 && range[1]>=range[0]) || !Number.isSafeInteger(level) || level<1)
    return {key:"unknown",ink:"#f7f4e8",light:"#e0e4eb",text:"รอข้อมูล"};
  const gap=range[0]-level;
  if (gap>=DANGER_GAP) return {key:"danger",ink:"#ff9891",light:"#ff483c",text:"อันตราย"};
  if (gap>0) return {key:"near",ink:"#fffdf6",light:"#fffdf6",text:"สูงกว่าเล็กน้อย"};
  if (level>range[1]) return {key:"easy",ink:"#fffdf6",light:"#fffdf6",text:"ต่ำกว่าเรา"};
  return {key:"match",ink:"#99ffbd",light:"#39ffad",text:"เหมาะสม"};
}

export function ring(ctx:Ctx,r:number,light:string,seconds:number,active:boolean) {
  ctx.save();
  ctx.scale(1,0.57);
  const glow=ctx.createRadialGradient(0,0,0,0,0,r*1.46);
  glow.addColorStop(0,light+"12");glow.addColorStop(.64,light+(active?"8c":"4a"));glow.addColorStop(1,light+"00");
  ctx.fillStyle=glow;
  ctx.beginPath();ctx.arc(0,0,r*1.46,0,2*Math.PI);ctx.fill();
  ctx.shadowColor=light;ctx.shadowBlur=active?17:9;
  function line(radius:number,w:number,colour:string,from=0,to=2*Math.PI){
    ctx.beginPath();ctx.arc(0,0,radius,from,to);ctx.strokeStyle=colour;ctx.lineWidth=w;ctx.stroke();
  }
  line(r,7,"#132526b3");line(r,3.8,light);line(r*.78,1.6,"#ffffffe6");
  ctx.rotate(seconds*.26);
  for(let k=0;k<8;k++){
    ctx.rotate(Math.PI/4);
    line(r*1.13,2.3,light,.11,.67);
    const x=r*1.13;
    ctx.beginPath();ctx.moveTo(x-6,0);ctx.lineTo(x,-4);ctx.lineTo(x+8,0);ctx.lineTo(x,4);ctx.closePath();
    ctx.fillStyle="#fffde8";ctx.fill();
  }
  ctx.restore();
  if (seconds!==0) {
    ctx.save();
    for(let i=0;i<9;i++){
      const t=(seconds*.48+i*.37)%1;
      ctx.globalAlpha=Math.sin(Math.PI*t)*.85;
      ctx.fillStyle=i%2?light:"#fffbe3";
      ctx.fillRect(Math.cos(i*2.4)*r*.9,Math.sin(i*2.4)*r*.46-t*47,2,5);
    }
    ctx.restore();
  }
}

function signLine(level:number,range:Range|undefined) {
  const s=gateStatus(level,range);
  return range && s.key!=="unknown" ? "มอนสเตอร์ Lv. "+range[0]+"–"+range[1]+"  ·  "+s.text : "ยังไม่ระบุเลเวลมอนสเตอร์";
}

function signWidth(ctx:Ctx,line:string) {
  ctx.font='600 15px "Prompt", "Leelawadee UI", sans-serif';
  return Math.max(238,Math.ceil(ctx.measureText(line).width)+36);
}

function sign(ctx:Ctx,name:string,level:number,range:Range|undefined,locked:boolean,trial:boolean) {
  const s=gateStatus(level,range);
  const font='600 20px "Prompt", "Leelawadee UI", sans-serif';
  const line=signLine(level,range);
  ctx.textAlign="center";ctx.textBaseline="middle";
  const w=signWidth(ctx,line);
  const background=ctx.createLinearGradient(0,-39,0,39);
  background.addColorStop(0,"#193e39");background.addColorStop(1,"#071d20");
  ctx.shadowColor="#0b120dbf";ctx.shadowBlur=8;ctx.shadowOffsetY=3;
  ctx.beginPath();ctx.roundRect(-w/2,-37,w,74,13);ctx.fillStyle=background;ctx.fill();
  ctx.shadowColor="transparent";ctx.lineWidth=2;ctx.strokeStyle="#f4ca7f";ctx.stroke();
  ctx.beginPath();ctx.roundRect(-w/2+4,-33,w-8,66,9);ctx.lineWidth=1;ctx.strokeStyle="#bc9f626b";ctx.stroke();
  ctx.font=font;ctx.fillStyle="#fff1cb";ctx.fillText(name,0,-12);
  ctx.font='600 15px "Prompt", "Leelawadee UI", sans-serif';ctx.fillStyle=s.ink;ctx.fillText(line,0,14);
  for(const side of [-1,1]){
    ctx.save();ctx.translate(side*(w/2-1),0);ctx.rotate(Math.PI/4);
    ctx.fillStyle=s.light;ctx.fillRect(-4,-4,8,8);ctx.strokeStyle="#ffe0a1";ctx.strokeRect(-5,-5,10,10);ctx.restore();
  }
  if(locked || trial){
    const footer=(locked?"ยังไม่เปิด":"")+(locked&&trial?"  ·  ":"")+(trial?"เลเวลทดลอง":"");
    ctx.font='500 13px "Prompt", "Leelawadee UI", sans-serif';
    const tw=ctx.measureText(footer).width;
    ctx.beginPath();ctx.roundRect(-tw/2-23,35,tw+46,24,10);ctx.fillStyle="#241c14f5";ctx.fill();
    ctx.strokeStyle="#deb471";ctx.stroke();
    if(locked) {
      ctx.strokeStyle=ctx.fillStyle="#ffdd95";ctx.lineWidth=1.6;
      ctx.beginPath();ctx.arc(-tw/2-5,46,3.2,Math.PI,Math.PI*2);ctx.stroke();ctx.fillRect(-tw/2-10,46,10,6);
    }
    ctx.fillStyle="#ffe4b4";ctx.fillText(footer,locked?8:0,48);
  }
}

/** (G9.25) HUD frames on screen, CSS px from the game canvas's top-left corner. */
export type SignAvoid = {
  readonly frames: readonly ScreenBox[];
  /** Where each sign was drawn (CSS px box) and how it was placed: for the debug hook and e2e. */
  readonly onPlaced?: (id:string, box:ScreenBox, how:SignPlace["how"]) => void;
};

// Sign box around its centre in CSS px (frame, side diamonds, shadow, footer pill).
function signExtent(ctx:Ctx,level:number,range:Range|undefined,footer:boolean,s:number):SignExtent {
  const w=signWidth(ctx,signLine(level,range));
  return {half:(w/2+7)*s,top:-40*s,bottom:(footer?60:42)*s};
}

// (G9.25) Move the sign on screen off HUD frames; its world anchor is unchanged. Returns world units.
function avoidHud(ctx:Ctx,g:MapLink,x:number,y:number,view:GateView,player:Hero,zoom:number,
  range:Range|undefined,footer:boolean,avoid:SignAvoid){
  const s=zoom/Math.max(.26,zoom);
  const toScreen=(wx:number,wy:number)=>({x:(wx-view.x)*zoom,y:(wy-view.y)*zoom});
  const extent=signExtent(ctx,player.level,range,footer,s);
  const ring=toScreen(g.x,g.y+g.radius*.9);
  const hero=toScreen(player.x,player.y);
  const place=dodgeSign({
    at:toScreen(x,y),
    below:{x:ring.x,y:ring.y-extent.top+6},
    extent,
    frames:avoid.frames,
    // The player's sprite and name tag: a moved sign must not cover them.
    keepClear:[{x:hero.x-60*zoom,y:hero.y-200*zoom,w:120*zoom,h:225*zoom}],
    screen:{width:view.width*zoom,height:view.height*zoom},
  });
  avoid.onPlaced?.(g.id,signBox(place,extent),place.how);
  return {x:view.x+place.x/zoom,y:view.y+place.y/zoom};
}

// World units in both passes. Use seconds=0 for reduced motion.
export function paintVillage(ctx:Ctx,phase:"floor"|"sign",links:readonly MapLink[],view:GateView,
  player:Hero,zoom:number,seconds:number,ranges:Ranges,trialIds:readonly string[]=[],avoid?:SignAvoid){
  for(const g of links){
    if(!["meadow-gate","amber-gate","camp-gate","steps-gate"].includes(g.id))continue;
    if(g.x<view.x-240||g.x>view.x+view.width+240||g.y<view.y-100||g.y>view.y+view.height+440)continue;
    const range=ranges[g.id], state=gateStatus(player.level,range);
    const active=Math.hypot(player.x-g.x,player.y-g.y)<=g.radius;
    ctx.save();
    if(phase==="floor"){
      ctx.translate(g.x,g.y);
      ring(ctx,g.radius,state.light,seconds,active);
    }else{
      const z=Math.max(.26,zoom);
      const top=view.y+47/z;
      let y=Math.max(top,g.y-Math.max(248,218/z));
      let x=g.x;
      if(Math.abs(player.x-g.x)*z<193 && player.y>=y-60/z && player.y<y+135+110/z){
        // Keep the approach from the north clear of the nameplate and the player's own tag.
        const side = view.x+view.width-g.x > g.x-view.x ? 1 : -1;
        const wanted = g.x+side*Math.max(264/z,365);
        const shifted = Math.max(view.x+151/z,Math.min(view.x+view.width-151/z,wanted));
        if(Math.abs(shifted-player.x)*z>198) x=shifted;
        else y=Math.max(top,player.y-150-137/z);
      }
      if(y<g.y-83/z) {
        const locked=!g.to, trial=trialIds.includes(g.id);
        if(avoid?.frames.length) ({x,y}=avoidHud(ctx,g,x,y,view,player,zoom,range,locked||trial,avoid));
        ctx.translate(x,y);ctx.scale(1/z,1/z);
        sign(ctx,g.label.replace(/^ทางไป/,""),player.level,range,locked,trial);
      }
    }
    ctx.restore();
  }
}
