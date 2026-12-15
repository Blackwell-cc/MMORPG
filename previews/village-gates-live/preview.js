"use strict";
(async function(){
  const $=q=>document.querySelector(q);
  const canvas=$("#scene"), ctx=canvas.getContext("2d");
  const {town,tiles,sprites,actors,cast,field}=sceneData;
  const {directions,captions,samples,routes}=walkReview;
  const gates=town.links, world=compileCollision(town,town.defs);
  const ranges={"meadow-gate":field,...samples};
  const trials=Object.keys(samples);
  const paintDir="../../packages/client/public/art/";
  const kit="../../art/final/village-gates-live/";
  const player={x:3840,y:2280,level:3};
  const images=new Map();
  const dirFiles=["north","east","south","west"];
  const modeControls=["four","map","walk"];
  const keys=new Set();
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const calm=matchMedia("(prefers-reduced-motion: reduce)");
  const sceneObjects=[...town.props.map(p=>({...p,s:sprites[p.id]})),
    ...actors.map(a=>({...a,s:{...cast[a.sprite],layer:"depth",shadow:[48,12]}}))].sort((a,b)=>a.y-b.y);
  const sceneWidth=town.width,sceneHeight=town.height;
  const gateName=g=>g.label.replace(/^ทางไป/,"");
  let index=0,mode="four",showEdges=false,travel=null,click=null,view,dirty=true;
  let walked=0,moving=false,facing=1,w,h,dpr,oldTime=0,scale=1;
  function load(file) {
    if(images.has(file))return;
    const im=new Image();
    im.src=file.startsWith("gates/")?kit+file.slice(6):file.startsWith("warrior/")?
      paintDir+"v62/"+file:paintDir+"v69/"+file;
    images.set(file,im);
  }
  for(const t of tiles)load(t.file);
  for(const o of sceneObjects)load(o.s.file);
  ["prop-shadow.png","warrior/run.png","warrior/idle.png"].forEach(load);
  const buttons=gates.map((g,i)=>{
    const b=document.createElement("button");
    b.innerHTML='<img alt="" src="'+kit+dirFiles[i]+'.png"><span><small>'+directions[i]+'</small><b>'+gateName(g)+'</b></span><i></i>';
    b.onclick=()=>go(i);
    $(".gates").append(b);
    return b;
  });
  function levelUpdate(){
    player.level=Number($("#lv").value);
    $("#level").textContent="Lv. "+player.level;
    gates.forEach((g,i)=>{
      const r=ranges[g.id],s=gateStatus(player.level,r);
      const b=buttons[i];b.style.setProperty("--level",s.ink);
      b.querySelector("i").textContent="Lv. "+r.join("–");
      b.setAttribute("aria-label",directions[i]+" "+gateName(g)+" มอนสเตอร์เลเวล "+r.join(" ถึง ")+" "+s.text+(g.to?"":" ยังไม่เปิด เลเวลทดลอง"));
    });
    dirty=true;
  }
  function setMode(m){
    mode=m;canvas.dataset.mode=m;travel=null;click=null;moving=false;keys.clear();dirty=true;
    for(const id of modeControls)$("#"+id).setAttribute("aria-pressed",String(id===mode));
    buttons.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===index&&mode==="walk")));
    $("#here").hidden=true;
    $("#help").textContent=mode==="four"?"เลื่อนระดับตัวละครเพื่อเทียบสี • ตัวเลขของสามเขตที่ยังไม่เปิดเป็นค่าทดลอง":
      mode==="map"?"เส้นประเริ่มที่ลานน้ำพุ • เลือกประตูเพื่อดูจุดเดินเข้าใกล้ ๆ":
      "WASD หรือคลิกขวาเพื่อเดิน • กด M ดูผัง • ตัวอย่างนี้หยุดที่วงประตู";
    $("#auto").textContent="เดินจากลาน";
    $("#auto").title="ไป"+gateName(gates[index]);
    if(mode==="walk")canvas.focus({preventScroll:true});
  }
  function place(x,y){player.x=x;player.y=y;walked=0;facing=1}
  function go(i){
    index=i;
    const p=gates[i].arrive;
    place(p.x,p.y);if(gates[i].id==="steps-gate")facing=-1;setMode("walk");
    if(w<620)window.scrollTo({top:0});
  }
  function start(i){
    index=i;
    place(3840,2280);setMode("walk");
    travel=routes[i].slice(1);
    $("#auto").textContent="หยุดเดิน";
    $("#help").textContent="เดินจากลานไป"+gateName(gates[i])+"  ·  "+captions[i]+"  ·  กด WASD เพื่อบังคับเอง";
  }
  function stop(){
    travel=click=null;$("#auto").textContent="เดินจากลาน";
    $("#help").textContent="WASD หรือคลิกขวาเพื่อเดิน • กด M ดูผัง • ตัวอย่างนี้หยุดที่วงประตู";
  }
  $("#auto").onclick=()=>travel?stop():start(index);
  $("#center").onclick=()=>{place(3840,2280);setMode("walk")};
  $("#collide").onclick=()=>{$("#collide").setAttribute("aria-pressed",String(showEdges=!showEdges));dirty=true};
  $("#lv").oninput=levelUpdate;
  for(const id of modeControls)$("#"+id).onclick=()=>setMode(id);
  window.addEventListener("keydown",e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.code==="KeyM"&&!e.repeat)setMode(mode==="map"?"walk":"map");
    if(["KeyW","KeyA","KeyS","KeyD"].includes(e.code)){
      if(mode!=="walk")setMode("walk");
      stop();keys.add(e.code);
    }
  });
  window.addEventListener("keyup",e=>keys.delete(e.code));
  window.addEventListener("blur",()=>keys.clear());
  canvas.oncontextmenu=e=>e.preventDefault();
  function cells(){
    const cols=w<620?1:2,rows=4/cols;
    return gates.map((g,i)=>({x:(i%cols)*w/cols,y:Math.floor(i/cols)*h/rows,width:w/cols,height:h/rows}));
  }
  canvas.onpointerdown=e=>{
    const box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
    if(mode==="four")return go(cells().findIndex(c=>x>=c.x&&x<c.x+c.width&&y>=c.y&&y<c.y+c.height));
    const tx=x/scale+view.x,ty=y/scale+view.y;
    if(mode==="map"){
      const n=gates.findIndex(g=>Math.hypot(tx-g.x,ty-g.y)<Math.max(590,80/scale));
      if(n>=0)return go(n);
      return;
    }
    if(e.button===2||e.pointerType==="touch"||e.button===0){
      stop();click=[tx,ty];canvas.focus({preventScroll:true});
    }
  };
  function move(dt){
    const dest=travel?.[0]??click;
    let dx=dest?dest[0]-player.x:+keys.has("KeyD")-keys.has("KeyA");
    let dy=dest?dest[1]-player.y:+keys.has("KeyS")-keys.has("KeyW");
    const len=Math.hypot(dx,dy);
    moving=false;
    if(len>0){
      const step=Math.min(sceneData.player.walkSpeed*dt,dest?len:Infinity);
      const p=moveBody(world,player.x,player.y,dx/len*step,dy/len*step,sceneData.player.bodyRadius);
      const d=Math.hypot(p.x-player.x,p.y-player.y);
      moving=d>.01;
      if(Math.abs(dx)>.01)facing=Math.sign(dx);
      player.x=p.x;player.y=p.y;walked+=d;
      if(dest&&step>0&&d<.01)stop();
    }
    if(dest&&Math.hypot(dest[0]-player.x,dest[1]-player.y)<.1){
      if(travel?.length>1)travel.shift();else stop();
    }
    const g=gates.find(g=>Math.hypot(g.x-player.x,g.y-player.y)<=g.radius);
    const here=$("#here");
    here.hidden=!g;
    if(g){
      const s=gateStatus(player.level,ranges[g.id]);
      const text=gateName(g)+"  ·  "+s.text+"  ·  "+(g.to?"ถึงวงประตูแล้ว":"ยังไม่เปิดเส้นทาง");
      if(here.textContent!==text)here.textContent=text;
      here.style.color=s.ink;
    }
  }
  function hero(){
    ctx.save();ctx.translate(player.x,player.y);
    ctx.drawImage(images.get("prop-shadow.png"),-49,-12,98,24);
    ctx.scale(facing,1);
    const frame=Math.floor(walked/214*8)%8;
    if(moving)ctx.drawImage(images.get("warrior/run.png"),(frame%4)*424,Math.floor(frame/4)*512,424,512,-57,-124,114,138);
    else ctx.drawImage(images.get("warrior/idle.png"),-47.5,-124,95,138);
    ctx.restore();
  }
  function prop(o){
    const {x,y,s}=o,k=s.worldHeight/s.cell[1];
    ctx.save();ctx.translate(x,y);if(o.flip)ctx.scale(-1,1);
    if(mode==="walk"&&!o.id?.endsWith("-gate")&&player.y<y&&Math.abs(player.x-x)<s.worldWidth*.33&&y-player.y<s.worldHeight*.84)ctx.globalAlpha=.53;
    ctx.drawImage(images.get(s.file),-s.anchor[0]*k,-s.anchor[1]*k,s.worldWidth,s.worldHeight);ctx.restore();
  }
  function drawWorld(v,z,time,showHero,miniature=false){
    const right=v.x+v.width,btm=v.y+v.height;
    for(const t of tiles)if(t.x<=right&&t.y<=btm&&t.x+t.worldWidth>=v.x&&t.y+t.worldHeight>=v.y){
      ctx.drawImage(images.get(t.file),t.x-.51/z,t.y-.51/z,t.worldWidth+1.02/z,t.worldHeight+1.02/z);
    }
    const visible=sceneObjects.filter(o=>(miniature!=="export"||!o.sprite)&&o.x+o.s.worldWidth>=v.x&&o.x-o.s.worldWidth<=right&&o.y+120>=v.y&&o.y-o.s.worldHeight<=btm);
    for(const o of visible)if(o.s.layer==="water")prop(o);
    for(const o of visible)if(o.s.shadow){
      const [a,b]=o.s.shadow;
      ctx.drawImage(images.get("prop-shadow.png"),o.x-a,o.y-b,a*2,b*2);
    }
    for(const o of visible)if(o.s.layer==="deck")prop(o);
    const clock=calm.matches?0:time;
    if(!miniature)paintVillage(ctx,"floor",gates,v,player,z,clock,ranges,trials);
    if(travel&&!miniature)route([[player.x,player.y],...travel],z);
    let pending=showHero;
    for(const o of visible)if(o.s.layer==="depth"){
      if(pending&&o.y>player.y){hero();pending=false}
      prop(o);
    }
    if(pending)hero();
    if(showEdges){
      ctx.save();ctx.fillStyle="#ff406560";ctx.strokeStyle="#ff315b";ctx.lineWidth=1.5/z;
      for(const c of world.circles){ctx.beginPath();ctx.arc(c.x,c.y,c.r,0,7);ctx.fill();ctx.stroke()}
      for(const b of world.rects){ctx.fillRect(b.x0,b.y0,b.x1-b.x0,b.y1-b.y0);ctx.strokeRect(b.x0,b.y0,b.x1-b.x0,b.y1-b.y0)}
      for(const g of gates){ctx.beginPath();ctx.arc(g.x,g.y,g.radius,0,7);ctx.strokeStyle="#23fbff";ctx.stroke()}
      ctx.restore();
    }
    if(!miniature)paintVillage(ctx,"sign",gates,v,showHero?player:{level:player.level,x:-1000,y:-1000},z*(showHero?1:clamp(730/v.width*z+.88,1.05,1.45)),clock,ranges,trials);
  }
  function route(points,z){
    ctx.save();ctx.beginPath();ctx.moveTo(...points[0]);
    for(let j=1;j<points.length-1;j++){
      const [x,y]=points[j];
      const [a,b]=points[j-1], [c,d]=points[j+1];
      const t=Math.min(.28,55/Math.max(1,Math.hypot(x-a,y-b)));
      const u=Math.min(.28,55/Math.max(1,Math.hypot(x-c,y-d)));
      ctx.lineTo(x+(a-x)*t,y+(b-y)*t);ctx.quadraticCurveTo(x,y,x+(c-x)*u,y+(d-y)*u);
    }
    ctx.lineTo(...points.at(-1));
    ctx.lineJoin=ctx.lineCap="round";ctx.lineWidth=7/z;ctx.strokeStyle="#123732e3";ctx.stroke();
    ctx.setLineDash([3/z,9/z]);ctx.lineWidth=3.5/z;ctx.strokeStyle="#fff4ae";ctx.stroke();ctx.restore();
  }
  function plate(x,y,text,colour,sz=16){
    ctx.font='600 '+sz+'px Prompt,sans-serif';
    ctx.textAlign="center";ctx.textBaseline="middle";
    const width=ctx.measureText(text).width+24;
    x=clamp(x,width/2+5,w-width/2-5);y=clamp(y,20,h-21);
    ctx.fillStyle="#092929f2";ctx.beginPath();ctx.roundRect(x-width/2,y-sz/2-8,width,sz+16,9);ctx.fill();
    ctx.strokeStyle="#edcd88";ctx.lineWidth=1.3;ctx.stroke();
    ctx.fillStyle=colour;ctx.fillText(text,x,y);
  }
  function overview(){
    scale=Math.min(w/sceneWidth,h/sceneHeight);
    view={x:(sceneWidth-w/scale)/2,y:(sceneHeight-h/scale)/2,width:w/scale,height:h/scale};
    ctx.save();ctx.scale(scale,scale);ctx.translate(-view.x,-view.y);
    drawWorld(view,scale,0,false,true);
    for(const path of routes)route(path,scale);
    ctx.restore();
    const size=clamp(w/86,11,18);
    gates.forEach((g,i)=>{
      const s=gateStatus(player.level,ranges[g.id]);
      const x=(g.x-view.x)*scale,y=(g.y-view.y)*scale;
      ctx.fillStyle=s.light;ctx.beginPath();ctx.arc(x,y,7,0,7);ctx.fill();ctx.strokeStyle="#18332c";ctx.lineWidth=2;ctx.stroke();
      plate(x,y+(i===2?29:-Math.max(29,scale*520)),gateName(g)+"  Lv. "+ranges[g.id].join("–"),s.ink,size);
    });
    plate(w/2,(2280-view.y)*scale,"ลานกลาง","#fff1ce",size);
  }
  function draw(time){
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle="#0b2021";ctx.fillRect(0,0,w,h);
    if(mode==="map")return overview();
    if(mode==="four"){
      cells().forEach(({x,y,width,height},i)=>{
        const g=gates[i],z=Math.min(height/658,width/988);
        const v={width:width/z,height:height/z,x:0,y:0};
        v.x=clamp(g.x-v.width/2,0,sceneWidth-v.width);v.y=clamp(g.y-v.height*.74,0,sceneHeight-v.height);
        ctx.save();ctx.beginPath();ctx.rect(x+1,y+1,width-2,height-2);ctx.clip();
        ctx.translate(x,y);ctx.scale(z,z);ctx.translate(-v.x,-v.y);
        drawWorld(v,z,0,false);ctx.restore();
        plate(x+52,y+height-23,directions[i],"#f1d18e",14);
      });return;
    }
    scale=Math.min(1.08,Math.max(.59,Math.min(w/1090,h/850)));
    view={width:w/scale,height:h/scale,x:0,y:0};
    view.x=clamp(player.x-view.width*.5,0,sceneWidth-view.width);
    const nearest=gates.find(g=>Math.hypot(player.x-g.x,player.y-g.y)<520);
    const focus=nearest?clamp((520-Math.hypot(player.x-nearest.x,player.y-nearest.y))/270,0,1):0;
    const focusY=nearest ? nearest.y-view.height*.634 : 0;
    view.y=clamp((player.y-view.height*.62)*(1-focus)+focusY*focus,0,sceneHeight-view.height);
    ctx.save();ctx.scale(scale,scale);ctx.translate(-view.x,-view.y);drawWorld(view,scale,time,true);ctx.restore();
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(2,devicePixelRatio||1);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);dirty=true;
  }
  await Promise.all([document.fonts.ready, ...[...images].map(async ([key,img])=>{try{await img.decode()}catch{throw Error("ภาพหาย "+key)}})]);
  new ResizeObserver(resize).observe(canvas);
  resize();levelUpdate();setMode("four");$("#loading").hidden=true;
  function frame(now){
    const dt=Math.min(.08,(now-oldTime)/1000);oldTime=now;
    if(mode==="walk")move(dt);
    if(mode==="walk"||dirty){draw(now/1000);dirty=false}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  function minimap(){
    const old={mode,showEdges};mode="map";showEdges=false;
    canvas.width=1920;canvas.height=1080;
    ctx.setTransform(.25,0,0,.25,0,0);
    ctx.imageSmoothingQuality="high";
    drawWorld({x:0,y:0,width:sceneWidth,height:sceneHeight},.25,0,false,"export");
    const url=canvas.toDataURL("image/webp",.94);
    mode=old.mode;showEdges=old.showEdges;resize();return url;
  }
  window.gateReview={go,start,setMode,player,gates,minimap,state:()=>({mode,index,walking:!!travel,showEdges})};
})().catch(error=>{document.getElementById("loading").textContent=error.message;console.error(error)});
