// V2: proportions follow the accepted Cleric silhouette and actual V99g joints.
const tier = JCTIER;
const plate=()=>window.jcPlate;
const theme=tier===45?{cloth:'#173e40',dark:'#101e26',light:'#3c6568',mid:'#cfab80',cream:'#fff0d3',gold:'#dba451',shade:'#926f51'}:{cloth:'#412b53',dark:'#241b33',light:'#765684',mid:'#785b88',cream:'#b59bbc',gold:'#dba451',shade:'#382441'};
const geometry=tier===45?{
 hat:[155,437,.65,.49],hatBack:'M10 65H294V393H10Z',hatFront:'M10 65H294V304 L250 319 L242 280 L212 284 L173 306 L157 300 L139 285 L100 285 L91 319 L43 322 L10 305Z',
 coat:[480,265,.48,'M432 68 Q478 57 526 69 L528 107 L533 131 L535 166 L535 187 L547 235 L570 307 L601 387 L550 434 L503 414 L478 427 L449 410 L407 432 L362 385 L394 304 L412 234 L426 185 L425 164 L428 126 L431 107Z'],
 pad:[406,149,.48,'M350 152 L374 117 L428 98 L462 130 L449 163 L410 186 L379 180 L355 176Z'],
 boot:[852,404,.72,'M790 301 H910 V443 H790Z'],
 side:[710,122,.47,'M693 98 L747 108 L744 208 L683 265 L665 248Z'],
 knee:null,
 }:{
 hat:[282,967,.53,.45],hatBack:'M103 520H459V951H103Z',hatFront:'M103 520H459V799 L418 827 L409 777 L366 793 L286 806 L246 792 L179 776 L162 824 L112 811Z',
 coat:[758,728,.45,'M705 509 L753 499 L806 510 L809 551 L820 568 L822 606 L820 652 L831 739 L869 826 L937 924 L906 969 L831 981 L759 947 L695 987 L630 958 L574 930 L636 829 L678 740 L693 664 L697 630 L697 598 L691 568 L705 550Z'],
 pad:[658,599,.45,'M595 592 L625 553 L681 522 L714 549 L706 588 L674 619 L622 645 L591 636Z'],
 boot:[1250,939,.67,'M1185 837 H1340 V981 H1185Z'],
 side:[1082,565,.45,'M1060 550 L1120 565 L1126 658 L1052 728 L1020 708Z'],
 knee:[1248,764,.50,'M1201 703 H1301 V831 H1201Z']
 };
function gradient(c:Ctx,x1:number,y1:number,x2:number,y2:number,colors:string[]){
 const g=c.createLinearGradient(x1,y1,x2,y2);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
}
export function windHead(c:Ctx,p:Piece,behind=false){
 if(window.jcNoHat)return;
 c.save();c.translate(3,0);c.rotate(-.105);
 const [x,y,sx,sy]=geometry.hat;
 c.scale(sx,sy);c.translate(-x,-y);
 c.clip(path(behind?geometry.hatBack:geometry.hatFront));c.drawImage(plate(),0,0);c.restore();
}
export const back=(c:Ctx,r:Rig)=>{
 at(c,r.chest);
 const tint=tier===45?'#f6e4c4':'#5c416e';
 fill(c,'M-43 -88 Q-55 -5 -84 45 Q-91 65 -89 79 L-61 67 Q-28 82 15 75 L60 56 L42 -85Z',gradient(c,-85,0,52,65,[theme.shade,tint,theme.mid]),'#39232a',2.5);
 fill(c,'M-81 61 Q-62 42 -51 -28 L-37 -70 Q-33 27 -59 63Z',tier===45?'#fff1d5':'#a38ab6','');
 fill(c,'M-87 73 Q-66 60 -61 65 L-27 72 L-32 77 L-61 70 L-89 81Z',theme.gold,'#533019',2);
 c.restore();
};
function shoulder(c:Ctx,r:Rig,near:boolean){
 const s=near?r.right.shoulder:r.left.shoulder;
 c.save();c.translate(s.x,s.y);c.rotate(r.chest.a*Math.PI/180+(near?-.035:.06));if(!near)c.scale(-.8,.86);
 // Cap sits around the shoulder joint; upper sleeve overlaps the inside lip.
 fill(c,'M-28 3 Q-17 -18 -7 -22 L18 -21 L40 -7 Q30 8 16 15 L-11 17 L-28 10Z',tier===45?gradient(c,-26,-17,30,17,[theme.mid,theme.cream,theme.shade]):gradient(c,-26,-17,30,17,[theme.dark,theme.mid,theme.cloth]),'#35232a',2.5);
 stamp(c,plate(),geometry.pad as Cut);c.restore();
}
export const padFront=(c:Ctx,r:Rig)=>shoulder(c,r,true);
function arm(c:Ctx,r:Rig,side:'left'|'right'){jadeSleeve(c,r[side]);}
export function jadeSleeve(c:Ctx,b:Rig['left']){
 const {shoulder:s,elbow:e,hand:h}=b;
 c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(e.y-s.y,e.x-s.x));c.scale(Math.hypot(e.y-s.y,e.x-s.x)/57,1);
 const g=gradient(c,0,-23,0,22,[theme.shade,theme.cream,theme.mid]);
 fill(c,'M-4 -17 Q7 -25 33 -18 L59 -15 Q68 -4 61 15 L31 19 L9 16 Q-12 12 -4 -17Z',g,'#39202a',2.6);
 fill(c,'M2 -15 Q17 -21 36 -15 L30 -9 L48 -6 L25 -1 L8 -6Z',tier===45?'#fffae8':'#b59bc4','');
 fill(c,'M2 10 L17 14 L24 9 L42 10 L31 18Z',theme.shade,'');
 fill(c,'M8 -18 Q4 -2 9 17 L15 17 Q11 -1 14 -20Z',theme.gold,'#774125',1.9);
 c.restore();c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x));c.scale(Math.max(.90,Math.hypot(e.x-h.x,e.y-h.y)/62),1);
 // The flared cuff is large enough to cover the joint, but leaves the real hand and grip visible.
 fill(c,'M8 -25 Q30 -27 59 -17 Q72 -11 71 1 Q68 14 55 15 L22 26 L9 32 Q2 11 8 -25Z',gradient(c,0,-26,0,32,[theme.shade,theme.cream,theme.mid]),'#39202a',2.6);
 fill(c,'M14 -22 Q34 -22 53 -16 L44 -9 L59 -5 L45 1 L24 8 L17 19Z',tier===45?'#fff6de':'#a98cbd','');
 fill(c,'M7 -25 L21 -24 Q18 4 26 23 L10 34 Q4 7 7 -25Z',theme.cloth,'#39202a',2);
 fill(c,'M20 -24 L27 -23 Q24 4 32 20 L25 25 Q17 1 20 -24Z',theme.gold,'#7b4416',1.7);
 fill(c,'M6 -25 L12 -24 Q8 5 17 30 L10 35 Q3 11 6 -25Z','#ffe1a0','#854828',1.8);
 c.restore();
}
export function windJacket(piece:Piece,baseOrTone:any,toneArg?:number){
 const tone=typeof baseOrTone==='number'?baseOrTone:toneArg??0;
 return {chest(c:Ctx,r:Rig){
  at(c,r.chest);
  // Measured from rest: neck -119, shoulder ±49/-85, waist/root 0.
  fill(c,'M-44 -85 Q-31 -100 -23 -107 L20 -107 Q32 -99 44 -85 L34 -31 Q38 -12 39 7 L-39 7 Q-35 -14 -34 -31Z',gradient(c,-44,-85,45,0,[theme.dark,theme.light,theme.cloth]),'#2e2229',2.8);
  fill(c,'M-37 -10 Q0 -2 37 -10 L50 67 L39 83 L12 66 L0 86 L-12 66 L-39 83 L-50 67Z',gradient(c,-50,0,50,79,[theme.shade,theme.cream,theme.mid]),'#382831',2.6);
  c.save();c.beginPath();c.rect(-100,-104,200,107);c.clip();stamp(c,plate(),geometry.coat as Cut);c.restore();
  c.save();c.beginPath();c.rect(-100,0,200,100);c.clip();c.scale(1.06,.9);stamp(c,plate(),geometry.coat as Cut);c.restore();
  // Continuous fabric at the neck-to-shoulder junction, instead of a second layer of loose pauldrons.
  fill(c,'M-38 -90 Q-25 -112 -16 -106 L-4 -93 L-17 -82 L-46 -78 L-56 -82Z',tier===45?'#f8e7c7':theme.mid,'#3b2a2c',2.3);
  fill(c,'M24 -108 Q33 -100 49 -87 L46 -78 L28 -83 L10 -94Z',tier===45?'#e9d1ad':theme.mid,'#3b2a2c',2.3);
  fittedNeck(c,r,window.jcMark(insetNeck),tone,{fabric:theme.cloth,trim:'#f0c56b'});
  window.jcRigProbe?.push({neck:{x:r.neck.x,y:r.neck.y},chest:{x:r.chest.x,y:r.chest.y},shoulders:[r.right.shoulder,r.left.shoulder].map(j=>({x:j.x,y:j.y})),feet:[r.near.ankle,r.far.ankle].map(j=>({x:j.x,y:j.y}))});
  c.restore();shoulder(c,r,false);
 },arm};
}
export function windLegs(piece:Piece,baseOrTop:any,topArg?:boolean){
 const top=typeof baseOrTop==='boolean'?baseOrTop:topArg;
 return(c:Ctx,r:Rig)=>{
  for(const j of [1,0]){
   const l=j?r.far:r.near;
   // Thigh volume follows hip-knee rather than stretching the raw icon straight down.
   at(c,l.hip,90);
   const g=gradient(c,-31,0,31,0,[theme.dark,theme.light,theme.cloth,theme.dark]);
   fill(c,'M-27 -9 Q-5 -17 26 -8 Q32 23 31 43 Q30 62 23 72 Q10 84 -5 80 Q-26 77 -29 62 L-31 25Z',g,'#2a2028',2.8);
   c.save();c.clip(path('M-24 -7 Q0 -14 24 -6 Q30 22 28 47 Q28 68 18 75 Q-4 83 -24 69 L-28 20Z'));
   const clothSrc=tier===45?[787,121,63,192]:[1184,605,70,207];
   c.drawImage(plate(),clothSrc[0],clothSrc[1],clothSrc[2],clothSrc[3],-31,-13,62,96);c.restore();
   fill(c,'M-23 55 Q-12 70 16 65 L9 74 Q-10 78 -21 69Z',theme.dark,'');
   c.restore();
   c.save();c.translate(l.knee.x,l.knee.y);const dx=l.ankle.x-l.knee.x,dy=l.ankle.y-l.knee.y;c.rotate(-Math.atan2(dx,dy));c.scale(1,Math.hypot(dx,dy)/60);
   fill(c,'M-22 -8 L23 -8 Q19 19 18 46 L14 53 H-17 L-20 35Z',gradient(c,-22,0,23,42,[theme.dark,theme.light,theme.cloth]),'#281c27',2.6);
   fill(c,'M-18 4 L3 15 L-14 34Z',theme.light,'');
   fill(c,'M-21 15 Q0 23 20 14 L18 22 Q0 28 -20 24Z',theme.gold,'#58321e',2);
   c.restore();
   if(geometry.knee){c.save();c.translate(l.knee.x,l.knee.y+5);if(j)c.scale(-1,1);stamp(c,plate(),geometry.knee as Cut);c.restore();}
   // Keep the side flap at the hip. A coat covers the upper part; an isolated leg piece retains the panel.
   if(!top){at(c,l.hip,90);if(j)c.scale(-1,.92);c.translate(j?9:-10,0);stamp(c,plate(),geometry.side as Cut);c.restore();}
   at(c,l.ankle);if(j)c.scale(-1,1);stamp(c,plate(),geometry.boot as Cut);
   c.restore();
  }
  at(c,r.root);fill(c,'M-43 1 Q0 -24 43 0 L40 17 L-40 17Z',theme.cloth,'');
  if(!top)fill(c,'M-46 -7 Q0 4 44 -6 V9 Q0 14 -46 8Z',theme.gold);c.restore();
 };
}
export const windClericBack=back;
export function windBow(){}
export function windQuiver(){}
export function stormCape(){}
