module.exports=async({quick})=>{
 const mk=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const fitted=new Image();fitted.src='/jc-fitted.png';await fitted.decode();window.jcFittedArt=fitted;
 const atlas=new Image();atlas.src='/jc.png';await atlas.decode();
 const canvas=mk(atlas.width,atlas.height),ctx=canvas.getContext('2d');ctx.drawImage(atlas,0,0);
 const a=ctx.getImageData(0,0,canvas.width,canvas.height),d=a.data,W=a.width,H=a.height;
 const q=new Int32Array(W*H);let start=0,end=0;
 function visit(n){if(n<0||n>=W*H)return;const i=n*4,R=d[i],G=d[i+1],B=d[i+2];if(d[i+3]&&R>233&&G>219&&B>197&&R-G<35&&G-B<33){d[i+3]=0;q[end++]=n;}}
 for(let x=0;x<W;x++){visit(x);visit((H-1)*W+x);}for(let y=0;y<H;y++){visit(y*W);visit(y*W+W-1);}
 for(const [x,y] of [[1160,55],[1160,158],[1225,66],[1198,176],[1125,170],[482,83],[758,528],[155,318],[282,868]])visit(y*W+x);
 while(start<end){const n=q[start++];if(n%W)visit(n-1);if(n%W<W-1)visit(n+1);visit(n-W);visit(n+W);}
 ctx.putImageData(a,0,0);window.jcPlate=canvas;window.jcHands={};
 const descriptors=[
 {file:'seal45-head',box:[10,65,294,393]}, {file:'seal45-body',box:[298,49,656,445]}, {file:'seal45-legs',box:[663,49,910,446]},
 {file:'seal45-staff',box:[932,9,1268,461],mask:'M932 9H1268V120L1210 232L1100 335L980 461H932Z',alias:'iq-cleric-3'},
 {file:'seal45-book',box:[1205,119,1535,450],mask:'M1268 119 H1535V450H1205V245Z',alias:'iq-cleric-4'},
 {file:'rift50-head',box:[102,512,460,952]}, {file:'rift50-body',box:[536,495,984,1000]}, {file:'rift50-legs',box:[1010,499,1340,992]}
 ];
 const assets=[];
 for(const {file,box:[x,y,r,b],mask,alias} of descriptors){
  const c=mk(r-x,b-y),g=c.getContext('2d');g.translate(-x,-y);if(mask)g.clip(new Path2D(mask));g.drawImage(canvas,0,0);
  const data=g.getImageData(0,0,c.width,c.height).data;let opaque=0,transparent=0;
  for(let i=3;i<data.length;i+=4){if(data[i]>127)opaque++;if(data[i]===0)transparent++;}
  if(!opaque||!transparent)throw Error('alpha missing '+file);
  await save('parts/'+file+'.png',c.toDataURL());assets.push({file,width:c.width,height:c.height,opaque,transparent});
  if(alias){const img=new Image();img.src=c.toDataURL();await img.decode();window.jcHands[alias]=img;}
 }
 await save('parts/gear-atlas.png',canvas.toDataURL());
 const {paintCharacter}=await import('/src/ui/character-painter.ts');
 const {visibleThroat,markNeck,changedPixels}=await import('/probes.mjs');window.jcMark=markNeck;
 const {lookBits}=await import('/src/logic/warrior-look.ts');
 const slots=['head','body','legs','right-hand','left-hand'];
 const old=slots.map((_,i)=>'mm-eclipse-cleric-'+i),new45=slots.map((_,i)=>'iq-cleric-'+i),new50=slots.map((_,i)=>i<3?'tp-stormseal-cleric-'+i:new45[i]);
 const styles=['M01:3:0','F01:3:0','M07:2:2','F03:1:1'];
 const render=async(ids,style,job='cleric')=>{const gear=Object.fromEntries(slots.map((key,i)=>[key,ids[i]]).filter(x=>x[1]));const c=mk(388,524);window.jcProbe=[];window.jcRigProbe=[];await paintCharacter(c,{job,appearance:style,gear});c.probe=window.jcProbe;c.rigProbe=window.jcRigProbe;c.code=lookBits(gear);return c;};
 const combine=(a,b,mask)=>a.map((item,i)=>mask&(1<<i)?item:b[i]);
 const omit=(ids,mask)=>ids.map((id,i)=>mask&(1<<i)?null:id);
 const pair=async ids=>[await render(ids,styles[0]),await render(ids,styles[1])];
 const fit45=await pair(new45),fit50=await pair(new50),baseline=await pair(old);
 async function sheet(file,title,rows,cellW=330,cellH=520,detail=false){
  const cols=rows[0].cells.length,w=cols*(cellW+12)+36,h=rows.length*(cellH+48)+106,c=mk(w,h),g=c.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#10201c';g.fillRect(0,0,w,h);
  function text(s,x,y,size,color='#f7ecd2',align='left'){g.font=`bold ${size}px Tahoma`;g.fillStyle=color;g.textAlign=align;g.fillText(s,x,y);}
  text('UPCLASS ONLINE · JADECRAG VALLEY',24,31,16,'#d2aa66');text(title,24,70,26);text('N-06',w-24,70,19,'#9dcbba','right');
  rows.forEach((row,i)=>{const y=105+i*(cellH+48);text(row.label,24,y-9,17,'#eecb80');row.cells.forEach((im,j)=>{const x=24+j*(cellW+12);g.save();g.beginPath();g.roundRect(x,y,cellW,cellH,10);g.clip();const bg=g.createRadialGradient(x+cellW/2,y+cellH*.4,5,x+cellW/2,y+cellH*.4,cellH*.75);bg.addColorStop(0,'#557463');bg.addColorStop(1,'#172a28');g.fillStyle=bg;g.fillRect(x,y,cellW,cellH);if(detail){const ss=Math.min(cellW/338,(cellH-33)/355);g.drawImage(im,25,0,338,355,x+(cellW-338*ss)/2,y,338*ss,355*ss);}else{const s=Math.min((cellW-8)/388,(cellH-43)/524),ww=388*s,hh=524*s;g.drawImage(im,x+(cellW-ww)/2,y+cellH-37-hh,ww,hh);}g.fillStyle='#091712ad';g.fillRect(x,y+cellH-34,cellW,34);text(row.names?.[j]??(j%2?'Cleric หญิง':'Cleric ชาย'),x+cellW/2,y+cellH-11,15,'#f8eecd','center');g.restore();});});
  await save(file,c.toDataURL());
 }
 await sheet('party-v3.png','ผู้พิทักษ์ผนึกหยก Lv.45  ·  มหาปราชญ์รอยแยกหยก Lv.50',[{label:'Lv.45 ครบ 5 ชิ้น  /  Lv.50 เกราะ 3 ชิ้นพร้อมใช้อาวุธ Lv.45 สำหรับภาพตรวจ',cells:[...fit45,...fit50],names:['45 · ชาย','45 · หญิง','50 · ชาย','50 · หญิง']}],350,550);
 await sheet('detail-v3.png','ตรวจหมวก คอ แขนเสื้อ และของถือ',[{label:'ชุดเต็ม Lv.45 และ Lv.50',cells:[...fit45,...fit50]},{label:'ถอดหมวก · ตรวจผมและคอ',cells:[...await pair(omit(new45,1)),...await pair(omit(new50,1))]}],300,332,true);
 await sheet('mix-v3.png','สลับชุดและชิ้นเดิม',[{label:'ผู้พิทักษ์คราส Lv.45 ที่เคยผ่าน เทียบกับชุดใหม่',cells:[...baseline,...fit45]},{label:'สลับเสื้อ 50 กับกางเกง 45 และสลับกลับ',cells:[...await pair(combine(new50,new45,2)),...await pair(combine(new45,new50,2))]}],280,426);
 await sheet('mix-old-v3.png','สลับชิ้นกับชุดผู้พิทักษ์คราส',[{label:'เสื้อหยก 45 + กางเกงคราส / เสื้อคราส + กางเกงหยก 45',cells:[...await pair(combine(new45,old,2)),...await pair(combine(new45,old,4))]},{label:'เสื้อหยก 50 + กางเกงคราส / เสื้อคราส + กางเกงหยก 50',cells:[...await pair(combine(new50,old,2)),...await pair(combine(new50,old,4))]}],285,440);
 await sheet('slots-v3.png','ทดลองแยกสวมหมวก เสื้อ และกางเกง',[{label:'Lv.45 · ชุดเต็ม / หมวก / เสื้อ / กางเกง',cells:[await render(omit(new45,24),styles[0]),await render(omit(new45,30),styles[0]),await render(omit(new45,29),styles[0]),await render(omit(new45,27),styles[0])],names:['ครบ 3 ช่อง','เฉพาะหมวก','เฉพาะเสื้อ','เฉพาะกางเกง']},{label:'Lv.50 · ชุดเต็ม / หมวก / เสื้อ / กางเกง',cells:[await render(omit(new50,24),styles[1]),await render(omit(new50,30),styles[1]),await render(omit(new50,29),styles[1]),await render(omit(new50,27),styles[1])],names:['ครบ 3 ช่อง','เฉพาะหมวก','เฉพาะเสื้อ','เฉพาะกางเกง']}],285,440);
 await sheet('hands-v3.png','คทาและคัมภีร์ใช้ร่วม Cleric / Mage',[{label:'Cleric ถือสองมือ · Mage ทดสอบถือร่วมกับชุดเดิม',cells:[...fit45,await render(['mm-eclipse-mage-0','mm-eclipse-mage-1','mm-eclipse-mage-2',new45[3],new45[4]],styles[0],'mage'),await render(['mm-eclipse-mage-0','mm-eclipse-mage-1','mm-eclipse-mage-2',new45[3],new45[4]],styles[1],'mage')],names:['Cleric ชาย','Cleric หญิง','Mage ชาย','Mage หญิง']}],310,490);
 const scaleMeasurements=[];
 function visibleBounds(im,minY,maxY){const d=im.getContext('2d').getImageData(0,0,im.width,im.height).data;let left=im.width,right=-1,top=im.height,bottom=-1;for(let y=minY;y<maxY;y++)for(let x=0;x<im.width;x++){if(d[(y*im.width+x)*4+3]<128)continue;left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom);}return{left,right,top,bottom,width:right-left+1,height:bottom-top+1};}
 const scaleRows=[];
 for(const style of styles.slice(0,2)){
  const variants=[omit(new45,31),omit(old,24),omit(new45,24),omit(new50,24)];
  const images=[];for(const ids of variants)images.push(await render(ids,style));
  scaleRows.push({label:style.startsWith('M')?'Cleric ชาย · มือว่าง · สเกลเดียวกัน':'Cleric หญิง · มือว่าง · สเกลเดียวกัน',cells:images,names:['ร่างฐาน','ชุดคราสที่ผ่าน','Lv.45 รุ่นแก้','Lv.50 รุ่นแก้']});
  scaleMeasurements.push({style,variants:images.map((im,i)=>({kind:['bare','accepted-reference','45-v3','50-v3'][i],head:visibleBounds(im,0,220),feet:visibleBounds(im,410,524),headTransform:im.probe,rig:im.rigProbe}))});
 }
 await sheet('scale-compare-v3.png','เทียบสัดส่วนบนร่างและกล้องเดียวกัน',scaleRows,305,440);
 await save('scale-metrics-v3.json',JSON.stringify(scaleMeasurements,null,2)+'\n');
 const probes=[],errors=[],groups=[],knownReferenceEdges=[];
 for(const m of scaleMeasurements){const ref=m.variants[1];for(const v of m.variants.slice(2)){if(JSON.stringify(v.headTransform)!==JSON.stringify(ref.headTransform)||v.head.width>ref.head.width*1.1||v.feet.width<ref.feet.width*.9||v.feet.width>ref.feet.width*1.1||Math.abs(v.feet.bottom-ref.feet.bottom)>4)errors.push({kind:"scale",style:m.style,variant:v.kind,head:v.head,feet:v.feet,reference:ref.feet});}}
 for(const style of styles){for(const [level,ids] of [[45,new45],[50,new50]]){
  const full=await render(ids,style);const throat=await visibleThroat(()=>render(ids,style),[145,198,120,95]);
  window.jcNoHat=true;const bareHat=await render(ids,style);window.jcNoHat=false;
  const eyes=changedPixels(full,bareHat,[184,185,90,31]),hatPixels=changedPixels(full,bareHat,[15,0,360,184]);
  const bare=(await render(omit(ids,31),style)).probe;
  const referenceChin=await visibleThroat(()=>render(old,style),[145,198,120,95]);const mixedChin=[await visibleThroat(()=>render(combine(ids,old,2),style),[145,198,120,95]),await visibleThroat(()=>render(combine(ids,old,4),style),[145,198,120,95])];probes.push({style,level,throat,mixedChin,referenceChin,eyes,hatPixels,base:bare,full:full.probe});
  console.log('probe',style,level,throat,eyes,hatPixels);
  if(!throat||mixedChin[0]!==throat||mixedChin[1]!==referenceChin||eyes||hatPixels<500||!bare.length||JSON.stringify(bare)!==JSON.stringify(full.probe))errors.push({style,level,throat,eyes,hatPixels});
 }}
 function pixels(im){const data=im.getContext('2d').getImageData(0,0,388,524).data;let count=0,edge=0;const edgePixels=[];for(let n=3;n<data.length;n+=4)if(data[n]>127){count++;const x=(n>>2)%388,y=(n>>2)/388|0;if(x===0||x===387||y===0||y===523){edge++;edgePixels.push([x,y,...data.slice(n-3,n+1)]); }}return{data,count,edge,edgePixels};}
 async function audit(style,job,plans){const codes=new Set(),hashes=new Set();let referenceEdge=null;for(const ids of plans){const im=await render(ids,style,job),p=pixels(im);if(job==="mage"&&ids[3]==="mm-eclipse-mage-3"&&ids[4]==="mm-eclipse-mage-4")referenceEdge=JSON.stringify(p.edgePixels);const known=job==="mage"&&ids[3]==="mm-eclipse-mage-3"&&p.edge&&JSON.stringify(p.edgePixels)===referenceEdge;if(known)knownReferenceEdges.push({style,job,ids,edge:p.edge,reason:"G7.197 reference staff edge identical"});if(p.count<8000||(p.edge&&!known))errors.push({style,job,ids,count:p.count,edge:p.edge});codes.add(im.code);hashes.add(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',p.data))).join('.'));}groups.push({style,job,total:plans.length,distinctCodes:codes.size,distinctImages:hashes.size});if(hashes.size!==plans.length||codes.size!==plans.length)errors.push({style,job,duplicates:plans.length-hashes.size});}
 if(!quick){for(const style of styles){const combinations=[...Array.from({length:32},(_,m)=>combine(new45,old,m)),...Array.from({length:7},(_,i)=>combine(new50,new45,i+1)),...[1,2,4,8,16,24,31].map(m=>omit(new45,m)),...[1,2,4,8,16,24,31].map(m=>omit(new50,m)).filter(ids=>ids.some((id,i)=>i<3&&id===new50[i]))];const distinct=[...new Map(combinations.map(ids=>[ids.join('|'),ids])).values()];await audit(style,'cleric',distinct);await audit(style,'mage',Array.from({length:4},(_,i)=>['mm-eclipse-mage-0','mm-eclipse-mage-1','mm-eclipse-mage-2',i&1?new45[3]:'mm-eclipse-mage-3',i&2?new45[4]:'mm-eclipse-mage-4']));}}
 const report={assets,probes,groups,knownReferenceEdges,errors,mode:'actual game painter offline; local preview aliases only, Lv50 armor on shared Cleric base with Lv45 hands; no runtime IDs or class2 equipment test'};await save('checks-v3.json',JSON.stringify(report,null,2)+'\n');console.log('verified',groups.reduce((n,g)=>n+g.total,0),JSON.stringify(errors.slice(0,8)));if(!quick&&errors.length)throw Error('see checks.json');
};
