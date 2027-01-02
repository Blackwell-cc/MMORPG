module.exports=async({quick,gear,loot,bindings})=>{
 const mk=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
 const atlas=new Image();atlas.src='/source.png';await atlas.decode();
 const {paintCharacter}=await import('/src/ui/character-painter.ts');
 const {visibleThroat,markNeck,changedPixels}=await import('/probes.mjs');window.mark=markNeck;
 window.nightBody=(await import('/src/art/world/codex/nightstalker/nightstalker.mjs')).body;
 const probe=mk(atlas.width,atlas.height).getContext('2d');probe.drawImage(atlas,0,0);
 console.log('atlas',atlas.width,atlas.height,...probe.getImageData(30,30,1,1).data);
 const {init}=await import('/layers.mjs');await init(atlas);
 const slots=['head','body','legs','right-hand','left-hand'];
 const styles=['M01:3:0','F01:3:0','M07:2:2','F03:1:1'];
 let binding;window.bindMotion=v=>binding=v;
 async function draw(n,mask=31,style=styles[0],old=0){
  const job=n?'mage':'archer',items={};
  for(let i=0;i<5;i++)if(mask&(1<<i))items[slots[i]]=bindings.find(b=>b.id===loot.loadouts[n].worn[slots[i]]).alias;
  else if(old&(1<<i))items[slots[i]]='mm-eclipse-'+job+'-'+i;
  window.legacy=old;window.setIndex=n;window.mask=mask;window.e01Bow=!n&&!!(mask&8);window.probes=[];window.anchors={};
  binding=null;const c=mk(388,524);await paintCharacter(c,{job,appearance:style,gear:items});if(!binding)throw Error(job+' failed');return binding;
 }
 const {createRig}=await import('/mage2.mjs');

 const {leanStride}=await import('/src/art/world/stride-lean.ts');
 const clips=[[0,90,170,196,228,318,427,455,476,560],[0,125,255,320,380,430,535,670,735,790,910]];
 let active,point,loaded,crystal;
 const original=(await import('/src/art/world/codex/nightstalker/nightstalker.mjs?reference')).body;

 window.recordGrip=r=>{
  active=r;
  const h=r.right.hand,a=h.a*Math.PI/180,theta=a+7*Math.PI/180;
  const d=85*r.stroke+146;
  point=ctx.getTransform().transformPoint({x:h.x+34*Math.cos(a)+27*Math.sin(a)+d*Math.cos(theta),
   y:h.y+34*Math.sin(a)-27*Math.cos(a)+d*Math.sin(theta)});
  loaded=r.t<196||r.t>427;
 };
 const bolt=new Path2D('M117 126L195 56L211 41L267 17L237 74L220 70L137 149Z');
 window.rail=(c,r,bow)=>{
  active=r;
  c.scale(.6,.503);c.translate(-68,-207);
  const t=r.t,feed=t>=427?Math.min(1,(t-427)/49):0;
  const travel=t<196?Math.max(0,Math.min(1,(t-170)/26)):1;
  loaded=t<196||feed>0;
  const shift=travel*90;
  point=c.getTransform().transformPoint({x:260+shift,y:23-shift*.83});
  if(!travel||feed===1){c.drawImage(bow,0,0);return}
  c.save();c.beginPath();c.rect(-1,-1,300,300);c.clip();
  const inverse=new Path2D(bolt);inverse.rect(-1,-1,300,300);
  c.clip(inverse,'evenodd');c.drawImage(bow,0,0);c.restore();
  c.save();c.strokeStyle='#311d27';c.lineWidth=24;c.beginPath();c.moveTo(128,136);c.lineTo(216,61);c.stroke();
  c.strokeStyle='#ad7042';c.lineWidth=15;c.stroke();c.strokeStyle='#4e3039';c.lineWidth=7;c.stroke();c.restore();
  if(loaded){
   c.save();if(t<196)c.translate(shift,-shift*.83);else c.globalAlpha=feed;
   c.clip(bolt);c.drawImage(bow,0,0);c.restore()
  }
 };
 const out=mk(800,640),ctx=out.getContext('2d',{willReadFrequently:true});
 const stamp=ctx.drawImage.bind(ctx);
 ctx.drawImage=(im,x,y,...args)=>{
  if(im===window.rod&&!crystal)crystal=ctx.getTransform().transformPoint({x:x+112,y:y+90});
  stamp(im,x,y,...args)
 };
 function frame(n,t,moving=false,side=1,walk=340){
  active=point=crystal=loaded=null;window.anchors={};window.probes=[];
  const c=ctx,travel=moving?walk*.22:0;
  c.resetTransform();c.clearRect(0,0,out.width,out.height);
  c.save();c.translate(400,562);c.scale(side,1);c.lineJoin=c.lineCap='round';c.imageSmoothingQuality='high';
  let delta=0;
  if(n){
   const m=createRig([],{}),{studio,kit,layers,base,look}=binding;
   for(let i=0;i<walk;i+=16)m.advance(Math.min(16,walk-i)/1000,moving?1:0);
   const r=m.poseFor(1,t),aim=m.origin(1,r),h=r.right.hand;
   h.a=Math.atan2(aim.x-h.x,h.y-aim.y)*180/Math.PI;active=r;
   const {customHead,motion}=look.forPose(r);
   studio.actor(c,{...layers,...base,outfit03:look.outfit03,customHead},'mage',kit,0,0,1,1,false,motion);
   const f=look.outfit03.focus(r);
   point=c.getTransform().transformPoint(f);
   if(!crystal)throw Error('missing staff');
   delta=Math.hypot(point.x-crystal.x,point.y-crystal.y);
  }else{
   const {rig,kit,images}=binding;
   const pose=leanStride(rig.skeleton({kit,hero:{x:0,y:0,side:1},targets:[],moving,time:walk,gait:'jog',walked:travel},0),'archer',travel/((1400/3)*window.archerScale),moving?1:0);
   const ms=t<=196?t*444/196:444+(t-196)*356/364;
   if(window.gripStudy==='hero')original(c,pose,{...images,outfit03:null,customHead:null},1,1,ms,t!==null,moving,moving?1:0,walk/1000,true,travel);
   else window.nightBody(c,pose,images,1,1,ms,t!==null,moving,moving?1:0,walk/1000,true,travel);
  }
  c.restore();
  if(!active||!Number.isFinite(point?.x+point?.y+delta))throw Error('invalid rig');
  return {delta,x:point.x,y:point.y,loaded};
 }
 const compare=async()=>{
  await draw(0);
  const modes=['hero','before','new'],sheet=mk(1420,1140),g=sheet.getContext('2d');
  g.fillStyle='#0c1c24';g.fillRect(0,0,1420,1140);
  function title(x,y,s,h=20,color='#f9e9ca',align='center'){
   g.font='bold '+h+'px Tahoma';g.textAlign=align;g.fillStyle=color;g.fillText(s,x,y)
  }
  title(25,45,'NIGHTSTALKER     /     ท่าจับหน้าไม้',28,'#f6db9e','left');
  title(1395,42,'E-01     •     พรานม่านหิมะ  Lv.55',19,'#e3eefa','right');
  const frames=[null,170,427];
  for(const [col,model] of modes.entries()){
   window.gripStudy=model;
   const x=20+464*col;
   const tint=['#f5d79d','#c7c9d6','#9cf2d5'][col];
   title(x+225,96,['ตัวละครหลัก','Lv.55  •  แบบก่อนแก้','Lv.55  •  ใช้มือของตัวหลัก'][col],23,tint);
   for(const [i,t] of frames.entries()){
    frame(0,t,false,1,0);
    const y=[119,607,864][i],height=i===0?476:244;
    g.save();g.beginPath();g.roundRect(x,y,451,height,16);g.clip();
    const bg=g.createRadialGradient(x+225,y+height*.5,5,x+225,y+height*.5,320);
    bg.addColorStop(0,['#556079','#53596d','#48736d'][col]);bg.addColorStop(1,['#222e43','#242c39','#16383c'][col]);
    g.fillStyle=bg;g.fillRect(x,y,451,height);
    g.imageSmoothingQuality='high';
    if(i===0)g.drawImage(out,180,39,530,555,x-1,y+5,457,479);
    else g.drawImage(out,303,i===2?284:245,355,190,x,y,455,244);
    g.fillStyle='#091d2bf0';g.fillRect(x,y,101,35);title(x+50,y+24,['ท่าพัก','เล็งยิง','ขึ้นสาย'][i],16,'#fff6db');
    g.restore()
   }
  }
  window.gripStudy='new';
  await save('grip.png',sheet.toDataURL());
 };
 await compare();
 const report={handPairs:0,wristPx:0,wristDegrees:0,frames:0,full:0,mixed:0,throatMin:1e6,throatMax:0,clipped:0,empty:0,errorPx:0,mirrorPx:0,bolts:0,styles,failures:[]};
 const combos=[[31,0],[27,4],[29,2]];
 if(!quick){
  const fail=s=>{if(report.failures.length<10)report.failures.push(s)};
  for(const n of [0,1])for(const style of styles)for(const [mask,old] of combos){
   await draw(n,mask,style,old);
   const steps=[[null,false,0],...Array.from({length:8},(_,j)=>[null,true,248+80*j]),
    ...clips[n].flatMap(t=>[[t,false,0],[t,true,248+t]])];
   for(const [t,moving,walk] of steps){
    let first;
    for(const side of [1,-1]){
     const tag=[n,style,mask,side,t,moving,walk].join('/');
     const a=frame(n,t,moving,side,walk);
     report.frames++;report[old?'mixed':'full']++;
     if(side===1)first=a;
     else report.mirrorPx=Math.max(report.mirrorPx,Math.abs(first.x+a.x-800),Math.abs(first.y-a.y));
     report.errorPx=Math.max(report.errorPx,a.delta);
     for(const j of [active.neck,active.head,active.right.hand,active.left.hand,active.near.ankle,active.far.ankle]){
      if(!Number.isFinite(j.x+j.y+(j===active.head&&j.a===undefined?0:j.a)))fail(tag+' joint '+JSON.stringify(j));
     }
     if(!n){
      if(a.loaded!==(t===null||t<196||t>427))fail(tag+' bolt');
      report.bolts++;
      const actual=active;
      window.gripStudy='hero';
      frame(n,t,moving,side,walk);
      const native=active;
      for(const arm of ['right','left']){
       const p=actual[arm].hand,q=native[arm].hand;
       report.wristPx=Math.max(report.wristPx,Math.hypot(p.x-q.x,p.y-q.y));
       report.wristDegrees=Math.max(report.wristDegrees,Math.abs(p.a-q.a));
      }
      report.handPairs++;
      window.gripStudy='new';
      frame(n,t,moving,side,walk);
     }
     const pixels=ctx.getImageData(0,0,800,640).data;
     let count=0,border=false;
     for(let i=3;i<pixels.length;i+=4)if(pixels[i]>16){
      count++;
      if(i<3200||i>=pixels.length-3200||i%3200<4||i%3200>3195)border=true;
     }
     if(count<35000){report.empty++;fail(tag+' empty '+count)}
     if(border){report.clipped++;fail(tag+' border')}
     const throat=await visibleThroat(()=>{frame(n,t,moving,side,walk);return out},[190,260,420,190]);
     report.throatMin=Math.min(report.throatMin,throat);
     report.throatMax=Math.max(report.throatMax,throat);
     if(!throat)fail(tag+' no throat');
    }
   }
  }
  console.log(JSON.stringify(report).slice(0,315));console.log(JSON.stringify(report.failures));
  if(report.handPairs!==report.bolts||report.wristPx!==0||report.wristDegrees!==0||report.failures.length||report.errorPx>.01||report.mirrorPx>.01)throw Error('motion check failed');
  await save('checks.json',JSON.stringify(report,null,2)+'\n');
 }
 const fetchMap=async f=>(await fetch('/snowmap/'+f)).json();
 const [manifest,layout]=await Promise.all(['manifest.json','layout.json'].map(fetchMap));
 const stage=mk(1440,880),paint=stage.getContext('2d'),cache=new Map();
 const left=5050,top=1090;
 async function sprite(f){
  if(!cache.has(f)){const im=new Image();im.src='/snowmap/'+f;await im.decode();cache.set(f,im)}
  return cache.get(f)
 }
 for(const q of manifest.tiles)if(q.x+q.worldWidth>left&&q.y+q.worldHeight>top&&q.x<left+1440&&q.y<top+880){
  paint.drawImage(await sprite(q.file),q.x-left,q.y-top,q.worldWidth,q.worldHeight);
 }
 const positions=[5488,5680,5870,6064],feet=1810;
 const nearby=layout.props.filter(p=>p.x>=left-220&&p.x<left+1660&&p.y>=top&&p.y<top+1080);
 async function decorate(filter){
  for(const p of nearby.filter(filter).sort((a,b)=>a.y-b.y)){
   const s=manifest.sprites[p.id],im=await sprite(s.file),sx=s.worldWidth/s.cell[0],sy=s.worldHeight/s.cell[1];
   paint.save();paint.translate(p.x-left,p.y-top);if(p.flip)paint.scale(-1,1);
   paint.drawImage(im,-s.anchor[0]*sx,-s.anchor[1]*sy,s.worldWidth,s.worldHeight);paint.restore();
  }
 }
 await decorate(p=>p.y<=feet);
 const label=(g,s,x,y,size,fill='#fff5dd',align='left')=>{
  g.font='bold '+size+'px Tahoma';g.fillStyle=fill;g.textAlign=align;g.fillText(s,x,y);
 };
 const names=['Nightstalker','Frostfire Mage'];
 const poses=[[[null,true],[170,false],[190,false],[318,false]],[[null,true],[255,false],[380,false],[670,false]]];
 const subtitles=[['วิ่ง','เล็ง','ปล่อยลูกดอก','ขึ้นลูกใหม่'],['วิ่ง','ตั้งท่าร่าย','ปล่อยเวท','คืนท่า']];
 const layouts=['ชุดเต็ม','สลับกางเกงคราส','สลับเสื้อคราส'];
 for(const mixed of [false,true]){
  const sheet=mk(1460,1576),g=sheet.getContext('2d');
  g.fillStyle='#0a1a26';g.fillRect(0,0,1460,1576);
  g.fillStyle='#e5ba71';g.fillRect(0,0,1460,4);
  label(g,'UPCLASS   /   E-01     •     ช่องผาพายุเหมันต์',28,40,19,'#f4cf8d');
  label(g,mixed?'สลับชิ้นกับผู้พิทักษ์คราส  /  Lv.45':'ท่าต่อสู้  /  ชุดเต็ม 5 ชิ้น',1432,40,19,'#d0ecec','right');
  for(let j=0;j<4;j++){
   const n=j>>1,k=j%2,idx=mixed?1+k:0,[mask,old]=combos[idx];
   await draw(n,mask,styles[k+(mixed?2:0)],old);
   const y=60+j*378,branch=loot.loadouts[n].branch;
   label(g,branch+'   /   '+(n?'เพลิงใต้ธาร  Lv.60':'พรานม่านหิมะ  Lv.55')+'     •     '+(k?'หญิง':'ชาย')+'     •     '+layouts[idx],28,y+21,18,'#f6f3df');
   for(let i=0;i<4;i++){
    const [t,m]=poses[n][i];frame(n,t,m,mixed?-1:1,k?640:348);
    const x=26+i*355,dy=y+34;
    g.save();g.beginPath();g.roundRect(x,dy,343,330,14);g.clip();
    const bg=g.createLinearGradient(0,dy,0,dy+322);bg.addColorStop(0,n?'#253955':'#183938');bg.addColorStop(.8,n?'#486587':'#385e5c');bg.addColorStop(1,'#172d39');
    g.fillStyle=bg;g.fillRect(x,dy,343,330);
    g.fillStyle='#07161f55';g.beginPath();g.ellipse(x+171,dy+288,88,8,0,0,2*Math.PI);g.fill();
    g.imageSmoothingQuality='high';g.drawImage(out,x+171-220,dy+288-309,440,352);
    label(g,subtitles[n][i],x+171,dy+318,16,'#fff0ce','center');g.restore();
   }
   if(!mixed){
    frame(n,n?k?380:255:k?170:190,false,n?-1:1);
    const px=positions[j]-left,py=feet-top;
    paint.fillStyle='#18395866';paint.beginPath();paint.ellipse(px,py,57,11,0,0,Math.PI*2);paint.fill();
    paint.imageSmoothingQuality='high';paint.drawImage(out,px-148,py-208,296,237);
   }
  }
  await save((mixed?'mixed':'action')+'.png',sheet.toDataURL());
 }
 await decorate(p=>p.y>feet);
 const strip=paint.createLinearGradient(0,765,0,880);strip.addColorStop(0,'#0c243200');strip.addColorStop(1,'#0c2432ef');paint.fillStyle=strip;paint.fillRect(0,765,1440,115);
 for(const j of [0,1]){
  const x=(positions[j*2]+positions[j*2+1])/2-left;
  paint.fillStyle='#091827cc';paint.beginPath();paint.roundRect(x-143,478,286,40,15);paint.fill();
  label(paint,names[j]+'   /   Lv.'+(j?60:55),x,505,19,'#ffe4ad','center');
 }
 label(paint,'E-01     /     ช่องผาพายุเหมันต์',34,852,24);label(paint,'UPCLASS     •     ภาพจำลองในเครื่อง',1406,852,17,'#faf0dc','right');
 await save('field.png',stage.toDataURL());
};