module.exports=async({quick,gear})=>{
 gear=[...gear.slice(5),...gear.slice(0,5)];
 const mk=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
 const atlas=new Image();atlas.src='/source.png';await atlas.decode();
 const {paintCharacter}=await import('/src/ui/character-painter.ts');
 const {visibleThroat,markNeck,changedPixels}=await import('/probes.mjs');window.mark=markNeck;
 // Lion Knight idle sockets from warrior-ii/rig.mjs poseFor(2), speed zero.
 window.lionIdle=r=>{
  function arm({shoulder:s},a,b,w){
   const shoulder={...s,a:a+r.chest.a*.65};
   const at=(p,len,angle)=>({x:p.x+len*Math.cos(p.a*Math.PI/180),y:p.y+len*Math.sin(p.a*Math.PI/180),a:angle});
   const elbow=at(shoulder,50,b);
   return {shoulder,elbow,hand:at(elbow,47,w)};
  }
  return {...r,right:arm(r.right,126,100,34),left:arm(r.left,68,19,-7)}
 };
 const probe=mk(atlas.width,atlas.height).getContext('2d');probe.drawImage(atlas,0,0);
 console.log('atlas',atlas.width,atlas.height,...probe.getImageData(30,30,1,1).data);
 const {init}=await import('/layers.mjs');await init(atlas);
 const slots=['head','body','legs','right-hand','left-hand'];
 const styles=['M01:3:0','F01:3:0','M07:2:2','F03:1:1'];
 async function draw(n,mask=31,style=styles[0],old=0,shared=false){
  const job=shared?'cleric':n?'mage':'warrior',items={};
  for(let i=0;i<5;i++)if(mask&(1<<i))items[slots[i]]=(n?'sw-mage-':'fg-warrior-')+i;
  else if(old&(1<<i))items[slots[i]]='mm-eclipse-'+job+'-'+i;
  window.eclipseSilk=null;window.shared=shared;window.legacy=old;window.setIndex=n;window.mask=mask;window.probes=[];window.anchors={};
  const c=mk(388,524);await paintCharacter(c,{job,appearance:style,gear:items});c.probe=window.probes;c.joints=window.anchors;return c;
 }
 const group=async(mask=31,old=0,ss=styles)=>{const out=[];for(const n of [0,1])for(const style of ss.slice(0,2))out.push(await draw(n,mask,style,old));return out};
 const full=await group();
 for(const c of [full[0],full[2]])console.log(JSON.stringify(c.probe),JSON.stringify(c.joints));

 async function board(name,title,rows,w=368,h=497,detail=false){
  const mage=name==='mage';
  const W=40+4*w+36,H=88+rows.length*(h+74),el=mk(W,H),g=el.getContext('2d');
  const label=(a,x,y,size,color='#fff3da',align='left')=>{g.font='bold '+size+'px Tahoma';g.textAlign=align;g.fillStyle=color;g.fillText(a,x,y)};
  g.fillStyle='#0a1c2a';g.fillRect(0,0,W,H);g.fillStyle='#cfab70';g.fillRect(0,0,W,4);
  label('UPCLASS ONLINE    /    W-02     •     ซากนครสุริยศิลา',20,34,16,'#f6d492');
  label(title,20,71,26);label(mage?'MAGE    /    Lv.45':name==='shared'?'CLERIC    /    SHARED GEAR':'LION KNIGHT    /    MAGE',W-20,35,15,'#9dc2d9','right');
  rows.forEach(([desc,cells],j)=>{
   const y=118+j*(h+74);label(desc,20,y-10,18,'#a7e3dc');if(mage)label('สลับเสื้อผู้พิทักษ์คราส',20+2*(w+12),y-10,18,'#a7e3dc');
   cells.forEach((im,i)=>{
    const x=20+i*(w+12);g.save();g.beginPath();g.roundRect(x,y,w,h+29,11);g.clip();
    const grad=g.createRadialGradient(x+w/2,y+h*.48,5,x+w/2,y+h*.48,h*.73);
    grad.addColorStop(0,i<2?'#6c948d':'#7583a2');grad.addColorStop(1,i<2?'#16343f':'#1b304c');
    g.fillStyle=grad;g.fillRect(x,y,w,h+29);g.imageSmoothingQuality='high';
    if(detail)g.drawImage(im,0,95,388,276,x,y,w,h);
    else{
     const k=Math.min(w/388,h/535),base=y+h-17;
     g.fillStyle='#06152069';g.beginPath();g.ellipse(x+w*.51,base,w*.302,w*.027,0,0,Math.PI*2);g.fill();
     g.drawImage(im,x+(w-388*k)/2,base-(!mage&&i<2?498:507)*k,388*k,524*k);
    }
    g.fillStyle='#07161db3';g.fillRect(x,y+h,w,29);
    label((mage?(i<2?'เนตรสุริย์':'เสื้อคราส'):name==='shared'?'Cleric':i<2?'Lion Knight':'Mage')+(i%2?'  /  หญิง':'  /  ชาย'),x+w/2,y+h+21,16,'#fff1cd','center');g.restore()
   });
  });await save(name+'.png',el.toDataURL());
 }
 const mixA=await group(27,7),mixB=await group(29,7),alt=await group(31,0,styles.slice(2));
 await board('mage','ผู้จารึกเนตรสุริย์   /   ด้ามคทา ปกเสื้อ และปลายแขน',[['ชุดเต็ม',[...full.slice(2),...mixB.slice(2)]]],388,534);
 window.loupe=true;
 const closeups=[];
 for(const m of [31,29])for(const s of styles.slice(0,2))closeups.push(await draw(1,m,s,2));
 window.loupe=false;
 const portrait=mk(1280,1744),pc=portrait.getContext('2d');
 pc.fillStyle='#0a1c2a';pc.fillRect(0,0,1280,1744);
 pc.fillStyle='#ffdda0';pc.font='bold 30px Tahoma';pc.fillText('UPCLASS   /   MAGE    •    Lv.45',28,50);
 pc.textAlign='right';pc.font='bold 22px Tahoma';pc.fillStyle='#b1d6d8';pc.fillText('ซากนครสุริยศิลา    /    W-02',1250,48);
 pc.textAlign='center';pc.font='bold 24px Tahoma';pc.imageSmoothingQuality='high';
 for(const [i,im] of closeups.entries()){
  const x=20+626*(i%2),y=76+828*Math.floor(i/2);
  pc.save();pc.beginPath();pc.roundRect(x,y,614,812,18);pc.clip();
  const glow=pc.createRadialGradient(x+320,y+356,20,x+300,y+390,524);
  glow.addColorStop(0,i<2?'#607d77':'#687496');glow.addColorStop(1,i<2?'#102f39':'#152842');
  pc.fillStyle=glow;pc.fillRect(x,y,614,812);
  pc.fillStyle='#0a152965';pc.beginPath();pc.ellipse(x+309,y+744,181,15,0,0,2*Math.PI);pc.fill();
  pc.drawImage(im,x+16,y-17,582,786);
  pc.fillStyle='#091928c4';pc.fillRect(x,y+763,614,49);
  pc.fillStyle='#fff0d1';pc.fillText((i<2?'ผู้จารึกเนตรสุริย์':'สลับเสื้อผู้พิทักษ์คราส')+(i%2?'   /   หญิง':'   /   ชาย'),x+307,y+796);pc.restore();
 }
 await save('mage-review.png',portrait.toDataURL());
 // Compare the old and new eclipse dyes with identical equipment, camera and pose.
 const moon=mk(1248,1190),mc=moon.getContext('2d');
 mc.fillStyle='#101528';mc.fillRect(0,0,1248,1190);
 mc.font='bold 25px Tahoma';mc.fillStyle='#ffdb9c';mc.fillText('UPCLASS   /   MAGE    •    Lv.45',26,44);
 mc.font='bold 23px Tahoma';mc.textAlign='right';mc.fillStyle='#e7dbff';mc.fillText('ผู้พิทักษ์คราส   /   แขนเสื้อฝั่งคทา',1222,44);
 mc.textAlign='center';mc.imageSmoothingQuality='high';
 for(let i=0;i<2;i++){
  mc.drawImage(portrait,20+i*626,904,614,812,24+i*608,68,592,783);
 }
 const prior=mk(768,444);
 prior.getContext('2d').drawImage(await (async()=>{const im=new Image();im.src='/robe.png';await im.decode();return im})(),50,61,768,444,0,0,768,444);
 const current=window.pieceArt.moonSleeve;
 let before;
 try{
  window.pieceArt.moonSleeve=prior;window.loupe=true;
  before=await draw(1,29,styles[0],2);
 }finally{window.pieceArt.moonSleeve=current;window.loupe=false}
 for(const [i,im] of [before,closeups[2]].entries()){
  const x=24+i*608;
  mc.fillStyle=i?'#ffe1a5':'#bec1d2';mc.fillText(i?'สีใหม่':'สีเดิม',x+296,898);
  mc.fillStyle='#44516a';mc.fillRect(x,918,592,248);
  mc.drawImage(im,56,493,592,248,x,918,592,248);
 }
 await save('eclipse-review.png',moon.toDataURL());
 const focus=mk(1320,826),fc=focus.getContext('2d');
 fc.fillStyle='#0a1c2a';fc.fillRect(0,0,1320,682);fc.font='bold 21px Tahoma';
 for(const [j,im] of closeups.entries()){
   const x=12+656*(j%2),y=12+408*Math.floor(j/2);
   fc.fillStyle='#ffe2a9';fc.fillText((j<2?'เนตรสุริย์':'เสื้อคราส')+(j%2?'   /   หญิง':'   /   ชาย'),x,y+19);
   fc.fillStyle=j<2?'#395560':'#44516a';fc.fillRect(x,y+33,640,350);
   fc.drawImage(im,12,398,640,350,x,y+33,640,350);
 }
 await save('arms.png',focus.toDataURL());
 await board('party','ราชสีห์จักรตะวัน Lv.50   /   ผู้จารึกเนตรสุริย์ Lv.45',[['สวมครบ 5 ชิ้น',full]],388,534);
 await board('mix','สลับชุดกับผู้พิทักษ์คราส Lv.45',[['เสื้อใหม่ + กางเกงคราส',mixA],['เสื้อคราส + กางเกงใหม่',mixB]],328,440);
 await board('detail','ตรวจปีกหมวก คอ หัวไหล่ และมือ',[['ทรงผมและสีผิวเพิ่มเติม',alt],['ถอดหมวก',await group(30)]],388,276,true);
 await board('slots','ตรวจชิ้นสวมแยกตามช่อง',[['สวมเฉพาะเสื้อ',await group(2)],['สวมเฉพาะกางเกง',await group(4)],['สวมเฉพาะหมวก',await group(1)]],268,360);

 await board('hands','ตรวจอาวุธและมือเปล่า',[['เฉพาะมือหลัก',await group(15)],['เฉพาะมือรอง',await group(23)],['ถอดอาวุธทั้งสองช่อง',await group(7)]],288,385);
 await board('swap','สลับหมวกและอาวุธกับชุดคราส',[['หมวกคราส + ชุดใหม่   /   เปลี่ยนมือรองเป็นของคราส',await group(14,31)],['หมวกใหม่ + ชุดคราส   /   เปลี่ยนมือหลักเป็นของคราส',await group(17,15)]],365,488);
 await board('compare','เทียบร่างฐาน ชุดเดิม และชุดเต็มที่สเกลเดียวกัน',[['ถอดอุปกรณ์',await group(0)],['ผู้พิทักษ์คราส Lv.45 ตามสิทธิ์ของสาย', [...(await group(0,31)).slice(0,2),...(await group(0,31)).slice(2)]],['ชุดใหม่',full]],260,356);
 const small=mk(720,206),sg=small.getContext('2d');sg.fillStyle='#1b373c';sg.fillRect(0,0,720,206);
 for(const [i,im] of full.entries()){
  const x=90+180*i;
  sg.fillStyle='#10272e';sg.beginPath();sg.ellipse(x,169,43,7,0,0,2*Math.PI);sg.fill();
  sg.imageSmoothingQuality='high';sg.drawImage(im,x-62,169-(i<2?498:507)*.32,388*.32,524*.32);
  sg.fillStyle='#ffe4ab';sg.font='bold 14px Tahoma';sg.textAlign='center';sg.fillText((i<2?'Lion Knight':'Mage')+(i%2?' หญิง':' ชาย'),x,196);
 }
 await save('scale.png',small.toDataURL());
 const shared=async mask=>{const list=[];for(const s of styles.slice(0,2))list.push(await draw(1,mask,s,0,true));return list};
 await board('shared','ทดสอบคทาและตำรากับ Cleric',[['คทาอย่างเดียว   /   ตำราอย่างเดียว',[...await shared(8),...await shared(16)]],['สวมสองมือ   /   ถอดทั้งคู่',[...await shared(24),...await shared(0)]]],300,405);
 if(quick)return;
 const alpha=(key,x,y)=>{
  const [u,v]=window.pieceBoxes[key];
  return window.pieceArt[key].getContext('2d').getImageData(x-u,y-v,1,1).data[3];
 };
 const stick=mk(260,1440),sc=stick.getContext('2d');
 sc.translate(130,640);sc.scale(4,4);window.solarStaff(sc);
 // Measure the shaft perpendicular to its axis in hand space, ignoring the ribbon.
 const shaftWidths=[-53,-28,36,90,130].map(offset=>{
  const line=sc.getImageData(105,640+offset*4,50,1).data;
  let w=0;
  for(let i=3;i<line.length;i+=4)if(line[i]>=128)w++;
  return w/4;
 });
 console.log('shaft widths',JSON.stringify(shaftWidths));
 if(Math.max(...shaftWidths)-Math.min(...shaftWidths)>.5||Math.min(...shaftWidths)<7)throw Error('shaft diameter');
 const material={shaftWidths,staffHole:alpha('rod',1352,75),staffEye:alpha('rod',1352,123),shaft:alpha('rod',1352,380),book:alpha('book',1375,704)};
 if(material.staffHole||Math.min(material.staffEye,material.shaft,material.book)<245)throw Error(JSON.stringify(material));
 await window.saveParts();
 await save('bindings.json',JSON.stringify(gear.map(({branch,level,slot,id,name},i)=>{
  const prefix=i<5?'0-':'1-',layers=[['rear','brim'],['coat','hem','arm00','arm01','arm10','arm11','pad0','pad1'],['boot0','boot1'],[],[]][i%5].map(v=>prefix+v);
  if(i===6)layers.splice(0,layers.length,'doublet','1-coat','1-hem','sunSleeve','1-arm10','1-arm11','1-pad0','1-pad1');
  if(!layers.length)layers.push(({3:'sword',4:'shield',8:'rod',9:'book'})[i]);
  return {branch,level,slot,id,name,parts:layers,procedural:i===1?['solarCape','fittedNeck']:i===6?['collar','insetNeck']:i%5===2?['thigh','shin']:[],alias:(i<5?'fg-warrior-':'sw-mage-')+i%5,anchor:['neck','chest / shoulder / elbow / hand','hip / knee / ankle','right.hand',i<5?'left.hand':'left.cover (Mage) / left.hand (Cleric)'][i%5]};
 }),null,2)+'\n');
 const checks=[],issues=[];
 for(const n of [0,1])for(const s of styles){
  const previous=31,withGear=await draw(n,31,s),base=await draw(n,0,s);
  const box=[155,208,127,71],eyes=[n?196:199,n?189:182,n?76:65,n?26:24];
  const evaluate=async(mask,old)=>visibleThroat(()=>draw(n,mask,s,old),box);
  const throat=await evaluate(31,0),mixed=await evaluate(27,4),oldThroat=await evaluate(29,2),oldMixed=await evaluate(25,6);
  window.hideFront=true;const withoutBrim=await draw(n,31,s);window.hideFront=false;
  const baseline=im=>{let d=im.getContext('2d').getImageData(0,0,388,524).data;for(let j=d.length-1;j>=0;j-=4)if(d[j]>127)return Math.floor(j/4/388)};
  const floor=[baseline(await draw(n,4,s)),baseline(await draw(n,0,s)),baseline(await draw(n,0,s,4))];
  if(Math.abs(floor[0]-floor[1])>4)issues.push({n,s,floor});
  const stat={floor,branch:gear[n*5].branch,style:s,base:base.probe,full:withGear.probe,neck:throat,mixed,oldThroat,oldMixed,eyes:changedPixels(withGear,withoutBrim,eyes),newMasks:0,mixedMasks:0};
  if(n){
   // Idle at 388 x 524. Sweep across the underarm, then sample the two grips independently.
   const testCuffs=(im,teal)=>{
    const ctx=im.getContext('2d');
    const count=(x,y)=>{
     const data=ctx.getImageData(x,y,26,23).data;
     let count=0;
     for(let i=0;i<data.length;i+=4){
      const [r,g,b,a]=data.subarray(i,i+4);
      if(a>=240&&(teal?g-r>23&&b-r>23:b-g>22&&r-g>12))count++;
     }
     return count;
    };
    return [count(42,307),count(204,317)];
   };
   const fullDye=testCuffs(withGear,true),mixDye=testCuffs(await draw(1,29,s,2),false);
   const join=withGear.getContext('2d').getImageData(133,306,55,16).data;
   let holes=0;
   for(let i=3;i<join.length;i+=4)if(join[i]<245)holes++;
   stat.sleeves={holes,fullDye,mixDye};
   if(holes||Math.min(...fullDye,...mixDye)<140)issues.push(stat.sleeves);
  }
  console.log(n,s,throat,mixed,oldThroat,oldMixed,stat.eyes,JSON.stringify(base.probe));
  if(!throat||throat!==mixed||!oldThroat||oldThroat!==oldMixed||stat.eyes||JSON.stringify(base.probe)!==JSON.stringify(withGear.probe))issues.push(stat);
  for(const old of [0,previous]){
   const seen=new Set();
   for(let mask=0;mask<32;mask++){
    const im=await draw(n,mask,s,old);
    const d=im.getContext('2d').getImageData(0,0,388,524).data;
    let coverage=0,hash=0,edge=0;
    for(let i=0;i<d.length;i+=4)if(d[i+3]>60){
     const u=i/4%388,v=Math.floor(i/1552);
     if(v<=0||u<=0||u>=387||v>=523)edge++;
     coverage++;hash=Math.imul(hash^d[i]^i,16777619);
    }
    if(edge||coverage<18000||seen.has(hash))issues.push({n,s,mask,old,edge,coverage,duplicate:seen.has(hash)});
    seen.add(hash);
   }
   stat[old?'mixedMasks':'newMasks']=seen.size;
  }
  checks.push(stat);
 }
 console.log('issues',issues.length,JSON.stringify(issues).slice(0,250));
 await save('checks.json',JSON.stringify({material,checks,issues},null,2)+'\n');
 if(issues.length)throw Error('review fitting');
}
