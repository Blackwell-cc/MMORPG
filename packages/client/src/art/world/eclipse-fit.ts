import {sleeve as eclipseSleeve} from "./sun-fit.mjs";
import {fittedNeck} from "./ring-anchors.mjs";
import {insetNeck} from "./outfit03.mjs";
import {sheet} from "./ring-sheets.ts";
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

// Only wearable silhouettes from the bottom row of the reference sheet.

const hats:Record<string,Cut>={
 "mm-eclipse-archer-0":[790,657,1.39,"M710 609 Q719 581 736 574 L718 564 L759 566 L739 543 L783 554 L772 533 L791 539 L798 547 Q852 554 861 610 L859 622 L863 649 L827 672 L818 689 L805 672 L733 653 L731 637 L736 595Z M754 642 Q770 597 828 578 Q849 585 852 621 L852 646 L820 670 Q808 662 754 642Z"],
 "mm-eclipse-assassin-0":[1094,652,1.19,"M1077 609 Q1083 569 1128 563 Q1147 559 1151 573 L1134 600 Q1130 628 1101 657 L1080 628Z"],
 "mm-eclipse-cleric-0":[1403,657,1.38,"M1338 564 Q1364 524 1419 514 Q1445 517 1458 538 L1465 576 Q1411 560 1348 604Z"]
};
export function windHead(c:Ctx,p:Piece,back=false){
 if(p.id==="mm-eclipse-warrior-0"){
   c.save();c.scale(.326,.289);c.translate(-514,-747);
   if(!back){
     c.clip(path("M0 0H900V815H0Z M443 547 Q420 425 517 460 Q577 390 683 496 Q760 378 747 522 L702 751 L523 766 L524 606Z"),"evenodd");
   }
   c.drawImage(sheet("hats-v2"),0,0,865,819,0,0,865,819);c.restore();return;
 }
 if(p.id==="mm-eclipse-mage-0"){
   c.save();c.scale(.306,.315);c.translate(-1395,-727);
   if(!back)c.clip(path("M930 0 H1918 V402 Q1859 277 1714 366 C1581 446 1418 535 1290 562 L1350 640 L1232 652 L1210 684 H1088 L1116 591 L978 633 L958 614 L930 608Z"));
   c.drawImage(sheet("hats-v2"),918,0,1002,819,918,0,1002,819);c.restore();return;
 }
 const cut=hats[p.id];if(!cut)return;
 c.save();
 if(back){
   if(p.id==="mm-eclipse-archer-0")fill(c,"M-81 -52 Q-58 -152 16 -141 Q106 -130 98 -10 L29 27 Q-87 6 -81 -52Z","#211629");
 }else{
   c.scale(cut[2],cut[2]);c.translate(-cut[0],-cut[1]);

   if(p.id==="mm-eclipse-archer-0"){
     fill(c,"M825 571 Q864 583 863 621 L864 648 Q860 659 817 671 Q858 648 854 642 Q856 581 825 571Z","#533476","#201022",3);
     fill(c,"M826 577 Q860 592 858 627 L859 647 Q855 655 825 668 Q860 648 856 642 Q856 593 826 577Z","#ffca68","",0);
   }
   if(p.id==="mm-eclipse-assassin-0"){
     c.save();c.clip(path("M1140 570 C1168 548 1165 568 1162 578 C1191 580 1197 607 1179 613 L1183 628 L1190 644 Q1180 653 1168 643 L1177 627 L1177 611 L1162 604 L1135 601Z M1164 587 Q1186 582 1184 604 L1177 605Z"),"evenodd");
     c.drawImage(sheet("mm-party"),0,0);c.restore();
   }
   c.clip(path(cut[3]),"evenodd");c.drawImage(sheet("mm-party"),0,0);if(p.id==="mm-eclipse-assassin-0"){c.strokeStyle="#381823";c.lineWidth=3;c.stroke(path(cut[3]));}
 }
 c.restore();
}
const jackets={
 warrior:{base:"#312638",chest:[418,148,.97,"M360 49 L381 44 Q358 10 446 23 L446 52 L466 41 L476 98 L455 118 L463 156 L506 231 L476 224 L463 241 L425 224 L396 242 L373 219 L333 242 L375 154 L373 116Z"],
 pad:[151,666,1.21,"M94 643 L128 636 L117 618 Q202 639 207 689 L197 677 L172 691 L144 681 L117 690 L137 664 L95 677 L112 656Z"]},
 mage:{base:"#452057",chest:[418,366,1.21,"M344 312 L387 297 L373 282 Q400 269 435 280 L432 300 L462 318 L442 355 L449 386 L473 418 L500 484 L453 502 L424 416 L419 438 L407 431 L390 503 L310 484 L375 381 L370 346Z"],
 pad:[493,679,1.34,"M463 690 Q488 680 483 666 L481 664 Q509 666 531 680 L511 700 L493 706Z"]},
 archer:{base:"#302339",chest:[410,638,1.02,"M341 551 L365 542 L353 532 Q394 513 440 530 L431 542 L468 567 L443 619 L454 646 L481 703 L461 727 L446 722 L414 722 L389 716 L339 719 L363 656 L367 618Z"],
 pad:[756,686,1.26,"M729 683 L751 668 L782 659 L810 678 L797 698 L763 710 L772 689 L724 712 L736 691Z"]},
 assassin:{base:"#262132",chest:[410,878,1.00,"M345 807 L372 797 L365 784 Q398 760 441 785 L437 798 L464 821 L439 867 L452 902 L488 964 L462 945 L441 977 L414 959 L377 982 L348 947 L314 965 L357 892 L365 854Z"],
 pad:[1051,676,1.22,"M1002 683 Q1020 661 1048 665 L1019 650 Q1070 651 1094 676 L1081 688 L1046 705 L1054 688 L1020 705 L1036 680Z"]},
 cleric:{base:"#352339",chest:[406,1085,1.03,"M323 1048 L366 1019 L360 1008 Q390 994 429 1012 L423 1024 L470 1047 L429 1070 L440 1106 L493 1224 L424 1238 L408 1152 L389 1178 L375 1236 L312 1234 L347 1129 L368 1073 L354 1067Z"],pad:undefined}
} satisfies Record<string,{base:string;chest:Cut;pad:Cut|undefined}>;
type Role=keyof typeof jackets;
// Standard sole width at the ankle, shared under the class-specific greaves.
const bootCut:Cut=[171,884,1.16,"M152 855 L185 854 L186 867 L191 891 L191 898 Q165 903 135 899 Q133 883 148 874Z"];
function boot(c:Ctx,l:Rig["near"],j:number,role:string){
 const dx=l.ankle.x-l.knee.x,dy=l.ankle.y-l.knee.y;
 c.save();c.translate(l.knee.x,l.knee.y);c.rotate(-Math.atan2(dx,dy));c.scale(1,Math.hypot(dx,dy)/60);
 fill(c,"M-21 -6 L23 -6 L17 61 H-19Z",role==="cleric"?"#e3c39c":"#2a1f38","#140f1b",3);
 fill(c,"M-18 6 L4 17 L-9 43Z",role==="cleric"?"#fff4dd":"#675777","");
 fill(c,"M-21 13 L3 22 L21 10 L20 17 L3 28 L-21 19Z","#bd9a60","#200f1b",2);
 c.restore();at(c,l.ankle);if(j)c.scale(-1,1);
 stamp(c,sheet("mm-party"),bootCut);
 fill(c,"M-42 10 Q-25 17 23 11 L23 17 Q-18 21 -42 16Z",role==="warrior"||role==="cleric"?"#dc9a46":"#5f4553","#180e18",2.1);
 c.restore();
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
  const colors=role==="warrior"?["#301e1a","#766d8a","#282036"]:["#2d183a","#8144a3","#43235e"];
  const silk=role==="mage" && near;
  if(silk)eclipseSleeve(c,b,false);
  if(!short&&!silk){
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
    fill(c,"M0 -15 L37 -17 Q42 0 36 17 L2 15Z",role==="warrior"?"#3d334f":"#22232b");
    fill(c,"M32 -17 L38 -18 Q44 0 38 18 L32 17 Q37 0 32 -17Z","#db9736","#462419",2);
    fill(c,"M34 -14 L37 -14 L39 -1 L36 0Z","#fff1b6","");c.restore();
  }
  if(!covered&&!silk){
    c.save();c.translate(h.x,h.y);c.rotate(Math.atan2(e.y-h.y,e.x-h.x));
    if(role==="mage"){
      if(!near)c.scale(1,-1);
      fill(c,"M6 -23 Q36 -22 60 -17 L53 16 Q34 31 16 47 Q3 25 6 -23Z","#502473");
      fill(c,"M8 -20 Q17 -20 33 -16 Q50 -6 37 3 Q32 7 29 1 Q36 1 33 -5 Q29 -10 24 -4 Q17 10 36 12 Q26 19 14 36Z","#ffe4a5","#8e572e",2);
      fill(c,"M6 -22 Q13 9 16 46 Q22 19 18 -21Z","#f9dfb2","#834220",2);

      fill(c,"M3 -19 L8 -21 L12 19 L5 21Z","#ecaf4a","#70391b",1.7);
    }else{
      const dark=role==="warrior"?"#30233c":"#4a342e";
      fill(c,"M6 -17 Q27 -21 47 -17 L46 17 Q26 14 7 19Z",dark);
      fill(c,"M10 -15 L41 -14 L36 -7 L15 -5Z",role==="warrior"?"#897a9f":"#765447","");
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
  stamp(c,sheet("mm-party"),jackets[role]!.pad);
  c.restore();
}

export function windJacket(piece:Piece,base:Base,tone:number){
 const role=piece.id.split("-")[2]! as Role,cut=jackets[role]!;
 return {
   chest(c:Ctx,r:Rig){
    at(c,r.chest);
    if(role==="assassin")fill(c,"M-32 -106 L26 -110 L26 -91 L-32 -88Z","#542e35");
    fill(c,"M-45 -84 L-24 -102 L20 -105 L48 -84 L38 -27 L42 11 L-43 11 L-38 -27Z",cut.base);
    c.scale(1,role==="mage"?1.05:role==="cleric"?1.13:1);
    if(role==="warrior"||role==="archer"||role==="assassin"){
      c.save();c.beginPath();c.rect(-116,-180,232,190);c.clip();stamp(c,sheet("mm-gear"),cut.chest);c.restore();
      c.beginPath();c.rect(-116,10,232,155);c.clip();c.scale(1,role==="assassin"?.78:.81);
    }
    if(role==="mage"||role==="cleric"){
      c.save();c.beginPath();c.rect(-116,-180,232,180);c.clip();c.scale(1,1.08);stamp(c,sheet("mm-gear"),cut.chest);c.restore();
      c.beginPath();c.rect(-116,0,232,165);c.clip();c.scale(1,role==="mage"?.62:.60);
    }
    stamp(c,sheet("mm-gear"),cut.chest);
    c.restore();
    // Finish the inset on top of the high collar, in unscaled chest space.
    if(role==="mage"){
      at(c,r.chest);
      fittedNeck(c,r,insetNeck,tone,{fabric:cut.base,trim:"#ffce68"});
      c.restore();
    }
   },
   arm(c:Ctx,r:Rig,side:"left"|"right"){sleeve(c,r,side,role,piece,base);}
 };
}
export function eclipseCape(c:Ctx){
 c.save();
 const cloth=c.createLinearGradient(-156,8,-63,52);
 cloth.addColorStop(0,"#482364");cloth.addColorStop(.45,"#9867c2");cloth.addColorStop(1,"#271538");
 fill(c,"M-38 -82 Q-63 -42 -124 0 Q-166 35 -163 69 L-146 55 Q-148 90 -120 110 L-115 59 Q-111 86 -81 92 Q-93 41 -38 4 L-23 -66Z",cloth,"#1c0f28",3);
 fill(c,"M-49 -56 C-88 3 -143 5 -161 61 Q-138 29 -108 28 L-139 70 Q-135 89 -124 99 Q-126 58 -93 26Z","#a979dd","");
 fill(c,"M-146 53 Q-118 15 -83 10 Q-137 56 -121 102 L-115 59 Q-98 29 -75 20 Q-100 43 -86 85 L-36 4 L-46 -64Z","#371849","");
 fill(c,"M-146 38 L-120 9 L-99 -1 L-107 8 Z M-125 61 L-101 32 L-110 47Z","#e5bdff","");
 c.restore();
}
export function windQuiver(c:Ctx){
 c.save();c.translate(-80,-93);c.rotate(-.9);
 c.drawImage(sheet("mm-eclipse-archer-4"),-100,-79,200,200);
 c.restore();
}

// The mesh draws the string at the two nocks, separate from the limb art.
// Source bounds, grip and nock centres are in atlas pixels. All three variants
// share the existing leather grip pose and are alternatives for one item.
const bows=[
 {left:48,width:465,grip:435,tip:125},
 {left:532,width:451,grip:890,tip:574},
 {left:1007,width:484,grip:1369,tip:1052},
];
export function windBow(index:number){
 const {left,width,grip,tip}=bows[index]!;
 const bow=document.createElement("canvas");bow.width=480;bow.height=984;
 const c=bow.getContext("2d")!;c.scale(3,3);c.imageSmoothingQuality="high";
 const nockX=-48,sx=nockX/(tip-grip),sy=116/478;
 c.drawImage(sheet("bows-v3"),left,0,width,1024,60+(left-grip)*sx,164-506*sy,width*sx,1024*sy);
 return {bow,nockX};
}
export function windLegs(piece:Piece,base:Base,top:boolean){
  const role=piece.id.split("-")[2]!;
  const steel=role==="warrior", dark=role==="assassin"||role==="cleric";
  return (c:Ctx,r:Rig)=>{
    for(const j of [1,0] as const){
      const l=j?r.far:r.near;
      boot(c,l,j,role);
      at(c,l.hip,90);
      fill(c,"M-23 0 Q-3 -15 24 -2 L27 47 L23 65 Q18 83 0 83 Q-25 81 -26 58Z",dark?"#27252a":"#251a32");
      fill(c,"M-23 14 L17 29 L-14 28 L-2 39 L-19 62 L-17 36Z",dark?"#413e42":"#423151","");
      if(role==="assassin")fill(c,"M-21 18 L24 3 L24 14 L-23 30Z","#764328","#1b1116",2);
      c.restore();
      at(c,l.knee,90);
      if(j)c.scale(-1,1);
      if(steel)stamp(c,sheet("mm-gear"),[600,154,.86,"M567 146 L601 119 L633 146 L600 193Z"]);
      if(role==="archer")stamp(c,sheet("mm-gear"),[600,661,.85,"M565 656 L600 620 L630 655 L596 697Z"]);
      if(role==="assassin")stamp(c,sheet("mm-gear"),[600,907,.85,"M562 898 L596 874 L627 898 L612 928 L580 934Z"]);
      if(role==="mage")stamp(c,sheet("mm-gear"),[591,445,.61,"M599 313 L631 314 L606 484 L543 462Z"]);
      if(role==="cleric")stamp(c,sheet("mm-gear"),[590,1140,.63,"M584 1045 L616 1043 L594 1179 L544 1155Z"]);
      c.restore();
    }
    at(c,r.root);fill(c,"M-44 1 Q0 -27 43 0 L42 17 L0 16 L-43 17Z","#302325","");
    if(!top)stamp(c,sheet("mm-gear"),[644,45,.86,"M596 37 Q638 30 691 37 L694 51 Q649 59 591 52Z"]);
    c.restore();
  };
}
