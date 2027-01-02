// G6.168 · Coordinates from the approved W-05 Archer and second Mage fit.
const designs=[{"fabric":"#233329","trim":"#f5b956","pants":["#111a17","#384634","#161e17"],"hood":[483,335,0.619,0.63],"origin":[506,493],"hem":524,"pads":[[423,385],[592,388]],"arms":[[[413,410,378,486],[378,486,349,558]],[[599,413,623,485],[623,485,650,558]]],"boots":[[415,931],[567,931]]},{"fabric":"#072e39","trim":"#ffc051","pants":["#100f1b","#393647","#121825"],"hood":[790,309,0.558,0.646],"origin":[842,486],"hem":501,"pads":[[734,371],[943,383]],"arms":[[],[[948,406,981,480],[981,480,1010,563]]],"boots":[[747,963],[916,958]]}];
const boxes={"0-rear":[349,132,282,218],"0-brim":[278,64,358,290],"0-coat":[432,317,151,210],"0-hem":[357,516,277,186],"0-arm00":[351,399,99,102],"0-arm01":[317,459,94,106],"0-arm10":[573,394,72,119],"0-arm11":[587,463,97,104],"0-pad0":[346,343,142,99],"0-pad1":[557,322,125,123],"0-boot0":[362,705,117,269],"0-boot1":[512,718,152,254],"bow":[70,7,193,538],"quiver":[81,548,151,406],"1-rear":[571,103,508,210],"1-brim":[506,7,577,275],"cape":[12,411,467,550],"1-coat":[745,292,195,250],"1-hem":[495,502,626,452],"bellSleeve":[64,91,378,257],"1-arm10":[908,395,106,107],"1-arm11":[934,453,159,157],"1-pad0":[569,273,269,195],"1-pad1":[882,292,171,166],"1-boot0":[693,787,121,219],"1-boot1":[862,787,150,210],"rod":[1149,4,316,606],"book":[1160,622,319,351]};
import {sheet} from "./ring-sheets.ts";
import {insetNeck} from './outfit03.mjs';
import {makeBook,at} from './meadow-hands.mjs';
import {staffMount,fittedNeck} from './ring-anchors.mjs';
const shape=(c,p,v,w=0)=>{const d=new Path2D(p);c.fillStyle=v;c.fill(d);if(w){c.strokeStyle='#231929';c.lineWidth=w;c.stroke(d)}};
const joint=(c,j,f,a=0)=>{c.save();c.translate(j.x,j.y);c.rotate((j.a-a)*Math.PI/180);f();c.restore()};

const parts=new Proxy({},{get:(_,key)=>sheet("pb40-part-"+key)});
 function draw(c,key,x,y,sx=1,sy=sx){
  const [u,v]=boxes[key];c.save();c.scale(sx,sy);c.drawImage(parts[key],u-x,v-y);c.restore();
 }
 function sleeve(c,{hand:h,shoulder:s}){
  const lift=Math.max(0,Math.min(1,(s.x-h.x-42)/44));
  const dx=s.x+15*lift-h.x,dy=s.y+36*lift-h.y;
  c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(dy,dx));
  draw(c,'bellSleeve',96,216,Math.hypot(dx,dy)/353,.323);
  c.restore();
 }
 function collar(c,r,tone){
  cutCoat(c);
  const dy=r.neck.y-r.chest.y+119;
  insetNeck(c,tone,`M-23 ${-135+dy} L20 ${-135+dy} L18 -111 Q12 -104 4 -103 Q-9 -105 -22 -114Z`,-22,18,-118,2.2);
 }
 function cutCoat(c){draw(c,'1-coat',842,488,.654,.645)}

export function pollenLayers(l,tone,bookPainter,skin,worn,shared){
 const ids=["head","body","legs","right-hand","left-hand"].map(k=>worn[k]?.id);
 const mask=ids.reduce((v,id,j)=>id?.startsWith('pb40-')?v|(1<<j):v,0);
 if(!mask)return l;
 const n=ids.some(id=>id?.startsWith('pb40-mage-'))?1:0;
 const d=designs[n],cut=(c,k,...args)=>draw(c,n+'-'+k,...args);
 const legacy=ids[1]==="mm-eclipse-mage-1"?2:0;
 l.solarMage=!!n&&!shared;
 l.pollenHood=ids[0]==='pb40-archer-head';
  if(n&&!shared){
   if(mask&2)l.robeDye=['#081620','#083844','#318696','#13566a','#071d28'];
   else if(legacy&2)l.robeDye=['#210f31','#412359','#9961c7','#623780','#2a143f'];
  }
  if(mask&1){
   const [x,y,sx,sy]=d.hood;
   l.headBack=c=>{
    cut(c,'rear',x,y,sx,sy);cut(c,'brim',x,y,sx,sy)};
   l.head=c=>cut(c,'brim',x,y,sx,sy);
  }
  function pad(c,r,j){
   const {x,y}=j?r.left.shoulder:r.right.shoulder;
   joint(c,{x,y,a:r.chest.a},()=>cut(c,'pad'+j,...d.pads[j].slice(0,2),j?.47:.461,.474));
  }
  if(mask&2){
   l.stormCape=undefined;l.eclipseCape=n?c=>draw(c,'cape',376,674,.41,.347):undefined;
   l.chest=(c,r)=>{
    joint(c,r.chest,()=>{
      shape(c,'M-42 -85 Q-29 -106 -20 -111 H20 Q34 -103 43 -85 L34 -30 L39 15 H-39 L-34 -30Z',d.fabric,2.7);
      shape(c,'M-36 8 H36L40 32L21 35L0 33L-29 39L-39 33Z',d.fabric,2);
      c.save();c.translate(0,n?9:12);cut(c,'hem',d.origin[0],d.hem,n?.364:.565,n?.267:.313);c.restore();
      if(n)collar(c,r,tone);
      else{
       cut(c,'coat',...d.origin,.607,.656);
       fittedNeck(c,r,insetNeck,tone,{fabric:d.fabric,trim:d.trim});
      }

    });
    pad(c,r,1);
   };
   l.arm=(c,r,side)=>{
    const j=side==='left'?1:0,b=r[side],{shoulder:s,elbow:e,hand:h}=b;
    if(n&&!j){sleeve(c,b);pad(c,r,0);return}
    if(n&&b.cover){
      c.save();c.lineWidth=32;c.lineCap="round";c.strokeStyle=d.fabric;c.beginPath();c.moveTo(s.x,s.y);c.lineTo(e.x,e.y);c.stroke();c.restore();return;
    }
    c.save();c.lineCap=c.lineJoin='round';const p=new Path2D();p.moveTo(s.x,s.y);p.lineTo(e.x,e.y);p.lineTo(h.x,h.y);
    for(const [v,w] of [['#261626',33],[d.fabric,28]]){c.strokeStyle=v;c.lineWidth=w;c.stroke(p)}c.restore();
    for(const [k,[x,y,u,v]] of d.arms[j].entries()){
     const a=k?e:s,z=k?h:e;
     c.save();c.translate(a.x,a.y);c.rotate(Math.atan2(z.y-a.y,z.x-a.x));c.scale(Math.hypot(z.y-a.y,z.x-a.x)/Math.hypot(u-x,v-y),.54);c.rotate(-Math.atan2(v-y,u-x));
     cut(c,'arm'+j+k,x,y);c.restore();
    }
    if(!j)pad(c,r,0);
   };
  }
  if(mask&4)l.legs=(c,r)=>{
   for(const j of [1,0]){
    const leg=j?r.far:r.near;
    joint(c,leg.hip,()=>{
     const grad=c.createLinearGradient(-25,0,25,13);d.pants.forEach((v,i)=>grad.addColorStop(i/2,v));
     shape(c,'M-26 -7 Q-4 -13 26 -4 Q31 31 27 54 Q27 68 13 78 Q-13 85 -27 69 L-30 26Z',grad,2.7);
     shape(c,'M-19 15 Q-5 25 17 27 L4 33 L-14 29 L-7 49 L-17 57 Q-11 66 13 62 L5 74 Q-9 78 -19 65Z','#8983ae44');
    },90);
    joint(c,leg.knee,()=>shape(c,'M-18 -7 H18L16 52H-16Z','#35282b',2.4),90);
    joint(c,leg.ankle,()=>{
     const [x,y]=d.boots[j],dx=leg.knee.x-leg.ankle.x;
     c.save();c.beginPath();c.rect(-80,-130,160,108);c.clip();c.translate(0,-22);c.transform(1,0,-dx/80,1,0,0);c.translate(0,22);cut(c,'boot'+j,x,y,.55,.54);c.restore();
     c.save();c.beginPath();c.rect(-80,-23,160,70);c.clip();cut(c,'boot'+j,x,y,.55,.54);c.restore()
    });
   }
   joint(c,r.root,()=>shape(c,'M-43 1 Q0 -24 43 0 L40 17 L-40 17Z',d.fabric));
  };
  if(n&&!(mask&8)&&l.staff&&ids[3]==="mm-eclipse-mage-3"&&!l.solarMage){
   const legacy=l.staff;l.staff=c=>{c.save();c.scale(.723,.79);legacy(c);c.restore()};
  }
  if(n&&(mask&8)){
 const [rx,ry]=boxes.rod;
 const staff=staffMount(parts.rod,{angle:0,origin:[1308-rx,386-ry],scale:.329,split:8,top:0,bottom:97,colors:['#632908','#ffbb45','#ce650c','#6d3114'],jewel:[1308-rx,207-ry]},at);
 // Extend the actual painted cylinder with a single axial stretch. No synthetic bands.
 staff.staff=c=>{
  const [x,y]=boxes.rod,k=.329,cx=1308-x;
  const stamp=(start,end,lo,hi)=>c.drawImage(parts.rod,0,start-y,parts.rod.width,end-start,-cx*k,lo,parts.rod.width*k,hi-lo);
  const top=(368-386)*k,base=(396-386)*k+97;
  stamp(367,397,top-.5,base+.5);
  stamp(y,368,(y-386)*k,top);
  stamp(396,y+parts.rod.height,base,(y+parts.rod.height-386)*k+97);
 };
 Object.assign(l,staff,{stormRod:true,pollenRod:true});
  }
  if(n&&(mask&16))l.grimoire=parts.book;
  if(n && ((mask&16)||(bookPainter&&(mask&2)&&!ids[4]))){
   const book=mask&16 && makeBook({book:parts.book},c=>{c.rotate(-.12);c.drawImage(parts.book,-44,-52,93,109)});
   const cover=mask&16?book:bookPainter;
   const fabric=mask&2?['#45251b','#fff4dd','#d69b44','#103d43']:legacy&2?['#402351','#925cb5','#381348']:undefined;
   l.book=(c,b)=>cover(c,b,false,fabric,skin,undefined,l.robeDye);
  }
  if(!n&&(mask&8)){
    l.stormBow=true;l.pollenBow=true;
    l.bow=(c,r)=>{
      const x=-33.8;
      c.save();c.beginPath();c.moveTo(x,-74);
      if(r.string)c.lineTo(r.string.x,r.string.y);
      c.lineTo(x,80);c.lineWidth=1.9;c.strokeStyle='#341c16';c.stroke();
      c.lineWidth=.7;c.strokeStyle='#ffdc89';c.stroke();
      c.scale(-1,1);draw(c,'bow',131,263,.407,.465);c.restore()
    };
  }
  if(!n&&(mask&16)){
    l.quiver=parts.quiver;
    l.windQuiver=c=>{c.save();c.translate(-83,-86);c.rotate(-.83);draw(c,'quiver',147,767,.457);c.restore()};
  }
  return l;
}
