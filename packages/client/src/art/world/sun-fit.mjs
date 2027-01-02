const designs=[{"fabric":"#182d61","trim":"#ffce68","pants":["#111735","#2b4994","#10204c"],"hood":[496,331,0.616,0.626],"origin":[522,520],"hem":548,"pads":[[422,377,null],[603,382,null]],"arms":[[[411,405,378,485,null],[378,482,356,590,null]],[[610,403,622,487,null],[622,487,663,590,null]]],"boots":[[414,931,null],[566,930,null]]},{"fabric":"#09454b","trim":"#ffcf6d","pants":["#131725","#393847","#19202a"],"hood":[988,337,0.56,0.619],"origin":[1024,490],"hem":511,"pads":[[926,405,null],[1108,402,null]],"arms":[[[921,426,876,511,null],[876,510,866,589,null]],[[1098,416,1149,504,null],[1149,504,1156,590,null]]],"boots":[[910,930,null],[1068,929,null]]}];
const boxes={"0-rear":[366,84,249,227],"0-brim":[275,12,355,332],"0-coat":[425,331,173,248],"0-hem":[371,543,277,164],"0-pad0":[339,341,129,112],"0-boot0":[364,712,118,262],"0-arm00":[366,414,85,86],"0-arm01":[321,459,100,111],"0-pad1":[552,324,134,154],"0-boot1":[513,711,148,262],"0-arm10":[589,428,65,88],"0-arm11":[585,468,105,108],"1-rear":[768,134,436,187],"1-brim":[761,14,446,351],"1-coat":[924,322,169,197],"1-hem":[840,508,339,264],"1-pad0":[850,365,149,85],"1-boot0":[858,763,109,211],"1-arm00":[847,431,105,83],"1-arm01":[795,446,137,150],"1-pad1":[1059,366,99,96],"1-boot1":[1019,763,145,209],"1-arm10":[1084,430,84,99],"1-arm11":[1090,445,117,142],"sword":[81,23,173,519],"shield":[33,571,262,350],"rod":[1246,16,212,552],"book":[1225,592,291,326],"moonSleeve":[50,61,768,442],"sunSleeve":[42,529,778,458],"doublet":[939,122,531,834]};
import {sheet} from "./ring-sheets.ts";
import {insetNeck} from './outfit03.mjs';
import {makeBook,at} from './meadow-hands.mjs';
import {staffMount,fittedNeck} from './ring-anchors.mjs';
const shape=(c,p,v,w=0)=>{const d=new Path2D(p);c.fillStyle=v;c.fill(d);if(w){c.strokeStyle='#231929';c.lineWidth=w;c.stroke(d)}};
const joint=(c,j,f,a=0)=>{c.save();c.translate(j.x,j.y);c.rotate((j.a-a)*Math.PI/180);f();c.restore()};

const parts=new Proxy({},{get:(_,key)=>sheet("sr-part-"+key)});
 function draw(c,key,x,y,sx=1,sy=sx){
  const [u,v]=boxes[key];c.save();c.scale(sx,sy);c.drawImage(parts[key],u-x,v-y);c.restore();
 }
 // The opening stays on the gripping hand. The short end tucks under the scroll or mantle.
export function sleeve(c,{hand:h,shoulder:s},sun){
  const lift=Math.max(0,Math.min(1,(s.x-h.x-42)/44));
  const dx=s.x+(sun?15:10)*lift-h.x,dy=s.y+(sun?36:16)*lift-h.y;
  c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(dy,dx));
  draw(c,sun?'sunSleeve':'moonSleeve',73,sun?755:280,Math.hypot(dx,dy)/724,sun?.163:.154);
  c.restore();
 }
 function collar(c,r,tone){
  // Continue the painted lapels down the chest and tuck the doublet behind the original sash.
  c.save();c.clip(new Path2D('M-80 -155 H80 V-40 L35 -20 L34 -9 H-45 L-80 -39Z'));
  draw(c,'doublet',1212,774,.201,.188);c.restore();
  c.save();c.beginPath();c.rect(-53,-12,106,34);c.clip();
  draw(c,'1-coat',1024,490,.607,.64);c.restore();
  const dy=r.neck.y-r.chest.y+119;
  insetNeck(c,tone,`M-23 ${-135+dy} L20 ${-135+dy} L18 -111 Q12 -104 4 -103 Q-9 -105 -22 -114Z`,-22,18,-118,2.2);
 }

export function solarLayers(l,tone,bookPainter,skin,worn,shared){
 const ids=["head","body","legs","right-hand","left-hand"].map(k=>worn[k]?.id);
 const n=ids.some(id=>id?.startsWith("sr-45-"))?1:0;
 const mask=ids.reduce((v,id,j)=>id?.startsWith(n?"sr-45-":"sr-50-")?v|(1<<j):v,0);
 const legacy=ids[1]==="mm-eclipse-mage-1"?2:0;
 if(!mask && !legacy)return l;
 if(!mask && legacy){
   l.robeDye=['#210f31','#412359','#9961c7','#623780','#2a143f'];
   if(bookPainter)l.book=(c,b)=>bookPainter(c,b,false,['#402351','#925cb5','#381348'],skin,undefined,l.robeDye);
   return l;
 }
 l.solarMage=!!n&&!shared;
 l.solarRod=!!(mask&8)&&!!n;
 l.solarLion=!n;
 const d=designs[n],cut=(c,k,...args)=>draw(c,n+'-'+k,...args);
  if(n&&!shared){
   if(mask&2)l.robeDye=['#071d27','#09414a','#2a9994','#115e68','#082732'];
   else if(legacy&2)l.robeDye=['#210f31','#412359','#9961c7','#623780','#2a143f'];
  }
  if(mask&1){
   const [x,y,sx,sy]=d.hood;
   l.headBack=c=>{
    if(!n){
     shape(c,'M49 -105 Q93 -92 79 -34 L82 -7 L52 0Z','#291d2a',3);
     shape(c,'M71 -75 Q87 -51 81 -34 L85 -10 L69 -4 L74 -31Z','#ffbd52',2);
     shape(c,'M77 -49 L82 -15 L76 -11Z','#132e5e');
    }
    cut(c,'rear',x,y,sx,sy);cut(c,'brim',x,y,sx,sy)};
   l.head=c=>cut(c,'brim',x,y,sx,sy);
  }
  function pad(c,r,j){
   const {x,y}=j?r.left.shoulder:r.right.shoulder;
   joint(c,{x,y,a:r.chest.a},()=>cut(c,'pad'+j,...d.pads[j].slice(0,2),j?.54:.58,.60));
  }
  if(mask&2){
   l.stormCape=undefined;l.eclipseCape=undefined;
   if(!n)l.solarCape=c=>{
     const blue=c.createLinearGradient(-115,8,39,55);
     ['#121c48','#355fb2','#14295d','#171c3e'].forEach((col,i)=>blue.addColorStop(i/3,col));
     shape(c,'M-39 -91 Q-51 7 -127 77 Q-93 63 -78 83 Q-60 100 -9 81 Q27 67 56 82 Q35 -8 35 -84Z',blue,3);
     shape(c,'M-40 -44 Q-45 14 -88 64 L-62 70 Q-39 31 -36 -8Z','#0b163d');
     shape(c,'M-33 -53 Q-46 21 -115 70 Q-100 65 -93 68 Q-56 43 -33 -53Z','#466ac8');
     shape(c,'M-117 72 Q-96 60 -76 75 Q-63 86 -34 79 L-37 84 Q-64 92 -78 80 Q-92 65 -117 76Z','#ffcb61',1.7);
   };
   l.chest=(c,r)=>{
    joint(c,r.chest,()=>{
      shape(c,'M-42 -85 Q-29 -106 -20 -111 H20 Q34 -103 43 -85 L34 -30 L39 15 H-39 L-34 -30Z',d.fabric,2.7);
      shape(c,'M-37 8 H38 L45 52 L35 60 L0 50 L-35 60 L-45 52Z',d.fabric,2);
      c.save();c.translate(0,n?9:12);cut(c,'hem',d.origin[0],d.hem,n?.578:.546,n?.315:.307);c.restore();
      if(n)collar(c,r,tone);
      else{
       cut(c,'coat',...d.origin,.607,.64);
       fittedNeck(c,r,insetNeck,tone,{fabric:d.fabric,trim:d.trim});
      }
    });
    pad(c,r,1);
   };
   l.arm=(c,r,side)=>{
    const j=side==='left'?1:0,b=r[side],{shoulder:s,elbow:e,hand:h}=b;
    if(n&&!j){sleeve(c,b,true);pad(c,r,0);return}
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
     c.save();c.beginPath();c.rect(-80,-130,160,108);c.clip();c.translate(0,-22);c.transform(1,0,-dx/80,1,0,0);c.translate(0,22);cut(c,'boot'+j,x,y,.57,.519);c.restore();
     c.save();c.beginPath();c.rect(-80,-23,160,70);c.clip();cut(c,'boot'+j,x,y,.55,.54);c.restore()
    });
   }
   joint(c,r.root,()=>shape(c,'M-43 1 Q0 -24 43 0 L40 17 L-40 17Z',d.fabric));
  };
  if(n&&!(mask&8)&&l.staff&&worn["right-hand"]?.id==="mm-eclipse-mage-3"){
   const legacy=l.staff;l.staff=c=>{c.save();c.scale(.723,.79);legacy(c);c.restore()};
  }
  if(n&&(mask&8)){
 const [rx,ry]=boxes.rod;
 const staff=staffMount(parts.rod,{angle:0,origin:[1352-rx,386-ry],scale:.335,split:8,top:-22,bottom:124,colors:['#632908','#ffbb45','#ce650c','#6d3114'],jewel:[1352-rx,122-ry]},at);
 // Extend the actual painted cylinder with a single axial stretch. No synthetic bands.
 staff.staff=c=>{
  const [x,y]=boxes.rod,k=.335,cx=1352-x;
  const stamp=(start,end,lo,hi)=>c.drawImage(parts.rod,0,start-y,parts.rod.width,end-start,-cx*k,lo,parts.rod.width*k,hi-lo);
  const top=(368-386)*k-22,base=(451-386)*k+124;
  stamp(367,452,top-.5,base+.5);
  stamp(y,368,(y-386)*k-22,top);
  stamp(451,y+parts.rod.height,base,(y+parts.rod.height-386)*k+124);
 };
 Object.assign(l,staff,{stormRod:true});
  }
  if(n&&(mask&16))l.grimoire=parts.book;
  if(n&&(bookPainter||(mask&16))){
    const book=mask&16 && makeBook({book:parts.book},c=>{c.rotate(-.12);c.drawImage(parts.book,-40,-48,84,100)});
   const cover=mask&16?book:bookPainter;
   const fabric=mask&2?['#094351','#20938f','#0b5c61','#08283a']:legacy&2?['#402351','#925cb5','#381348']:undefined;
   l.book=(c,b)=>cover(c,b,false,fabric,skin,undefined,l.robeDye);
  }
  if(!n&&(mask&8)){
    l.paintedGrip=false;
    l.sword=(c,r)=>joint(c,r.right.hand,()=>{c.rotate(Math.PI*85/180);draw(c,'sword',168,440,.404,.495)});
  }
  if(!n&&(mask&16))l.shield=(c,r)=>joint(c,r.left.hand,()=>{
    c.translate(15,-3);draw(c,'shield',166,747,.427,.449)
  });
  return l;
}
export const solarIdle=r=>{
  function arm({shoulder:s},a,b,w){
   const shoulder={...s,a:a+r.chest.a*.65};
   const at=(p,len,angle)=>({x:p.x+len*Math.cos(p.a*Math.PI/180),y:p.y+len*Math.sin(p.a*Math.PI/180),a:angle});
   const elbow=at(shoulder,50,b);
   return {shoulder,elbow,hand:at(elbow,47,w)};
  }
  return {...r,right:arm(r.right,126,100,34),left:arm(r.left,68,19,-7)}
 };
