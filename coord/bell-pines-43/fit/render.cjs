module.exports=async({jobs,bindings,spec,quick})=>{
 const mk=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
 async function asset(src){const im=new Image();im.src=src;await im.decode();return im}
 window.pineParty=await asset("/pine/keepers.png");window.pineGear=await asset("/pine/gear.png");
 window.pineHands={};
 // Use the 256px grip space. Only the #fff8ef icon matte is transparent.
 for(const [i,k,x,y,size,flip] of [[0,3,770,8,248,1],[0,4,1010,8,245],[1,3,768,256,244],[1,4,1032,285,198],[2,3,757,500,256],[2,4,1010,506,253],[3,3,789,784,200,1],[3,4,789,784,200,1],[4,3,760,991,255],[4,4,1027,1009,224]]){
  const tile=mk(256,256),c=tile.getContext("2d");
  if(flip)c.setTransform(-1,0,0,-1,256,256);
  c.drawImage(pineGear,x,y,size,size,0,0,256,256);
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
  if(i===2&&k===3)push(125*256+133);
  if(i===4&&k===3){push(54*256+184);push(79*256+171)}
  while(todo.length){const n=todo.pop();push(n-1);push(n+1);push(n-256);push(n+256)}
  // Isolate the limbs; the game bow rig draws its own live string.
  if(i===2&&k===3&&d[(125*256+133)*4+3])throw Error("Bow matte");
  if(i===2&&k===3)for(let y=56;y<202;y++)for(let x=0;x<230-y*.86;x++)d[(y*256+x)*4+3]=0;
  c.putImageData(frame,0,0);
  pineHands[bindings[i][k]]=await asset(tile.toDataURL());
 }
 const {paintCharacter}=await import("/src/ui/character-painter.ts");
 const {lookBits}=await import("/src/logic/warrior-look.ts");
 const labels=["Warrior","Mage","Archer","Assassin","Cleric"];
 const slots=["head","body","legs","right-hand","left-hand"];
 const pics=[];
 async function draw(i,f,ids=bindings[i]){
   const gear=Object.fromEntries(slots.map((s,k)=>[s,ids[k]]).filter(([,v])=>v));
   const canvas=mk(388,524);
   await paintCharacter(canvas,{job:jobs[i],appearance:(f?"F":"M")+"01:3:0",gear});
   return canvas;
 }
 for(let f=0;f<2;f++)for(let i=0;i<5;i++)pics.push(await draw(i,f));
 async function sheet(name,list,w=300,h=434){
  const out=mk(w*5,h*list.length/5),c=out.getContext("2d");
  c.textAlign="center";c.imageSmoothingQuality="high";
  list.forEach((im,j)=>{
   const x=(j%5)*w,y=Math.floor(j/5)*h;
   c.fillStyle="#112e2c";c.fillRect(x,y,w,h);
   c.fillStyle="#35524b";c.fillRect(x+3,y+3,w-6,h-6);
   const ratio=Math.min(w/388,(h-24)/524);
   c.drawImage(im,x+(w-388*ratio)/2,y+h-27-524*ratio,388*ratio,524*ratio);
   c.fillStyle="#ffe4a0";c.font="bold 17px Georgia";c.fillText(labels[j%5],x+w/2,y+h-13);
  });
  await save(name+".jpg",out.toDataURL("image/jpeg",.96));
 }
 await sheet("party",pics);
 const old=[
 ["hw-maple-helm","hw-maple-hat","hw-maple-hood","fs-maple-band","hw-maple-hat"],
 Array(5).fill("hw-scarlet-mantle"),Array(5).fill("hw-maple-legs"),
 ["hw-maple-saber","hw-maple-staff","hw-maple-bow","hw-maple-dagger","hw-maple-staff"],
 ["hw-maple-wall","hw-maple-book","hw-maple-quiver","hw-maple-dagger-off","hw-maple-book"]
 ];
 const mix=(i,mask)=>bindings[i].map((a,k)=>mask&(1<<k)?a:old[k][i]);
 for(const [m,file] of [[27,"coat"],[29,"legs"],[30,"hat"]]){
   const list=[];
   for(let f=0;f<2;f++)for(let i=0;i<5;i++)list.push(await draw(i,f,mix(i,m)));
   await sheet(file,list,237,348);
 }

 // Every combination has its own rendered pixels. Fail on a silent slot or collision.
 const report=[],errors=[],shots=[],magic=[],empty=[];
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
     frames[key]=result.toDataURL("image/webp",.93);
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
     const swap=await capture("magic"+m,ids);
     if(m===24)magic.push(swap);
   }
   report.push({actor,frames:Object.keys(frames).length,uniqueLooks:hashes.size,codes:codes.size});
   if(!quick)await window.collect(actor,frames);
   console.log(actor,codes.size,hashes.size);
 }
 await save("detail.jpg",detail.toDataURL("image/jpeg",.97));
 await sheet("no-coat",empty,225,332);
 console.log("warnings",JSON.stringify(errors.slice(0,4)));
 await window.record({report,errors,old,bindings,labels});

}
