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

const hats:Record<string, [number,number,number,number,string,string]>={
 "tp-stormseal-warrior-0":[143,227,.895,.846,"M32 5H250V250H32Z","M128 169 Q142 126 189 158 L204 170 Q215 142 230 147 L223 250 H143 L141 198Z"],
 "tp-stormseal-mage-0":[138,516,1.03,.904,"M5 264H274V498H5Z","M53 483 C149 489 202 363 258 402 L269 414 L276 505 H54Z"],
 "tp-stormseal-archer-0":[136,727,.96,.90,"M10 510H251V751H10Z","M115 674 C146 630 175 595 214 594 Q239 602 232 630 L246 691 Q203 768 140 730 Q107 705 115 674Z"],
 "tp-stormseal-assassin-0":[146,986,.36,.375,"M5 756H251V992H5Z",""],
 "tp-stormseal-cleric-0":[118,1246,.91,.757,"M8 1010H244V1244H8Z","M49 1207 Q109 1156 217 1166 L236 1233 H40Z"]
};
export function windHead(c:Ctx,p:Piece,back=false){
 const cut=hats[p.id];if(!cut)return;
 if(back&&p.id==="tp-stormseal-assassin-0")return;
 c.save();
 if(p.id==="tp-stormseal-assassin-0"){c.translate(-37,-70);c.rotate(-.24)}
 c.scale(cut[2],cut[3]);c.translate(-cut[0],-cut[1]);
 if(back&&p.id==="tp-stormseal-warrior-0"){
   // Lined cheek guard recedes behind the jaw, never across the face.
   fill(c,"M167 158 L232 146 L218 214 L203 229 Q182 224 166 211Z","#261e36","#231422",2.5);
 }
 c.clip(path(cut[4] + (back?"":cut[5])),"evenodd");
 c.drawImage(sheet("tp-gear"),0,0);
 c.restore();
}
const jackets:Record<string,{chest:Cut,pad:Cut,base:string}>={
 warrior:{base:"#26243a",chest:[426,148,.97,"M357 57 L393 43 L381 13 H468 L461 49 L480 70 L464 122 L475 153 L512 237 L467 221 L437 250 L389 225 L337 249 L378 156 L381 119 L364 101Z"],
 pad:[343,82,.92,"M279 84 L342 14 L411 9 L393 37 L400 65 L383 91 L354 125 L335 120 L279 145 L311 91Z"]},
 mage:{base:"#232352",chest:[416,380,1.04,"M354 329 L366 308 L340 268 H461 L449 307 L480 319 L451 362 L458 392 L505 479 L445 506 L417 428 L391 505 L305 482 L374 383 L376 350Z"],
 pad:[357,326,1.03,"M313 345 L329 302 L360 303 L396 324 L359 338 L324 339Z"]},
 archer:{base:"#153a34",chest:[429,646,1.1,"M358 560 L387 553 L366 514 L473 512 L448 558 L491 575 L465 606 L466 646 L502 718 L467 750 L430 718 L329 752 L381 642 L372 617Z"],
 pad:[351,577,.9,"M280 605 L303 549 L347 549 L324 531 Q370 530 397 568 L354 596 L329 622 L330 598 L294 612Z"]},
 assassin:{base:"#1e1d2a",chest:[430,886,1.02,"M342 821 L318 768 L474 766 L497 838 L458 838 L452 887 L461 906 L508 994 L472 968 L445 998 L378 966 L330 990 L330 971 L285 982 L376 878 L374 838Z"],
 pad:[336,828,.81,"M262 874 L319 814 L286 803 L360 791 L382 832 L345 862 L335 849Z"]},
 cleric:{base:"#0a5059",chest:[404,1099,1.01,"M294 1070 L339 1030 L371 1000 L450 1000 L487 1071 L445 1064 L441 1100 L496 1209 L445 1247 L404 1141 L370 1240 L311 1220 L364 1092 L370 1065Z"],pad:[0,0,1,""]}
};
type Role=keyof typeof jackets;
// Fold continues from the near shoulder under the lip of the collar to
// the gold lightning clasp. Match the seam to the chest, not the head.
function scarfFold(c:Ctx){
 const g=c.createLinearGradient(-21,-105,-26,-71);
 g.addColorStop(0,"#760d28");g.addColorStop(.38,"#ed3345");
 g.addColorStop(.68,"#b81a32");g.addColorStop(1,"#530c24");
 fill(c,"M14 -94 Q44 -117 77 -96 Q60 -98 44 -80 L22 -81Z","#a4132d","#350e1d",2.4);
 fill(c,"M27 -96 Q45 -108 69 -98 Q50 -98 32 -86Z","#fa4652","");
 fill(c,"M37 -100 Q51 -106 68 -98 L58 -99Z","#ffab89","");
 fill(c,"M-79 -94 Q-53 -110 -22 -100 Q-1 -92 13 -88 L31 -99 L15 -76 L-7 -66 Q-32 -71 -56 -87Z",g,"#280e1b",2.6);
 fill(c,"M-74 -95 Q-45 -106 -14 -94 L6 -87 Q-18 -86 -37 -92 Q-57 -99 -74 -95Z","#fa4955","");
 fill(c,"M-70 -96 Q-45 -104 -22 -97 Q-49 -100 -58 -96Z","#ffb5a3","");
 fill(c,"M-53 -89 Q-31 -79 -4 -83 L-15 -77 Q-41 -80 -53 -89Z","#ff5661","");
 fill(c,"M-35 -78 Q-20 -75 -4 -76 L-12 -70Z","#7c0f25","");
}
export function windClericBack(c:Ctx,r:Rig){
  at(c,r.chest);
  fill(c,"M-46 -81 Q-58 -5 -96 46 Q-111 68 -101 78 Q-88 60 -64 74 Q-18 95 31 81 L79 62 Q55 27 42 -80Z","#99694e");
  fill(c,"M-44 -86 Q-55 -8 -99 46 Q-111 63 -101 78 C-104 44 -48 82 -25 53 L-14 -68Z","#ffedcd");
  fill(c,"M-43 -61 Q-59 21 -91 43 L-62 30 L-58 49 L-30 25Z","#dbad89","");
  fill(c,"M-101 77 Q-106 48 -66 52 L-54 54 L-54 63 Q-94 55 -101 77Z","#efb24f","#633516",2);
  fill(c,"M-95 56 Q-79 48 -63 54 Q-78 50 -95 60Z","#fffbca","");
  c.restore();
}

function sleeve(c:Ctx,r:Rig,side:"left"|"right",role:Role,p:Piece,base:Base){
  if(role==="cleric")return; // The Cleric rig supplies its own sleeves.
  const b=r[side],near=side==="right",covered="cover" in b && b.cover;
  const short=role==="assassin"||role==="archer";
  if(short)base.arm(c,b,near?0:1,false,false);
  c.save();c.lineCap="round";c.lineJoin="round";
  const {shoulder:s,elbow:e,hand:h}=b;
  const colors=role==="warrior"?["#301e1a","#736897","#242137"]:["#171c47","#5356bd","#1c204d"];
  if(!short){
    const line=new Path2D();
    line.moveTo(s.x,s.y);line.lineTo(e.x,e.y);
    if(!covered)line.lineTo(h.x,h.y);
    const gradient=c.createLinearGradient(e.x-17,e.y-8,e.x+14,e.y+8);
    colors.forEach((t,i)=>gradient.addColorStop(i/2,t));
    c.strokeStyle="#291716";c.lineWidth=38;c.stroke(line);
    c.strokeStyle=gradient;c.lineWidth=32;c.stroke(line);
  }
  if(short || role==="warrior"){
    c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(e.y-s.y,e.x-s.x));
    fill(c,"M0 -15 L37 -17 Q42 0 36 17 L2 15Z",role==="warrior"?"#373152":"#22232b");
    fill(c,"M32 -17 L38 -18 Q44 0 38 18 L32 17 Q37 0 32 -17Z","#db9736","#462419",2);
    fill(c,"M34 -14 L37 -14 L39 -1 L36 0Z","#fff1b6","");c.restore();
  }
  if(!covered){
    c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x));
    if(role==="mage"){
      if(!near)c.scale(1,-1);

      fill(c,"M6 -21 Q18 -29 56 -18 L59 17 Q37 27 7 23Z","#1f2370");
      for(const x of [35,14]){
        c.save();c.translate(x,0);
        fill(c,"M-5 -20 C-10 -36 16 -29 20 -16 Q25 -4 18 18 C15 32 -8 34 -6 21 Q1 -1 -5 -20Z","#a299c4","#211d32",2);
        fill(c,"M-4 -21 Q0 -31 13 -21 Q22 -8 12 12 Q9 19 -2 19 Q3 3 -4 -21Z","#fff9f3","");
        c.restore()
      }
      fill(c,"M5 -19 Q13 0 6 22 L13 24 Q22 0 12 -20Z","#ffa918","#4e2f1b",2);
    }else{
      const dark=role==="archer"?"#603c2f":"#31314b";
      fill(c,"M6 -17 Q27 -21 47 -17 L46 17 Q26 14 7 19Z",dark);
      fill(c,"M10 -15 L41 -14 L36 -7 L15 -5Z",role==="warrior"?"#9c95be":"#765447","");
      for(const x of [8,39]){
        c.save();c.translate(x,0);fill(c,"M0 -18 L7 -20 Q3 0 8 19 L0 18 Q-5 0 0 -18Z","#efb64f","#412419",2);
        fill(c,"M1 -16 L5 -17 L3 -4 L0 -3Z","#ffe8a5","");c.restore();
      }
    }
    c.restore();
  }
  c.restore();
  at(c,b.shoulder);c.rotate((r.chest.a-b.shoulder.a)*Math.PI/180);
  if(!near)c.scale(-.87,.94);
  if(near || role!=="warrior")stamp(c,sheet("tp-gear"),jackets[role]!.pad);else stamp(c,sheet("tp-gear"),[480,72,.85,"M450 51 L467 52 L510 66 L493 94 L460 86Z"]);
  c.restore();
}

export function windJacket(piece:Piece,base:Base,tone:number){
 const role=piece.id.split("-")[2]! as Role,cut=jackets[role]!;
 return {
   chest(c:Ctx,r:Rig){
    at(c,r.chest);
    if(role==="assassin"){
      fill(c,"M-70 -94 Q-37 -121 -13 -115 L27 -113 Q44 -110 68 -87 L39 -59 L-49 -61Z","#651129");
      fill(c,"M-58 -80 L-32 -93 L-22 -35 L-46 -7 L-51 -43 L-62 -61Z","#262139");
    }
    fill(c,"M-45 -84 L-24 -110 L20 -112 L48 -84 L38 -27 L39 4 L-43 11 L-38 -27Z",cut.base);
    if(role==="archer")fill(c,"M-38 -5 L40 -5 L41 7 L-38 7Z","#62331c","#29151a",2);
    c.scale(1,role==="mage"?1.05:role==="cleric"?1.13:1);
    if(role==="warrior"||role==="archer"||role==="assassin"){
      c.save();c.beginPath();c.rect(-116,-180,232,190);c.clip();stamp(c,sheet("tp-gear"),cut.chest);c.restore();
      c.beginPath();c.rect(-116,10,232,155);c.clip();c.scale(1,role==="assassin"?.78:.81);
    }
    if(role==="mage"||role==="cleric"){
      c.save();c.beginPath();c.rect(-116,-180,232,180);c.clip();c.scale(1,1.08);stamp(c,sheet("tp-gear"),cut.chest);c.restore();
      c.beginPath();c.rect(-116,0,232,165);c.clip();c.scale(1,role==="mage"?.62:.60);
    }
    stamp(c,sheet("tp-gear"),cut.chest);
    c.restore();
    at(c,r.chest);
    if(role==="assassin")scarfFold(c);
    fittedNeck(c,r,insetNeck,tone,{fabric:cut.base,trim:role==="assassin"?"#fd7257":"#ffcf66"});
    c.restore();
   },
   arm(c:Ctx,r:Rig,side:"left"|"right"){sleeve(c,r,side,role,piece,base);}
 };
}
export function stormCape(c:Ctx){
 c.save();
 const cloth=c.createLinearGradient(-156,8,-63,52);
 cloth.addColorStop(0,"#284321");cloth.addColorStop(.45,"#92a638");cloth.addColorStop(1,"#102620");
 fill(c,"M-38 -82 Q-63 -42 -124 0 Q-166 35 -163 69 L-146 55 Q-148 90 -120 110 L-115 59 Q-111 86 -81 92 Q-93 41 -38 4 L-23 -66Z",cloth,"#1c0f28",3);
 fill(c,"M-49 -56 C-88 3 -143 5 -161 61 Q-138 29 -108 28 L-139 70 Q-135 89 -124 99 Q-126 58 -93 26Z","#b3c438","");
 fill(c,"M-146 53 Q-118 15 -83 10 Q-137 56 -121 102 L-115 59 Q-98 29 -75 20 Q-100 43 -86 85 L-36 4 L-46 -64Z","#30522e","");
 fill(c,"M-146 38 L-120 9 L-99 -1 L-107 8 Z M-125 61 L-101 32 L-110 47Z","#fff193","");
 c.restore();
}
export function windQuiver(c:Ctx){
 c.save();c.translate(-86,-106);c.rotate(-.76);
 c.drawImage(sheet("tp-stormseal-archer-4"),-100,-79,200,200);
 c.restore();
}


const knee:Record<string,Cut>={
 warrior:[604,152,.87,"M551 149 L605 114 L642 150 L603 193Z"],
 archer:[604,664,.72,"M569 661 L606 631 L641 662 L603 690Z"],
 assassin:[591,880,.95,"M548 866 L589 850 L628 885 L603 921 L568 908Z"],
 mage:[590,453,.52,"M599 317 L631 316 L612 475 L524 459Z"],
 cleric:[591,1156,.55,"M586 1046 L628 1046 L594 1194 L529 1165Z"]
};
function boot(c:Ctx,role:string){
 const dark=role==="archer"?"#573427":role==="mage"?"#23245c":role==="cleric"?"#432834":"#292445";
 const light=role==="archer"?"#bf7d43":role==="mage"?"#6161ac":role==="cleric"?"#a3634d":"#7d7ba6";
 const leather=c.createLinearGradient(-37,-9,22,9);
 for(const [i,col] of [dark,light,dark].entries())leather.addColorStop(i*.5,col);
 fill(c,"M-24 -25 Q-23 -12 -33 -6 Q-42 0 -39 14 Q-8 21 25 14 L21 -23Z",leather,"#1c121d",3);
 fill(c,"M-39 8 Q-12 13 25 8 L25 15 Q-1 22 -40 14Z",dark,"#1c121d",2.4);
 fill(c,"M-35 3 Q-27 -8 -11 -5 L-21 -2 L-14 0Z","#ffeddb90","");
 fill(c,"M-25 -22 Q-3 -15 23 -23 L22 -16 Q-3 -7 -26 -16Z","#df9329","#321626",2);
 fill(c,"M-24 -21 L5 -17 L-22 -18Z","#fffacc","");
}
export function windLegs(piece:Piece,base:Base,top:boolean){
 const role=piece.id.split("-")[2]!;
 const cloth=role==="cleric"?"#d8b897":role==="archer"?"#613825":role==="mage"?"#262756":"#302841";
 return (c:Ctx,r:Rig)=>{
  for(const j of [1,0] as const){
    const l=j?r.far:r.near;
    c.save();c.translate(l.knee.x,l.knee.y);
    const dx=l.ankle.x-l.knee.x,dy=l.ankle.y-l.knee.y;
    c.rotate(-Math.atan2(dx,dy));c.scale(1,Math.hypot(dx,dy)/60);
    fill(c,"M-22 -8 L23 -8 L20 65 H-21Z",cloth,"#1b101b",3);
    fill(c,"M-19 5 L7 15 L-10 50Z",role==="cleric"?"#ffeccc":"#9480a366","");
    fill(c,"M-21 23 L0 33 L21 21 L21 27 L0 40 L-21 30Z","#e9ad41","#301c19",2);
    c.restore();at(c,l.ankle);if(j)c.scale(-1,1);c.scale(1.10,1.14);boot(c,role);c.restore();
    at(c,l.hip,90);
    fill(c,"M-23 0 Q-3 -15 24 -2 L27 47 L23 65 Q18 83 0 83 Q-25 81 -26 58Z",cloth);
    fill(c,"M-23 14 L17 29 L-14 28 L-2 39 L-19 62 L-17 36Z",role==="cleric"?"#fff6db":"#9187b34d","");
    if(role==="assassin")fill(c,"M-21 18 L24 3 L24 14 L-23 30Z","#ba172b","#1b1116",2);
    c.restore();
    c.save();c.translate(l.knee.x+(role==="archer"?(j?-12:1):0),l.knee.y+(role==="archer"?18:4)); if(j)c.scale(-1,1); c.rotate(.10);stamp(c,sheet("tp-gear"),knee[role]!);c.restore();
  }
  at(c,r.root);fill(c,"M-44 1 Q0 -27 43 0 L42 17 L0 16 L-43 17Z",cloth,"");
  if(!top)fill(c,"M-46 -7 Q0 4 44 -6 V9 Q0 14 -46 8Z","#98642c");
  c.restore()
 }
}
export function windBow(){
 const bow=document.createElement("canvas");bow.width=480;bow.height=984;
 const c=bow.getContext("2d")!;c.scale(3,3);c.imageSmoothingQuality="high";
 c.translate(60,164);c.lineJoin="round";
 fill(c,"M-9 -42 Q-5 0 -9 42 L10 42 Q6 0 10 -42Z","#262039","#100c20",3);
 for(let y=-22;y<=24;y+=9)fill(c,"M-6 "+y+"l13 -4v4l-13 4Z","#65516b","");
 const gold=c.createLinearGradient(-28,0,13,0);
 ["#b4560a","#ffba12","#fffaa2","#ed820c"].forEach((t,i)=>gold.addColorStop(i/3,t));
 for(const s of [-1,1]){
  c.save();c.scale(.94,s);
  fill(c,"M-11 33 Q13 55 3 80 Q-5 98 -40 110 L-38 120 Q17 107 24 74 Q31 50 9 32Z","#325443");
  fill(c,"M-6 33 Q32 55 3 95 L25 70 L26 53 L9 34Z",gold);
  fill(c,"M-10 34 Q-24 56 -13 75 L-2 65 L5 77 L14 56 L9 34Z","#177878");
  fill(c,"M-12 31 Q-2 56 -3 73 Q-35 65 -12 31Z",gold);
  fill(c,"M4 59 Q3 40 32 33 Q28 60 4 66Z",gold);
  fill(c,"M3 84 Q10 61 35 57 Q26 80 3 84Z",gold);
  fill(c,"M-31 115 Q-24 91 0 84 L-9 76 Q-26 78 -37 92 Q-31 69 -7 63 Q36 86 -6 112 Q-23 125 -46 120Z","#deede1","#18251d",3);
  fill(c,"M-42 119 Q9 102 -7 68 Q34 96 -42 119Z","#62945f","");
  c.save();c.translate(15,59);c.scale(.56,.59);c.rotate(.41);
  stamp(c,sheet("tp-gear"),[961,574,1,"M917 619 L935 573 L966 543 L952 567 L1002 535 L986 565 L1004 564 L968 613 L946 619Z"]);
  c.restore();
  fill(c,"M-12 23 H11 L13 34 L-13 34Z",gold);
  fill(c,"M-9 25 H9 V28 H-9Z M-6 41 L-11 53 L-6 50Z M17 53 L27 42 L23 49Z M7 76 L26 64 L14 75Z","#ffef8e","");
  fill(c,"M-4 73 Q20 93 -21 111 L0 93Z","#c8fca2","");
  fill(c,"M-31 118 Q4 103 -3 84 L-8 105Z","#f5ffda","");
  c.restore();
 }
 return {bow,nockX:-39,stormLength:1.12};
}
