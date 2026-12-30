// Worn atlas uses the approved 2041x770 illustration at native coordinates.
// Each outline follows just one item. No face, weapons or adjacent garment
// pixels are baked into the costume. All transforms start in the rig's space.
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
function fill(c:Ctx,d:string,color:string,stroke="#331b18",width=2.8){
  const p=path(d);c.fillStyle=color;c.fill(p);
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
}

const mageFront:Cut=[696,292,.86,
  "M520 174 Q518 145 532 140 Q549 134 563 116 Q600 66 640 79 Q670 83 701 100 L720 96 L711 105 Q737 96 750 102 L721 121 Q743 128 760 146 Q831 133 862 150 Q874 157 873 174 Q869 145 822 150 Q783 152 703 195 Q602 249 555 252 L549 245 Q554 237 566 235 Q612 212 606 194 L603 156 L599 138 Q584 160 533 154 Z"];
const hoodFront:Cut=[1058,300,.94,
  "M910 223 Q917 200 949 177 C991 119 1062 109 1138 174 Q1159 192 1155 226 L1161 272 Q1163 290 1136 300 L1100 319 L1084 336 Q1078 317 1037 310 Q951 308 955 257 L959 236Z M999 268 Q1004 244 1042 215 Q1080 183 1102 194 L1124 211 L1130 197 Q1150 201 1146 235 L1152 273 Q1155 285 1129 295 L1092 315 L1082 324 Q1061 304 1024 294 Q998 285 999 268Z"];
const heads:Record<string,Cut>={
  "wr-oat-hat":mageFront,
  "wr-kite-hood":hoodFront,
  "wr-wind-mask":[1453,298,.94,"M1407 291 Q1446 283 1494 270 L1515 279 Q1514 294 1491 312 Q1444 310 1399 291Z"],
  "wr-choral-cap":[1814,283,.90,"M1712 144 Q1713 113 1770 84 Q1818 64 1844 111 L1849 126 Q1793 126 1743 174 L1729 163Z"]
};
export function windHead(c:Ctx,p:Piece,back=false){
  const cut=heads[p.id];
  if(!cut)return;
  c.save();
  if(p.id==="wr-kite-hood"){
    c.translate(-3,-3);
    if(back)fill(c,"M-91 -63 Q-83 -154 6 -146 Q86 -135 88 -29 L90 -15 L28 28 Q-79 11 -91 -63Z","#11191a");
    else {
      c.scale(cut[2],cut[2]);c.translate(-cut[0],-cut[1]);
      c.clip(path(cut[3]),"evenodd");c.drawImage(p.image,900,120,270,230,900,120,270,230);
    }
  }else if(p.id==="wr-oat-hat"){
    c.translate(-3,3);
    if(back){
      fill(c,"M-126 -33 C-137 1 -87 11 -27 4 C89 0 158 -77 152 -111 Q149 -140 81 -119 Q18 -97 -126 -33Z","#172e33","#251319",4);
      stamp(c,p.image,[696,292,.86,"M777 157 Q909 119 859 193 Q841 224 793 254 Q817 237 803 210 Q818 170 777 157Z"]);
    }else {
      fill(c,"M-96 -98 L-82 -134 L-45 -128 L-25 -87 Q-84 -45 -136 -37 Q-119 -65 -96 -98Z","#153a47","#241821",3);
      fill(c,"M-135 -39 Q-106 -48 -76 -65 L-68 -49 L-133 -34Z","#f5b04b","#301924",2);
      stamp(c,p.image,cut);
    }
  }else if(!back){
    if(p.id==="wr-choral-cap")c.translate(10,1);
    if(p.id==="wr-wind-mask")c.scale(1.08,1.1);
    stamp(c,p.image,cut);
  }
  c.restore();
}

// The cloak, front placket, sleeves and shoulder plates have separate pivots.
// All five belts meet the same pelvis; the boots remain on the ankle sockets.
const jackets={
  warrior:{base:"#16444a",chest:[269,413,.88,"M210 366 L241 342 L243 304 Q276 320 312 303 L325 296 L333 331 L310 389 L305 434 L321 491 L306 506 L271 487 L261 508 L215 505 L197 496 L211 432 L212 407 L234 401 L228 380Z"],
    pad:[190,324,.82,"M129 324 L155 304 L172 304 L159 283 L188 287 Q216 276 243 313 C269 360 239 348 216 351 Q175 388 129 357 L148 338Z"]},
  mage:{base:"#153b4e",chest:[697,404,.86,"M655 362 L669 334 L645 292 L681 294 L715 308 L726 323 L706 330 L717 458 L734 510 L692 509 L657 478 L626 478 L662 421 L657 395 L666 388Z"],
    pad:[657,338,.85,"M607 358 Q618 322 651 311 L681 317 Q688 340 697 343 Q688 363 665 352 L609 363Z"]},
  archer:{base:"#235040",chest:[1079,419,.88,"M1017 367 L1044 318 L1081 331 L1120 325 L1140 349 L1122 380 L1121 428 L1143 500 L1122 509 L1097 486 L1051 488 L1046 512 L983 504 L1012 459 L1013 410 L1032 409 L1038 396 L1026 384Z"],
    pad:[1006,353,.83,"M937 381 Q974 322 990 314 Q1035 304 1062 349 L1048 368 L1038 361 L1021 383 L1003 374 L982 388 L964 375Z"]},
  assassin:{base:"#20272d",chest:[1467,414,.9,"M1429 361 L1436 339 L1467 339 L1506 336 L1524 367 L1510 384 L1515 405 L1515 424 L1541 468 L1503 453 L1485 433 L1470 425 L1456 454 L1399 477 L1424 427 L1424 388Z"],
    pad:[1397,349,.9,"M1344 365 Q1389 301 1411 322 Q1432 330 1441 358 L1426 364 L1406 357 L1353 380 L1366 359Z"]},
  cleric:{base:"#edd5aa",chest:[1832,402,.84,"M1790 382 L1874 382 L1874 390 L1873 442 L1893 507 L1850 494 L1843 520 L1810 516 L1803 549 L1745 528 L1784 421Z"],
    pad:undefined}
} satisfies Record<string,{base:string;chest:Cut;pad:Cut|undefined}>;
type Role=keyof typeof jackets;

// The collar, clasp and both shoulders are one continuous piece. Match
// the widths of the two stoles and join them just above the belt.
function clericMantle(c:Ctx,r:Rig,p:Piece){
  at(c,r.chest);
  // Leave the original lower coat at its original scale; the artwork
  // changes vertical scale at y=384, above the buckle and below the folds.
  c.translate(0,(384-402)*.84*.77);
  c.scale(.92*.84,1.02);
  const cloth:Cut=[1832,384,1,
    "M1724 351 Q1732 342 1741 340 Q1746 325 1761 321 Q1767 305 1796 309 L1793 294 Q1837 306 1855 303 L1873 300 L1871 311 Q1893 308 1900 323 Q1918 328 1927 348 L1903 356 L1874 353 L1873 384 L1790 384 L1796 363 C1763 362 1750 352 1724 354Z"];
  // Fan out the near shoulder over the staff arm, keeping the gold clasp
  // and the strip that runs into the belt on the same centre line.
  c.save();
  c.beginPath();c.rect(-42,-100,150,106);c.clip();
  stamp(c,p.image,cloth);
  c.restore();
  c.translate(-41.5,0);c.scale(1.18,1);c.translate(41.5,0);
  c.beginPath();c.rect(-120,-100,78.5,106);c.clip();
  stamp(c,p.image,cloth);
  c.restore();
}

function sleeve(c:Ctx,r:Rig,side:"left"|"right",role:Role,p:Piece,base:Base){
  const b=r[side],near=side==="right",covered="cover" in b && b.cover;
  const robe=role==="mage"||role==="cleric";
  const short=role==="assassin"||role==="archer";
  if(short)base.arm(c,b,near?0:1,false,false);
  c.save();c.lineCap="round";c.lineJoin="round";
  const {shoulder:s,elbow:e,hand:h}=b;
  const colors=role==="warrior"?["#301e1a","#855039","#422722"]:role==="cleric"?["#162b39","#395667","#1a2637"]:["#132238","#287487","#153452"];
  if(!short){
    const line=new Path2D();
    // Keep the round cap of the upper sleeve inside the mantle, even when
    // the staff is raised. The elbow and the hand retain their own sockets.
    if(role==="cleric"){
      const angle=r.chest.a*Math.PI/180;
      const inset=near?6:-9;
      line.moveTo(s.x+inset*Math.cos(angle)-24*Math.sin(angle),s.y+inset*Math.sin(angle)+24*Math.cos(angle));
    }else line.moveTo(s.x,s.y);
    line.lineTo(e.x,e.y);
    if(!covered)line.lineTo(h.x,h.y);
    const gradient=c.createLinearGradient(e.x-17,e.y-8,e.x+14,e.y+8);
    colors.forEach((t,i)=>gradient.addColorStop(i/2,t));
    c.strokeStyle="#291716";c.lineWidth=38;c.stroke(line);
    c.strokeStyle=gradient;c.lineWidth=32;c.stroke(line);
  }
  if(short || role==="warrior"){
    c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(e.y-s.y,e.x-s.x));
    fill(c,"M0 -15 L37 -17 Q42 0 36 17 L2 15Z",role==="warrior"?"#492626":"#22232b");
    fill(c,"M32 -17 L38 -18 Q44 0 38 18 L32 17 Q37 0 32 -17Z","#db9736","#462419",2);
    fill(c,"M34 -14 L37 -14 L39 -1 L36 0Z","#fff1b6","");c.restore();
  }
  if(!covered){
    c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x));
    if(robe){
      const long=role==="mage";
      if(!near)c.scale(1,-1);
      fill(c,long?"M6 -23 Q36 -22 60 -17 L53 16 Q34 31 16 47 Q3 25 6 -23Z":"M9 -21 Q20 -19 28 -18 Q37 4 28 18 L11 25Z",long?"#1b4655":"#f8e1b5");
      if(long){
        fill(c,"M8 -20 Q17 -20 33 -16 Q50 -6 37 3 Q32 7 29 1 Q36 1 33 -5 Q29 -10 24 -4 Q17 10 36 12 Q26 19 14 36Z","#ffe4a5","#8e572e",2);
        fill(c,"M6 -22 Q13 9 16 46 Q22 19 18 -21Z","#f9dfb2","#834220",2);
      }else{
        fill(c,"M26 -18 Q39 3 28 18 L35 17 Q43 -1 33 -19Z","#e6a43f","#45261e",2);
        fill(c,"M10 -17 Q17 -12 25 -15 L28 -6 L12 -5Z","#fffbef","");
      }
      fill(c,"M3 -19 L8 -21 L12 19 L5 21Z","#ecaf4a","#70391b",1.7);
    }else{
      const dark=role==="warrior"?"#174856":"#4a342e";
      fill(c,"M6 -17 Q27 -21 47 -17 L46 17 Q26 14 7 19Z",dark);
      fill(c,"M10 -15 L41 -14 L36 -7 L15 -5Z",role==="warrior"?"#37747c":"#765447","");
      for(const x of [8,39]){
        c.save();c.translate(x,0);fill(c,"M0 -18 L7 -20 Q3 0 8 19 L0 18 Q-5 0 0 -18Z",short?"#916437":"#efb64f","#412419",2);
        fill(c,"M1 -16 L5 -17 L3 -4 L0 -3Z","#ffe8a5","");c.restore();
      }
    }
    c.restore();
  }
  c.restore();
  if(role==="cleric"){
    if(near)clericMantle(c,r,p);
    return;
  }
  at(c,b.shoulder);c.rotate((r.chest.a-b.shoulder.a)*Math.PI/180);
  if(!near)c.scale(-.87,.94);
  stamp(c,p.image,jackets[role].pad);
  c.restore();
}
function tails(c:Ctx,p:Piece,role:Role){
  if(role==="mage"){
    fill(c,"M-45 -12 L44 -12 L94 89 L56 99 L10 54 L-7 56 L-50 98 L-98 90Z","#102f41");
    for(const side of [1,-1]){
      c.save();c.translate(side*8,-3);c.scale(side*.9,.82);
      stamp(c,p.image,[718,407,.76,"M734 445 Q772 458 794 451 Q801 502 846 552 Q872 586 824 604 L807 581 L758 599Z"]);
      c.restore();
    }
  }
  if(role==="assassin"){
    fill(c,"M-45 -90 Q-104 -63 -93 -14 Q-129 -53 -160 -25 Q-149 -53 -120 -63 Q-144 -54 -158 -62 Q-137 -67 -119 -91 Q-85 -111 -45 -90Z","#932217");
    fill(c,"M-55 -91 Q-94 -109 -119 -82 L-136 -65 Q-105 -95 -55 -91 M-75 -82 Q-138 -65 -153 -34 Q-98 -70 -75 -82","#e9532d","");
    stamp(c,p.image,[1465,421,.9,"M1395 302 Q1394 294 1416 297 L1474 312 L1509 306 Q1516 318 1481 343 Q1429 337 1394 315Z"]);
  }
  if(role==="cleric"){
    c.save();c.scale(.84,.71);
    fill(c,"M-55 -48 L48 -46 Q50 49 108 105 Q81 138 8 132 L-28 134 Q-62 133 -99 110 Q-57 44 -55 -48Z","#f6dfb9");
    fill(c,"M-97 109 Q-56 67 -40 -28 L-40 114 L-55 127Z","#b08769","");
    fill(c,"M44 -18 Q60 72 103 104 L83 114Z","#d4a576","");c.restore();
  }
}
export function windJacket(piece:Piece,base:Base){
  const role=piece.id.slice("wr-jacket-".length) as Role;
  const cut=jackets[role];
  return {
    chest(c:Ctx,r:Rig){
      at(c,r.chest);
      if(role!=="assassin")tails(c,piece,role);
      if(role==="cleric"){
        fill(c,"M-28 -45 L30 -45 L33 8 H-31Z",cut.base);
        fill(c,"M-23 -127 L-25 -97 M25 -126 L26 -95","transparent","#42251c",2.4);
      }
      else fill(c,"M-47 -86 Q-42 -108 -19 -104 L4 -93 L26 -107 L52 -81 L42 -29 L49 9 L20 19 L-47 13 L-42 -32Z",cut.base);
      if(role==="cleric"){
        c.save();c.scale(.92,.77);c.translate(19,0);c.scale(-1,1);
        // Continue the far stole under the book shoulder when the arm swings out.
        c.save();c.translate(0,6);c.scale(1,1.65);
        stamp(c,piece.image,[1832,409,.84,"M1795 364 L1820 364 L1813 411 L1785 411Z"]);
        c.restore();
        stamp(c,piece.image,[1832,402,.84,"M1785 409 L1813 409 L1811 553 L1745 534 L1786 420Z"]);
        c.restore();
      }
      c.save();
      if(role==="cleric")c.scale(.92,.77);
      stamp(c,piece.image,cut.chest);
      c.restore();
      if(role==="mage"){
        fill(c,"M-65 -87 L-51 -112 L-27 -108 L-12 -78 L-30 -75Z","#102737","#ecbb5e",3);
        fill(c,"M-14 -80 L15 -92 L20 -2 L-6 -2Z","#204e59","#b27b38",3);
        fill(c,"M-4 -78 L2 -79 L10 -1 H3Z","#ffe3a5","");
        fill(c,"M-44 -9 Q-1 -6 43 -9 L44 8 Q2 12 -45 8Z","#492517");
        fill(c,"M-42 -7 L37 -7 L30 -3 L-43 -4Z","#b67742","");
        fill(c,"M-4 -10 H21 V10 H-4Z","#bb7b25");fill(c,"M0 -6 H17 V5 H0Z","#552820","#ffca5a",2);
      }
      if(role==="archer"){
        fill(c,"M-38 -92 L14 -78 L44 -93 L34 -76 L12 -64Z","#1d462d","#8e5d27",2);
        fill(c,"M-1 -78 L13 -97 L27 -78 L13 -60Z","#ffbf48");
        fill(c,"M5 -78 L13 -90 L20 -78 L13 -67Z","#048887","#fff3aa",2);
      }
      if(role==="warrior")stamp(c,piece.image,[269,413,.88,"M254 304 L302 321 L334 305 L330 339 L301 352 L272 342Z"]);

      if(role==="assassin")tails(c,piece,role);
      c.restore();
    },
    arm(c:Ctx,r:Rig,side:"left"|"right"){sleeve(c,r,side,role,piece,base);}
  };
}

export function windLegs(piece:Piece,base:Base,top:boolean){
  const role=piece.id.slice("wr-trousers-".length);
  const steel=role==="warrior", dark=role==="assassin"||role==="cleric";
  return (c:Ctx,r:Rig)=>{
    for(const j of [1,0] as const){
      const l=j?r.far:r.near;
      base.lower(c,l,j,false);
      at(c,l.hip,90);
      fill(c,"M-23 0 Q-3 -15 24 -2 L27 47 L23 65 Q18 83 0 83 Q-25 81 -26 58Z",dark?"#27252a":"#352826");
      fill(c,"M-23 14 L17 29 L-14 28 L-2 39 L-19 62 L-17 36Z",dark?"#413e42":"#523f32","");
      if(role==="assassin")fill(c,"M-21 18 L24 3 L24 14 L-23 30Z","#764328","#1b1116",2);
      c.restore();
      at(c,l.knee,90);
      if(steel){
        stamp(c,piece.image,[211,553,.76,"M184 548 L251 544 L243 607 L201 617 L162 619 L171 580Z"]);
      }
      if(steel || role==="archer" || role==="assassin"){
        if(j)c.scale(-1,1);
        stamp(c,piece.image,[230,550,steel ? .8 : .66,"M187 535 L215 522 L228 513 L257 540 L266 553 L249 569 L232 577 L211 591 L208 569 L181 560Z"]);
      }
      c.restore();
    }
    at(c,r.root);fill(c,"M-44 1 Q0 -27 43 0 L42 17 L0 16 L-43 17Z","#302325","");
    if(!top)stamp(c,piece.image,[1078,419,.76,"M1019 414 L1116 409 L1115 426 L1022 433Z"]);
    c.restore();
  };
}
// Fit the two horns to the nocks used by makeBow's bending mesh. The
// string is drawn by the action rig and never printed down the middle.
export function windBow(){
  const sprite=document.createElement("canvas");
  sprite.width=480;sprite.height=984;
  const c=sprite.getContext("2d")!;
  c.scale(3,3);c.translate(60,164);c.lineJoin="round";
  fill(c,"M-7 -44 H8 L9 43 H-8Z","#764128");
  for(const side of [-1,1]){
    c.save();c.scale(1,side);
    c.transform(1,0,.14,1,-5,0);
    const ivory=c.createLinearGradient(-35,93,16,69);
    ["#f5c485","#fef2ce","#fff7dc","#d78c49"].forEach((color,i)=>ivory.addColorStop(i/3,color));
    const horn="M-12 36 Q5 58 -11 75 C-21 88 -46 101 -38 119 C-31 135 -8 122 -19 112 Q-23 120 -27 116 C-32 106 3 101 18 70 Q25 55 13 36Z";
    const p=path(horn);
    c.fillStyle=ivory;c.fill(p);c.strokeStyle="#371e17";c.lineWidth=3;c.stroke(p);
    fill(c,"M11 42 Q28 74 -12 94 Q14 71 11 42Z","#ad5d30","");
    fill(c,"M-8 43 Q-1 60 -6 69 Q7 55 0 42Z","#fffce6","");
    fill(c,"M-4 61 Q10 53 21 60 Q7 55 -4 64Z M-12 78 Q-3 71 13 75 Q1 73 -15 82Z M-28 92 Q-17 88 -7 93 Q-19 90 -31 96Z","#99623b","");
    fill(c,"M-14 34 Q-12 28 11 29 Q20 31 16 42 Q1 39 -12 45Z","#e7992d");
    fill(c,"M-11 36 Q-4 31 11 32 L14 35 Q-4 34 -11 40Z","#fff5aa","");
    fill(c,"M-10 23 L9 20 L11 26 L-9 29Z","#a96b38","#442318",1.8);
    c.restore();
  }
  return {bow:sprite,nockX:-23.5};
}

export function windQuiver(c:Ctx){
  c.save();c.translate(-87,-80);c.rotate(-.53);c.lineJoin="round";
  for(const j of [-1,0,1]){
    c.save();c.translate(j*14,j===0?-11:0);c.rotate(j*.1);
    fill(c,"M-2 9 L-3 -49 H3 L2 9Z","#b26327");
    fill(c,"M0 -69 L-9 -45 L-7 -30 L0 -18 L9 -37 L9 -46Z","#dd8125");
    fill(c,"M0 -63 L-6 -45 L0 -36Z M2 -55 L7 -46 L1 -38Z","#ffef85","");
    fill(c,"M0 -63 L0 -25","#f7d053","#613214",1.8);
    c.restore();
  }
  fill(c,"M-27 -8 L25 -8 L17 116 L-16 116Z","#633222");
  fill(c,"M-21 4 Q-9 8 5 5 L-8 109 L-13 108Z","#995132","");
  fill(c,"M-30 -12 Q0 -7 30 -12 L27 1 Q0 8 -28 1Z","#e3983f");
  fill(c,"M-27 -9 Q0 -4 27 -9 Q3 -1 -26 -5Z","#fff7aa","");
  fill(c,"M-23 42 L-21 30 L22 18 L21 29Z","#301c1b");
  fill(c,"M-16 34 L-6 20 L5 30 L-4 44Z","#e99c39");
  fill(c,"M-11 33 L-6 25 L0 30 L-5 38Z","#208485","");
  c.restore();
}
