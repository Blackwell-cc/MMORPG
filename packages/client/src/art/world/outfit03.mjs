// G7.53 / G7.54 · Shared approved art-space layers. Class rigs own poses and held items.
// Art-space placement relative to the shared neck joint, before mirroring.
export function oak(c,image){
 c.save()
 c.translate(-6,-103)
 c.rotate(.035)
 c.drawImage(image,-125,-62.5,250,125)
 c.restore()
}

export const skinPalette = [
  ["#bd785e","#edb390","#ffdab6"],
  ["#a86a4d","#d99a74","#efb995"],
  ["#905639","#b97e51","#d69b6a"],
  ["#704531","#935c40","#ae704e"],
  ["#4d2d23","#654032","#784934"],
];
// Garment coordinates. The two edges meet under the jaw, where the head
// layer naturally occludes them. Only the front lip crosses the throat.
// Keep the jaw shadow independent of the colour of the lining.
export function insetNeck(c, tone, opening, left, right, chin, width=5){
  const [shade,mid,light]=skinPalette[tone]??skinPalette[0];
  c.save();
  const neck=new Path2D(opening);
  const g=c.createLinearGradient(left,chin,right,chin+16);
  g.addColorStop(0,shade);g.addColorStop(.36,mid);g.addColorStop(.9,light);
  c.fillStyle=g;c.fill(neck);
  c.lineJoin="round";c.lineWidth=width;c.strokeStyle="#371d17";c.stroke(neck);
  c.clip(neck);
  c.translate(left,chin);
  c.scale((right-left)/100,width/5);
  c.fillStyle="#60201861";
  c.fill(new Path2D("M-10 -90H115V19Q36 20 -10 -12Z"));
  c.restore();
}

const rad=Math.PI/180,ink='#381e16'
const unit=276/1135
function joint(c,b,fn,angle=0){
 c.save();c.translate(b.x,b.y);c.rotate((b.a-angle)*rad);fn();c.restore()
}
function path(c,d,col,edge=ink,width=3.25){
 const p=new Path2D(d)
 if(col){c.fillStyle=col;c.fill(p)}
 if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(p)}
}
function ramp(c,x,y,u,v,...stops){
 const g=c.createLinearGradient(x,y,u,v)
 stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
 return g
}
// Cache each cut once. All coordinates on the approved 1169 x 1345 sheet.
// (G7.59) The game ships the sheets downscaled to the largest size they are drawn at;
// cut at the image's own resolution and keep the art-space placement unchanged.
const SHEET_W=1169,SHEET_H=1345
function cut(src,x,y,w,h,ox,oy,mask){
 const f=(src.naturalWidth||src.width)/SHEET_W
 const cv=document.createElement('canvas');cv.width=Math.max(1,Math.ceil(w*f));cv.height=Math.max(1,Math.ceil(h*f))
 const k=cv.getContext('2d',{willReadFrequently:true});k.scale(f,f);k.translate(-x,-y)
 if(mask)k.clip(new Path2D(mask))
 k.drawImage(src,0,0,SHEET_W,SHEET_H)
 return c=>c.drawImage(cv,0,0,w*f,h*f,(x-ox)*unit,(y-oy)*unit,w*unit,h*unit)
}
export function cutOutfit(img){
 const {body,legs,atlas}=img
 const torso=cut(body,276,90,544,620,584,625,'M270 80 H825 L801 214 L709 217 L695 314 L745 379 L712 469 L800 598 L820 710 H338 L368 577 L411 493 L398 456 Q467 324 403 294 Q355 243 286 259Z')
 const leaf=cut(body,663,194,232,227,786,288,'M709 210 Q754 197 838 246 L898 381 L780 401 Q760 405 745 386 L673 308Z')
 const sleeves=[
   cut(body,215,214,238,266,382,275,'M213 373 L271 338 Q288 268 329 250 Q371 250 409 294 Q458 340 426 395 Q444 420 406 468 L355 476 L213 448Z'),
   cut(body,671,196,235,303,786,288,'M756 383 L841 375 L896 420 L877 464 L745 487Z')
 ]
 const thigh=[
   cut(legs,288,574,310,394,465,629,'M338 734 Q380 625 454 626 H580 L587 695 L549 940 L521 956 L303 923Z'),
   cut(legs,565,574,339,394,705,622,'M589 610 Q754 584 823 731 L908 888 V947 H639 L590 699Z')
 ]
 const cuffs=[cut(atlas,246,878,307,180,415,921,'M258 895 Q382 946 537 948 V1060 H433 L428 1016 L409 1049 L251 995Z'),
   cut(atlas,604,887,312,173,749,916,'M605 930 Q756 950 897 900 L914 1015 L818 1036 L807 1007 L784 1040 H605Z')]
 const shoes=[cut(atlas,186,981,391,289,363,1164,'M298 1046 L467 1047 L478 1065 L564 1099 L566 1262 H190 V1115 L291 1052Z'),
   cut(atlas,600,985,420,285,751,1156,'M662 1037 H857 L880 1058 H1010 V1268 H611 V1105Z')]
 function lower(c,b,j,on){
   joint(c,b.hip,()=>{
     const fabric=on?['#493920','#86743c','#534525']:['#a87659','#eac7a2','#aa7660']
     path(c,'M-23 2 Q-19 -14 0 -15 Q22 -14 24 2 L25 64 Q25 90 0 90 Q-26 90 -25 62Z',ramp(c,-25,0,25,0,...fabric))
     if(!on)path(c,'M-23 26 L20 36 L-4 39 L15 48 L-20 40Z','#a17559',null)
   },90)
   joint(c,b.knee,()=>{
     path(c,'M-22 0 Q0 -24 22 0 L23 62 Q-3 83 -23 62Z',ramp(c,-24,0,25,0,'#58291e','#99503a','#743525'))
   },90)
   if(on){
     // Curved continuation of the knee patch where the boot rotates away.
     joint(c,b.hip,()=>{
       path(c,j?'M-9 54 L24 56 Q27 84 8 88 L-10 80Z':'M-17 54 L23 56 Q26 83 7 87 L-14 80Z',ramp(c,0,58,0,90,'#a96030','#703a23'))
     },90)
     joint(c,b.hip,()=>{
       c.clip(new Path2D('M-46 -4 H44 L28 61 Q27 84 1 84 Q-28 83 -28 64Z'))
       c.rotate((j?10:-11)*rad)
       thigh[j](c)
     },90)
   }
   joint(c,b.ankle,()=>{
     path(c,'M-24 -4 L-23 -21 Q-2 -34 22 -21 L24 -4Z',ramp(c,-23,0,24,0,'#56281d','#964c36','#703324'))
     shoes[j](c)
   })
   // The boot rim shares part of the thigh rotation during a deep bend.
   const bend=Math.atan2(Math.sin((b.hip.a-b.knee.a)*rad),Math.cos((b.hip.a-b.knee.a)*rad))
   joint(c,b.knee,()=>{
     c.rotate(bend*.18)
     cuffs[j](c)
   },j?86:99)
 }
 function arm(c,b,j,top,forearmWrap=true,tone=0){
   const {shoulder:s,elbow:e,hand:h}=b
   const full='M'+s.x+' '+s.y+'L'+e.x+' '+e.y+(b.cover?'':'L'+h.x+' '+h.y)
   path(c,full,null,ink,34)
   const colors=skinPalette[tone]||skinPalette[0]
   path(c,full,null,ramp(c,e.x-15,e.y-8,e.x+15,e.y+6,colors[0],colors[2],colors[1]),27)
   if(top)joint(c,s,()=>{
     c.scale(Math.max(.52,Math.hypot(e.x-s.x,e.y-s.y)/50),1)
     path(c,'M-2 -18 Q-16 -16 -16 -2 Q-15 16 -5 18 L35 18 Q40 1 35 -17Z',ramp(c,-19,-10,23,13,'#f5d199','#ffdfae','#ce8b51'))
     path(c,'M-8 12 Q-13 7 -13 1 L-10 -8 L-10 1Z','#fff3c9',null)
     c.rotate((j?-81:-111)*rad);sleeves[j](c)
   })
   if(b.cover||!forearmWrap)return
   joint(c,e,()=>{
     c.scale(Math.hypot(h.x-e.x,h.y-e.y)/47,1)
     path(c,'M6 -15 Q13 -18 38 -14 L39 15 Q13 19 6 15 Q-2 3 6 -15Z',ramp(c,0,-15,0,15,'#98543d','#e4b48f','#ffdfb8','#c38263'))
     path(c,'M16 -15 Q9 -4 13 16 M27 -15 Q19 -2 24 15',null,'#905c45',2)
     path(c,'M16 9 Q14 4 18 -3 M26 8 L27 -2',null,'#ffecd0',2)
   })
 }

 function pelvis(c,r,bottom,top){
   joint(c,r.root,()=>{
     path(c,'M-43 -10 Q0 -24 43 -11 Q52 14 32 18 Q8 23 0 20 Q-40 22 -44 10Z',bottom?'#594a29':'#c79572',null)
     if(!top)path(c,'M-49 1 Q0 9 49 0 L53 16 Q0 26 -53 14Z',bottom?'#594628':'#c58e6b')
   })
 }
 function chest(c,r,tone=0){
   joint(c,r.chest,()=>{
     path(c,'M-26 -89 L-21 -130 H24 L32 -90 L21 -67 H-23Z','#ed9c73')
     path(c,'M-56 -91 Q-43 -111 0 -98 Q59 -109 52 -73 L38 -36 L31 -17 H-36 L-54 -62Z',ramp(c,-54,-76,50,-70,'#a6663f','#fcdca1','#b17343'))
     torso(c)
     insetNeck(c,tone,"M-23 -140 H23 L23 -110 L9 -98 L1 -97 L-23 -108Z",-23,23,-115,2.6)
   })
   // Let the far pauldron pass behind the chest as the sword arm crosses.
   joint(c,r.left.shoulder,()=>{
     const depth=r.left.shoulder.x-r.right.shoulder.x
     if(depth<80){
       c.beginPath();c.rect(-28+(80-depth)*.62,-55,108,115);c.clip()
     }
     const roll=(r.left.shoulder.a-r.chest.a-81)*rad
     c.rotate(.32*Math.sin(roll));c.translate(0,-1);c.scale(1.06,1.08)
     leaf(c)
   },r.left.shoulder.a-r.chest.a)
 }
 return {arm,lower,pelvis,chest}
}
