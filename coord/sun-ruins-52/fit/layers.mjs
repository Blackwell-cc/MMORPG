const designs=[
 {fabric:'#182d61',trim:'#ffce68',pants:['#111735','#2b4994','#10204c'],
 hood:[496,331,.616,.626],origin:[522,520],hem:548,
 brim:'M265 4H640V164L612 198L598 175L592 192L586 173Q518 155 474 222L434 238Q433 265 469 280L472 327L391 292L388 270L389 290L405 302L396 318L374 343L348 348L311 330L271 283Z',
 lining:'M366 156 Q402 46 554 106Q615 110 615 193L581 174L444 232L439 292L374 311Z',
 torso:'M453 348L457 331L515 340L534 350L556 336L560 350L569 373L561 387L590 421L579 476L598 544L555 555L537 579L503 552L425 546L442 506L455 506L450 475L438 452L452 417L471 383Z',
 skirt:'M427 544L505 548L543 554L595 543L630 601L646 632L635 642L648 678L598 706L577 640L575 670L536 702L494 667L491 635L460 707L365 691L386 642L371 634Z',
 pads:[[422,377,'M333 437L355 422L341 415L356 403L366 373L402 356Q437 317 468 382L450 408L424 418L406 452L337 453Z'],[603,382,'M552 368L558 339L586 323L695 324L688 489L650 465L596 446L566 393Z']],
 arms:[[[411,405,378,485,'M392 421L451 414L421 501L366 474Z'],[378,482,356,590,'M337 464Q387 446 421 505L407 529L387 553L391 569Q365 551 317 573Z']],[[610,403,622,487,'M589 428L645 450L654 487L591 516Z'],[622,487,663,590,'M585 505Q610 463 654 469L696 557L688 568Q652 553 630 579Z']]],
 boots:[[414,931,'M368 753L392 749L398 736L437 712L475 748L486 756L462 814L443 877L456 903L449 911L474 946L474 982H350L366 937L382 910L365 903L379 876L376 807L359 781Z'],[566,930,'M514 741L541 741L579 711L634 751L623 792L603 859L620 898L674 937L664 982H505L524 915L519 885L533 870L508 785Z']]},
 {fabric:'#09454b',trim:'#ffcf6d',pants:['#131725','#393847','#19202a'],
 hood:[988,337,.56,.619],origin:[1024,490],hem:511,
 brim:'M752 205L801 64L932 4L1011 4L1111 123L1208 147L1212 183L1198 179Q1185 116 993 207Q906 252 887 243L892 266L888 293L899 361Q866 369 835 357L857 292L851 278L863 252Q786 259 770 285L753 263L854 185L823 162L799 187L786 218Z',
 lining:'M768 274Q769 215 1020 142Q1172 119 1199 162Q1227 221 1091 296Q860 347 778 293Z',
 torso:'M924 330L974 323L1016 336L1040 352L1064 332L1093 322L1076 363L1088 390L1081 476L1088 515L1001 519L946 513L961 471L946 447L968 407Z',
 skirt:'M950 508L1080 508L1114 588L1183 715L1146 758L1138 741L1121 772L1090 648L1087 680L1061 661L1046 689L1032 677L1032 664L1005 683L997 666L983 731L954 762L951 771Q899 720 840 727L852 687L922 560Z',
 pads:[[926,405,'M840 395Q854 358 915 371Q942 351 969 402L999 395L996 438L975 448L962 430L866 452L840 427Z'],[1108,402,'M1059 388Q1079 361 1114 370Q1159 341 1164 404Q1163 454 1123 438L1083 432L1073 462L1066 413Z']],
 arms:[[[921,426,876,511,'M892 441L952 431L918 514L847 492Z'],[876,510,866,589,'M795 553L808 520L884 446L932 481L920 572L912 591Q872 540 833 596L817 594Z']],[[1098,416,1149,504,'M1084 430L1113 430L1175 490L1107 529Z'],[1149,504,1156,590,'M1090 484L1121 443L1209 523L1205 547L1189 578Q1152 540 1118 587Z']]],
 boots:[[910,930,'M862 775L893 786L922 763L948 787L967 782L943 863L951 892L944 900L969 941L969 979H850L855 937L871 903L861 897L878 866Z'],[1068,929,'M1012 777L1053 788L1088 763L1104 788L1117 775L1108 867L1119 898L1169 935L1173 981H1011L1021 920L1036 904L1022 894L1037 871Z']]}
]
const gear={sword:'M67 8H265V547H67Z',shield:'M24 563H304V930H24Z',rod:'M1234 5H1470V573H1234Z',book:'M1215 578H1533V926H1215Z'}
import {insetNeck} from '/src/art/world/outfit03.mjs';
import {makeBook,at} from '/src/art/world/meadow-hands.mjs';
import {staffMount,fittedNeck} from '/anchors.mjs';
const shape=(c,p,v,w=0)=>{const d=new Path2D(p);c.fillStyle=v;c.fill(d);if(w){c.strokeStyle='#231929';c.lineWidth=w;c.stroke(d)}};
const joint=(c,j,f,a=0)=>{c.save();c.translate(j.x,j.y);c.rotate((j.a-a)*Math.PI/180);f();c.restore()};
export async function init(atlas){
 const silk=new Image();silk.src='/robe.png';await silk.decode();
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
 Object.assign(cuts,gear,{
  moonSleeve:'M0 0H864V518H0Z',sunSleeve:'M0 518H864V1024H0Z',doublet:'M895 0H1536V1024H895Z'
 });
 const parts={},boxes={};
 for(const [name,p] of Object.entries(cuts)){
  const temp=document.createElement('canvas');temp.width=atlas.width;temp.height=atlas.height;
  const g=temp.getContext('2d',{willReadFrequently:true});
  g.clip(new Path2D(p),'evenodd');
  if(name.endsWith('rear')){
   g.fillStyle=name.startsWith('0')?'#291d28':'#63361c';g.fillRect(0,0,temp.width,temp.height);
   if(name.startsWith('1')){
    g.clip(new Path2D('M756 217L870 217L856 269L835 319L750 323Z M1101 168L1150 151L1212 149L1211 275L1150 256L1135 223Z'));g.drawImage(atlas,0,0)
   }
  }else if(name==='moonSleeve'){
   // Fit the isolated painted replacement into the original 768 × 444 sleeve socket.
   g.imageSmoothingQuality='high';g.drawImage(eclipse,50,61,768,444);
  }else g.drawImage(['sunSleeve','doublet'].includes(name)?silk:atlas,0,0);
  const rgba=g.getImageData(0,0,temp.width,temp.height),pixels=rgba.data;
  // Only key the connected mint regions. Protect the isolated polished jewel highlights.
  const seen=new Uint8Array(temp.width*temp.height),stack=[];
  function mint(k){
    const i=k*4;
    return pixels[i+3]>0&&pixels[i+1]-pixels[i]>41&&pixels[i+1]>163&&pixels[i+2]>137&&pixels[i]>94&&pixels[i+1]>pixels[i+2]+8;
  }
  if(!['moonSleeve','sunSleeve','doublet'].includes(name))for(let p=0;p<seen.length;p++){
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
 function sleeve(c,{hand:h,shoulder:s},sun){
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
  window.mark(insetNeck)(c,tone,`M-23 ${-135+dy} L20 ${-135+dy} L18 -111 Q12 -104 4 -103 Q-9 -105 -22 -114Z`,-22,18,-118,2.2);
 }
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
 window.solarStaff=staff.staff;
 const book=makeBook({book:parts.book},c=>{c.rotate(-.12);c.drawImage(parts.book,-40,-48,84,100)});
 window.sunLayers=(l,tone,bookPainter,skin)=>{
  const n=window.setIndex,d=designs[n],mask=window.mask,cut=(c,k,...args)=>draw(c,n+'-'+k,...args);

  window.eclipseSilk=n&&!window.shared&&!(mask&2)&&(window.legacy&2)?(c,b)=>sleeve(c,b,false):null;
  if(n&&!window.shared){
   if(mask&2)l.robeDye=['#071d27','#09414a','#2a9994','#115e68','#082732'];
   else if(window.legacy&2)l.robeDye=['#210f31','#412359','#9961c7','#623780','#2a143f'];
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
   l.head=c=>!window.hideFront&&cut(c,'brim',x,y,sx,sy);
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
    window.anchors={neck:r.neck,chest:r.chest,ankle:r.near.ankle,knee:r.near.knee,hand:r.right.hand};
    joint(c,r.chest,()=>{
      shape(c,'M-42 -85 Q-29 -106 -20 -111 H20 Q34 -103 43 -85 L34 -30 L39 15 H-39 L-34 -30Z',d.fabric,2.7);
      shape(c,'M-37 8 H38 L45 52 L35 60 L0 50 L-35 60 L-45 52Z',d.fabric,2);
      c.save();c.translate(0,n?9:12);cut(c,'hem',d.origin[0],d.hem,n?.578:.546,n?.315:.307);c.restore();
      if(n)collar(c,r,tone);
      else{
       cut(c,'coat',...d.origin,.607,.64);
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
     c.save();c.beginPath();c.rect(-80,-130,160,108);c.clip();c.translate(0,-22);c.transform(1,0,-dx/80,1,0,0);c.translate(0,22);cut(c,'boot'+j,x,y,.57,.519);c.restore();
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
   const fabric=mask&2?['#094351','#20938f','#0b5c61','#08283a']:window.legacy&2?['#402351','#925cb5','#381348']:undefined;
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
 };
}
