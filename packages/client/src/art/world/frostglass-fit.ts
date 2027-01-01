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
 const plate=sheet("fg-gear")
 c.save()
 c.scale(.724,.674);c.translate(-162,-269)
 if(back){c.clip(path("M90 102 H262 L250 193 L212 215 L107 211Z"));c.drawImage(plate,0,0)}
 else{
  c.save();c.clip(path("M1 0H289V151 L268 173 Q239 124 170 154 L135 222 L45 174 L9 197Z"));c.drawImage(plate,0,0);c.restore()
  c.save();c.translate(-3,4);c.scale(.744,.866)
  c.clip(path("M57 209 L80 146 L115 105 L150 122 L167 160 L196 193 L221 301 L35 278Z"));c.drawImage(plate,0,0);c.restore()
  c.save();c.translate(1,-5);c.clip(path("M265 147 L290 148 L284 287 L255 285 Q238 208 265 147Z"));c.drawImage(plate,0,0);c.restore()
 }
 c.restore()
}
const breast:Cut=[466,177,.755,"M417 101 L406 99 L422 78 L405 5 H505 L499 79 Q512 95 532 102 L532 130 L508 152 L514 180 L550 253 L497 304 L370 267 L409 179 L410 143 L392 114Z"]
const pad:Cut=[373,91,.745,"M302 112 V10 H401 Q426 47 423 82 L391 130 L344 148 L315 127Z"]
function arm(c:Ctx,b:Rig["left"],near:boolean){
 const {shoulder:s,elbow:e,hand:h}=b
 c.save(); c.lineJoin="round";c.lineCap="round"
 const L=new Path2D();L.moveTo(s.x,s.y);L.lineTo(e.x,e.y);L.lineTo(h.x,h.y)
 const g=c.createLinearGradient(e.x-12,e.y-10,e.x+14,e.y+10)
 ;['#131730','#304d99','#151939'].forEach((v,i)=>g.addColorStop(i/2,v))
 c.lineWidth=39;c.strokeStyle="#20192a";c.stroke(L);c.lineWidth=33;c.strokeStyle=g;c.stroke(L)
 c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x))
 c.rotate(1.18)
 stamp(c,sheet("fg-gear"),[340,237,.743,"M302 226 L326 189 L325 174 L352 137 L397 132 L364 252 L322 229Z"])
 c.restore();c.restore()
 at(c,s);c.rotate(-s.a*Math.PI/180);if(!near){c.translate(-1,0);c.scale(-.81,.82)}stamp(c,sheet("fg-gear"),pad);c.restore()
}
export function windJacket(piece:Piece,tone:number){
 return {
 chest(c:Ctx,r:Rig){
  at(c,r.chest)
  const fabric='#171937'
  fill(c,"M-46 -82 L-26 -106 L23 -109 L45 -84 L34 -21 L36 6 H-34 L-34 -24Z",fabric)
  c.save();c.beginPath();c.rect(-110,-160,220,162);c.clip();c.scale(1,.91);stamp(c,sheet("fg-gear"),breast);c.restore()
  c.save();c.beginPath();c.rect(-110,1,220,130);c.clip();c.scale(1,.74);stamp(c,sheet("fg-gear"),breast);c.restore()
  fill(c,"M28 -91 Q31 -73 44 -67 L39 -39 L27 -47 L32 -64Z","#384488","#101532",1.8)
  fill(c,"M28 -48 L39 -42 L41 -58 L43 -54 L40 -38 L27 -44Z","#f5bf60","#572d19",1)
  fittedNeck(c,r,insetNeck,tone,{fabric,trim:"#ffc15c"})
  c.restore()
 },
 arm:(c:Ctx,r:Rig,side:"left"|"right")=>arm(c,r[side],side==='right')
 }
}
const knee:Cut=[669,155,.675,"M626 151 L673 104 L709 152 L700 194 L669 204 L631 189Z"]
function boot(c:Ctx){
 c.save();c.scale(-1,1)
 stamp(c,sheet("fg-gear"),[767,273,.81,"M732 198 L761 203 L785 198 L818 301 H727Z"])
 c.restore()
}
export function windLegs(piece:Piece,top:boolean){

 return (c:Ctx,r:Rig)=>{
  const cloth='#1c2145'
  for(const j of [1,0]){
   const l=j?r.far:r.near
   at(c,l.hip,90)
   const g=c.createLinearGradient(-24,0,24,0)
   ;["#181831","#394484","#15132a"].forEach((v,i)=>g.addColorStop(i/2,v))
   fill(c,"M-25 -6 Q-5 -14 23 -4 L27 46 L24 62 Q22 84 0 84 Q-24 80 -25 60Z",g)
   fill(c,"M-21 22 L17 33 L-12 32 L-3 41 L-18 55 L-15 37Z","#91acfb66","")
   c.restore()
   c.save();c.translate(l.knee.x,l.knee.y)
   const dx=l.ankle.x-l.knee.x,dy=l.ankle.y-l.knee.y
   c.rotate(-Math.atan2(dx,dy));c.scale(1,Math.hypot(dx,dy)/60)
   fill(c,"M-16 -5 L16 -5 L13 55 H-12Z","#33242a","#20131a",2)
   c.restore()
   at(c,l.ankle);if(j)c.scale(-1,1);c.scale(1.10,1.14);boot(c);c.restore()
   c.save();c.translate(l.knee.x,l.knee.y+4);if(j)c.scale(-1,1);c.rotate(.07)
   stamp(c,sheet("fg-gear"),knee)
   c.restore()
  }
  at(c,r.root);fill(c,"M-43 1 Q0 -26 43 0 L42 18 L0 14 L-43 17Z",cloth,"")
  if(!top)fill(c,"M-46 -7 Q0 4 44 -6 V9 Q0 14 -46 8Z","#664125")
  c.restore()
 }
}
