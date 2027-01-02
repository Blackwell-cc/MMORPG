const d={fabric:'#072e39',trim:'#ffc051',pants:['#100f1b','#393647','#121825'],
 hood:[790,309,.558,.646],origin:[842,486],hem:501,
 pads:[[734,371],[943,383]],
 arms:[[],[[948,406,981,480],[981,480,1010,563]]],boots:[[747,963],[916,958]]}
const cuts={
 '1-rear':'M571 278Q600 225 760 194Q980 85 1069 107Q1119 167 904 280Q609 340 571 291Z',
 '1-brim':'M493 0H1094V154L1077 150Q1089 70 944 120Q860 154 787 190Q761 202 685 217Q588 241 575 282L573 242L560 231L552 237L540 236L519 244L493 233Z',
 '1-coat':'M745 293L799 292Q851 311 885 308L901 296L935 303L904 355L940 423L915 452L927 495L923 515L888 518L868 542L841 517L753 517L764 466L779 466L757 431L809 366L781 341Z',
 '1-hem':'M748 502L922 506L927 518L945 557L980 622L1073 663L1075 718L1032 703L1138 860L1081 932L1059 905L1020 954L963 784L914 742L894 656L874 683L827 640L797 744L722 793L663 955L585 950L480 875L622 712L583 722L597 654L713 608L729 562Z',
 '1-pad0':'M572 318L672 315L664 273L751 310L813 358L838 361L836 388L806 395L797 402L759 440L722 442L739 424L676 446L604 468L619 428L560 418Z',
 '1-pad1':'M884 363L942 311L1002 278L1058 317L1063 434L1001 427L1023 458L969 434L940 413L965 442L929 427L901 391L882 389Z',
 '1-arm10':'M908 395L1014 450L1000 456L939 502L910 461Z',
 '1-arm11':'M934 506Q960 449 1005 454L1101 529L1080 599L1051 610Q1040 545 967 597L939 534Z',
 '1-boot0':'M704 804L741 804L764 787L781 811L814 800L801 849L783 894L805 974L799 1011H683L717 920L710 891L716 869L704 842L716 833Z',
 '1-boot1':'M862 805L907 810L931 787L951 813L962 801L952 851L948 894L973 934L1014 970L1016 1009L870 998L877 901L882 878L863 840L874 836Z',
 cape:'M0 380H481V982H0Z',rod:'M1130 0H1495V616H1130Z',book:'M1143 617H1510V995H1143Z',
 bellSleeve:'M30 58H459V367H30Z',moonSleeve:'M0 0H864V518H0Z'
}
import {insetNeck} from '/src/art/world/outfit03.mjs';
import {makeBook,at} from '/src/art/world/meadow-hands.mjs';
import {staffMount,fittedNeck} from '/anchors.mjs';
const shape=(c,p,v,w=0)=>{const d=new Path2D(p);c.fillStyle=v;c.fill(d);if(w){c.strokeStyle='#231929';c.lineWidth=w;c.stroke(d)}};
const joint=(c,j,f,a=0)=>{c.save();c.translate(j.x,j.y);c.rotate((j.a-a)*Math.PI/180);f();c.restore()};
export async function init(atlas){
 const eclipse=new Image();eclipse.src='/eclipse-silk.png';await eclipse.decode();
 const parts={},boxes={};
 for(const [name,p] of Object.entries(cuts)){
  const temp=document.createElement('canvas');temp.width=atlas.width;temp.height=atlas.height;
  const g=temp.getContext('2d',{willReadFrequently:true});
  g.clip(new Path2D(p),'evenodd');
  if(name==='1-rear'){
   g.fillStyle='#5c301f';g.fillRect(0,0,temp.width,temp.height);
   g.clip(new Path2D('M560 210H700L722 293L673 284L679 326H560Z M942 107L1108 80V303L935 281L947 194L956 177L917 132Z'));
   g.drawImage(atlas,0,0)
  }else if(name==='moonSleeve')g.drawImage(eclipse,50,61,768,444);
  else g.drawImage(atlas,0,0);
  const rgba=g.getImageData(0,0,temp.width,temp.height),pixels=rgba.data;
  // Only key the connected mint regions. Protect the isolated polished jewel highlights.
  const seen=new Uint8Array(temp.width*temp.height),stack=[];
  function mint(k){
    const i=k*4;
    return pixels[i+3]>0&&pixels[i+1]-pixels[i]>41&&pixels[i+1]>163&&pixels[i+2]>137&&pixels[i]>60&&pixels[i+1]>pixels[i+2]+4;
  }
  if(name!=='moonSleeve')for(let p=0;p<seen.length;p++){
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
  if(bell)draw(c,'bellSleeve',96,216,Math.hypot(dx,dy)/353,.323);else draw(c,'moonSleeve',73,280,Math.hypot(dx,dy)/724,.154);
  c.restore();
 }
 function collar(c,r,tone){
  cutCoat(c);
  const dy=r.neck.y-r.chest.y+119;
  window.mark(insetNeck)(c,tone,`M-23 ${-135+dy} L20 ${-135+dy} L18 -111 Q12 -104 4 -103 Q-9 -105 -22 -114Z`,-22,18,-118,2.2);
 }
 function cutCoat(c){draw(c,'1-coat',842,488,.654,.645)}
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
 window.bellStaff=staff.staff;
 const book=makeBook({book:parts.book},c=>{c.rotate(-.12);c.drawImage(parts.book,-44,-52,93,109)});
 window.pollenLayers=(l,tone,bookPainter,skin)=>{
  const n=1,mask=window.mask,cut=(c,k,...args)=>draw(c,n+'-'+k,...args);

  window.eclipseSilk=n&&!window.shared&&!(mask&2)&&(window.legacy&2)?(c,b)=>sleeve(c,b,false):null;
  if(n&&!window.shared){
   if(mask&2)l.robeDye=['#081620','#083844','#318696','#13566a','#071d28'];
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
   joint(c,{x,y,a:r.chest.a},()=>cut(c,'pad'+j,...d.pads[j].slice(0,2),j?.47:.461,.474));
  }
  if(mask&2){
   l.stormCape=undefined;l.eclipseCape=c=>draw(c,'cape',376,674,.41,.347);
   l.chest=(c,r)=>{
    window.anchors={neck:r.neck,chest:r.chest,ankle:r.near.ankle,knee:r.near.knee,hand:r.right.hand};
    joint(c,r.chest,()=>{
      shape(c,'M-42 -85 Q-29 -106 -20 -111 H20 Q34 -103 43 -85 L34 -30 L39 15 H-39 L-34 -30Z',d.fabric,2.7);
      shape(c,'M-36 8 H36L40 32L21 35L0 33L-29 39L-39 33Z',d.fabric,2);
      c.save();c.translate(0,9);cut(c,'hem',d.origin[0],d.hem,.364,.267);c.restore();
      collar(c,r,tone);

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
     c.save();c.beginPath();c.rect(-80,-130,160,108);c.clip();c.translate(0,-22);c.transform(1,0,-dx/80,1,0,0);c.translate(0,22);cut(c,'boot'+j,x,y,.55,.54);c.restore();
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
   const fabric=mask&2?['#45251b','#fff4dd','#d69b44','#103d43']:window.legacy&2?['#402351','#925cb5','#381348']:undefined;
   l.book=(c,b)=>cover(c,b,false,fabric,skin,undefined,l.robeDye);
  }
  return l;
 };
}
