// Preview-only hooks: keep the game's slot selection, face fitting and arm poses.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../../..'),read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8').replace(/\r/g,'');
(async()=>{
 const publicDir=process.env.UPCLASS_ART||path.join(root,'packages/client/public');
 const {createServer}=await import(pathToFileURL(require.resolve('vite').replace(/index\.cjs$/,'dist/node/index.js')).href);
 const v=await createServer({optimizeDeps:{noDiscovery:true},publicDir,cacheDir:path.join(root,'node_modules/.cache-pb40'),root:path.join(root,'packages/client'),configFile:false,define:{'process.env':'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},resolve:{alias:{'@upclass/shared':path.join(root,'packages/shared/src')}},logLevel:'error',server:{watch:null,host:'127.0.0.1',port:5294,fs:{allow:[root,publicDir]}}});
 let browser;
 try{
 await v.listen();browser=await require(process.env.PLAYWRIGHT_PATH||'playwright').chromium.launch({channel:'chrome'});
 const page=await browser.newPage();
 page.on('pageerror',e=>console.log(e.message));page.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,330))});page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url().slice(0,165))});
 if(process.env.UPCLASS_ART)await page.route('**/art/moon-storm/*',r=>r.fulfill({path:path.join(root,'packages/client/public/art/moon-storm',path.basename(new URL(r.request().url()).pathname))}));
 await page.route('**/pollen-fit',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));

 await page.addInitScript(()=>window.process={env:{}});await page.goto(v.resolvedUrls.local[0]+'pollen-fit');
 await page.exposeFunction('save',(file,data)=>{const dst=path.join(__dirname,file);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,data.startsWith('data:')?Buffer.from(data.split(',')[1],'base64'):data)});
 await page.evaluate(require('./render.cjs'),{quick:process.argv.includes('--quick'),gear:JSON.parse(read('../drops/plan.json')).gear});
 }finally{if(browser)await browser.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
