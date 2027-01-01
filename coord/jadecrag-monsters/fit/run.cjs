const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../../..'),read=f=>fs.readFileSync(path.join(__dirname,f),'utf8').replace(/\r/g,'');
const patch=(s,a,b)=>{const t=s.replace(a,b);if(s===t)throw Error('preview injection missing: '+String(a).slice(0,110));return t;};
function transform(src,id){
 const s=src.replace(/\r/g,'');
 if(id.endsWith('/ironwhorl-fit.ts'))return s.slice(0,s.indexOf('export function windHead'))+read('layers.ts').replace('JCTIER','45');
 if(id.endsWith('/storm-fit.ts'))return s.slice(0,s.indexOf('const hats:'))+read('layers.ts').replace('JCTIER','50');
 if(id.endsWith('/hollowwood-fit.ts'))return s.replaceAll('insetNeck(c,tone,','window.jcMark(insetNeck)(c,tone,');
 if(id.endsWith('/outfit-layers.ts'))return patch(patch(patch(s,'let img=atlases?.[0]','let img=window.jcHands[i.id]??atlases?.[0]'),'quarryMantle:worn.body?.id==="iq-cleric-1"?quarry:undefined','quarryMantle:worn.body?.id==="iq-cleric-1"?quarry:worn.body?.id==="tp-stormseal-cleric-1"?storm:undefined'),'stormMantle:worn.body?.id==="tp-stormseal-cleric-1"','stormMantle:false');
 if(id.endsWith('/codex/cleric/cleric.mjs'))return patch(s,'function stormSleeve(c,b,quarry){','function stormSleeve(c,b,quarry){if(quarry?.jadeSleeve){quarry.jadeSleeve(c,b,b.shoulder.x<0);return;}');
 if(id.endsWith('/hollowwood-hands.ts'))return patch(s,/angle:-42.9,origin:\[187,324\][\s\S]*?jewel:\[404,86\]/,'angle:-34,origin:[121,286],scale:.48,split:8,top:-31,bottom:83,colors:["#352029","#99705a","#57402e","#1d191c"],jewel:[248,115]');
 if(id.endsWith('/headwear.ts'))return patch(s,'const result = { key, back, front, fit, hatSheet };','const measure=(fn,part)=>c=>{const {a,b,f}=c.getTransform();window.jcProbe?.push([part,Math.hypot(a,b),f]);fn(c)};const result={key,back:measure(back,"back"),front:measure(front,"front"),fit,hatSheet};');
}
(async()=>{
 const {createServer}=await import(pathToFileURL(require.resolve('vite').replace(/index\.cjs$/,'dist/node/index.js')).href);
 const publicDir=process.env.UPCLASS_ART||path.join(root,'packages/client/public');
 const v=await createServer({optimizeDeps:{noDiscovery:true},publicDir,cacheDir:path.join(root,'node_modules/.vite-jadecrag-fit'),root:path.join(root,'packages/client'),configFile:false,define:{'process.env':'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},resolve:{alias:{'@upclass/shared':path.join(root,'packages/shared/src')}},logLevel:'error',server:{watch:null,host:'127.0.0.1',port:5217,fs:{allow:[root,publicDir]}},plugins:[{name:'jadecrag-fit-preview',enforce:'pre',transform}]});
 let browser;
 try{await v.listen();browser=await require('playwright').chromium.launch({channel:'chrome'});const page=await browser.newPage();page.on('pageerror',e=>console.log('pageerror',e.message));page.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,220))});page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url().slice(0,200))});
 await page.route('**/jc-test',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));await page.route('**/probes.mjs',r=>r.fulfill({path:path.join(__dirname,'probes.mjs'),contentType:'text/javascript'}));await page.route('**/jc-fitted.png',r=>r.fulfill({path:path.join(__dirname,'fitted-art-v3.png')}));await page.route('**/jc.png',r=>r.fulfill({path:path.join(__dirname,'../gear-v1.png')}));
 await page.addInitScript(()=>window.process={env:{}});await page.goto(v.resolvedUrls.local[0]+'jc-test');await page.exposeFunction('save',(file,data)=>{const dst=path.join(__dirname,file);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,data.startsWith('data:')?Buffer.from(data.split(',')[1],'base64'):data);});await page.evaluate(require('./render.cjs'),{quick:process.argv.includes('--quick')});
 }finally{if(browser)await browser.close();await v.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
