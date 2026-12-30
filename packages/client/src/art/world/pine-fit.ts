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

// Attachment cuts on the approved atlases, in chest / neck / limb coordinates.

const hats:Record<string,Cut>={
 "bp-warrior-0":[249,297,1.02,"M149 222 L155 218 Q155 198 166 194 Q154 179 159 156 L166 165 Q163 149 186 109 Q193 122 229 148 Q250 141 271 146 Q292 131 305 111 Q320 128 324 154 L322 175 L328 193 Q342 195 341 219 L336 228 L333 246 L328 225 L329 213 L308 232 L290 216 Q247 201 218 224 Q207 247 242 269 L247 312 L221 304 L215 294 L218 282 L188 272 L159 263 L157 246 L150 246Z"],
 "bp-mage-0":[676,298,.88,"M503 144 C546 107 570 68 615 82 L660 100 L666 94 L664 103 L678 89 L674 108 L697 99 L695 105 L718 104 L703 114 L711 116 L687 124 Q716 128 733 141 L721 142 L743 159 Q843 139 844 173 Q833 146 772 163 C690 188 666 237 570 259 Q525 270 514 286 Q521 265 555 238 L541 240 L576 202 L558 217 L572 190 L555 190 L581 159 L568 158 L565 137 Q531 163 503 144Z"],
 "bp-archer-0":[1038,303,.97,"M893 230 Q918 194 949 162 C1008 111 1108 150 1130 213 L1138 278 Q1138 291 1110 304 L1076 327 L1085 350 L1067 373 L1051 351 L1055 338 Q1033 323 966 311 Q923 309 937 252 L921 234Z M980 276 Q1024 213 1078 197 L1103 216 L1111 199 Q1125 205 1123 242 Q1132 279 1107 292 L1067 321 L1057 310 Q980 293 980 276Z"],
 "bp-assassin-0":[1431,298,1,"M1386 298 Q1424 287 1481 277 L1501 284 Q1497 307 1470 324 Q1426 320 1386 298Z"],
 "bp-cleric-0":[1785,302,.93,"M1687 174 Q1730 108 1804 98 Q1828 96 1833 105 L1853 160 Q1814 164 1775 188 L1711 219Z"]
};
export function pineHead(c:Ctx,p:Piece,back=false){
 const party=p.image;
 const cut=hats[p.id];
 if(!cut)return;
 c.save();
 if(p.id==="bp-archer-0"){
   if(back)fill(c,"M-82 -63 Q-66 -158 11 -141 Q92 -131 94 -22 L29 33 Q-95 11 -82 -63Z","#181c12");
   else {c.save();c.scale(cut[2],cut[2]);c.translate(-cut[0],-cut[1]);c.clip(path(cut[3]),"evenodd");c.drawImage(party,0,0);c.restore();
     fill(c,"M74 -105 Q98 -92 99 -66 L101 -26 Q102 -7 53 16 L35 27 Q88 -8 88 -29 L86 -78Z","#2c391e","#281912",3);
     fill(c,"M76 -102 Q95 -87 95 -60 L97 -25 Q87 -5 56 10 Q94 -14 91 -28 L88 -71Z","#e7a339","");}
 }else if(p.id==="bp-mage-0" && back){
   fill(c,"M-142 -10 Q-99 -74 80 -121 Q167 -144 143 -89 Q96 -13 -42 1 Q-130 12 -142 -10Z","#33212a","#251319",5);
 }else if(p.id==="bp-assassin-0" && back){
   fill(c,"M-21 13 C-92 -16 -110 47 -151 52 C-102 63 -92 21 -63 31 C-85 64 -130 60 -149 113 L-127 99 L-118 126 C-108 83 -79 101 -60 58 Q-55 26 -19 36Z","#9d2318","#2e181b",3);
   fill(c,"M-35 12 Q-89 1 -116 39 Q-75 7 -35 22Z M-75 56 Q-89 86 -121 86Z","#f25a36","");
 }else if(!back){
   stamp(c,party,cut);
   if(p.id==="bp-assassin-0")stamp(c,party,[1432,299,.92,"M1368 317 Q1378 294 1413 306 Q1480 345 1498 309 L1509 325 L1470 364 Q1431 349 1368 317Z"]);
 }
 c.restore();
}
const jackets={
 warrior:{base:"#524928",chest:[418,152,.89,"M371 45 L393 37 Q385 17 439 26 L447 41 L476 52 L464 100 L468 153 L489 224 L469 230 L462 218 L438 237 L406 219 L399 232 L346 230 L377 162 L381 133 L365 90Z"],
 pad:[343,75,.91,"M310 94 L322 76 L319 69 L349 44 L350 54 Q368 28 387 41 L375 47 L398 53 L393 60 L406 84 L395 81 Q406 102 380 122 L377 106 L354 132 L341 107 L328 131 Q308 128 310 94Z"]},
 mage:{base:"#492133",chest:[410,372,1.07,"M355 312 L374 298 Q344 272 404 275 Q469 271 435 300 L463 316 L441 358 L445 382 L487 475 L447 501 L435 447 L416 455 L396 447 L385 501 L320 480 L375 381 L376 347Z"],
 pad:[363,319,1.09,"M326 341 L340 325 L330 319 L355 303 L376 299 L401 316 Q395 341 361 342 L359 335Z"]},
 archer:{base:"#304123",chest:[410,646,.96,"M351 546 L371 537 Q354 522 405 524 Q467 524 445 544 L473 555 L453 632 L455 651 L488 719 L457 742 L446 711 L413 710 L406 745 L335 721 L372 651 L377 629Z"],
 pad:[346,579,.94,"M304 618 L318 593 L310 594 L330 567 L320 569 Q335 536 370 539 L406 574 L366 582 L343 607 L344 595Z"]},
 assassin:{base:"#2c1d1e",chest:[415,874,1.06,"M353 791 L383 785 Q372 773 422 777 Q464 775 441 793 L470 800 L459 865 L466 890 L489 971 L467 955 L466 971 L454 959 L439 978 L410 957 L383 978 L360 949 L339 965 L381 883 L383 863Z"],
 pad:[347,805,.97,"M308 856 Q307 834 323 815 L308 816 Q330 788 352 795 L341 785 L380 788 L401 801 L372 835 L372 814 L343 840 L345 821Z"]},
 cleric:{base:"#233019",chest:[407,1093,1.03,"M367 1025 L377 1018 Q360 1002 405 1005 Q450 1005 435 1023 L455 1039 L445 1084 L450 1112 L478 1181 L437 1201 L431 1191 L410 1191 L404 1206 L342 1183 L375 1098 L382 1047Z"],pad:undefined}
} satisfies Record<string,{base:string;chest:Cut;pad:Cut|undefined}>;
type Role=keyof typeof jackets;
function sleeve(c:Ctx,r:Rig,side:"left"|"right",role:Role,p:Piece,base:Base){
  if(role==="cleric")return; // The Cleric rig supplies its own sleeves.
  const b=r[side],near=side==="right",covered="cover" in b && b.cover;
  const short=role==="assassin"||role==="archer";
  if(short)base.arm(c,b,near?0:1,false,false);
  c.save();c.lineCap="round";c.lineJoin="round";
  const {shoulder:s,elbow:e,hand:h}=b;
  const colors=role==="warrior"?["#301e1a","#855039","#422722"]:["#2c1325","#8b425a","#492036"];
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
    fill(c,"M0 -15 L37 -17 Q42 0 36 17 L2 15Z",role==="warrior"?"#492626":"#22232b");
    fill(c,"M32 -17 L38 -18 Q44 0 38 18 L32 17 Q37 0 32 -17Z","#db9736","#462419",2);
    fill(c,"M34 -14 L37 -14 L39 -1 L36 0Z","#fff1b6","");c.restore();
  }
  if(!covered){
    c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x));
    if(role==="mage"){
      if(!near)c.scale(1,-1);
      fill(c,"M6 -23 Q36 -22 60 -17 L53 16 Q34 31 16 47 Q3 25 6 -23Z","#632744");
      fill(c,"M8 -20 Q17 -20 33 -16 Q50 -6 37 3 Q32 7 29 1 Q36 1 33 -5 Q29 -10 24 -4 Q17 10 36 12 Q26 19 14 36Z","#ffe4a5","#8e572e",2);
      fill(c,"M6 -22 Q13 9 16 46 Q22 19 18 -21Z","#f9dfb2","#834220",2);

      fill(c,"M3 -19 L8 -21 L12 19 L5 21Z","#ecaf4a","#70391b",1.7);
    }else{
      const dark=role==="warrior"?"#413420":"#4a342e";
      fill(c,"M6 -17 Q27 -21 47 -17 L46 17 Q26 14 7 19Z",dark);
      fill(c,"M10 -15 L41 -14 L36 -7 L15 -5Z",role==="warrior"?"#89663b":"#765447","");
      for(const x of [8,39]){
        c.save();c.translate(x,0);fill(c,"M0 -18 L7 -20 Q3 0 8 19 L0 18 Q-5 0 0 -18Z",short?"#916437":"#efb64f","#412419",2);
        fill(c,"M1 -16 L5 -17 L3 -4 L0 -3Z","#ffe8a5","");c.restore();
      }
    }
    c.restore();
  }
  c.restore();
  at(c,b.shoulder);c.rotate((r.chest.a-b.shoulder.a)*Math.PI/180);
  if(!near)c.scale(-.87,.94);
  if(role==="warrior")fill(c,"M-18 -12 L25 -13 L18 19 L-17 37 Z","#573823");
  stamp(c,p.image,jackets[role].pad);
  c.restore();
}

export function pineJacket(piece:Piece,base:Base){
 const gear=piece.image;
 const role=piece.id.split("-")[1] as Role,cut=jackets[role];
 return {
   chest(c:Ctx,r:Rig){
    at(c,r.chest);
    fill(c,"M-45 -84 L-24 -102 L20 -105 L48 -84 L38 -27 L42 11 L-43 11 L-38 -27Z",cut.base);
    c.scale(1,role==="mage"?.90:role==="cleric"?1.03:1);
    if(role==="warrior"||role==="archer"||role==="assassin"){
      c.save();c.beginPath();c.rect(-116,-180,232,190);c.clip();stamp(c,gear,cut.chest);c.restore();
      c.beginPath();c.rect(-116,10,232,155);c.clip();c.scale(1,role==="assassin"?.78:.81);
    }
    if(role==="mage"||role==="cleric"){
      c.save();c.beginPath();c.rect(-116,-180,232,180);c.clip();c.scale(1,1.08);stamp(c,gear,cut.chest);c.restore();
      c.beginPath();c.rect(-116,0,232,165);c.clip();c.scale(1,.76);
    }
    stamp(c,gear,cut.chest);
    c.restore();
    if(role==="mage"){
     at(c,r.chest);
     fill(c,"M-41 -117 Q-15 -105 2 -106 L31 -111 L16 -80 L-19 -75Z","#431d2b","#522219");
     fill(c,"M-40 -116 Q-8 -105 6 -105 L30 -111 L17 -101 L1 -97Z","#f6b34d","#54200e",1.7);
     c.restore();
    }
   },
   arm(c:Ctx,r:Rig,side:"left"|"right"){sleeve(c,r,side,role,piece,base);}
 };
}
export function pineQuiver(c:Ctx,image:HTMLImageElement){
 c.save();c.translate(-80,-93);c.rotate(-.9);
 c.drawImage(image,-100,-79,200,200);
 c.restore();
}
export function pineLegs(piece:Piece,base:Base,top:boolean){
  const gear=piece.image;
  const role=piece.id.split("-")[1];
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
      if(j)c.scale(-1,1);
      if(steel)stamp(c,gear,[597,139,.83,"M562 138 L595 106 L631 137 L594 178Z"]);
      if(role==="archer")stamp(c,gear,[604,655,.96,"M585 654 L604 630 L623 655 L606 680Z"]);
      if(role==="assassin")stamp(c,gear,[596,895,.96,"M577 896 L598 870 L616 896 L594 922Z"]);
      if(role==="mage")stamp(c,gear,[601,455,.64,"M596 326 L628 329 L607 488 L545 461Z"]);
      if(role==="cleric")stamp(c,gear,[588,1163,.64,"M587 1042 L614 1041 L597 1177 L543 1157Z"]);
      c.restore();
    }
    at(c,r.root);fill(c,"M-44 1 Q0 -27 43 0 L42 17 L0 16 L-43 17Z","#302325","");
    if(!top)stamp(c,gear,[645,49,.86,"M593 37 Q644 27 700 36  L703 58 Q654 71 586 59Z"]);
    c.restore();
  };
}
