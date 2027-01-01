import {sheet} from "./ring-sheets.ts";
import {fittedNeck} from "./ring-anchors.mjs";
import type {Rig,Joint} from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";


type Ctx=CanvasRenderingContext2D;
type Piece={image:HTMLImageElement;id:string};
type Cut=readonly [x:number,y:number,scale:number,outline:string];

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
export function windHead(c:Ctx,p:Piece,back=false){
 const steel=p.id.includes('warrior')
 c.save()
 if(steel){
  // Fit the visor and its two cheek pieces independently to the three-quarter face.
  c.scale(.60,.505);c.translate(-216,-348)
  const plate=sheet("iq-gear")
  if(back){c.drawImage(plate,6,0,380,389,6,0,380,389);c.restore();return}
  c.save();c.clip(path("M15 0 H376 V183 L337 177 Q327 181 318 197 Q267 145 209 190 L174 183 L129 216 L34 221Z"))
  c.drawImage(plate,0,0);c.restore()
  c.save();c.translate(-4,0);c.scale(.772,.961)
  c.clip(path("M51 210 Q83 132 150 134 L156 162 Q177 155 188 179 L205 187 Q209 217 227 219 L261 236 L265 368 L147 336 L37 324Z"))
  c.drawImage(plate,0,0);c.restore()
  c.save();c.translate(9,-1)
  c.clip(path("M318 199 Q333 167 349 179 L365 198 L352 340 L320 364 L320 237 L340 224 L345 194Z"))
  c.drawImage(plate,0,0);c.restore()
  c.restore();return
 }else{
  c.scale(.57,.495);c.translate(-164,-810)
  c.clip(path("M2 409H377V757H2Z M101 712 Q137 667 236 652 Q304 644 335 664 L341 763H70Z"),"evenodd")
  c.drawImage(sheet("iq-gear"),0,0)
 }
 c.restore()
}
const coats:Record<"warrior"|"cleric",Cut>={
 warrior:[618,244,.56,"M568 151 Q623 118 604 70 L584 52 L571 26 L568 7 H690 L686 66 L737 94 L710 158 L699 205 L707 249 L719 307 L740 369 L736 388 L506 385 L517 334 L535 293 L538 273 L552 227 L571 202 L568 174Z"],
 cleric:[608,616,.53,"M538 475 L542 438 L553 437 L549 398 L660 398 L659 438 L696 436 L725 481 L710 503 L685 501 L684 597 L729 747 L688 789 H544 L485 752 L522 655 L556 608 L561 557 L558 519 L548 476Z"]
}
const pad:Cut=[527,127,.58,"M430 180 L430 60 L520 29 L567 32 Q595 54 600 90 Q602 147 512 168 L494 178 L448 178Z"]
function arm(c:Ctx,b:Rig["left"],cleric:boolean,near:boolean){
 const {shoulder:s,elbow:e,hand:h}=b
 c.save(); c.lineJoin="round";c.lineCap="round"
 const L=new Path2D();L.moveTo(s.x,s.y);L.lineTo(e.x,e.y);L.lineTo(h.x,h.y)
 const g=c.createLinearGradient(e.x-12,e.y-10,e.x+14,e.y+10)
 ;(cleric?['#996947','#fff4d8','#c3956f']:['#4a1622','#b54130','#471620']).forEach((v,i)=>g.addColorStop(i/2,v))
 c.lineWidth=39;c.strokeStyle="#301c1b";c.stroke(L);c.lineWidth=33;c.strokeStyle=g;c.stroke(L)
 c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x))
 if(cleric){
  fill(c,"M9 -26 Q29 -30 60 -17 L58 15 Q33 27 9 25 Q0 5 9 -26Z",g)
  fill(c,"M16 -25 Q11 0 17 25 L25 23 Q20 0 26 -25Z","#d98c2b","#47291b",2)
  fill(c,"M18 -22 L15 -1 L16 11 L21 -21Z","#ffea9e","")
 }else{
  fill(c,"M4 -21 Q22 -23 49 -17 L53 17 Q26 14 4 22Z","#42343a")
  fill(c,"M8 -19 L31 -18 L43 -13 L28 -6 L7 -4Z","#8d7f80","")
  fill(c,"M14 -13 L31 -15 L39 -9 L38 8 L32 13 L14 11Z","#302631","#241719",1.6)
  fill(c,"M14 -13 L31 -15 L36 -11 L22 -8 L15 -1Z","#b29b8e","")
  fill(c,"M25 -8 L32 0 L25 8 L18 0Z","#dd8534","#431f14",1.7)
  fill(c,"M20 0 L25 -6 L25 0Z","#ffecaa","")
  for(const x of [9,43]){c.save();c.translate(x,0);fill(c,"M-4 -19 L4 -20 Q0 0 5 20 L-4 19 Q-9 0 -4 -19Z","#d2923b","#321917",2);fill(c,"M-3 -16 L1 -17 L0 -4 L-4 1Z","#ffebac","");c.restore()}
 }
 c.restore();c.restore()
 if(!cleric){at(c,s);c.rotate(-s.a*Math.PI/180);if(!near)c.scale(-.78,.82);stamp(c,sheet("iq-gear"),pad);c.restore()}
}
export const back=(c:Ctx,r:Rig)=>{
 at(c,r.chest);fill(c,"M-43 -91 Q-55 -1 -83 57 L-90 85 Q-51 60 -12 82 L66 63 L39 -86Z","#c6a07a")
 fill(c,"M-42 -86 Q-64 47 -87 79 L-63 66 L-30 -53Z","#fff0d6","")
 fill(c,"M-88 72 Q-62 57 -32 70 L-30 77 Q-63 63 -88 83Z","#ecb754","#5e3619",2)
 c.restore()
}
export const padFront=(c:Ctx,r:Rig)=>{
 at(c,r.chest);c.translate(-55,-89)
 stamp(c,sheet("iq-gear"),[504,471,.78,"M438 515 L458 432 L550 416 L576 459 Q555 496 513 503 L515 488 L452 512 L449 525Z"]);c.restore()
}
export function windJacket(piece:Piece,tone:number){
 const role=piece.id.includes("cleric")?"cleric":"warrior",cleric=role==='cleric',cut=coats[role]
 return {
 chest(c:Ctx,r:Rig){
  at(c,r.chest)
  const fabric=cleric?'#0c3c3a':'#302329'
  fill(c,"M-46 -82 L-26 -106 L23 -109 L45 -84 L34 -21 L36 6 H-34 L-34 -24Z",fabric)
  c.save();c.beginPath();c.rect(-110,-160,220,162);c.clip();c.scale(1,cleric?.99:.91);stamp(c,sheet("iq-gear"),cut);c.restore()
  c.save();c.beginPath();c.rect(-110,1,220,130);c.clip();c.scale(1,cleric?.73:.81);stamp(c,sheet("iq-gear"),cut);c.restore()
  if(cleric){
   c.save();c.translate(48,-85);c.scale(-1.01,1)
   stamp(c,sheet("iq-gear"),[503,471,.735,"M438 515 L458 432 L550 416 L576 459 Q555 496 513 503 L515 488 L452 512 L449 525Z"]);c.restore()
  }
  fittedNeck(c,r,insetNeck,tone,{fabric,trim:"#ffc15c"})
  c.restore()
 },
 arm:(c:Ctx,r:Rig,side:'left'|'right')=>arm(c,r[side],cleric,side==='right')
 }
}
const knee:Record<"warrior"|"cleric",Cut>={
 warrior:[948,201,.44,"M901 188 L951 143 L991 190 L956 260 L910 226Z"],
 cleric:[917,627,.56,"M865 597 L932 614 L969 561 L962 636 L951 656 Q902 667 859 638Z"]
}
function boot(c:Ctx,role:string){
 const cl=role==='cleric'
 c.save();c.scale(-1,1)
 if(cl)stamp(c,sheet("iq-gear"),[1051,748,.62,"M1001 663 L1067 660 L1077 707 L1121 741 V790 H983Z"])
 else stamp(c,sheet("iq-gear"),[1055,340,.61,"M1015 255 L1082 253 L1094 309 L1138 339 V389 H995 L1010 323Z"])
 c.restore()
}

export function windLegs(piece:Piece,top:boolean){
 const cl=piece.id.includes("cleric"),role=cl?'cleric':'warrior'
 return (c:Ctx,r:Rig)=>{
  const cloth=cl?'#143638':'#302630'
  for(const j of [1,0]){
   const l=j?r.far:r.near
   at(c,l.hip,90)
   const g=c.createLinearGradient(-24,0,24,0)
   ;(cl?["#0c2224","#286362","#112b2f"]:["#211a25","#54444b","#231923"]).forEach((v,i)=>g.addColorStop(i/2,v))
   fill(c,"M-25 -6 Q-5 -14 23 -4 L27 46 L24 62 Q22 84 0 84 Q-24 80 -25 60Z",g)
   fill(c,"M-21 22 L17 33 L-12 32 L-3 41 L-18 55 L-15 37Z",cl?"#53918877":"#93819a66","")
   c.restore()
   c.save();c.translate(l.knee.x,l.knee.y)
   const dx=l.ankle.x-l.knee.x,dy=l.ankle.y-l.knee.y
   c.rotate(-Math.atan2(dx,dy));c.scale(1,Math.hypot(dx,dy)/60)
   fill(c,"M-16 -5 L16 -5 L13 55 H-12Z","#33242a","#20131a",2)
   c.restore()
   at(c,l.ankle);if(j)c.scale(-1,1);c.scale(1.10,1.14);boot(c,role);c.restore()
   c.save();c.translate(l.knee.x,l.knee.y+(cl?-2:5));if(j)c.scale(-1,1);c.rotate(.07)
   if(!cl)stamp(c,sheet("iq-gear"),knee[role])
   else {fill(c,"M-22 -18 Q0 -9 21 -16 L22 3 Q13 17 -21 9Z",cloth,"#20161c",2);fill(c,"M-21 3 Q-1 10 21 2 L20 8 Q-2 16 -20 8Z","#b98747","#402319",1.8)}
   c.restore()
  }
  at(c,r.root);fill(c,"M-43 1 Q0 -26 43 0 L42 18 L0 14 L-43 17Z",cloth,"")
  if(!top)fill(c,"M-46 -7 Q0 4 44 -6 V9 Q0 14 -46 8Z","#664125")
  c.restore()
 }
}
