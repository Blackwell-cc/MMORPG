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
// Rig-local masks reference the approved 1254 x 1254 inventory atlas.

// Match the V2 fitting canvas sampling for the half-mask and the angled boots.
const cache=new WeakMap<HTMLImageElement,HTMLCanvasElement>();
function plate(file:string){
  const image=sheet(file);
  let canvas=cache.get(image);
  if(!canvas){
    canvas=document.createElement("canvas");
    canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    canvas.getContext("2d")!.drawImage(image,0,0);
    cache.set(image,canvas);
  }
  return canvas;
}
export function windHead(c:Ctx,p:Piece,back=false){
 if(p.id==="sv-assassin-0"){
    if(!back){
      c.save()
      // Three-quarter mask. The gold crest follows the nose rather than the midline of the sprite.
      c.translate(36,10);c.rotate(-.014);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
      c.drawImage(plate("sv-fit"),112,18,424,279,-62,-33,94,40)
      c.restore()
    }
 }
}
const jacket:{base:string,chest:Cut,pad:Cut}={base:"#281529",chest:[470,174,.702,"M428 0H514L499 48L506 89L520 119L528 155L575 197L612 300L531 317L480 312L420 317L327 299L335 231L400 165L384 110L412 85Z"],
pad:[382,87,.682,"M317 91 L338 42 L420 31 L436 84 L411 102 L417 150 L332 160Z"]};
function sleeve(c:Ctx,r:Rig,side:"left"|"right",base:Base){
  const b=r[side],near=side==="right",covered="cover" in b && b.cover;
  base.arm(c,b,near?0:1,false,false);
  c.save();c.lineCap="round";c.lineJoin="round";
  const {shoulder:s,elbow:e,hand:h}=b;
    c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(e.y-s.y,e.x-s.x));
    fill(c,"M0 -15 L37 -17 Q42 0 36 17 L2 15Z","#22232b");
    fill(c,"M32 -17 L38 -18 Q44 0 38 18 L32 17 Q37 0 32 -17Z","#db9736","#462419",2);
    fill(c,"M34 -14 L37 -14 L39 -1 L36 0Z","#fff1b6","");c.restore();
  if(!covered){
    c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x));
      fill(c,"M6 -17 Q27 -21 47 -17 L46 17 Q26 14 7 19Z","#352138");
      fill(c,"M10 -15 L41 -14 L36 -7 L15 -5Z","#86457d","");
      for(const x of [8,39]){
        c.save();c.translate(x,0);fill(c,"M0 -18 L7 -20 Q3 0 8 19 L0 18 Q-5 0 0 -18Z","#efb64f","#412419",2);
        fill(c,"M1 -16 L5 -17 L3 -4 L0 -3Z","#ffe8a5","");c.restore();
      }
    c.restore();
  }
  c.restore();
  at(c,b.shoulder);c.rotate((r.chest.a-b.shoulder.a)*Math.PI/180);
  if(!near)c.scale(-.87,.94);
  stamp(c,plate("sv-gear"),jacket.pad);
  c.restore();
}
export function windJacket(piece:Piece,base:Base,tone:number){
 const cut=jacket;
 return {
   chest(c:Ctx,r:Rig){
    at(c,r.chest);

    fill(c,"M-45 -84 L-24 -110 L20 -112 L32 -84 L35 -27 L39 4 L-43 11 L-38 -27Z",cut.base);
      c.save();c.beginPath();c.rect(-116,-180,232,190);c.clip();stamp(c,plate("sv-gear"),cut.chest);c.restore();
      c.beginPath();c.rect(-116,10,232,155);c.clip();c.scale(1,.78);
    stamp(c,plate("sv-gear"),cut.chest);
    c.restore();
    at(c,r.chest);

    fittedNeck(c,r,insetNeck,tone,{fabric:cut.base,trim:"#e6a449"});
    c.restore();
   },
   arm(c:Ctx,r:Rig,side:"left"|"right"){sleeve(c,r,side,base);}
 };
}
const knee:Cut=[729,176,.62,"M673 143L721 118L777 156L755 213L724 226L685 196Z"];
export function windLegs(piece:Piece,base:Base,top:boolean){
 const cloth="#2c1b32";
 return (c:Ctx,r:Rig)=>{
  for(const j of [1,0] as const){
    const l=j?r.far:r.near;

    // Near and far boot have different toe projections. Keep soles level.
    const dx=l.knee.x-l.ankle.x,dy=l.ankle.y-l.knee.y
    c.save();c.translate(l.ankle.x,l.ankle.y);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
    const seam=-16
    const boot:readonly [number,number,number,number,number,number]=j?[910,6,284,288,-24,80]:[658,4,203,298,-26,64]
    const [sx,sy,sw,sh,x0,width]=boot
    const height=dy+19
    const sole=j?25:22;const top=sole-height
    const cuff=dx*(-top/dy)*(j?1:.78)+(j?3:1)
    const split=sh*(seam-top)/height
    c.save()
    c.translate(0,seam);c.transform(1,0,cuff/(top-seam),1,0,0)
    c.drawImage(plate("sv-fit"),sx,sy,sw,split,x0,top-seam,width,seam-top+.6)
    c.restore()
    c.drawImage(plate("sv-fit"),sx,sy+split,sw,sh-split,x0,seam,width,sole-seam)
    c.restore()
    at(c,l.hip,90);
    fill(c,"M-23 0 Q-3 -15 24 -2 L27 47 L23 65 Q18 83 0 83 Q-25 81 -26 58Z",cloth);
    fill(c,"M-23 14 L17 29 L-14 28 L-2 39 L-19 62 L-17 36Z","#9187b34d","");
    fill(c,"M-21 18 L24 3 L24 14 L-23 30Z","#ba172b","#1b1116",2);
    c.restore();
    c.save();c.translate(l.knee.x,l.knee.y+4); if(j)c.scale(-1,1); c.rotate(.10);stamp(c,plate("sv-gear"),knee);c.restore();
  }
  at(c,r.root);fill(c,"M-44 1 Q0 -27 43 0 L42 17 L0 16 L-43 17Z",cloth,"");
  if(!top)fill(c,"M-46 -7 Q0 4 44 -6 V9 Q0 14 -46 8Z","#98642c");
  c.restore()
 }
}
