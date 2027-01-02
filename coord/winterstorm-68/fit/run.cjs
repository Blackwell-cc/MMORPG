// Preview-only hooks: keep the game's slot selection, face fitting and arm poses.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../../..'),read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8').replace(/\r/g,'');
const patch=(s,a,b)=>{if(!s.includes(a))throw Error('missing hook '+a);return s.replace(a,b)};
const motion=process.argv.includes('--motion'),hooks=motion?require('../motion/hooks.cjs'):null;
function transform(src,id){
 let s=src.replace(/\r/g,'');
 if(motion&&id.endsWith('/mage-art.ts'))return patch(s,'const pose = studio.rig(kit,{walk:false,ms:0,distance:0});','window.bindMotion({studio,kit,look,layers,base});return true;');
 if(motion&&id.endsWith('/archer-art.ts'))return patch(s,'const pose = rig.skeleton({kit, hero:{x:0,y:0,side:1}, targets:[], moving:false, time:0, gait:"jog", walked:0},0);','window.archerScale=scale;window.bindMotion({rig,kit,images});return true;');
 if(id.endsWith('/outfit-layers.ts')){
  s=patch(s,'  return {\n    tone,','  const layers={\n    tone,');
  return s.replace(/(    arm: coat\?\.arm[^\n]*\n  };)/,'$1\n  return window.ws(layers,tone,bookPainter,skinPalette[tone]);');
 }
 if(id.endsWith('/archer-art.ts')){

   s=patch(s,'else if (night && (path==="night"||trialNight) && hasMain(bits))','else if (window.e01Bow)');
   return patch(s,'night.body(c,pose,images,1,1,0,false,false,0,0,true,0);','window.nightBody(c,pose,images,1,1,0,false,false,0,0,true,0);');
 }
 if(id.endsWith('/nightstalker/archer.mjs'))return patch(s,'if (k.back === "arrows" && layers?.quiver)', 'if(layers?.eclipseCape)joint(c,r.chest,()=>layers.eclipseCape(c));if (k.back === "arrows" && layers?.quiver)');
 if(id.endsWith('/nightstalker/nightstalker.mjs?reference'))return patch(s,'function shotGrips(c,r,kind){','function shotGrips(c,r,kind){window.recordGrip?.(r);');
 if(id.endsWith('/nightstalker/nightstalker.mjs')){
   if(motion)s=hooks.aim(s,patch);
   s=patch(s,'if(bits&1&&!images.outfit03?.head)tails(c,r)','');
   s=patch(s,'const layers=layersFor(bits,true,r)','');
   s=patch(s,'const img={...images,...layers,tailor:images.tailor}','const img={...images,customHead:images.customHead,outfit03:{...images.outfit03,twoHands:true,bow(){}}}');
   s=s.replace(/const kit=\{\.\.\.A\.defaults\.archer,(?=[^}]*\}\s*Object.assign\(r,\{clock:)/,'const kit={...A.defaults.archer,back:images.outfit03?.quiver?"arrows":"none",');
   // In the same pivot space as the limbs, follow the two new string notches.
   s=patch(s,'a:flex},-48,-46)','a:flex},window.e01Bow?-29:-48,window.e01Bow?-59:-46)');
   s=patch(s,'a:-flex},-47,49)','a:-flex},window.e01Bow?-15:-47,window.e01Bow?50:49)');
   s=patch(s,'part(c,569,746);c.restore()', 'if(window.e01Bow)window.winterTrim(c,sign>0?0:1);else part(c,569,746);c.restore()');
   s=patch(s,'rail(c,569,746)\n    if(r.t<free','rail(c,569,746)\n    if(window.e01Bow)window.winterTrim(c,2)\n    if(r.t<free');
   return patch(s,'function shotGrips(c,r,kind){','function shotGrips(c,r,kind){if(window.gripStudy==="before")return window.previousGrip(c,r,A.fist);window.recordGrip?.(r);');
 }
 if(!motion&&id.endsWith('/codex/archer/archer.mjs'))return patch(s,'function projected(p, q, len, draw) {','if(id==="mage" && img.outfit03?.staff)r.right={...r.right,hand:{...r.right.hand,a:r.right.hand.a-(window.mask&8?4:0),x:r.right.hand.x-(window.mask&8?12:3)}};function projected(p, q, len, draw) {');
 if(id.endsWith('/headwear.ts'))return patch(s,'const result = { key, back, front, fit, hatSheet };','const measure=(fn,part)=>c=>{const {a,b,f}=c.getTransform();window.probes?.push([part,Math.hypot(a,b),f]);fn(c)};const result={key,back:measure(back,"back"),front:measure(front,"front"),fit,hatSheet};');
 if(id.endsWith('/eclipse-fit.ts'))s=patch(s,'if(role==="mage"){\n      at(c,r.chest);','if(role==="mage"||role==="archer"){\n      at(c,r.chest);');
 if(id.endsWith('/eclipse-fit.ts')||id.endsWith('/hollowwood-fit.ts'))return s.replaceAll('insetNeck(c,tone,','window.mark(insetNeck)(c,tone,').replaceAll('fittedNeck(c,r,insetNeck','fittedNeck(c,r,window.mark(insetNeck)');
}
(async()=>{
 const publicDir=process.env.UPCLASS_ART||path.join(root,'packages/client/public');
 const {createServer}=await import(pathToFileURL(require.resolve('vite').replace(/index\.cjs$/,'dist/node/index.js')).href);
 const v=await createServer({optimizeDeps:{noDiscovery:true},publicDir,cacheDir:path.join(root,'.cache-e01'),root:path.join(root,'packages/client'),configFile:false,define:{'process.env':'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},resolve:{alias:{'@upclass/shared':path.join(root,'packages/shared/src')}},logLevel:'error',server:{watch:null,host:'127.0.0.1',port:5231,fs:{allow:[root,publicDir]}},plugins:[{name:'winterstorm-preview',enforce:'pre',transform}]});
 let browser;
 try{
 await v.listen();browser=await require('playwright').chromium.launch({channel:'chrome'});
 const page=await browser.newPage();
 page.on('pageerror',e=>console.log(e.message));page.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,330))});page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url().slice(0,165))});
 if(process.env.UPCLASS_ART)await page.route('**/art/moon-storm/*',r=>r.fulfill({path:path.join(root,'packages/client/public/art/moon-storm',path.basename(new URL(r.request().url()).pathname))}));
 await page.route('**/ws-fit',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
 for(const f of ['source.png','layers.mjs','../../../skills/upclass-equipment-fit/scripts/probes.mjs','../../../skills/upclass-equipment-fit/scripts/anchors.mjs'])await page.route('**/'+path.basename(f),r=>r.fulfill({path:path.resolve(__dirname,f),contentType:f.endsWith('png')?'image/png':'text/javascript'}));
 if(motion)await hooks.routes(page,read,patch);
 await page.addInitScript(()=>window.process={env:{}});await page.goto(v.resolvedUrls.local[0]+'ws-fit');
 await page.exposeFunction('save',(file,data)=>{const dst=path.join(__dirname,motion?"../motion":".",file);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,data.startsWith('data:')?Buffer.from(data.split(',')[1],'base64'):data)});
 await page.evaluate(require(motion?'../motion/render.cjs':'./render.cjs'),{quick:process.argv.includes('--quick'),...(motion?{loot:JSON.parse(read('../motion/loot.json')),bindings:JSON.parse(read('bindings.json'))}:{}),gear:JSON.parse(read('../drops/plan.json')).gear});
 }finally{if(browser)await browser.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
