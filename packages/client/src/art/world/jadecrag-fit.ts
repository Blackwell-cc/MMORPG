import {sheet} from "./ring-sheets.ts";
import {fittedNeck} from "./ring-anchors.mjs";
import type {Rig,Joint} from "./codex/warrior-v99g/warrior-rig-v99/skeleton.mjs";


type Ctx=CanvasRenderingContext2D;
type Piece={image:HTMLImageElement;id:string};
type Cut=readonly [x:number,y:number,scale:number,outline:string];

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
/**
 * Jadecrag V3. Artwork painted in the actual three-quarter view, then
 * fitted in the same V99g layer order used by Monster Design's Spirit Wreck.
 */
function makeJadecragFit(tier:45|50){
const art = () => sheet("jc-fitted");
type Point = readonly [number, number];

const design = tier === 45 ? {
  fabric:"#173e40", trim:"#ffd38a", pants:["#132c32","#305d61","#183137"],
  head:[500,350,.67,.65] as const,
  headBack:"M333 197 Q330 176 356 146 Q378 115 415 101 L415 92 L476 65 L500 29 L522 66 L571 80 L573 94 Q605 118 610 150 L604 163 L605 209 Q583 192 567 202 L538 226 L514 205 Q469 196 432 231 L431 319 L362 284 L376 244 Q346 230 333 197Z",
  headFront:"M333 197 Q330 176 356 146 Q378 115 415 101 L415 92 L476 65 L500 29 L522 66 L571 80 L573 94 Q605 118 610 150 L604 163 L605 209 Q583 192 567 202 L538 226 L514 205 Q469 196 432 231 L431 319 L362 284 L376 244 Q346 230 333 197Z",
  bodyOrigin:[510,520] as Point,
  torso:"M436 335 Q471 336 506 351 Q526 346 548 348 L557 375 L565 410 L574 449 L574 479 L568 500 L577 537 L563 545 L435 545 L430 525 L440 491 L432 449 L423 411 L433 372Z",
  skirt:"M436 535 Q505 548 577 534 L590 570 L607 614 L637 680 L583 723 L557 664 L547 686 L523 695 L502 673 L476 724 L355 685 L386 622 L412 568Z",
  nearPad:{origin:[401,405] as Point,cut:"M333 438 Q341 408 368 383 Q394 365 425 353 Q458 349 479 385 L465 405 L452 446 L432 474 Q406 466 383 448 L363 463 Q344 455 333 438Z"},
  farPad:{origin:[585,404] as Point,cut:"M548 357 Q579 366 602 392 L630 438 L611 460 L579 475 L566 448 L551 418 L548 383Z"},
  nearArm:{upper:{a:[401,415] as Point,b:[371,513] as Point,cut:"M377 438 L424 438 Q417 468 402 501 L394 530 L337 524 Q350 483 377 438Z"},fore:{a:[371,513] as Point,b:[362,629] as Point,cut:"M337 505 Q367 503 398 521 Q413 541 416 563 L410 586 L394 613 L326 608 L305 591 Q289 572 292 552 Q311 522 337 505Z"}},
  farArm:{upper:{a:[584,419] as Point,b:[617,516] as Point,cut:"M565 441 L606 441 Q621 475 641 518 L596 535 Q584 498 574 474Z"},fore:{a:[617,516] as Point,b:[641,624] as Point,cut:"M597 522 Q627 504 649 523 L679 560 Q683 579 660 602 L621 613 Q594 588 588 561Z"}},
  nearBoot:{origin:[393,926] as Point,scale:.54,cut:"M365 793 L430 776 L451 792 L453 810 L435 827 Q430 855 437 878 L431 893 Q460 910 469 949 L467 961 Q410 973 346 950 L348 926 L359 903 L356 886 L362 858 L362 831Z"},
  farBoot:{origin:[555,915] as Point,scale:.48,cut:"M507 794 L575 777 L598 797 L595 819 L587 841 L586 867 L592 891 Q635 906 657 928 L664 948 Q594 963 509 942 L507 920 L519 895 L516 875 L519 846 L512 825Z"},
  knee:null
} : {
  fabric:"#412b53",trim:"#ffd38a",pants:["#292034","#62496d","#392b48"],
  head:[1093,350,.65,.62] as const,
  headBack:"M935 196 Q938 176 948 174 Q940 140 963 117 L987 107 L987 93 L1008 59 L1029 96 L1051 82 L1054 68 L1089 13 L1134 67 L1128 93 L1149 99 L1157 61 L1182 97 L1186 117 Q1218 134 1217 161 Q1215 186 1202 209 L1190 211 Q1169 193 1149 202 L1123 213 L1109 196 Q1066 190 1026 227 L1025 320 L958 281 L971 237 Q936 229 935 196Z",
  headFront:"M935 196 Q938 176 948 174 Q940 140 963 117 L987 107 L987 93 L1008 59 L1029 96 L1051 82 L1054 68 L1089 13 L1134 67 L1128 93 L1149 99 L1157 61 L1182 97 L1186 117 Q1218 134 1217 161 Q1215 186 1202 209 L1190 211 Q1169 193 1149 202 L1123 213 L1109 196 Q1066 190 1026 227 L1025 320 L958 281 L971 237 Q936 229 935 196Z",
  bodyOrigin:[1104,520] as Point,
  torso:"M1035 335 Q1070 332 1098 351 Q1124 345 1147 348 L1158 390 L1167 438 L1167 475 L1160 498 L1177 538 L1160 546 H1034 L1026 528 L1035 494 L1029 452 L1019 408 L1025 373Z",
  skirt:"M1030 535 Q1102 544 1175 536 L1188 575 L1205 617 L1229 684 L1171 722 L1149 663 L1137 685 L1120 696 L1094 670 L1069 722 L943 687 L970 625 L1006 567Z",
  nearPad:{origin:[996,405] as Point,cut:"M923 445 Q942 423 950 400 L958 377 L984 348 Q1013 341 1046 355 L1069 379 L1074 407 L1053 430 L1038 462 Q1001 486 943 495 L932 478 L943 451Z"},
  farPad:{origin:[1178,405] as Point,cut:"M1149 350 Q1175 350 1194 373 L1207 404 L1222 438 L1215 457 L1192 480 L1171 456 L1160 423 L1147 382Z"},
  nearArm:{upper:{a:[995,416] as Point,b:[963,513] as Point,cut:"M949 463 L1015 441 Q1013 481 999 512 L994 528 L930 526 Q934 490 949 463Z"},fore:{a:[963,513] as Point,b:[957,629] as Point,cut:"M929 504 Q971 504 998 522 L1008 550 Q1021 571 1001 602 L990 614 L918 613 Q892 600 885 579 L895 550 Q909 520 929 504Z"}},
  farArm:{upper:{a:[1178,420] as Point,b:[1214,516] as Point,cut:"M1161 447 L1208 443 Q1223 479 1238 519 L1196 535 Q1178 493 1161 447Z"},fore:{a:[1214,516] as Point,b:[1235,628] as Point,cut:"M1190 522 Q1222 504 1246 523 L1276 555 L1272 579 L1257 602 L1214 615 Q1194 592 1181 560Z"}},
  nearBoot:{origin:[984,926] as Point,scale:.54,cut:"M958 796 L1035 779 L1046 803 L1036 832 L1023 854 L1028 884 L1024 895 Q1046 915 1057 950 L1055 961 Q1000 970 937 950 L937 928 L949 900 L943 881 L951 861 L949 831Z"},
  farBoot:{origin:[1150,916] as Point,scale:.48,cut:"M1103 794 L1179 777 L1198 797 L1190 821 L1183 850 L1181 879 L1189 892 Q1228 905 1250 927 L1258 949 Q1190 963 1105 942 L1105 921 L1115 898 L1111 877 L1114 848 L1104 820Z"},
  knee:[
    {origin:[1018,774] as Point,cut:"M974 768 L1029 725 L1059 774 L1011 823Z"},
    {origin:[1163,775] as Point,cut:"M1127 769 L1175 725 L1200 772 L1157 823Z"}
  ],
};

function paintCut(c:Ctx,origin:Point,sx:number,sy:number,cut:string){
 c.save();c.scale(sx,sy);c.translate(-origin[0],-origin[1]);c.clip(path(cut));c.drawImage(art(),0,0);c.restore();
}

function windHead(c:Ctx,p:Piece,behind=false){

 const [x,y,sx,sy]=design.head;
 paintCut(c,[x,y],sx,sy,behind?design.headBack:design.headFront);
}

// Shoulders are separate, use the actual shoulder attachment for each side.
function shoulder(c:Ctx,r:Rig,near:boolean){
 const j=near?r.right.shoulder:r.left.shoulder;
 const pad=near?design.nearPad:design.farPad;
 c.save();c.translate(j.x,j.y);c.rotate(r.chest.a*Math.PI/180);
 paintCut(c,pad.origin,near?.59:.56,.63,pad.cut);c.restore();
}

const back=()=>{};
const padFront=(c:Ctx,r:Rig)=>shoulder(c,r,true);

type Section={a:Point,b:Point,cut:string};
function sleeveSection(c:Ctx,s:Joint,e:Joint,src:Section,width:number){
 const dx=e.x-s.x,dy=e.y-s.y,ux=src.b[0]-src.a[0],uy=src.b[1]-src.a[1];
 const angle=Math.atan2(uy,ux);
 // Align the source's longitudinal axis to the two actual joints.
 c.save();c.translate(s.x,s.y);c.rotate(Math.atan2(dy,dx));
 c.scale(Math.hypot(dx,dy)/Math.hypot(ux,uy),width);
 c.rotate(-angle);c.translate(-src.a[0],-src.a[1]);c.clip(path(src.cut));c.drawImage(art(),0,0);c.restore();
}

function jadeSleeve(c:Ctx,b:Rig['left'],near=true){
 const parts=near?design.nearArm:design.farArm;
 const {shoulder:s,elbow:e,hand:h}=b;
 // Continuous under-sleeve keeps the elbow seam closed through hand poses.
 c.save();c.lineCap="round";c.lineJoin="round";
 const l=new Path2D();l.moveTo(s.x,s.y);l.lineTo(e.x,e.y);l.lineTo(h.x,h.y);
 c.strokeStyle="#35252b";c.lineWidth=34;c.stroke(l);
 c.strokeStyle=tier===45?"#e3c7a3":"#563d66";c.lineWidth=29;c.stroke(l);c.restore();
 sleeveSection(c,s,e,parts.upper,.56);
 sleeveSection(c,e,h,parts.fore,.56);
}
function arm(c:Ctx,r:Rig,side:'left'|'right'){jadeSleeve(c,r[side],side==='right');}

function windJacket(piece:Piece,tone:number){
 return {chest(c:Ctx,r:Rig){
  at(c,r.chest);
  fill(c,'M-42 -85 Q-29 -106 -20 -111 L20 -111 Q34 -103 43 -85 L34 -30 L39 15 H-39 L-34 -30Z',design.fabric,'#302127',2.7);
  fill(c,'M-37 8 Q0 6 38 8 L45 52 L35 66 L0 50 L-35 66 L-45 52Z',design.fabric,'#302127',2.7);
  paintCut(c,design.bodyOrigin,.61,.72,design.torso);
  c.save();c.translate(0,18);paintCut(c,[design.bodyOrigin[0],545],.61,.35,design.skirt);c.restore();
  fittedNeck(c,r,insetNeck,tone,{fabric:design.fabric,trim:design.trim});
  c.restore();shoulder(c,r,false);
 },arm};
}

function pantsGradient(c:Ctx){
 const g=c.createLinearGradient(-25,0,25,13);
 design.pants.forEach((v,i)=>g.addColorStop(i/2,v));return g;
}
function hipFlap(c:Ctx,r:Rig,far:boolean){
 const leg=far?r.far:r.near;
 // The separately wearable trousers retain the approved embroidered hip
 // panels. The longer jacket hem covers these panels when a coat is equipped.
 at(c,leg.hip,90);
 const cut:Cut=tier===45
  ? far?[843,113,.45,"M820 109 Q845 101 864 114 L897 230 L850 263 L823 237Z"]:[722,113,.45,"M699 111 L746 104 L749 207 L696 261 L669 242Z"]
  : far?[1265,563,.36,"M1245 551 L1281 553 L1326 697 L1305 799 L1249 728 L1231 650Z"]:[1081,565,.36,"M1062 550 L1119 548 L1125 655 L1065 803 L1023 698Z"];
 c.translate(far?3:-3,0);stamp(c,sheet("jc-gear"),cut);c.restore();
}
function windLegs(piece:Piece,top:boolean){
 return(c:Ctx,r:Rig)=>{
  for(const j of [1,0]){
   const leg=j?r.far:r.near;
   at(c,leg.hip,90);
   const shape='M-26 -7 Q-4 -13 26 -4 Q31 31 27 54 Q27 68 13 78 Q-13 85 -27 69 L-30 26Z';
   fill(c,shape,pantsGradient(c),'#231c29',2.7);
   fill(c,"M-19 15 Q-5 25 17 27 L4 33 L-14 29 L-7 49 L-17 57 Q-11 66 13 62 L5 74 Q-9 78 -19 65Z",tier===45?"#42777b66":"#8c679b66","");
   c.restore();
   c.save();c.translate(leg.knee.x,leg.knee.y);
   const dx=leg.ankle.x-leg.knee.x,dy=leg.ankle.y-leg.knee.y;
   c.rotate(-Math.atan2(dx,dy));c.scale(1,Math.hypot(dx,dy)/64);
   fill(c,'M-18 -7 Q0 -13 18 -7 L16 52 Q0 57 -15 50Z','#35282b','#241b26',2.5);c.restore();
   const boot=j?design.farBoot:design.nearBoot;
   at(c,leg.ankle);paintCut(c,boot.origin,boot.scale,boot.scale,boot.cut);c.restore();
   const k=design.knee?.[j];if(k){c.save();c.translate(leg.knee.x,leg.knee.y+8);paintCut(c,k.origin,.54,.54,k.cut);c.restore();}
  }
  if(!top){hipFlap(c,r,true);hipFlap(c,r,false);}
  at(c,r.root);fill(c,'M-43 1 Q0 -24 43 0 L40 17 L-40 17Z',design.fabric,'');
  if(!top)fill(c,'M-46 -7 Q0 4 44 -6 V9 Q0 14 -46 8Z','#ae8244','#422515',2);
  c.restore();
 };
}
 return {windHead,windJacket,windLegs,jadeSleeve,back,padFront};
}
export const jadecrag45=makeJadecragFit(45);
export const jadecrag50=makeJadecragFit(50);
