// All plates are drawn from independent pieces on the live Cleric II neutral sockets.
// Background artwork and the class defaults never cover an equipped item.
window.build=async function(sources,poses,defaults){
 const [gear,silk,...base]=await Promise.all(sources.map(async src=>{const im=new Image;im.src=src;await im.decode();return im}));
 const canvas=(w=1040,h=1360)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const parts=[[],[]], cache=new Map(), shots={},checks={};
 const rad=Math.PI/180,slots=['head','body','legs','right-hand','left-hand'];
 for(const id of [0,1]){
  const L=defaults[id],P=poses[id],orig=base[id],ink='#21141b';
  const x0=320-L.x,y0=650-L.floor;
  const socket=q=>[L.x+q.x/L.s,L.floor+q.y/L.s];
  const [gx,gy]=socket(P.right),[lx,ly]=socket(P.left),[nx,ny]=socket(P.anchor);
  let c;
  function part(slot,name,joint,draw,kind='set'){
   const frame=canvas();c=frame.getContext('2d',{willReadFrequently:true});c.scale(2,2);c.translate(x0,y0);
   c.lineJoin='round';c.imageSmoothingQuality='high';draw();
   const pixels=c.getImageData(0,0,1040,1360).data;
   let minX=1040,minY=1360,maxX=0,maxY=0,n=0;
   for(let i=3;i<pixels.length;i+=4){if(!pixels[i])continue; const x=(i>>2)%1040,y=Math.floor((i>>2)/1040);
    minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);n++}
   if(!n||minX===0||minY===0||maxX===1039||maxY===1359)throw Error('check bounds '+id+' '+name+' '+[minX,minY,maxX,maxY]);
   const tile=canvas(maxX-minX+1,maxY-minY+1);tile.getContext('2d').drawImage(frame,-minX,-minY);
   const target=joint.split('.').reduce((r,k)=>r[k],P);
   const item={name,slot,kind,joint,x:minX,y:minY,anchor:[+(2*(320+target.x/L.s)-minX).toFixed(2),+(2*(650+target.y/L.s)-minY).toFixed(2)],img:tile.toDataURL()};
   parts[id].push(item);cache.set(item,tile);
  }
  function put(im,box,from,to,scale,angle=0,mask=''){
   c.save();c.translate(...to);c.rotate(angle*rad);c.scale(...(Array.isArray(scale)?scale:[scale,scale]));c.translate(-from[0],-from[1]);
   if(mask)c.clip(new Path2D(mask));
   if(box){const [x,y,r,b]=box;c.drawImage(im,x,y,r-x,b-y,x,y,r-x,b-y)}else c.drawImage(im,0,0);
   c.restore();
  }
  function path(d,color,line=0,border=ink){const p=new Path2D(d);c.fillStyle=color;c.fill(p);if(line){c.lineWidth=line;c.strokeStyle=border;c.stroke(p)}}
  const st=(d)=>put(orig,null,[0,0],[0,0],1,0,d);
  const fallback=(slot,key,joint,draw)=>part(slot,'class-'+key,joint,draw,'class');
  const col=id?'#361a2a':'#173720';
  fallback('body','cape','body',()=>{
   if(id)st('M165 401L230 374 335 291 427 302 505 409 540 551 499 620 453 560 430 449 315 431 219 585 125 583 121 426Z');
   else {path('M163 442Q297 344 308 274L420 271 508 481 433 504 351 529 228 496Z','#f0d4bc',3);
     st('M138 434L204 407 209 485 238 507 231 395 301 345 287 453 259 535 148 503Z M458 381L516 432 537 502 472 535 449 443Z')}
  });
  part('body','mantle','body',()=>put(silk,id?[0,448,505,886]:[0,0,505,430],id?[250,475]:[246,35],id?[354,268]:[350,249],id?[.82,.8]:[.81,.75]));
  // Near and far legs are individually jointed. The robe covers the top of each boot.
  for(const k of ['far','near']){
   const far=k==='far',[fx,fy]=socket(P[k].ankle),j=far?1:0;
   fallback('legs','boot-'+k,k+'.ankle',()=>{
    path('M'+(fx-31)+' '+(fy-40)+' l8 -76 52 0 4 78Z',id?'#412933':'#603938',3);st(L.boots[j]);
   });
   const srcX=id?(far?1066:942):(far?1065:954),floor=id?777:375,bootTop=id?554:155;
   const scale=id?.601:.56,from=[srcX,floor],to=[fx,L.floor-1];
   const split=id?'M1001 400L1008 486 999 546 997 593 998 661 1002 747 1001 790':'M1008 6L1008 110 1012 166 1008 232 1010 295 1013 380';
   const side=split+(far?'L1160 792 1160 0Z':'L850 792 850 0Z');
   const box=id?[848,392,1160,793]:[848,0,1160,392];
   const knee=bootTop+52;
   for (const bottom of [false,true]){
    part('legs',(bottom?'boot-':'trousers-')+k,k+(bottom?'.ankle':'.knee'),()=>{
      c.save();const y=Math.round((to[1]+(knee-floor)*scale)*2)/2;
      c.beginPath();c.rect(120,bottom?y:L.floor-174,420,bottom?650:y-L.floor+174);c.clip();if(!bottom){c.clip(new Path2D('M'+(fx-22)+' '+(L.floor-191)+' h41 l15 51 14 96 -99 0 20 -86Z'));}
      put(gear,box,from,to,[id?.784:.775,scale],0,side);c.restore();
    });
   }
  }
  // Cuff on the arm holding the tome, behind the fingers.
  const sleeveBox=id?[510,520,935,842]:[510,100,930,384];
  const mouth=id?[577,690]:[584,237];
  part('body','rear-sleeve','crook',()=>put(silk,sleeveBox,mouth,[lx+8,ly+3],[-.34,.32],44));
  part('body','far-shoulder','rear',()=>put(silk,id?[950,456,1398,861]:[950,12,1398,411],id?[1314,612]:[1290,167],id?[406,293]:[405,264],[-.235,.205],5));
  part('base','neck','anchor',()=>path('M345 200L406 208 401 267 371 266 346 241Z','#cc7952',3),'base');
  if(id)part('head','cowl-lining','anchor',()=>{
    path('M278 207Q247 227 271 257L309 270 344 291 400 283Q440 278 441 250L423 204Z','#321828',2.4);
    path('M274 216Q291 235 361 267L344 277 283 244Z M405 262L431 221 433 254Z','#691327');
  });
  fallback('body','robe','body',()=>{
    path(id?'M268 325L356 274 446 300 461 483 391 501 351 496 276 519Z':'M303 278L434 269 459 402 439 464 382 432 338 471 278 465Z',id?'#502739':'#fff4e6',3);
    path(id?'M202 297L241 304 283 296 304 320 268 353 212 349Z':'M228 281L270 292 313 283 297 325 250 344 227 318Z',id?'#482934':'#fff1da',2);
    for(const key of ['body','hem','bib','arm','cuff','plume'])st(L[key]);
  });
  const coat=id?[425,393,826,792]:[425,0,826,393];
  const buckle=id?[665,555]:[666,183],waist=id?[388,365]:[389,338];
  part('body','tabard','body',()=>put(gear,coat,buckle,waist,id?[.98,.82]:[.925,.83],0,
    id?'M585 548L697 544 715 576 753 615 748 629 797 696 821 775 740 788 439 790 455 708 500 659 556 612 548 598Z':
       'M582 173L709 173 728 224 763 261 792 305 790 382 623 392 476 373 460 317 541 258Z'));
  part('body','chest','body',()=>{
    const vest=id?[1420,450,1760,866]:[1420,4,1760,418];
    put(silk,vest,id?[1610,790]:[1615,324],waist,id?[.59,.463]:[.55,.45],0,
      id?'M1418 452H1750V767L1682 798 1551 810 1440 788Z':'M1418 10H1750V310L1680 336 1547 339 1432 312Z');
  });
  part('body','belt','body',()=>put(gear,coat,buckle,waist,id?[.89,.86]:[.85,.84],0,
     id?'M599 542Q656 546 699 540L704 563 686 567 685 576 649 576 647 569 592 565Z':'M593 171L642 172 644 162 688 162 689 173 708 172 707 193 686 194 684 202 645 202 643 196 591 194Z'));
  const cuff=[gx+24,gy+8],sx=id?.408:.32;

  for(const upper of [true,false]){
   const divider=id?732:766;
   const box=[...sleeveBox];box[upper?0:2]=divider;
   part('body',upper?'upper-arm':'forearm',upper?'shoulder':'elbow',()=>put(silk,box,mouth,cuff,[sx,id?.414:.35],id?10:9));
  }
  part('body','wrist','right',()=>{
    c.translate(gx,gy);c.rotate(12*rad);
    path('M4 -16L25 -16Q38 -12 34 6Q35 19 24 22L7 20Z','#4f302b',3);
    path('M13 -17Q28 -5 15 20L23 22Q37 0 21 -17Z',id?'#ad6b49':'#dc993c',1.6);
    path('M18 -14Q25 -7 23 3L27 1Q27 -9 20 -14Z','#ffecb2');
  });
  part('body','shoulder','shoulder',()=>put(silk,id?[950,456,1398,861]:[950,12,1398,411],id?[1314,612]:[1290,167],id?[344,293]:[342,263],id?[.335,.27]:[.309,.267],id?6:14));

  fallback('head','hat','anchor',()=>st(id?'M214 45L503 24 531 221 482 238 454 260 410 273 376 260 328 276 241 267 229 209Z':L.head));
  const hood=[12,403,400,789];
  part('head','headdress','anchor',()=>{
    if(id){put(gear,hood,[290,512],[411,99],[.77,.72],0,'M10 401H400V788L343 781 315 700 301 681 265 691 187 708 146 772 12 776Z');
    }else put(gear,[10,0,403,400],[242,12],[332,-11],[.485,.47],-8);
  });
  // Preserve the original face and hair for each class, independently of clothes.
  part('base','face','anchor',()=>{
    const face=id?'M253 226Q299 162 327 138L370 109 399 103 383 83 344 75 327 74 319 60 371 49 478 68 506 174 503 220 448 230 442 233 424 248 397 253 369 246 354 237 345 233 321 229 305 242 280 236Z':
     'M247 162L263 152 271 141 277 132 282 122 288 112 282 81Q309 103 330 88L350 86 327 76Q365 45 408 81L469 122 494 197 427 237Q402 254 354 232L337 231 302 230 256 216Z';
    if(!id){path('M255 112Q271 127 289 111L301 140Q268 153 255 112Z','#cd753a',2.5);path('M261 120Q273 129 285 119L290 132Q274 141 261 120Z','#ffcb75');}
    st(face);
  },'base');
  if(id)part('head','hood-rim','anchor',()=>put(gear,hood,[290,512],[411,99],[.77,.72],0,'M30 543L76 429 190 405 355 410 402 570 374 565 346 547 303 555 270 543 242 543 207 566 159 634 108 687 75 702 8 650Z'));
  fallback('left-hand','book','left',()=>st(L.book));
  part('left-hand','book','left',()=>put(gear,id?[1600,403,1982,792]:[1600,0,1982,397],id?[1804,694]:[1800,286],[lx,ly],id?.35:.331,-14));
  part('base','fingers','left',()=>{
    c.save();c.translate(lx,ly);c.fillStyle='#52322b';c.strokeStyle=ink;c.lineWidth=2.4;c.beginPath();c.ellipse(1,4,24,15,-.32,0,6.29);c.fill();c.stroke();c.restore();
    put(orig,null,L.tome,[lx,ly],1,0,id?'M441 380Q448 364 460 365L469 362 474 355Q485 353 497 369L497 384Q487 402 466 399L449 393Z':L.fingers)
  },'base');
  fallback('right-hand','staff','right',()=>{st(L.staff);if(id)st(L.lamp)});
  // Align the long axis before making the two cuts on the straight shaft.
  const lean=id?-4:-6.4,angle=id?-39.5:-43,scaleStaff=id?.585:.62;
  const [tx,ty]=id?[1204,775]:[1216,377],cx=id?12:3.5;
  const wandBox=id?[1171,383,1598,793]:[1171,0,1598,383];
  const lineCanvas=canvas(420,600),main=c;
  c=lineCanvas.getContext('2d');c.imageSmoothingQuality='high';
  put(gear,wandBox,[tx,ty],[200+cx,570],1,angle,id?'M1171 383H1598V492L1503 496 1474 486 1451 486 1445 519 1430 539 1416 619 1398 793H1171Z':'');
  c=main;
  const stretch=(L.floor-(id?42:10))/Math.cos(lean*rad)-scaleStaff*(id?475:494);
  function pole(fn){c.save();c.translate(gx,gy);c.rotate(lean*rad);c.translate(0,(L.floor-gy-3)/Math.cos(lean*rad));c.scale(scaleStaff,scaleStaff);fn();c.restore()}
  const splice=id?112:148,gap=stretch/scaleStaff;
  part('right-hand','shaft','right',()=>pole(()=>c.drawImage(lineCanvas,156,570-splice-1,88,2,-44,-splice-gap-2,88,gap+4)));
  part('right-hand','finial','right',()=>pole(()=>c.drawImage(lineCanvas,0,0,420,570-splice,-200,-570-gap,420,570-splice)));
  if(id)part('right-hand','lantern','right',()=>pole(()=>{
    const a=angle*rad,x=1492-tx,y=493-ty;
    c.translate(cx+x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)-gap);
    c.rotate(-lean*rad);
    path('M-9 -12Q-3 -18 8 -10L9 18 4 25 -8 21Z','#ac653e',3);
    put(gear,wandBox,[1492,493],[0,0],1,0,'M1476 486L1500 487 1514 529 1556 553 1559 652 1430 652 1438 549 1469 530Z');
  }));
  part('right-hand','ferrule','right',()=>pole(()=>c.drawImage(lineCanvas,0,570-splice,420,splice+30,-200,-splice,420,splice+30)));
  part('base','grip','right',()=>{
    c.save();c.translate(gx,gy);path('M-18 -9 Q-19 -23 -1 -22 16 -27 20 -11L17 16Q2 24 -14 20Z','#583327',2);c.restore();
    put(orig,null,L.grip,[gx,gy],1.04,0,id?'M151 286L172 278 184 281 194 279Q204 287 201 307L191 324 166 329 154 314Z':'M187 273L203 265 214 267 223 265Q237 266 230 298L223 310 206 314 192 312Z');
  },'base');
 }
 function compose(id,mask,mirror=false){
   const out=canvas(),c=out.getContext('2d');
   if(mirror){c.translate(out.width,0);c.scale(-1,1)}
   for(const p of parts[id])if(p.kind==='base'||(p.kind==='set')===!!(mask&(1<<slots.indexOf(p.slot))))c.drawImage(cache.get(p),p.x,p.y);
   return out;
 }
 function sheet(name,picks,w,h,bg=true){
  const out=canvas(w*picks.length,h),c=out.getContext('2d');c.imageSmoothingQuality='high';
  if(bg){c.fillStyle='#f8f3e8';c.fillRect(0,0,out.width,h)}
  picks.forEach(([id,mask,flip],i)=>c.drawImage(compose(id,mask,flip),i*w,0,w,h));
  shots[name]=out.toDataURL();
 }
 sheet('pair',[[0,31],[1,31]],520,680);
 sheet('mix',[[0,0],[0,2],[0,29],[1,0],[1,2],[1,29]],315,412);
 // Review sheets use exactly the same images and z order as the interactive viewer.
 const fitted=[['headdress','hood-rim'],['chest','belt'],['shoulder'],['mantle'],['upper-arm','forearm','wrist'],['grip'],['trousers-near','trousers-far','boot-near','boot-far'],['tabard'],['shaft','finial','ferrule','lantern'],['book']];
 const atlas=canvas(1600,680),ctx=atlas.getContext('2d');ctx.fillStyle='#f7f1e6';ctx.fillRect(0,0,1600,680);
 ctx.imageSmoothingQuality='high';
 for(let id=0;id<2;id++) {
  for(const [k,keys] of fitted.entries()){
   const group=parts[id].filter(p=>keys.includes(p.name));
   const left=Math.min(...group.map(p=>p.x)),top=Math.min(...group.map(p=>p.y)),right=Math.max(...group.map(p=>p.x+cache.get(p).width)),bottom=Math.max(...group.map(p=>p.y+cache.get(p).height));
   const cw=k===8?260:155,cx=(k<8?k*155+77.5:k===8?1340:1514),cy=id*340+167;
   ctx.save();ctx.translate(cx,cy);
   if(k===8)ctx.rotate(.5);
   const z=Math.min((k===8?212:cw-12)/(right-left),(k===8?291:246)/(bottom-top),k===5?.75:1.15);
   ctx.scale(z,z);ctx.translate(-(left+right)/2,-(top+bottom)/2);
   for(const p of group)ctx.drawImage(cache.get(p),p.x,p.y);ctx.restore();
  }
  shots[(id?'apostate':'dawn')+'/complete']=compose(id,31).toDataURL();
 }
 shots['pieces']=atlas.toDataURL();
 checks.combinations=0;checks.switches=0;checks.mirror=0;
 checks.setLayers=parts.map(ps=>ps.filter(p=>p.kind==='set').length);
 const selected=(i,m)=>parts[i].filter(p=>p.kind==='base'||(p.kind==='set')===!!(m&(1<<slots.indexOf(p.slot))));
 const pixels=(i,m,f)=>{const out=canvas(260,340);const ct=out.getContext('2d',{willReadFrequently:true});ct.drawImage(compose(i,m,f),0,0,260,340);return ct.getImageData(0,0,260,340).data};
 for(let i=0;i<2;i++){
   const snapshots=[];
   for(let m=0;m<32;m++){
     const pick=selected(i,m),a=pixels(i,m,false),b=pixels(i,m,true);
     snapshots.push(a);checks.combinations+=2;
     for(const key of slots)if(!pick.some(p=>p.slot===key))throw Error('Empty slot '+key);
     for(const key of ['face','grip','fingers'])if(pick.filter(p=>p.name===key).length!==1)throw Error('Base '+key);
     let err=0,n=0;for(let y=0;y<340;y++)for(let x=0;x<260;x++){
      const alpha=a[(y*260+x)*4+3];if(alpha>127)n++;
      err+=Math.abs(alpha-b[(y*260+259-x)*4+3]);
     }
     if(n<14000||err/(340*260)>2)throw Error('Mirror '+i+' '+m+' '+n+' '+err);
     checks.mirror++;
   }
   checks.minPixels??={};
   for(let m=0;m<32;m++)for(let s=0;s<5;s++){
    const other=m^(1<<s);
    const rest=mask=>selected(i,mask).filter(p=>p.slot!==slots[s]).map(p=>p.name).join(',');
    if(rest(m)!==rest(other))throw Error('Slot overlap');
    let n=0;const a=snapshots[m],b=snapshots[other];
    for(let k=0;k<a.length;k+=4)if(Math.abs(a[k]-b[k])+Math.abs(a[k+1]-b[k+1])+Math.abs(a[k+2]-b[k+2])+Math.abs(a[k+3]-b[k+3])>25)n++;
    if(n<100)throw Error('Invisible change '+i+' '+slots[s]);
    checks.minPixels[slots[s]]=Math.min(n,checks.minPixels[slots[s]]??Infinity);checks.switches++;
   }
 }
 return {parts,shots,checks};
};
