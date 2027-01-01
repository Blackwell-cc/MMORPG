module.exports=async({jobs,bindings,spec,quick})=>{
 const mk=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
 async function asset(src){const im=new Image();im.src=src;await im.decode();return im}
 window.stormGear=await asset("/storm/gear.png");
 window.stormHands={};
 // Key out only the connected paper, leaving the ivory mantle intact.
 const atlas=mk(stormGear.width,stormGear.height),ctx=atlas.getContext("2d");
 ctx.drawImage(stormGear,0,0);
 const W=atlas.width,H=atlas.height,rgba=ctx.getImageData(0,0,W,H),pixels=rgba.data;
 const queue=[0,922+291*W,207+856*W];
 while(queue.length){
   const n=queue.pop(),p=n*4;
   if(n<0||n>=W*H||!pixels[p+3]||pixels[p]+pixels[p+1]+pixels[p+2]<495)continue;
   pixels[p+3]=0;queue.push(n+1,n-1,n+W,n-W);
 }
 ctx.putImageData(rgba,0,0);window.stormGear=atlas;
 // Use the 256px grip space. Only the #fff8ef icon matte is transparent.
 for(const [i,k,x,y,size,flip] of [[0,3,756,5,248,1],[0,4,1009,12,241],[1,3,761,253,255],[1,4,1024,281,220],[2,4,1014,510,248],[3,3,768,755,241,1],[3,4,768,755,241,1],[4,3,746,985,258],[4,4,1025,1005,232]]){
  const tile=mk(256,256),c=tile.getContext("2d");
  if(flip)c.setTransform(-1,0,0,-1,256,256);
  c.drawImage(stormGear,x,y,size,size,0,0,256,256);
  const frame=c.getImageData(0,0,256,256),d=frame.data;
  // Flood only connected exterior regions so ivory highlights stay opaque.
  const todo=[],seen=new Uint8Array(65536);
  function push(n){
   if(n<0||n>=65536||seen[n])return;
   seen[n]=1;
   const j=n*4;
   if(d[j]+d[j+1]+d[j+2]<397 && d[j+3]>0)return;
   todo.push(n);d[j+3]=0;
  }
  for(let t=0;t<256;t++){push(t);push(65280+t);push(t*256);push(t*256+255)}

  // Enclosed matte on both sides of the suspended Cleric crystal.
  if(i===4&&k===3){push(80*256+141);push(74*256+189)}
  while(todo.length){const n=todo.pop();push(n-1);push(n+1);push(n-256);push(n+256)}
  if(i===4&&k===3){
    // The atlas is antialiased against ivory. Remove pale edge speckles
    // only at the ink/air boundary, leaving interior highlights intact.
    for(let n=0;n<65536;n++){
      const j=4*n;
      if(!d[j+3]||![-256,-1,1,256].some(offset=>!d[j+4*offset+3]))continue;
      const paper=Math.min(d[j],d[j+1],d[j+2]);
      if(paper<30)continue;
      d[j+3]=Math.round(d[j+3]*(255-paper)/255);
      for(let t=0;t<3;t++)d[j+t]=Math.max(0,d[j+t]-paper+12);
    }
    // Probe both sides of the gem, its solid centre, and the ivory shaft.
    for(const [u,v,solid] of [[141,80,false],[189,74,false],[162,76,true],[76,181,true]]){
      if(solid?d[4*(u+256*v)+3]<241:d[4*(u+256*v)+3]!==0)throw Error("Cleric staff alpha at "+u+","+v);
    }
  }
  c.putImageData(frame,0,0);c.resetTransform();
  if(i===4&&k===3)c.clearRect(0,0,64,18);
  if(i===1&&k===3)c.clearRect(0,0,54,8);
  if(i===0&&k===3)c.clearRect(0,0,133,8);
  if(i===3)c.clearRect(0,0,146,16);
  await save("hand-"+i+"-"+k+".png",tile.toDataURL());
  stormHands[bindings[i][k]]=await asset(tile.toDataURL());
 }
 const {visibleThroat,changedPixels}=await import("/storm-probes.mjs");
 const {paintCharacter}=await import("/src/ui/character-painter.ts");
 const {lookBits}=await import("/src/logic/warrior-look.ts");
 const labels=["Warrior","Mage","Archer","Assassin","Cleric"];
 const slots=["head","body","legs","right-hand","left-hand"];
 const pics=[];
 async function draw(i,f,ids=bindings[i],tone=0){
   const gear=Object.fromEntries(slots.map((s,k)=>[s,ids[k]]).filter(([,v])=>v));
   const canvas=mk(388,524);
   await paintCharacter(canvas,{job:jobs[i],appearance:(f?"F":"M")+"01:3:"+tone,gear});
   return canvas;
 }
 const camera=[];
 for(let f=0;f<2;f++)for(let i=0;i<5;i++){
   window.headAudit=[];
   pics.push(await draw(i,f));
   camera.push({worn:window.headAudit});
 }
 async function sheet(name,list,w=300,h=434){
  const out=mk(w*5,h*list.length/5),c=out.getContext("2d");
  c.textAlign="center";c.imageSmoothingQuality="high";
  list.forEach((im,j)=>{
   const x=(j%5)*w,y=Math.floor(j/5)*h;
   c.fillStyle="#101e30";c.fillRect(x,y,w,h);
   c.fillStyle="#324b5b";c.fillRect(x+3,y+3,w-6,h-6);
   const ratio=Math.min(w/388,(h-24)/524);
   c.drawImage(im,x+(w-388*ratio)/2,y+h-27-524*ratio,388*ratio,524*ratio);
   c.fillStyle="#ffe4a0";c.font="bold 17px Georgia";c.fillText(labels[j%5],x+w/2,y+h-13);
  });
  await save(name+".jpg",out.toDataURL("image/jpeg",.96));
 }
 await sheet("party",pics);
 const bareHeads=[];
 for(let f=0;f<2;f++)for(let i=0;i<5;i++){
   window.headAudit=[];
   const im=await draw(i,f,[null,...bindings[i].slice(1)]);
   const view=camera[i+5*f];
   view.bare=window.headAudit;
   for(const passes of [view.worn,view.bare]){
     if(passes.length!==2 || passes.some(t=>Math.abs(t.scale-1)>.001||Math.abs(t.y-228)>1))
       throw Error("Head camera "+jobs[i]+JSON.stringify(passes));
   }
   bareHeads.push(im);
 }
 window.headAudit=null;
 await sheet("uncovered",bareHeads,260,378);
 if(quick)return;
 // Confirm the open staff crown reads on dark and light ground.
 const close=mk(960,340),cc=close.getContext("2d");
 for(const [index,bg] of ["#0c1829","#31534e","#e8c689"].entries()){
   const x=320*index;
   cc.fillStyle=bg;cc.fillRect(x,0,320,340);
   cc.drawImage(pics[4],0,85,120,128,x,0,320,340);
 }
 await save("staff.png",close.toDataURL());
 const tones=[];
 for(let f=0;f<2;f++)for(let i=0;i<5;i++)tones.push(await draw(i,f,bindings[i],3));
 await sheet("tone3",tones,237,348);
 const old=Array.from({length:5},(_,k)=>jobs.map(job=>"bp-"+job+"-"+k));
 const mix=(i,mask)=>bindings[i].map((a,k)=>mask&(1<<k)?a:old[k][i]);
 for(const [m,file] of [[0,"pine"],[27,"coat"],[29,"legs"],[30,"hat"]]){
   const list=[];
   for(let f=0;f<2;f++)for(let i=0;i<5;i++)list.push(await draw(i,f,mix(i,m)));
   await sheet(file,list,237,348);
 }

 // Every combination has its own rendered pixels. Fail on a silent slot or collision.
 const report=[],errors=[],empty=[];
 const swaps=[];
 const detail=mk(1800,640),d=detail.getContext("2d");
 d.imageSmoothingQuality="high";
 for(let i=0;i<5;i++)for(let f=0;f<2;f++){
   const g=jobs[i],actor=g+"-"+(f?"F":"M");
   const ref=pics[i+5*f], x=360*i,y=320*f;
   d.fillStyle="#102a28";d.fillRect(x,y,360,320);
   d.fillStyle="#425d53";d.fillRect(x+3,y+3,354,314);
   d.drawImage(ref,16,14,356,285,x+3,y+3,354,283);
   d.font="bold 16px Georgia";d.textAlign="center";d.fillStyle="#ffe4a0";
   d.fillText(labels[i],x+180,y+306);
   // V99g, portrait at 388x524. These boxes belong to this framing only.
   const throatBox=[[185,228],[196,222],[145,222],[153,222],[184,222]][i];
   const neck=[],eyes=[],covered=[];
   for(let m=0;m<32;m++){
     if(m&2){
       const ids=mix(i,m),box=[...throatBox,54,32];
       const visible=await visibleThroat(()=>draw(i,f,ids),box);
       // Pine's closed hood and scarf cover the throat intentionally. Check
       // coverage on the worn frame and the skin underneath on removal.
       if(["bp-assassin-0","bp-archer-0"].includes(ids[0])){
         const bare=[null,...ids.slice(1)];
         const exposed=await visibleThroat(()=>draw(i,f,bare),box);
         const normal=await draw(i,f,ids);
         const joint=normal.getContext("2d").getImageData(throatBox[0]+15,throatBox[1]+9,18,11).data;
         const holes=joint.filter((v,k)=>k%4===3&&v<245).length;
         if(visible>=exposed||holes||exposed<60)errors.push([actor,m,"closed neck",visible,holes,exposed]);
         covered.push({holes,exposed});
       }else{
         neck.push(visible);
         if(visible<60)errors.push([actor,m,"covered throat",visible]);
       }
     }
     if(g==="assassin" && (m&1)){
       const worn=mix(i,m);
       const changed=changedPixels(await draw(i,f,[null,...worn.slice(1)]),await draw(i,f,worn),[185,174,77,35]);
       eyes.push(changed);
       if(changed)errors.push([actor,m,"temple mask over eyes",changed]);
     }
   }
   console.log(actor,Math.min(...neck),Math.max(...neck),eyes.length);
   const frames={},codes=new Set(),hashes=new Set();
   async function capture(key,ids,im){
     const loadout=Object.fromEntries(slots.map((s,k)=>[s,ids[k]]).filter(([,v])=>v));
     const code=lookBits(loadout);
     if(codes.has(code))errors.push([actor,key,"slot code repeated",ids]);
     codes.add(code);
     const result=im??await draw(i,f,ids);
     const data=result.getContext("2d").getImageData(0,0,388,524).data;
     let count=0,edge=0;
     for(let n=3;n<data.length;n+=4)if(data[n]>127){
       count++;
       const px=(n>>2)%388,py=(n>>2)/388|0;
       if(px===0||px===387||py===0||py===523)edge++;
     }
     if(count<15000||edge)errors.push([actor,key,"opaque/edge",count,edge]);
     const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",data));
     const hex=Array.from(hash,x=>x.toString(16).padStart(2,"0")).join("");
     if(hashes.has(hex))errors.push([actor,key,"identical pixels",ids]);
     hashes.add(hex);
     frames[key]=true;
     return result;
   }
   for(let m=0;m<32;m++)await capture(m,mix(i,m),m===31?ref:null);
   for(let k=0;k<5;k++){
     const ids=bindings[i].slice();ids[k]=null;
     const out=await capture("off"+k,ids);
     if(k===1)empty[5*f+i]=out;
   }
   await capture("none",Array(5).fill(null));
   await capture("free",[...bindings[i].slice(0,3),null,null]);
   if(i===1||i===4)for(const m of [8,16,24]){
     const other=bindings[i===1?4:1],ids=bindings[i].map((id,k)=>m&(1<<k)?other[k]:id);
     const sw=await capture("magic"+m,ids);if(m===24)swaps[2*f+(i===4?1:0)]=sw;
   }
   report.push({actor,headScale:camera[i+5*f].worn[1].scale,bareScale:camera[i+5*f].bare[1].scale,neck:{samples:neck.length,min:Math.min(...neck),max:Math.max(...neck)},covered:covered.length?{samples:covered.length,maxHoles:Math.max(...covered.map(c=>c.holes)),minUnder:Math.min(...covered.map(c=>c.exposed))}:undefined,eyeChanges:eyes.length?{samples:eyes.length,max:Math.max(...eyes)}:undefined,frames:Object.keys(frames).length,uniqueLooks:hashes.size,codes:codes.size});
   console.log(actor,codes.size,hashes.size);
 }
 await save("detail.jpg",detail.toDataURL("image/jpeg",.97));
 await sheet("no-coat",empty,225,332);
 const shared=mk(4*300,432),q=shared.getContext("2d");
 swaps.forEach((im,j)=>{
   q.fillStyle="#101e30";q.fillRect(300*j,0,300,432);
   q.fillStyle="#324b5b";q.fillRect(300*j+3,3,294,426);
   q.drawImage(im,300*j,0,300,405);
   q.textAlign="center";q.fillStyle="#ffe4a0";q.font="bold 16px Georgia";
   q.fillText(j%2?"Cleric  /  Mage staff + book":"Mage  /  Cleric staff + book",300*j+150,417);
 });
 await save("shared.jpg",shared.toDataURL("image/jpeg",.96));
  const sleeves=mk(1800,600),sc=sleeves.getContext("2d");
 pics.forEach((im,j)=>{
   const x=(j%5)*360,y=Math.floor(j/5)*300;
   sc.fillStyle="#101e30";sc.fillRect(x,y,360,300);
   sc.fillStyle="#324b5b";sc.fillRect(x+3,y+3,354,294);
   sc.drawImage(im,8,182,372,274,x+3,y+3,354,261);
   sc.textAlign="center";sc.fillStyle="#ffe4a0";sc.font="bold 16px Georgia";sc.fillText(labels[j%5],x+180,y+286);
 });
 await save("sleeves.jpg",sleeves.toDataURL("image/jpeg",.97));
 if(errors.length)console.error(JSON.stringify(errors.slice(0,4)));
 await window.record({report,errors,old,bindings,labels});

}
