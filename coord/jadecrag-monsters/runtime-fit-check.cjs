const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {transform}=require('./runtime-client-wiring.cjs');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const teamA=process.argv.includes('--team-a');
const lookFix=teamA?execFileSync('git',['show','f623845ff:packages/client/src/logic/warrior-look.ts'],{cwd:root,encoding:'utf8'}):null;
(async()=>{
 const {createServer}=await import(pathToFileURL(require.resolve('vite').replace(/index\.cjs$/,'dist/node/index.js')).href);
 const publicDir=process.env.UPCLASS_ART||path.join(root,'packages/client/public');
 const v=await createServer({optimizeDeps:{noDiscovery:true},publicDir,cacheDir:path.join(root,'node_modules/.vite-jadecrag-runtime-check'),root:path.join(root,'packages/client'),configFile:false,
 define:{'process.env':'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},resolve:{alias:{'@upclass/shared':path.join(root,'packages/shared/src')}},logLevel:'error',server:{watch:null,host:'127.0.0.1',port:5227,fs:{allow:[root,publicDir]}},plugins:[{name:'jadecrag-registry-check',enforce:'pre',transform(src,id){return lookFix&&id.endsWith('/warrior-look.ts')?lookFix:transform(src,id);}}]});
 let browser;
 try{
  await v.listen();browser=await require('playwright').chromium.launch({channel:'chrome'});const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400){const error='HTTP '+r.status()+' '+r.url();errors.push(error);console.log(error);}});
  await page.route('**/jc-test',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
  await page.route('**/jc-review-field.jpg',r=>r.fulfill({path:path.join(__dirname,'motion/assets/field-2.jpg')}));
  await page.route('**/art/moon-storm/jc-*.png',r=>{
   const file=new URL(r.request().url()).pathname.split('/').at(-1);
   return r.fulfill({path:path.join(root,'packages/client/public/art/moon-storm',file)});
  });
  await page.addInitScript(()=>window.process={env:{}});await page.goto(v.resolvedUrls.local[0]+'jc-test');
  // Full check uses the actual item IDs (no borrowed runtime aliases).
  const output=await page.evaluate(async()=>{
   const {paintCharacter}=await import('/src/ui/character-painter.ts');
   const {lookBits}=await import('/src/logic/warrior-look.ts');
   const slots=['head','body','legs','right-hand','left-hand'],jade=slots.map((_,i)=>'jc-seal45-'+i),old=slots.map((_,i)=>'mm-eclipse-cleric-'+i);
   const results=[];
   for(const appearance of ['M01:3:0','F01:3:0','M07:2:2','F03:1:1']){
    const images=new Set(),bits=new Set();
    for(let mask=0;mask<32;mask++){
     const gear=Object.fromEntries(slots.map((slot,i)=>[slot,mask&(1<<i)?jade[i]:old[i]]));
     bits.add(lookBits(gear));const c=document.createElement('canvas');c.width=388;c.height=524;
     await paintCharacter(c,{job:'cleric',appearance,gear});
     const img=c.getContext('2d').getImageData(0,0,c.width,c.height);
     let count=0;for(let i=3;i<img.data.length;i+=4)if(img.data[i]>127)count++;
     if(count<8000)throw Error('empty '+appearance+' '+mask);
     images.add(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',img.data))).join(','));
    }
    results.push({appearance,combinations:32,distinctImages:images.size,distinctBits:bits.size});
   }
   for(const appearance of ['M01:3:0','F01:3:0','M07:2:2','F03:1:1']){
    const images=new Set(),bits=new Set();
    for(let mask=0;mask<4;mask++){
     const gear=Object.fromEntries(slots.map((slot,i)=>[slot,i<3?'mm-eclipse-mage-'+i:mask&(1<<(i-3))?jade[i]:'mm-eclipse-mage-'+i]));
     bits.add(lookBits(gear));const c=document.createElement('canvas');c.width=388;c.height=524;
     await paintCharacter(c,{job:'mage',appearance,gear});
     const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
     images.add(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data))).join(','));
    }
    results.push({appearance:'Mage '+appearance,combinations:4,distinctImages:images.size,distinctBits:bits.size});
   }
   const mk=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
   const full=Object.fromEntries(slots.map((key,i)=>[key,jade[i]]));
   async function portrait(appearance,gear){const c=mk(388,524);await paintCharacter(c,{job:'cleric',appearance,gear});return c;}
   const field=new Image();field.src='/jc-review-field.jpg';await field.decode();
   async function sheet(title,subtitle,rows,cellW,cellH){
     const cols=rows[0].length,w=cols*(cellW+12)+36,h=94+rows.length*(cellH+12)+18,c=mk(w,h),g=c.getContext('2d');
     g.fillStyle='#10211d';g.fillRect(0,0,w,h);g.fillStyle='#c5a76d';g.font='bold 15px Tahoma';g.fillText('UPCLASS ONLINE · JADECRAG VALLEY',22,28);
     g.fillStyle='#f9edd7';g.font='bold 27px Tahoma';g.fillText(title,22,58);g.font='15px Tahoma';g.fillStyle='#d0ded4';g.fillText(subtitle,22,82);
     for(let row=0;row<rows.length;row++)for(let col=0;col<cols;col++){
       const cell=rows[row][col],x=18+col*(cellW+12),y=94+row*(cellH+12);
       const actor=await portrait(cell.appearance,cell.gear);
       g.save();g.beginPath();g.roundRect(x,y,cellW,cellH,10);g.clip();
       g.fillStyle='#234039';g.fillRect(x,y,cellW,cellH);g.globalAlpha=.28;g.drawImage(field,x,y,cellW,cellH-35);g.globalAlpha=1;
       const shade=g.createLinearGradient(0,y,0,y+cellH);shade.addColorStop(0,'#18332899');shade.addColorStop(1,'#203b28bb');g.fillStyle=shade;g.fillRect(x,y,cellW,cellH);
       const s=Math.min((cellW-9)/388,(cellH-39)/524),ww=388*s,hh=524*s;g.imageSmoothingQuality='high';g.drawImage(actor,x+(cellW-ww)/2,y+cellH-35-hh,ww,hh);
       g.fillStyle='#10211ddd';g.fillRect(x,y+cellH-35,cellW,35);g.font='bold 15px Tahoma';g.fillStyle='#f6eacb';g.textAlign='center';g.fillText(cell.label,x+cellW/2,y+cellH-13);g.restore();
     }
     return c.toDataURL('image/png').split(',')[1];
   }
   const hero=['M01:3:0','F01:3:0'];
   const review=await sheet('ผู้พิทักษ์ผนึกหยก Lv.45','ตัววาดเกม · สวมจริง 5 ช่อง · ก่อนและหลังด้วยร่างเดียวกัน',[[
     {appearance:hero[0],gear:{},label:'Cleric ชาย · ชุดฐาน'},
     {appearance:hero[0],gear:full,label:'Cleric ชาย · ชุดหยกเต็มเซ็ต'},
     {appearance:hero[1],gear:{},label:'Cleric หญิง · ชุดฐาน'},
     {appearance:hero[1],gear:full,label:'Cleric หญิง · ชุดหยกเต็มเซ็ต'}
   ]],340,520);
   const labels=['มงกุฎเนตรผนึก','จีวรพิทักษ์ศิลา','สนับขาผนึกธาร','คทาแสงผนึก','คัมภีร์ตาน้ำหยก'];
   const slotsReview=await sheet('ทดลองสวมแยกทีละชิ้น','รหัส jc-seal45-0 ถึง jc-seal45-4 จากทะเบียนของแมพ · สวม/ถอดแยกอิสระ',[slots.map((slot,i)=>({appearance:hero[0],gear:{[slot]:jade[i]},label:labels[i]})),slots.map((slot,i)=>({appearance:hero[1],gear:{[slot]:jade[i]},label:labels[i]}))],280,440);
   return {results,review,slotsReview};
  });
  const result=output.results;
  for(const row of result){assert.equal(row.distinctImages,row.combinations);assert.equal(row.distinctBits,row.combinations);}
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(__dirname,'runtime-equip-review.png'),Buffer.from(output.review,'base64'));
  fs.writeFileSync(path.join(__dirname,'runtime-equip-slots.png'),Buffer.from(output.slotsReview,'base64'));
  fs.writeFileSync(path.join(__dirname,'runtime-fit-checks.json'),JSON.stringify({result,teamALookFix:teamA?'f623845ff':null,scope:'actual new item IDs, actual runtime fit module; central game registry routed only in offline Vite preview',errors},null,2)+'\n');
  console.log(result);
 }finally{if(browser)await browser.close();await v.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
