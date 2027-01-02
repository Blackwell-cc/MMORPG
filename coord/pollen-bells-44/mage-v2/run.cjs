// Preview-only hooks: keep the game's slot selection, face fitting and arm poses.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'../../..'),read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8').replace(/\r/g,'');
const patch=(s,a,b)=>{if(!s.includes(a))throw Error('missing hook '+a);return s.replace(a,b)};
function transform(src,id){
 let s=src.replace(/\r/g,'');
 if(id.endsWith('/outfit-layers.ts')){
  s=patch(s,'  return {\n    tone,','  const layers={\n    tone,');
  return s.replace(/(    arm: coat\?\.arm[^\n]*\n  };)/,'$1\n  return window.pollenLayers(layers,tone,bookPainter,skinPalette[tone]);');
 }
 if(id.endsWith('/character-painter.ts'))return patch(s,'const c=canvas.getContext("2d")!;','const c=canvas.getContext("2d")!; if(window.loupe){canvas.width*=2;canvas.height*=2;c.scale(2,2)}');
 if(id.endsWith('/meadow-hands.mjs')){
  s=patch(s,'function towerCuff(c){','function towerCuff(c,dye){');
  s=patch(s,"c.fillStyle='#6b3427';","c.fillStyle=dye?.[1]||'#6b3427';");
  s=patch(s,'else if(fabric) towerCuff(c)','else if(fabric) towerCuff(c,dye)');
  s=patch(s,'wrap=true,fabric,skin,bracer)','wrap=true,fabric,skin,bracer,dye)');
  s=patch(s,"'#713725','#422522',2.2","dye?.[1]||'#713725',dye?.[0]||'#422522',2.2");
  s=patch(s,"['#ad6542','#8a472f','#6c3425','#462222']","dye?[dye[2],dye[3],dye[1],dye[0]]:['#ad6542','#8a472f','#6c3425','#462222']");
  s=patch(s,"'#4a251e',2.2","dye?.[0]||'#4a251e',2.2");
  return patch(s,"'#d78f61',null","dye?'#fffbef59':'#d78f61',null");
 }
 if(id.endsWith('/codex/archer/archer.mjs')){
  s=patch(s,'portrait(c, img, id, k, r);','c.save();if(window.setIndex===0&&(window.mask&1)){c.clip(new Path2D("M-57 -93 Q-4 -152 54 -122 Q99 -96 90 -38 Q82 12 53 18 L-16 17L-55 -14Z"))}portrait(c, img, id, k, r);c.restore();');
  s=patch(s,'function fist(c, b, kind, gripping = false, mirror = false) {','function fist(c,b,kind,gripping=false,mirror=false,robeDye){');
  s=patch(s,'brush(c), dye = glove[kind];','brush(c), dye = robeDye ?? glove[kind];');
  s=patch(s,'k.wrists, grip, mirror);','k.wrists, grip, mirror, layers?.robeDye);');
  return patch(s,'function projected(p, q, len, draw) {','if(id==="mage" && img.outfit03?.staff)r.right={...r.right,hand:{...r.right.hand,a:r.right.hand.a+(window.mask&8?0:-.75),x:r.right.hand.x-(window.mask&8?3:5)}};function projected(p, q, len, draw) {');
 }
 if(id.endsWith('/headwear.ts'))return patch(s,'const result = { key, back, front, fit, hatSheet };','const measure=(fn,part)=>c=>{const {a,b,f}=c.getTransform();window.probes?.push([part,Math.hypot(a,b),f]);c.save();if(window.mask&1)c.clip(new Path2D("M-112 -32 L-73 -74 L-34 -130 H118 L128 -60 L108 14 L-69 12 L-77 -6 L-96 -3 L-93 -23Z"));fn(c);c.restore()};const result={key,back:measure(back,"back"),front:measure(front,"front"),fit,hatSheet};');
 if(id.endsWith('/eclipse-fit.ts')){
  s=patch(s,'if(!short){','const silk=role==="mage"&&near&&window.eclipseSilk; if(silk)window.eclipseSilk(c,b);if(!short&&!silk){');
  s=patch(s,'if(!covered){','if(!covered&&!silk){');
 }
 if(id.endsWith('/eclipse-fit.ts'))s=patch(s,'if(role==="mage"){\n      at(c,r.chest);','if(role==="mage"||role==="archer"){\n      at(c,r.chest);');
 if(id.endsWith('/eclipse-fit.ts')||id.endsWith('/hollowwood-fit.ts'))return s.replaceAll('insetNeck(c,tone,','window.mark(insetNeck)(c,tone,').replaceAll('fittedNeck(c,r,insetNeck','fittedNeck(c,r,window.mark(insetNeck)');
}
(async()=>{
 const publicDir=process.env.UPCLASS_ART||path.join(root,'packages/client/public');
 const {createServer}=await import(pathToFileURL(require.resolve('vite').replace(/index\.cjs$/,'dist/node/index.js')).href);
 const v=await createServer({optimizeDeps:{noDiscovery:true},publicDir,cacheDir:path.join(root,'.cache-pollen-mage-v2'),root:path.join(root,'packages/client'),configFile:false,define:{'process.env':'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},resolve:{alias:{'@upclass/shared':path.join(root,'packages/shared/src')}},logLevel:'error',server:{watch:null,host:'127.0.0.1',port:5308,fs:{allow:[root,publicDir]}},plugins:[{name:'mageV2',enforce:'pre',transform}]});
 let browser;
 try{
 await v.listen();browser=await require(process.env.PLAYWRIGHT_PATH||'playwright').chromium.launch({channel:'chrome'});
 const page=await browser.newPage();
 page.on('pageerror',e=>console.log(e.message));page.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,330))});page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url().slice(0,165))});
 if(process.env.UPCLASS_ART)await page.route('**/art/moon-storm/*',r=>r.fulfill({path:path.join(root,'packages/client/public/art/moon-storm',path.basename(new URL(r.request().url()).pathname))}));
 await page.route('**/pollen-mage-v2',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}));
 for(const f of ['source.png','../../sun-ruins-52/fit/eclipse-silk.png','layers.mjs','../../../skills/upclass-equipment-fit/scripts/probes.mjs','../../../skills/upclass-equipment-fit/scripts/anchors.mjs'])await page.route('**/'+path.basename(f),r=>r.fulfill({path:path.resolve(__dirname,f),contentType:f.endsWith('png')?'image/png':'text/javascript'}));

 await page.addInitScript(()=>window.process={env:{}});await page.goto(v.resolvedUrls.local[0]+'pollen-mage-v2');
 await page.exposeFunction('save',(file,data)=>{const dst=path.join(__dirname,file);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.writeFileSync(dst,data.startsWith('data:')?Buffer.from(data.split(',')[1],'base64'):data)});
 await page.evaluate(require('./render.cjs'),{quick:process.argv.includes('--quick'),gear:JSON.parse(read('../drops/plan.json')).gear});
 }finally{if(browser)await browser.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
