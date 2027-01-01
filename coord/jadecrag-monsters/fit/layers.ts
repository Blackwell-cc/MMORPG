const tier = JCTIER;
const plate=()=>window.jcPlate;
const theme=tier===45?{cloth:'#123d40',dark:'#0b2229',light:'#285b5d',mid:'#e6cca9',cream:'#fff1d8',gold:'#d9a14a'}:{cloth:'#362447',dark:'#1b172d',light:'#634571',mid:'#634773',cream:'#ad90b5',gold:'#e4ae51'};
export function windHead(c:Ctx,p:Piece,behind=false){
 if(window.jcNoHat)return;
 c.save();
 const a=tier===45?[155,424,.78,.63]:[282,984,.62,.54];
 c.scale(a[2],a[3]);c.translate(-a[0],-a[1]);
 const full=tier===45?'M10 65H294V393H10Z':'M103 520H459V951H103Z';
 const front=tier===45?'M10 65H294V274 Q240 270 199 290 L169 304 L148 283 Q96 273 59 293 L10 273Z':'M103 520H459V770 Q416 765 366 791 L286 806 L246 792 Q171 771 103 777Z';
 c.clip(path(behind?full:front));c.drawImage(plate(),0,0);c.restore();
}
const coat:Cut=tier===45?[480,273,.53,'M432 66 Q478 48 527 70 L529 101 L576 119 L612 149 L560 185 L554 235 L573 310 L606 385 L550 434 L505 414 L478 427 L449 410 L407 432 L359 385 L395 304 L409 234 L401 185 L352 153 L380 121 L430 102Z']:[758,754,.48,'M705 509 L753 499 L805 510 L810 551 L865 559 L917 594 L931 630 L864 665 L846 741 L872 826 L937 924 L906 969 L831 981 L759 947 L695 987 L630 958 L574 930 L636 829 L668 740 L662 664 L593 629 L626 590 L675 550 L704 551Z'];
const shoulder:Cut=tier===45?[410,151,.69,'M350 152 L374 117 L428 98 L462 130 L449 163 L410 186 L379 180 L355 176Z']:[636,594,.58,'M595 592 L625 553 L681 522 L714 549 L706 588 L674 619 L622 645 L591 636Z'];
export const back=(c:Ctx,r:Rig)=>{
 at(c,r.chest);
 const g=c.createLinearGradient(-86,-40,56,80);g.addColorStop(0,theme.mid);g.addColorStop(.45,tier===45?'#faf0d6':'#63476c');g.addColorStop(1,theme.dark);
 fill(c,'M-48 -91 Q-63 -1 -91 57 L-102 80 Q-71 68 -31 86 L65 66 L43 -87Z',g);
 fill(c,'M-97 78 Q-64 66 -36 77 L-31 85 Q-66 77 -102 84Z',theme.gold,'#533019',2);
 c.restore();
};
export const padFront=(c:Ctx,r:Rig)=>{
 at(c,r.chest);c.translate(-48,-86);stamp(c,plate(),shoulder);c.restore();
};
function arm(c:Ctx,r:Rig,side:'left'|'right'){jadeSleeve(c,r[side])}
export function jadeSleeve(c:Ctx,b:Rig['left']){
 const {shoulder:s,elbow:e,hand:h}=b;
 c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(e.y-s.y,e.x-s.x));c.scale(Math.hypot(e.y-s.y,e.x-s.x)/57,1);
 const g=c.createLinearGradient(0,-20,0,20);g.addColorStop(0,theme.mid);g.addColorStop(.48,theme.cream);g.addColorStop(1,tier===45?'#b19175':'#362447');
 fill(c,'M-7 -14 Q3 -23 32 -19 L64 -18 Q72 -4 64 16 L24 21 L4 16 Q-14 12 -7 -14Z',g,'#39202a',2.6);
 fill(c,'M28 -19 Q23 -2 29 20 L20 18 Q12 3 19 -18Z',theme.gold,'#774125',2);
 c.restore();c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x));c.scale(Math.max(.9,Math.hypot(e.x-h.x,e.y-h.y)/62),1);
 fill(c,'M9 -24 Q33 -23 60 -17 C69 -15 75 -9 74 1 Q72 14 56 15 Q30 20 12 35 Q4 15 9 -24Z',g,'#39202a',2.6);
 fill(c,'M7 -24 L25 -23 Q24 5 29 24 L12 36 Q4 5 7 -24Z',theme.cloth,'#39202a',2);
 fill(c,'M25 -22 L31 -21 Q27 1 35 20 L28 25 Q21 3 25 -22Z',theme.gold,'#7b4416',1.7);
 fill(c,'M6 -24 L12 -24 Q9 6 17 32 L11 37 Q3 5 6 -24Z','#ffe1a0','#854828',1.8);
 c.restore();
}
export function windJacket(piece:Piece,baseOrTone:any,toneArg?:number){
 const tone=typeof baseOrTone==='number'?baseOrTone:toneArg??0;
 return {chest(c:Ctx,r:Rig){
  at(c,r.chest);fill(c,'M-46 -82 L-26 -106 L23 -109 L45 -84 L34 -21 L36 6 H-34 L-34 -24Z',theme.cloth);
  c.save();c.beginPath();c.rect(-130,-155,260,158);c.clip();stamp(c,plate(),coat);c.restore();
  c.save();c.beginPath();c.rect(-130,3,260,125);c.clip();c.scale(1,.82);stamp(c,plate(),coat);c.restore();
  fittedNeck(c,r,window.jcMark(insetNeck),tone,{fabric:theme.cloth,trim:'#ffce68'});
  c.restore();
 },arm};
}
const boot:Cut=tier===45?[851,385,.55,'M838 335 L877 335 L890 368 L904 424 L899 439 H797 L803 407 L817 381Z']:[1242,907,.48,'M1188 848 L1274 852 L1280 896 L1312 937 L1313 964 H1178 L1188 929Z'];
const trim:Cut=tier===45?[723,168,.43,'M693 98 L747 108 L744 208 L683 265 L665 248Z']:[1081,637,.43,'M1060 550 L1120 565 L1126 658 L1052 728 L1020 708Z'];
const knee:Cut=[1237,778,.44,'M1238 720 L1294 778 L1245 836 L1187 779Z'];
export function windLegs(piece:Piece,baseOrTop:any,topArg?:boolean){
 const top=typeof baseOrTop==='boolean'?baseOrTop:topArg;
 return(c:Ctx,r:Rig)=>{
  for(const j of [1,0]){
   const l=j?r.far:r.near;
   at(c,l.hip,90);const g=c.createLinearGradient(-24,0,24,0);g.addColorStop(0,theme.dark);g.addColorStop(.42,theme.light);g.addColorStop(1,theme.cloth);
   fill(c,'M-25 -6 Q-5 -14 23 -4 L27 46 L24 62 Q22 84 0 84 Q-24 80 -25 60Z',g);c.restore();
   c.save();c.translate(l.knee.x,l.knee.y);const dx=l.ankle.x-l.knee.x,dy=l.ankle.y-l.knee.y;c.rotate(-Math.atan2(dx,dy));c.scale(1,Math.hypot(dx,dy)/60);
   fill(c,'M-16 -5 L16 -5 L13 55 H-12Z',theme.dark,'#20131a',2);c.restore();
   at(c,l.ankle);if(j)c.scale(-1,1);c.scale(1.05,1.12);stamp(c,plate(),boot);c.restore();
   if(tier===50){c.save();c.translate(l.knee.x,l.knee.y+3);if(j)c.scale(-1,1);stamp(c,plate(),knee);c.restore();}
   if(!top){c.save();c.translate(l.hip.x,l.hip.y+20);if(j)c.scale(-1,1);stamp(c,plate(),trim);c.restore();}
  }
  at(c,r.root);fill(c,'M-42 1 Q0 -27 42 0 L39 17 L0 16 L-39 17Z',theme.cloth,'');
  if(!top)fill(c,'M-46 -7 Q0 4 44 -6 V9 Q0 14 -46 8Z',theme.gold);c.restore();
 };
}
export const windClericBack=back;
export function windBow(){}
export function windQuiver(){}
export function stormCape(){}
