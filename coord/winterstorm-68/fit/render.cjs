module.exports=async({quick,gear})=>{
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
 async function draw(n,mask=31,style=styles[0],old=0){
  const job=n?'mage':'archer',items={};
  for(let i=0;i<5;i++)if(mask&(1<<i))items[slots[i]]=(n?'sw-mage-':'tp-stormseal-archer-')+i;
  else if(old&(1<<i))items[slots[i]]='mm-eclipse-'+job+'-'+i;
  window.legacy=old;window.setIndex=n;window.mask=mask;window.e01Bow=!n&&!!(mask&8);window.probes=[];window.anchors={};
  const c=mk(388,524);await paintCharacter(c,{job,appearance:style,gear:items});c.probe=window.probes;c.joints=window.anchors;return c;
 }
 const group=async(mask=31,old=0,ss=styles)=>{const out=[];for(const n of [0,1])for(const style of ss.slice(0,2))out.push(await draw(n,mask,style,old));return out};
 const full=await group();
 for(const c of [full[0],full[2]])console.log(JSON.stringify(c.probe),JSON.stringify(c.joints));

 async function board(name,title,rows,w=368,h=497,detail=false){
  const W=40+4*w+36,H=88+rows.length*(h+74),el=mk(W,H),g=el.getContext('2d');
  const label=(a,x,y,size,color='#fff3da',align='left')=>{g.font='bold '+size+'px Tahoma';g.textAlign=align;g.fillStyle=color;g.fillText(a,x,y)};
  g.fillStyle='#0a1c2a';g.fillRect(0,0,W,H);g.fillStyle='#cfab70';g.fillRect(0,0,W,4);
  label('UPCLASS ONLINE    /    E-01     •     ช่องผาพายุเหมันต์',20,34,16,'#f6d492');
  label(title,20,71,26);label('NIGHTSTALKER    /    FROSTFIRE MAGE',W-20,35,15,'#9dc2d9','right');
  rows.forEach(([desc,cells],j)=>{
   const y=118+j*(h+74);label(desc,20,y-10,18,'#a7e3dc');
   cells.forEach((im,i)=>{
    const x=20+i*(w+12);g.save();g.beginPath();g.roundRect(x,y,w,h+29,11);g.clip();
    const grad=g.createRadialGradient(x+w/2,y+h*.48,5,x+w/2,y+h*.48,h*.73);
    grad.addColorStop(0,i<2?'#6c948d':'#7583a2');grad.addColorStop(1,i<2?'#16343f':'#1b304c');
    g.fillStyle=grad;g.fillRect(x,y,w,h+29);g.imageSmoothingQuality='high';
    if(detail)g.drawImage(im,0,95,388,276,x,y,w,h);
    else{
     const k=Math.min(w/388,h/535),base=y+h-17;
     g.fillStyle='#06152069';g.beginPath();g.ellipse(x+w*.51,base,w*.302,w*.027,0,0,Math.PI*2);g.fill();
     g.drawImage(im,x+(w-388*k)/2,base-(i<2?498:507)*k,388*k,524*k);
    }
    g.fillStyle='#07161db3';g.fillRect(x,y+h,w,29);
    label((i<2?'Nightstalker':'Frostfire Mage')+(i%2?'  /  หญิง':'  /  ชาย'),x+w/2,y+h+21,16,'#fff1cd','center');g.restore()
   });
  });await save(name+'.png',el.toDataURL());
 }
 const mixA=await group(27,7),mixB=await group(29,7),alt=await group(31,0,styles.slice(2));
 await board('party','พรานม่านหิมะ Lv.55   /   เพลิงใต้ธาร Lv.60',[['สวมครบ 5 ชิ้น',full]],388,534);
 await board('mix','สลับชุดกับผู้พิทักษ์คราส Lv.45',[['เสื้อใหม่ + กางเกงคราส',mixA],['เสื้อคราส + กางเกงใหม่',mixB]],328,440);
 await board('detail','ตรวจปีกหมวก คอ หัวไหล่ และมือ',[['ทรงผมและสีผิวเพิ่มเติม',alt],['ถอดหมวก',await group(30)]],388,276,true);
 await board('slots','ตรวจชิ้นสวมแยกตามช่อง',[['สวมเฉพาะเสื้อ',await group(2)],['สวมเฉพาะกางเกง',await group(4)],['สวมเฉพาะหมวก',await group(1)]],268,360);

 await board('hands','ตรวจอาวุธและมือเปล่า',[['เฉพาะมือหลัก',await group(15)],['เฉพาะมือรอง',await group(23)],['ถอดอาวุธทั้งสองช่อง',await group(7)]],288,385);
 await board('swap','สลับหมวกและอาวุธกับชุดคราส',[['หมวกคราส + ชุดใหม่   /   เมจใช้ตำราคราส',await group(14,31).then(async a=>[...(await group(30,1)).slice(0,2),...a.slice(2)])],['หมวกใหม่ + ชุดคราส   /   เมจใช้คทาคราส',await group(17,7).then(async a=>[...(await group(25,7)).slice(0,2),...(await group(17,15)).slice(2)])]],365,488);
 await board('compare','เทียบร่างฐาน ชุดเดิม และชุดเต็มที่สเกลเดียวกัน',[['ถอดอุปกรณ์',await group(0)],['ผู้พิทักษ์คราส Lv.45 ตามสิทธิ์ของสาย', [...(await group(0,7)).slice(0,2),...(await group(0,31)).slice(2)]],['ชุดใหม่',full]],260,356);
 const small=mk(720,206),sg=small.getContext('2d');sg.fillStyle='#1b373c';sg.fillRect(0,0,720,206);
 for(const [i,im] of full.entries()){
  const x=90+180*i;
  sg.fillStyle='#10272e';sg.beginPath();sg.ellipse(x,169,43,7,0,0,2*Math.PI);sg.fill();
  sg.imageSmoothingQuality='high';sg.drawImage(im,x-62,169-(i<2?498:507)*.32,388*.32,524*.32);
  sg.fillStyle='#ffe4ab';sg.font='bold 14px Tahoma';sg.textAlign='center';sg.fillText((i<2?'Nightstalker':'Frostfire Mage')+(i%2?' หญิง':' ชาย'),x,196);
 }
 await save('scale.png',small.toDataURL());
 if(quick)return;
 await window.saveParts();
 await save('bindings.json',JSON.stringify(gear.map(({branch,level,slot,id,name},i)=>{
  const prefix=i<5?'0-':'1-',layers=[['rear','brim'],['coat','hem','arm00','arm01','arm10','arm11','pad0','pad1'],['boot0','boot1'],[],[]][i%5].map(v=>prefix+v);
  if(!layers.length)layers.push(({3:'bow',4:'case',8:'rod',9:'book'})[i]);
  return {branch,level,slot,id,name,parts:layers,alias:(i<5?'tp-stormseal-archer-':'sw-mage-')+i%5,anchor:['neck','chest / shoulder / elbow / hand','hip / knee / ankle','right.hand',i<5?'chest':'left.cover'][i%5]};
 }),null,2)+'\n');
 const checks=[],issues=[];
 for(const n of [0,1])for(const s of styles){
  const previous=n?31:7,withGear=await draw(n,31,s),base=await draw(n,0,s);
  const box=[155,208,127,71],eyes=[n?196:186,n?189:180,76,26];
  const evaluate=async(mask,old)=>visibleThroat(()=>draw(n,mask,s,old),box);
  const throat=await evaluate(31,0),mixed=await evaluate(27,4),oldThroat=await evaluate(29,2),oldMixed=await evaluate(25,6);
  window.hideFront=true;const withoutBrim=await draw(n,31,s);window.hideFront=false;
  const stat={branch:gear[n*5].branch,style:s,base:base.probe,full:withGear.probe,neck:throat,mixed,oldThroat,oldMixed,eyes:changedPixels(withGear,withoutBrim,eyes),newMasks:0,mixedMasks:0};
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
 await save('checks.json',JSON.stringify({checks,issues},null,2)+'\n');
 if(issues.length)throw Error('review fitting');
}