import {sheet} from "./ring-sheets.ts";
import {fittedNeck} from "./ring-anchors.mjs";
import type {Rig,Joint} from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";
import type {cutOutfit} from "./outfit03.mjs";

type Ctx=CanvasRenderingContext2D;
type Piece={image:HTMLImageElement;id:string};
type Cut=readonly [x:number,y:number,scale:number,outline:string];
type Base=ReturnType<typeof cutOutfit>;
const cuts=new Map<string,Path2D>();
function path(d:string){
  let p=cuts.get(d);
  if(!p){p=new Path2D(d);cuts.set(d,p);}
  return p;
}
function stamp(c:Ctx,image:CanvasImageSource,[x,y,k,outline]:Cut){
  c.save();c.scale(k,k);c.translate(-x,-y);
  // Keep the submitted source rectangle local to the attachment.
  c.clip(path(outline));
  const left=Math.max(0,x-200),upper=Math.max(0,y-240);
  c.drawImage(image,left,upper,400,480,left,upper,400,480);c.restore();
}
function at(c:Ctx,j:Joint,offset=0){
  c.save();c.translate(j.x,j.y);c.rotate((j.a-offset)*Math.PI/180);
}
function fill(c:Ctx,d:string,color:string|CanvasGradient,stroke="#331b18",width=2.8){
  const p=path(d);c.fillStyle=color;c.fill(p);
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
}

import {insetNeck} from "./outfit03.mjs";

const sw=()=>sheet("sw-gear")
export function windHead(c:Ctx,p:Piece,back=false){
 c.save();c.scale(-.89,.80);c.translate(-182,-297)
 const face="M4 0 H314 V232 Q296 205 257 228 L226 231 Q194 232 148 188 Q71 110 21 161 L1 185Z"
 c.clip(path(back?"M0 0H315V309H108V218L50 193L0 219Z":face))
 c.drawImage(sw(),0,0);c.restore()
 if(!back){
  c.save();c.scale(-.89,.80);c.translate(-182,-297)
  c.clip(path("M206 150 L280 159 L258 202 L261 235 L281 306 H213 L237 226 L231 188Z"))
  c.drawImage(sw(),0,0);c.restore()
  c.save();c.scale(-.89,.80);c.translate(-182,-297);c.translate(68,151);c.rotate(.14);c.scale(.8,.86);c.translate(-68,-151);c.clip(path("M59 136 L77 137 L81 196 L108 216 L103 304 H29 L31 214 L59 189Z"));c.drawImage(sw(),0,0);c.restore()
 }
}
const coat:Cut=[472,176,.73,"M419 85 L410 56 L411 48 L411 13 L510 12 L507 50 L518 86 L520 103 L512 117 L520 124 L522 143 L526 151 L529 179 L553 256 L530 300 L513 275 L502 289 L470 274 L475 298 L434 300 L436 272 L423 274 L412 302 L376 268 L416 239 L423 147 L421 143 L415 114Z"]
export function windJacket(piece:Piece,base:Base,tone:number){
 return {
  chest(c:Ctx,r:Rig){
   at(c,r.chest)
   fill(c,"M-45 -84 L-24 -110 L20 -112 L48 -84 L38 -27 L39 4 L-43 11 L-38 -27Z","#211c2e")
   c.save();c.beginPath();c.rect(-120,-160,240,169);c.clip();stamp(c,sw(),coat);c.restore()
   c.save();c.beginPath();c.rect(-120,8,240,102);c.clip();c.translate(0,3);c.scale(1.15,.80);stamp(c,sw(),coat);c.restore()
   fittedNeck(c,r,insetNeck,tone,{fabric:"#211c2e",trim:"#ffce68"})
   c.restore()
  },
  arm(c:Ctx,r:Rig,side:"left"|"right"){
   const b=r[side],{shoulder:s,elbow:e,hand:h}=b
   c.save();c.lineCap="round";c.lineJoin="round"
   const line=new Path2D();line.moveTo(s.x,s.y);line.lineTo(e.x,e.y)
   const covered="cover" in b && b.cover
   if(!covered)line.lineTo(h.x,h.y)
   const g=c.createLinearGradient(e.x-17,e.y-8,e.x+14,e.y+8)
   ;["#9b674c","#fff2df","#be8662"].forEach((t,i)=>g.addColorStop(i/2,t))
   c.strokeStyle="#30191a";c.lineWidth=38;c.stroke(line);c.strokeStyle=g;c.lineWidth=32;c.stroke(line)
   if(!covered){
    c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x));c.translate(28,0);fill(c,"M-2 -22 Q19 -23 42 -16 Q53 0 40 15 Q21 20 1 22Z", "#f0d2af","#391f1e",2);c.rotate(1.19)
    stamp(c,sw(),[368,232,.61,"M316 228 L350 181 Q382 178 415 210 L416 230 Q407 275 364 264 L331 251Z"]);c.restore()
   }
   c.translate(s.x,s.y)
   if(side==="left")c.scale(-.77,.86)
   stamp(c,sw(),[395,109,.6,"M326 117 L370 62 L397 50 L413 57 L454 75 L471 94 Q433 149 386 147 L347 151 L331 154 L352 129Z"])
   c.restore()
  }
 }
}
export function windLegs(piece:Piece,base:Base,top:boolean){
 return(c:Ctx,r:Rig)=>{
  for(const j of [1,0]){
   const l=j?r.far:r.near
   at(c,l.hip,90)
   fill(c,"M-21 0 Q-3 -15 22 -2 Q26 32 22 65 Q18 83 0 83 Q-25 81 -23 58Z","#252133")
   fill(c,"M-14 14 L17 29 L-12 28 L-2 39 L-15 54 L-17 36Z","#9187b34d","")
   c.restore()
   c.save();c.translate(l.knee.x,l.knee.y)
   const dx=l.ankle.x-l.knee.x,dy=l.ankle.y-l.knee.y
   c.rotate(-Math.atan2(dx,dy));c.scale(1,Math.hypot(dx,dy)/60)
   fill(c,"M-19 -8 L22 -8 L17 46 Q0 57 -17 45Z","#251c2c");fill(c,"M-13 7 L1 26 L-10 44Z","#523d47","");c.restore()
   at(c,l.ankle);c.translate(j?1:6,0)
   stamp(c,sw(),[657,257,.87,"M628 231 Q661 230 686 230 L688 249 L702 280 L701 306 H625Z"]);c.restore()
   c.save();c.translate(l.knee.x,l.knee.y);if(j)c.scale(-1,1)
   stamp(c,sw(),[669,168,.72,"M637 165 L682 126 L701 150 L697 210 L663 213 L627 197Z"]);c.restore()
  }
  at(c,r.root);fill(c,"M-42 1 Q0 -27 42 0 L39 17 L0 16 L-39 17Z","#292036","")
  if(!top)fill(c,"M-46 -7 Q0 4 44 -6 V9 Q0 14 -46 8Z","#98642c")
  c.restore()
 }
}
