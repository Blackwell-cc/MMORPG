import {createRig,scale} from '../../../packages/client/src/art/world/cleric-ii/rig.mjs';
import {layers} from '../../../packages/client/src/art/world/cleric-ii/layers.mjs';
import dawnOld from '../../../packages/client/public/art/cleric-career/dawn-bishop.webp';
import apoOld from '../../../packages/client/public/art/cleric-career/apostate.webp';
import dawnNew from './dawn-source.png';
import apoNew from './apostate-source.png';
const $=id=>document.getElementById(id);
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
async function image(url){const im=new Image();im.src=url;await im.decode();return im;}
const originals=await Promise.all([image(dawnOld),image(apoOld)]),sources=await Promise.all([image(dawnNew),image(apoNew)]);
// The source artwork was drawn in each class's three-quarter pose before slicing.
// Each mask is measured on that drawing. Fit transforms are anchored to the original source sockets.
const fitSpec=[
 {scale:.47,dx:25,dy:10,
  hair:'M249 129L269 119 286 102Q304 74 330 65Q360 59 389 77L406 96 422 104 440 122 476 152 477 167 465 184 459 197 437 196 433 217 418 234 403 240 381 238 356 232 334 239 316 228 302 230 287 221 272 218 258 206 250 198 260 184 250 175Z',
  head:{path:'M524 193Q521 157 537 120L543 101Q578 44 648 0Q720 35 753 89L760 119 775 105 789 142 791 180 811 207 790 254 752 224 706 188 650 176 600 199 582 257 535 255 510 232Z',scale:.43,from:[650,205],to:[332,96]},
  body:{path:'M622 490L782 479 842 518 892 544 807 591 795 659 804 729 824 784 880 876 932 954 890 983 842 987 806 879 795 944 759 987 696 970 661 981 607 971 545 952 485 933 522 862 574 785 590 730 602 663 592 611Z'},
  bib:{path:'M688 684L798 684 816 917 788 962 753 1004 692 952Z'},
  hem:{path:'M524 762L620 693 681 674 650 942 645 981 584 959 490 936Z'},
  plume:{path:'M459 552L498 519 483 484 527 493 546 462 581 490 622 494 662 522 681 552 671 583 633 601 608 638 559 645 509 632 479 606 460 592Z'},
  arm:{path:'M417 575L454 575 487 595 545 609 606 585 605 628 565 680 487 732 448 745 420 699 425 640Z',scale:.47,from:[600,590],to:[306,274]},
  cuff:{path:'M423 574L451 572Q482 585 478 630L453 686 427 681 414 635Z',scale:.46,from:[448,617],to:[248,299]},
  collar:{path:'M633 473Q705 470 790 488L779 517 757 526 687 524 639 507Z',scale:.47,from:[707,482],to:[367,238]},
  cape:{exclude:'M372 748L439 748 452 830 446 1155 369 1155 373 830Z',path:'M258 979Q267 930 334 865L462 776 496 777 475 852 433 938 418 1054 377 1048 327 1025 280 1020Z M895 783L954 871 1007 974 990 1003 933 1045 907 1064 913 974 887 917Z'},
  staff:{path:'M226 229L245 191 274 187 257 148 289 150 310 118 315 83 330 75 363 101 377 37 402 28 419 78 453 84 479 73 479 131 512 139 530 176 527 210 550 245 523 287 483 312 445 327 432 356 419 432 416 534 385 534 381 443 365 408 344 350 315 323 272 306 237 278Z M386 615L418 615 428 767 439 786 431 811 435 1113 452 1148 436 1180 414 1217 392 1182 375 1148 389 1118Z',scale:.447,from:[401,575],to:[215,290]},
  book:{path:'M793 586L878 549 935 548 949 573 948 657 935 714 912 740 870 769 814 754 797 705Z',scale:.54,from:[885,728],to:[458,365]},
  pants0:{path:'M507 987Q555 1002 611 998L636 999 622 1018 550 1025 509 1010Z',scale:.47,sx:.56,from:[567,1157],to:[302,546]},
  pants1:{path:'M819 984L855 974 873 1002 860 1027 825 1034 812 1021Z',scale:.47,sx:.54,from:[809,1159],to:[416,543]},
  boot0:{path:'M490 991L532 985 568 996 609 1000 638 1021 640 1097 649 1167 650 1211 482 1217 484 1183 496 1122Z',scale:.47,sx:.56,from:[567,1157],to:[302,546]},
  boot1:{path:'M718 1009L755 1010 791 991 834 1009 869 1012 870 1092 900 1133 911 1192 907 1212 716 1218 716 1182 728 1122Z',scale:.47,sx:.54,from:[809,1159],to:[416,543]}
 },
 {scale:.48,dx:14,dy:10,
  hair:'M318 107Q339 73 366 63Q399 58 419 85L430 109Q456 115 477 140L494 166 492 182 476 196 455 194 451 218 432 236 411 248 381 250 365 242 344 234 325 239 306 232 293 220 288 213 300 190 323 163 345 136Z',
  head:{path:'M457 285L478 218Q517 147 584 137L620 110 668 129 710 117 751 131 781 154 815 156 837 201 814 236 788 259 763 281 728 294 660 347 610 383 574 423 575 447 610 479 650 505 698 517 741 518 772 506 814 491 847 450 864 475 857 496 822 514 783 547 719 548 638 530 573 520 508 490 470 454 457 407 460 359Z',scale:.48,from:[720,460],to:[362,248]},
  body:{path:'M624 495L683 467 770 480 817 488 875 518 898 552 811 584 808 675 810 742 858 832 920 966 865 1007 809 948 774 1001 685 1025 655 972 592 1025 546 980 447 955 518 863 578 770 594 692 609 630 593 569Z'},
  bib:{path:'M680 699L805 700 825 932 789 982 749 1025 677 940Z'},
  hem:{path:'M582 708L675 691 658 816 615 950 601 1004 560 967 448 971 514 875 545 808Z'},
  plume:{path:'M433 549L471 518 469 497 504 505 510 486 540 503 558 480 575 501 620 489 681 517 730 525 720 560 694 589 663 587 641 607 591 606 551 624 514 594 477 588Z'},
  arm:{path:'M370 567L408 565 470 591 526 593 604 550 635 550 616 617 544 684 473 722 411 746 382 711 383 656Z',scale:.48,from:[592,581],to:[281,297]},
  cuff:{path:'M376 557L405 562Q433 585 449 616L441 655 406 678 387 640Z',scale:.48,from:[405,608],to:[213,318]},
  collar:{path:'M625 448L693 455 735 477 772 466 803 477 791 526 761 539 708 528 669 516Z',scale:.48,from:[721,468],to:[362,248]},
  cape:{exclude:'M317 705L388 703 410 845 435 956 436 1106 347 1115 335 954Z',path:'M271 927L350 847 457 756 496 733 529 759 431 921 398 1017 364 1052 350 1011 311 1081 312 1011 278 973Z M909 756L959 817 994 907 985 952 962 936 940 1001 921 1079 896 1011 887 930 866 864Z'},
  staff:{path:'M211 214L250 170 255 139 282 142 281 85 311 76 350 83 377 48 421 84 461 88 482 99 506 155 489 200 456 223 425 228 405 213 386 212 367 244 342 283 321 330 337 367 321 398 344 460 354 525 309 539 289 482 281 452 252 431 264 403 246 360 224 332 259 288 244 252Z M324 613L365 610 379 711 400 750 394 777 402 905 422 955 413 993 425 1117 431 1149 398 1198 365 1156 372 1101 364 992 348 956 357 924 346 791 328 751 338 717Z',scale:.50,from:[333,582],to:[180,304]},
  lamp:{path:'M392 178Q430 176 432 207L424 245 449 265 460 307 466 363 455 415 431 463 410 487 387 459 359 443 339 403 333 353 342 302 367 272 385 250Z',scale:.50,from:[401,218],to:[213,123]},
  book:{path:'M810 569L931 530 981 545 985 615 968 691 973 765 941 813 900 826 836 807 796 767 802 708Z',scale:.48,from:[906,735],to:[468,381]},
  pants0:{path:'M490 980Q526 1009 546 1008L563 1028 523 1033 495 1018Z',scale:.50,sx:.60,from:[552,1130],to:[291,581]},
  pants1:{path:'M816 1000L858 991 874 1017 850 1040 810 1037 800 1029Z',scale:.48,sx:.57,from:[813,1125],to:[420,578]},
  boot0:{path:'M484 1005L529 995 575 1003 610 1034 615 1090 628 1155 626 1191 479 1196 476 1160 491 1098Z',scale:.50,sx:.60,from:[552,1130],to:[291,581]},
  boot1:{path:'M728 1013L759 1003 802 1010 846 995 870 1018 871 1092 904 1135 918 1173 917 1190 720 1195 718 1164 732 1104Z',scale:.48,sx:.57,from:[813,1125],to:[420,578]}
 }
];
function cut(index,key){const original=originals[index],source=sources[index],spec=fitSpec[index],part=spec[key];
 const output=canvas(original.width,original.height),c=output.getContext('2d');
 const k=part.scale??spec.scale,kx=part.sx??k,dx=part.from?part.to[0]-part.from[0]*kx:spec.dx,dy=part.from?part.to[1]-part.from[1]*k:spec.dy;
 c.save();c.translate(dx,dy);c.scale(kx,k);c.clip(new Path2D(part.path));c.drawImage(source,0,0);c.restore();
 if(part.exclude){c.save();c.translate(dx,dy);c.scale(kx,k);c.globalCompositeOperation='destination-out';c.fill(new Path2D(part.exclude));c.restore();}
 if(key==='head'){c.save();c.clip(new Path2D(spec.hair));c.drawImage(original,0,0);c.restore();}
 return output;
}
const fitted=fitSpec.map((spec,i)=>Object.fromEntries(Object.keys(spec).filter(k=>typeof spec[k]==='object'&&spec[k].path).map(k=>[k,cut(i,k)])));
const classes=[{name:'Dawn Bishop',set:'สุริยพฤกษาศักดิ์สิทธิ์',lv:55},{name:'Apostate',set:'พันธนาการรากทมิฬ',lv:60}],slots=['head','body','legs','main','off'],labels=['หมวก/ฮูด','เสื้อ/ไหล่','กางเกง/รองเท้า','คทา','คัมภีร์'];
const rigs=originals.map(()=>createRig(originals,fitted));
const poses=rigs.map((rig,i)=>rig.pose(i));
const signature=()=>poses.map(p=>JSON.stringify(p));const before=signature();
function draw(i,mask=31,face=1,held=3){const rig=rigs[i],cvs=canvas(460,500),c=cvs.getContext('2d');for(let b=0;b<5;b++)rig.fit[slots[b]]=!!(mask&(1<<b));c.translate(230,475);c.scale(.9*face,.9);rig.draw(c,i,poses[i],{hideStaff:!(held&1),hideBook:!(held&2),empty:held===0});return cvs;}
function measure(c){const {width:w,height:h}=c,a=c.getContext('2d').getImageData(0,0,w,h).data;let left=w,right=0,top=h,bottom=0,n=0,edge=0,hash=2166136261;for(let i=0;i<a.length;i+=4){hash=Math.imul(hash^a[i]^a[i+1]*3^a[i+2]*7^a[i+3]*13,16777619);if(a[i+3]<128)continue;n++;const x=i/4%w,y=Math.floor(i/4/w);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);if(x===0||y===0||x===w-1||y===h-1)edge++;}return{left,right,top,bottom,count:n,edge,hash:hash>>>0};}
const errors=[],cases=[],summary=[];
for(let i=0;i<2;i++){for(const face of [1,-1]){const hashes=new Set();for(let mask=0;mask<32;mask++){const m=measure(draw(i,mask,face));cases.push({i,face,mask,...m});hashes.add(m.hash);if(m.count<6000||m.edge)errors.push({i,face,mask,...m});}if(hashes.size!==32)errors.push({i,face,distinct:hashes.size});for(let held=0;held<3;held++){const m=measure(draw(i,31,face,held));cases.push({i,face,held,...m});if(m.count<6000||m.edge)errors.push({i,face,held,...m});}}
const old=measure(draw(i,0)),full=measure(draw(i,31));summary.push({i,old,full,groundOffset:full.bottom-old.bottom});if(Math.abs(full.bottom-old.bottom)>5)errors.push({i,groundOffset:full.bottom-old.bottom});}
const poseUnchanged=JSON.stringify(signature())===JSON.stringify(before);if(!poseUnchanged)errors.push('pose changed');
// Check that actual original face pixels survive exactly. Sample selected original eye/cheek coordinates using the unchanged anchor.
const facePixels=[];const marks=[[[380,201],[419,201],[396,218],[358,214]],[[390,208],[434,209],[407,225],[365,222]]];
for(let i=0;i<2;i++){const a=draw(i,0),b=draw(i,31),p=poses[i].anchor,l=layers[i],angle=p.a*Math.PI/180;for(const [sx,sy] of marks[i]){const x=(sx-l.neck[0])*l.s,y=(sy-l.neck[1])*l.s,px=Math.round(230+.9*(p.x+x*Math.cos(angle)-y*Math.sin(angle))),py=Math.round(475+.9*(p.y+x*Math.sin(angle)+y*Math.cos(angle)));const aa=a.getContext('2d').getImageData(px-2,py-2,5,5).data,bb=b.getContext('2d').getImageData(px-2,py-2,5,5).data;const difference=Array.from(aa).reduce((n,v,j)=>n+Math.abs(v-bb[j]),0)/aa.length;facePixels.push({i,point:[sx,sy],difference});if(difference>1.5)errors.push({i,point:[sx,sy],difference});}}
const handPixels=[],gripMarks=[[[210,285],[215,299],[460,367],[470,371]],[[175,301],[181,313],[471,378],[484,388]]];
for(let i=0;i<2;i++){
 const a=draw(i,0),b=draw(i,31),l=layers[i];
 for(const [j,[sx,sy]] of gripMarks[i].entries()){
  const right=j<2,p=right?poses[i].right:poses[i].left,origin=right?l.grip:l.tome,angle=p.a*Math.PI/180,x=(sx-origin[0])*l.s,y=(sy-origin[1])*l.s;
  const px=Math.round(230+.9*(p.x+x*Math.cos(angle)-y*Math.sin(angle))),py=Math.round(475+.9*(p.y+x*Math.sin(angle)+y*Math.cos(angle)));
  const aa=a.getContext('2d').getImageData(px-1,py-1,3,3).data,bb=b.getContext('2d').getImageData(px-1,py-1,3,3).data;
  const difference=Array.from(aa).reduce((n,v,k)=>n+Math.abs(v-bb[k]),0)/aa.length;
  handPixels.push({i,point:[sx,sy],difference});if(difference>1.5)errors.push({i,hand:[sx,sy],difference});
 }
}
const capeChecks=[];
for(const [i,points] of [[0,[[400,805],[412,920],[413,1010]]],[1,[[364,800],[380,900],[393,1000]]]]){
 const spec=fitSpec[i],c=fitted[i].cape.getContext('2d');
 for(const [x,y] of points){const px=Math.round(x*spec.scale+spec.dx),py=Math.round(y*spec.scale+spec.dy),alpha=c.getImageData(px,py,1,1).data[3];capeChecks.push({i,point:[x,y],alpha});if(alpha>0)errors.push({i,capeStaff:[x,y],alpha});}
}
$('checks').textContent=JSON.stringify({tested:cases.length,errors,summary,facePixels,handPixels,capeChecks,poseUnchanged,worldScale:scale,cases});
window.fitQA={draw,fitted,poses,originals,sources,checks:JSON.parse($('checks').textContent)};
const grid=$('grid'),mode=new URLSearchParams(location.search).get('view')||'party';
const card=(i,mask,face,held,label)=>{const d=document.createElement('div');d.className='actor';d.append(draw(i,mask,face,held));const cap=document.createElement('p');cap.textContent=label;d.append(cap);return d;};
function row(i,title,states){const s=document.createElement('section');s.className='row';const h=document.createElement('h2');h.textContent=title;s.append(h);const inner=document.createElement('div');inner.className='actors';for(const [m,f,h,label] of states)inner.append(card(i,m,f,h,label));s.append(inner);grid.append(s);return s;}
function renderInteractive(){for(let i=0;i<2;i++){const s=row(i,classes[i].name+' · '+classes[i].set+' Lv.'+classes[i].lv,[[0,1,3,'ชุดต้นฉบับ'],[31,1,3,'ชุดใหม่ทุกช่อง']]);const control=document.createElement('div');control.className='control';let mask=31,side=1,held=3;const repaint=()=>{const a=s.querySelectorAll('.actor')[1];a.replaceChildren(draw(i,mask,side,held),Object.assign(document.createElement('p'),{textContent:'ชุดทดลอง'}));};for(let b=0;b<5;b++){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=true;input.onchange=()=>{mask=input.checked?mask|1<<b:mask&~(1<<b);repaint()};label.append(input,labels[b]);control.append(label);}const turn=document.createElement('button');turn.textContent='กลับด้าน';turn.onclick=()=>{side*=-1;repaint()};control.append(turn);const hands=document.createElement('select');hands.innerHTML='<option value="3">ถือทั้งคู่</option><option value="1">คทาเท่านั้น</option><option value="2">คัมภีร์เท่านั้น</option><option value="0">มือเปล่า</option>';hands.onchange=()=>{held=Number(hands.value);repaint()};control.append(hands);s.append(control);}}
if(mode==='party')renderInteractive();
else if(mode==='showcase'){const s=document.createElement('section');s.className='row';const a=document.createElement('div');a.className='actors';for(let i=0;i<2;i++)a.append(card(i,31,1,3,classes[i].name+' Lv.'+classes[i].lv+' · '+classes[i].set));s.append(a);grid.append(s);}
else if(mode==='slots')for(let i=0;i<2;i++)row(i,classes[i].name+' · แยกชิ้น',slots.map((k,j)=>[1<<j,1,3,labels[j]]));
else if(mode==='mix')for(let i=0;i<2;i++)row(i,classes[i].name+' · ลองสลับ',[[1,1,3,'หมวกใหม่'],[2,1,3,'เสื้อใหม่'],[4,-1,3,'ขาใหม่'],[31,1,1,'คทาเดี่ยว'],[31,1,2,'คัมภีร์เดี่ยว'],[31,-1,0,'มือเปล่า']]);
else if(mode==='detail'){for(let i=0;i<2;i++){const s=document.createElement('section');s.className='row';const h=document.createElement('h2');h.textContent=classes[i].name+' · ซูมตรวจ';s.append(h);const a=document.createElement('div');a.className='actors';const full=draw(i,31);for(const [x,y,w,h,label] of [[145,70,206,245,'หมวก / คอ / ไหล่'],[42,230,319,160,'มือจับ / ข้อมือ / คัมภีร์'],[145,330,195,145,'ชายผ้า / กางเกง / รองเท้า']]){const d=document.createElement('div');d.className='actor';const cropped=canvas(w*2,h*2);cropped.getContext('2d').drawImage(full,x,y,w,h,0,0,cropped.width,cropped.height);d.append(cropped,Object.assign(document.createElement('p'),{textContent:label}));a.append(d);}s.append(a);grid.append(s);}}
else if(mode==='layers'){for(let i=0;i<2;i++){const s=document.createElement('section');s.className='row';const h=document.createElement('h2');h.textContent=classes[i].name;s.append(h);const a=document.createElement('div');a.className='actors';for(const [key,c] of Object.entries(fitted[i])){const d=document.createElement('div');d.className='actor';const min=canvas(220,240);min.getContext('2d').drawImage(c,0,0,220,240);d.append(min,Object.assign(document.createElement('p'),{textContent:key}));a.append(d);}s.append(a);grid.append(s);}}
