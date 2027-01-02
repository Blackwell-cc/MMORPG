module.exports=async({quick,gear})=>{
 gear=[...gear.slice(5),...gear.slice(0,5)];
 const mk=(w,h)=>Object.assign(document.createElement("canvas"),{width:w,height:h});
 const atlas=new Image();atlas.src='/source.png';await atlas.decode();
 const {paintCharacter}=await import('/src/ui/character-painter.ts');
 const {visibleThroat,markNeck,changedPixels}=await import('/probes.mjs');window.mark=markNeck;
 const probe=mk(atlas.width,atlas.height).getContext('2d');probe.drawImage(atlas,0,0);
 console.log('atlas',atlas.width,atlas.height,...probe.getImageData(30,30,1,1).data);
 const {init}=await import('/layers.mjs');await init(atlas);
 const slots=['head','body','legs','right-hand','left-hand'];
 const styles=['M01:3:0','F01:3:0','M07:2:2','F03:1:1'];
 async function draw(n,mask=31,style=styles[0],old=0,shared=false){
  const job=shared?'cleric':n?'mage':'archer',items={};
  for(let i=0;i<5;i++)if(mask&(1<<i))items[slots[i]]=(n?'sw-mage-':'bp-archer-')+i;
  else if(old&(1<<i))items[slots[i]]='mm-eclipse-'+job+'-'+i;
  window.eclipseSilk=null;window.shared=shared;window.legacy=old;window.setIndex=n;window.mask=mask;window.probes=[];window.anchors={};
  const c=mk(388,524);await paintCharacter(c,{job,appearance:style,gear:items});c.probe=window.probes;c.joints=window.anchors;return c;
 }
 const group=async(mask=31,old=0,ss=styles)=>{const out=[];for(const n of [0,1])for(const style of ss.slice(0,2))out.push(await draw(n,mask,style,old));return out};
 window.loupe=true;
 const full=await group();
 for(const c of [full[0],full[2]])console.log(JSON.stringify(c.probe),JSON.stringify(c.joints));

 async function board(name,title,rows,w=368,h=497,detail=false){
  const W=40+4*w+36,H=88+rows.length*(h+74),el=mk(W,H),g=el.getContext('2d');
  const label=(a,x,y,size,color='#fff3da',align='left')=>{g.font='bold '+size+'px Tahoma';g.textAlign=align;g.fillStyle=color;g.fillText(a,x,y)};
  g.fillStyle='#0a1c2a';g.fillRect(0,0,W,H);g.fillStyle='#cfab70';g.fillRect(0,0,W,4);
  label('UPCLASS ONLINE    /    W-05     •     ทุ่งกระดิ่งเกสร',20,34,16,'#f6d492');
  label(title,20,71,26);if(name!=='scale')label(name==='shared'?'CLERIC    /    SHARED GEAR':'ARCHER    /    MAGE    •    Lv.40',W-20,35,15,'#9dc2d9','right');
  rows.forEach(([desc,cells],j)=>{
   const y=118+j*(h+74);label(desc,20,y-10,18,'#a7e3dc');
   cells.forEach((im,i)=>{
    const x=20+i*(w+12);g.save();g.beginPath();g.roundRect(x,y,w,h+29,11);g.clip();
    const grad=g.createRadialGradient(x+w/2,y+h*.48,5,x+w/2,y+h*.48,h*.73);
    grad.addColorStop(0,i<2?'#6c948d':'#7583a2');grad.addColorStop(1,i<2?'#16343f':'#1b304c');
    g.fillStyle=grad;g.fillRect(x,y,w,h+29);g.imageSmoothingQuality='high';
    if(detail)g.drawImage(im,0,190,776,552,x,y,w,h);
    else{
     const k=Math.min(w/388,h/535),base=y+h-17;
     g.fillStyle='#06152069';g.beginPath();g.ellipse(x+w*.51,base,w*.302,w*.027,0,0,Math.PI*2);g.fill();
     g.drawImage(im,x+(w-388*k)/2,base-(i<2?498:507)*k,388*k,524*k);
    }
    g.fillStyle='#07161db3';g.fillRect(x,y+h,w,29);
    label((name==='shared'?'Cleric':i<2?'Archer':'Mage')+(i%2?'  /  หญิง':'  /  ชาย'),x+w/2,y+h+21,16,'#fff1cd','center');g.restore()
   });
  });await save(name+'.png',el.toDataURL());
 }
 const mixA=await group(27,7),mixB=await group(29,7),alt=await group(31,0,styles.slice(2));

 await board('party','พรานหอกอำพัน   /   ผู้ขานระฆังหมอก',[['ชุดเต็ม 5 ชิ้น',full]],388,534);
 await board('mix','สลับเสื้อและกางเกงกับผู้พิทักษ์คราส',[['เสื้อทุ่งกระดิ่งเกสร + กางเกงคราส',mixA],['เสื้อคราส + กางเกงทุ่งกระดิ่งเกสร',mixB]],336,461);
 if(quick)return;
 await board('detail','ตรวจคอ บ่า ปลายแขน และจุดถืออาวุธ',[['ชุดเต็ม',full],['เสื้อคราส',mixB]],390,278,true);
 await board('swap','ทดสอบช่องอุปกรณ์อิสระ',[['ถอดหมวก',await group(30)],['สลับหมวกและอาวุธเป็นชุดคราส',await group(6,25)],['สลับเฉพาะตำราและซองลูกศร',await group(15,16)]],267,363);
 await board('slots','ตรวจอาวุธแยกมือ',[['ธนูและคทา',await group(15)],['ซองลูกศรและตำรา',await group(23)],['มือเปล่า',await group(7)]],255,352);
 await board('looks','ตรวจทรงผมและสีผิว',[['ชาย 07 และหญิง 03',alt],['ถอดฮู้ดและหมวก',await group(30,0,styles.slice(2))]],295,404);
 await board('scale','เทียบสเกล',[['ชุดคราส',await group(0,31)],['ชุดใหม่',full]],147,192);
 const shared=async mask=>{const list=[];for(const s of styles.slice(0,2))list.push(await draw(1,mask,s,0,true));return list};
 await board('shared','ทดสอบคทาและตำรากับ Cleric',[['คทาอย่างเดียว   /   ตำราอย่างเดียว',[...await shared(8),...await shared(16)]],['สวมสองมือ   /   ถอดทั้งคู่',[...await shared(24),...await shared(0)]]],300,405);

 window.loupe=false;
 const alpha=(key,x,y)=>{
  const [u,v]=window.pieceBoxes[key];
  return window.pieceArt[key].getContext('2d').getImageData(x-u,y-v,1,1).data[3];
 };
 const stick=mk(260,1440),sc=stick.getContext('2d');
 sc.translate(130,640);sc.scale(4,4);window.bellStaff(sc);
 // Measure the shaft perpendicular to its axis in hand space, sampling above and below the hand.
 const shaftWidths=[-53,-28,36,90,130].map(offset=>{
  const line=sc.getImageData(105,640+offset*4,50,1).data;
  let w=0;
  for(let i=3;i<line.length;i+=4)if(line[i]>=128)w++;
  return w/4;
 });
 console.log('shaft widths',JSON.stringify(shaftWidths));
 if(Math.max(...shaftWidths)-Math.min(...shaftWidths)>.5||Math.min(...shaftWidths)<7)throw Error('shaft diameter');
 const material={shaftWidths,staffHole:alpha('rod',1340,92),staffEye:alpha('rod',1326,187),shaft:alpha('rod',1326,380),book:alpha('book',1375,704)};
 if(material.staffHole||Math.min(material.staffEye,material.shaft,material.book)<245)throw Error(JSON.stringify(material));
 await window.saveParts();
 await save('bindings.json',JSON.stringify(gear.map(({branch,level,slot,id,name},i)=>{
  const prefix=i<5?'0-':'1-',layers=[['rear','brim'],['coat','hem','arm00','arm01','arm10','arm11','pad0','pad1'],['boot0','boot1'],[],[]][i%5].map(v=>prefix+v);
  if(i===6)layers.splice(0,layers.length,'1-coat','1-hem','bellSleeve','1-arm10','1-arm11','1-pad0','1-pad1');
  if(!layers.length)layers.push(({3:'bow',4:'quiver',8:'rod',9:'book'})[i]);
  return {branch,level,slot,id,name,parts:layers,procedural:i===1?['fittedNeck']:i===6?['collar','insetNeck']:i%5===2?['thigh','shin']:[],alias:(i<5?'bp-archer-':'sw-mage-')+i%5,anchor:['neck','chest / shoulder / elbow / hand','hip / knee / ankle',i<5?'left.hand':'right.hand',i<5?'chest':'left.cover (Mage) / left.hand (Cleric)'][i%5]};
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
    return [count(37,307),count(204,317)];
   };
   const fullDye=testCuffs(withGear,false),mixDye=testCuffs(await draw(1,29,s,2),false);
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
