// Boundaries in the approved 1536 x 1024 three-quarter art. No faces or gloves baked into the pieces.
const designs=[
 {fabric:'#233329',trim:'#f5b956',pants:['#111a17','#384634','#161e17'],
 hood:[483,335,.619,.63],origin:[506,493],hem:524,
 brim:'M270 42H650V286L627 316L566 354L592 319 Q628 293 629 267 Q640 182 561 154 L552 182L527 154 Q464 168 407 263 Q380 306 448 338 L455 346 L363 317L326 287 L271 268Z',
 lining:'M349 248 Q450 100 556 142 Q652 202 625 283 L562 350 L453 345 Q364 306 349 248Z',
 torso:'M451 319L476 317 Q511 334 551 330 L578 322L563 388L583 420L570 487L576 527L441 527L444 483L432 454L448 422L463 413L478 403L485 388Z',
 skirt:'M439 516L575 516L618 592L606 596L649 706L638 692L608 651L600 633L565 702L553 663L540 647L496 605L471 651L454 618Q398 642 358 692L350 691L398 594L390 589Z',
 pads:[[423,385,'M330 336 L440 347L463 363L488 384L474 414L452 397Q420 441 338 445L377 407L340 408Z'],[592,388,'M559 386L614 323L651 314L625 350L690 340L691 421L628 445L609 427L557 398Z']],
 arms:[[[413,410,378,486,'M378 429L450 399L425 461L420 490L407 501L351 473Z'],[378,486,349,558,'M314 458L358 459L357 475Q399 472 414 508 L385 559L388 565 Q357 538 311 569Z']],[[599,413,623,485,'M581 394L645 423L645 477L589 513L572 485Z'],[623,485,650,558,'M584 512 Q602 474 642 474 L642 452 L691 491 L688 565 Q648 541 617 570Z']]],
 boots:[[415,931,'M378 751L436 705L488 754L470 819L478 879L472 985H350L346 812Z'],[567,931,'M512 764L568 727L578 718L611 757L603 817L620 851L676 915V986H510L522 821Z']]},
 {fabric:'#351841',trim:'#ffcd63',pants:['#271131','#532866','#24112a'],
 hood:[988,337,.56,.619],origin:[1012,487],hem:515,
 brim:'M741 0H1206V213L1197 201 Q1194 147 1123 161 Q1060 165 990 202 Q947 227 884 235 Q775 245 767 289L748 294Z',
 lining:'M766 277 Q807 217 948 208 Q1170 100 1195 178 Q1181 290 1022 301 Q773 360 766 277Z',
 torso:'M932 317 L952 312Q1013 333 1062 330L1096 319L1070 382L1096 425L1075 450L1074 518L1044 536L1017 519L949 514L955 476L942 431L976 385Z',
 skirt:'M948 507L1075 506L1096 560L1137 636L1174 760Q1152 716 1120 703L1102 750L1078 654L1040 706L991 654L953 768L922 690Q858 696 814 762L818 689L869 625Q911 625 920 588L922 557Z',
 pads:[[925,399,'M830 336L957 340L987 372L982 388 Q952 437 876 430L825 416Z'],[1106,398,'M1064 382L1096 347L1167 336L1168 421L1132 431L1072 410Z']],
 arms:[[],[[1107,416,1125,478,'M1069 405L1128 429L1155 460L1081 511Z'],[1125,478,1157,564,'M1074 504Q1099 450 1142 451L1230 538L1216 587L1186 595Q1191 538 1134 562L1102 582Z']]],
 boots:[[910,931,'M860 801L892 788L918 779L934 797L972 794L960 985H843Z'],[1068,929,'M1007 798L1052 792L1083 775L1128 799L1176 920V982H1007Z']]}
]
const gear={bow:'M44 0H267V546H187L149 530H44Z',quiver:'M41 548H252V983H41Z',rod:'M1220 2H1459V568H1220Z',book:'M1206 568H1532V921H1206Z'}
import {insetNeck} from '/src/art/world/outfit03.mjs';
import {makeBook,at} from '/src/art/world/meadow-hands.mjs';
import {staffMount,fittedNeck} from '/anchors.mjs';
const shape=(c,p,v,w=0)=>{const d=new Path2D(p);c.fillStyle=v;c.fill(d);if(w){c.strokeStyle='#231929';c.lineWidth=w;c.stroke(d)}};
const joint=(c,j,f,a=0)=>{c.save();c.translate(j.x,j.y);c.rotate((j.a-a)*Math.PI/180);f();c.restore()};
export async function init(atlas){
 const silk=new Image();silk.src='/sleeve.png';await silk.decode();
 const eclipse=new Image();eclipse.src='/eclipse-silk.png';await eclipse.decode();
 const cuts={};
 for(const [i,d] of designs.entries()){
   const add=(k,path)=>cuts[i+'-'+k]=path;
   add('rear',d.lining);add('brim',d.brim);add('coat',d.torso);add('hem',d.skirt);
   for(const j of [0,1]){
    add('pad'+j,d.pads[j][2]);add('boot'+j,d.boots[j][2]);
    d.arms[j].forEach((a,k)=>add('arm'+j+k,a[4]));
   }
 }
 Object.assign(cuts,gear,{moonSleeve:'M0 0H864V518H0Z',bellSleeve:'M0 518H864V1024H0Z'})
 const parts={},boxes={};
 for(const [name,p] of Object.entries(cuts)){
  const temp=document.createElement('canvas');temp.width=atlas.width;temp.height=atlas.height;
  const g=temp.getContext('2d',{willReadFrequently:true});
  g.clip(new Path2D(p),'evenodd');
  if(name.endsWith('rear')){
   g.fillStyle=name.startsWith('0')?'#1d201a':'#36173c';g.fillRect(0,0,temp.width,temp.height)
   if(name.startsWith('1')){
    g.clip(new Path2D('M748 217H867L898 304L811 339L749 304Z M1110 146L1204 148V291L1144 248Z'));g.drawImage(atlas,0,0)
   }
  }else if(name.endsWith('Sleeve')){
   g.imageSmoothingQuality='high';g.drawImage(name==='moonSleeve'?eclipse:silk,50,name==='moonSleeve'?61:533,768,444);
  }else g.drawImage(atlas,0,0);
  const rgba=g.getImageData(0,0,temp.width,temp.height),pixels=rgba.data;
  // Only key the connected mint regions. Protect the isolated polished jewel highlights.
  const seen=new Uint8Array(temp.width*temp.height),stack=[];
  function mint(k){
    const i=k*4;
    return pixels[i+3]>0&&pixels[i+1]-pixels[i]>41&&pixels[i+1]>163&&pixels[i+2]>137&&pixels[i]>60&&pixels[i+1]>pixels[i+2]+8;
  }
  if(!['moonSleeve','bellSleeve'].includes(name))for(let p=0;p<seen.length;p++){
   if(seen[p]||!mint(p))continue;
   stack.length=0;stack.push(p);seen[p]=1;
   for(let j=0;j<stack.length;j++){
    const q=stack[j];
    for(const k of [q-1,q+1,q-temp.width,q+temp.width])if(!seen[k]&&mint(k)){seen[k]=1;stack.push(k)}
   }
   if(stack.length>65)for(const k of stack)pixels[k*4+3]=0;
  }
  g.putImageData(rgba,0,0);
  let x=atlas.width,y=atlas.height,x1=0,y1=0;
  for(let k=3;k<pixels.length;k+=4)if(pixels[k]>8){const u=(k>>2)%temp.width,v=Math.floor((k>>2)/temp.width);x=Math.min(x,u);y=Math.min(y,v);x1=Math.max(x1,u);y1=Math.max(y1,v)}
  const a=document.createElement('canvas');a.width=x1+1-x;a.height=y1+1-y;
  a.getContext('2d').drawImage(temp,-x,-y);
  if(!a.width||!a.height)throw Error(name);
  parts[name]=a;boxes[name]=[x,y,a.width,a.height];
 }
 window.pieceBoxes=boxes;window.pieceArt=parts;
 window.saveParts=async()=>{for(const [name,a] of Object.entries(parts))await save('parts/'+name+'.png',a.toDataURL());await save('parts/boxes.json',JSON.stringify(boxes,null,2)+'\n')};
 function draw(c,key,x,y,sx=1,sy=sx){
  const [u,v]=boxes[key];c.save();c.scale(sx,sy);c.drawImage(parts[key],u-x,v-y);c.restore();
 }
 // The opening stays on the gripping hand. The short end tucks under the scroll or mantle.
 function sleeve(c,{hand:h,shoulder:s},bell){
  const lift=Math.max(0,Math.min(1,(s.x-h.x-42)/44));
  const dx=s.x+(bell?15:10)*lift-h.x,dy=s.y+(bell?36:16)*lift-h.y;
  c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(dy,dx));
  draw(c,bell?'bellSleeve':'moonSleeve',73,bell?755:280,Math.hypot(dx,dy)/724,bell?.163:.154);
  c.restore();
 }
 function collar(c,r,tone){
  cutCoat(c);
  const dy=r.neck.y-r.chest.y+119;
  window.mark(insetNeck)(c,tone,`M-23 ${-135+dy} L20 ${-135+dy} L18 -111 Q12 -104 4 -103 Q-9 -105 -22 -114Z`,-22,18,-118,2.2);
 }
 function cutCoat(c){draw(c,'1-coat',1012,487,.628,.694)}
 const [rx,ry]=boxes.rod;
 const staff=staffMount(parts.rod,{angle:0,origin:[1326-rx,386-ry],scale:.351,split:8,top:-22,bottom:124,colors:['#632908','#ffbb45','#ce650c','#6d3114'],jewel:[1326-rx,187-ry]},at);
 // Extend the actual painted cylinder with a single axial stretch. No synthetic bands.
 staff.staff=c=>{
  const [x,y]=boxes.rod,k=.351,cx=1326-x;
  const stamp=(start,end,lo,hi)=>c.drawImage(parts.rod,0,start-y,parts.rod.width,end-start,-cx*k,lo,parts.rod.width*k,hi-lo);
  const top=(368-386)*k-22,base=(396-386)*k+124;
  stamp(367,397,top-.5,base+.5);
  stamp(y,368,(y-386)*k-22,top);
  stamp(396,y+parts.rod.height,base,(y+parts.rod.height-386)*k+124);
 };
 window.bellStaff=staff.staff;
 const book=makeBook({book:parts.book},c=>{c.rotate(-.12);c.drawImage(parts.book,-40,-48,84,100)});
 window.pollenLayers=(l,tone,bookPainter,skin)=>{
  const n=window.setIndex,d=designs[n],mask=window.mask,cut=(c,k,...args)=>draw(c,n+'-'+k,...args);

  window.eclipseSilk=n&&!window.shared&&!(mask&2)&&(window.legacy&2)?(c,b)=>sleeve(c,b,false):null;
  if(n&&!window.shared){
   if(mask&2)l.robeDye=['#210f30','#3f1a51','#9553b6','#622d80','#281036'];
   else if(window.legacy&2)l.robeDye=['#210f31','#412359','#9961c7','#623780','#2a143f'];
  }
  if(mask&1){
   const [x,y,sx,sy]=d.hood;
   l.headBack=c=>{
    cut(c,'rear',x,y,sx,sy);cut(c,'brim',x,y,sx,sy)};
   l.head=c=>!window.hideFront&&cut(c,'brim',x,y,sx,sy);
  }
  function pad(c,r,j){
   const {x,y}=j?r.left.shoulder:r.right.shoulder;
   joint(c,{x,y,a:r.chest.a},()=>cut(c,'pad'+j,...d.pads[j].slice(0,2),j?.54:.58,.60));
  }
  if(mask&2){
   l.stormCape=undefined;l.eclipseCape=undefined;
   l.chest=(c,r)=>{
    window.anchors={neck:r.neck,chest:r.chest,ankle:r.near.ankle,knee:r.near.knee,hand:r.right.hand};
    joint(c,r.chest,()=>{
      shape(c,'M-42 -85 Q-29 -106 -20 -111 H20 Q34 -103 43 -85 L34 -30 L39 15 H-39 L-34 -30Z',d.fabric,2.7);
      shape(c,'M-36 8 H36L40 32L21 35L0 33L-29 39L-39 33Z',d.fabric,2);
      c.save();c.translate(0,n?9:12);cut(c,'hem',d.origin[0],d.hem,n?.578:.565,n?.34:.313);c.restore();
      if(n)collar(c,r,tone);
      else{
       cut(c,'coat',...d.origin,.607,.656);
       fittedNeck(c,r,window.mark(insetNeck),tone,{fabric:d.fabric,trim:d.trim});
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
     c.save();c.beginPath();c.rect(-80,-130,160,108);c.clip();c.translate(0,-22);c.transform(1,0,-dx/80,1,0,0);c.translate(0,22);cut(c,'boot'+j,x,y,.55,n?.519:.402);c.restore();
     c.save();c.beginPath();c.rect(-80,-23,160,70);c.clip();cut(c,'boot'+j,x,y,.55,.54);c.restore()
    });
   }
   joint(c,r.root,()=>shape(c,'M-43 1 Q0 -24 43 0 L40 17 L-40 17Z',d.fabric));
  };
  if(n&&!(mask&8)&&l.staff){
   const legacy=l.staff;l.staff=c=>{c.save();c.scale(.723,.79);legacy(c);c.restore()};
  }
  if(n&&(mask&8))Object.assign(l,staff,{stormRod:true});
  if(n&&(mask&16))l.grimoire=parts.book;
  if(n&&bookPainter){
   const cover=mask&16?book:bookPainter;
   const fabric=mask&2?['#40194c','#9353b4','#552263','#27102d']:window.legacy&2?['#402351','#925cb5','#381348']:undefined;
   l.book=(c,b)=>cover(c,b,false,fabric,skin,undefined,l.robeDye);
  }
  if(!n&&(mask&8)){
    l.stormBow=true;
    l.bow=(c,r)=>{c.save();c.scale(-1,1);draw(c,'bow',131,263,.407,.465);c.restore()};
  }
  if(!n&&(mask&16)){
    l.quiver=parts.quiver;
    l.windQuiver=c=>{c.save();c.translate(-83,-86);c.rotate(-.83);draw(c,'quiver',147,767,.457);c.restore()};
  }
  return l;
 };
}
