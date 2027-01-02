const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
const {transform}=require('./runtime-client-wiring.cjs');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const {createServer}=await import(pathToFileURL(require.resolve('vite').replace(/index\.cjs$/,'dist/node/index.js')).href);
 const publicDir=process.env.UPCLASS_ART||path.join(root,'packages/client/public');
 const v=await createServer({optimizeDeps:{noDiscovery:true},publicDir,cacheDir:path.join(root,'node_modules/.vite-jadecrag-runtime-check'),root:path.join(root,'packages/client'),configFile:false,
 define:{'process.env':'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},resolve:{alias:{'@upclass/shared':path.join(root,'packages/shared/src')}},logLevel:'error',server:{watch:null,host:'127.0.0.1',port:5227,fs:{allow:[root,publicDir]}},plugins:[{name:'jadecrag-registry-check',enforce:'pre',transform}]});
 let browser;
 try{
  await v.listen();browser=await require('playwright').chromium.launch({channel:'chrome'});const page=await browser.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400){const error='HTTP '+r.status()+' '+r.url();errors.push(error);console.log(error);}});
  await page.route('**/jc-test',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
  await page.route('**/art/moon-storm/jc-*.png',r=>{
   const file=new URL(r.request().url()).pathname.split('/').at(-1);
   return r.fulfill({path:path.join(root,'packages/client/public/art/moon-storm',file)});
  });
  await page.addInitScript(()=>window.process={env:{}});await page.goto(v.resolvedUrls.local[0]+'jc-test');
  // Full check uses the actual item IDs (no borrowed runtime aliases).
  const result=await page.evaluate(async()=>{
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
   return results;
  });
  for(const row of result){assert.equal(row.distinctImages,row.combinations);assert.equal(row.distinctBits,row.combinations);}
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(__dirname,'runtime-fit-checks.json'),JSON.stringify({result,scope:'actual new item IDs, actual runtime fit module; central game registry routed only in offline Vite preview',errors},null,2)+'\n');
  console.log(result);
 }finally{if(browser)await browser.close();await v.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
