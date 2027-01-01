const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('url')
const read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8').replace(/\r/g,'')


const slots=['head','body','legs','right-hand','left-hand']
const spec=JSON.parse(read('../drops.json')).result.flatMap(m=>m.list).filter(x=>x.index<5).sort((a,b)=>a.index-b.index)
if(spec.length!==slots.length)throw Error('Expected 5 fittings')
const bindings=spec.map(({name,role,slot,index,itemTypeId})=>{
 if(slot!==slots[index])throw Error(name)
 return {name,role,slot,itemTypeId,alias:'tp-stormseal-mage-'+index}
})
const patch=(s,a,b)=>{const t=s.replace(a,b);if(s===t)throw Error(String(a));return t}
const publicDir=process.env.UPCLASS_ART||path.resolve('packages/client/public')
// Override only in the preview transform. The drop IDs are still drafts.
function transform(src,id){
 const s=src.replace(/\r/g,'')
 if(id.endsWith('/storm-fit.ts'))return patch(s,/export function (windHead|windJacket|windLegs)\(/g,'function original$1(')+read('layers.ts')
 if(id.endsWith('/outfit-layers.ts'))return patch(s,'let img=atlases?.[0]','let img=window.swHands[i.id]??atlases?.[0]').replace('["#111436","#4e55a3","#292455"]','["#613b34","#ffedcf","#c59772"]')
 if(id.endsWith('/hollowwood-hands.ts'))return patch(s,/angle:-38\.65,origin:\[80,177\][\s\S]*?jewel:\[166,77\]/,'angle:-42.6,origin:[102,191],scale:.68,split:10,top:-52,bottom:86,colors:["#231720","#985643","#4c2e38","#1e161e"],jewel:[211,77]')
 if(id.endsWith('/headwear.ts'))return patch(s,'const result = { key, back, front, fit, hatSheet };','const measure=(fn,part)=>c=>{const {a,b,f}=c.getTransform();window.iqProbe?.push([part,Math.hypot(a,b),f]);fn(c)};const result={key,back:measure(back,"back"),front:measure(front,"front"),fit,hatSheet};')
}
;(async()=>{
 const {createServer}=await import(pathToFileURL(require.resolve('vite').replace(/index\.cjs$/,'dist/node/index.js')).href)
 const v=await createServer({optimizeDeps:{noDiscovery:true},publicDir,cacheDir:'../../node_modules/.vite-sw',root:'packages/client',configFile:false,define:{'process.env':'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},resolve:{alias:{'@upclass/shared':path.resolve('packages/shared/src')}},logLevel:'error',server:{watch:null,host:'127.0.0.1',port:5209,fs:{allow:[process.cwd(),publicDir]}},plugins:[{name:'sw-preview',enforce:'pre',transform}]})
 let b
 try{
  await v.listen();b=await require('playwright').chromium.launch({channel:'chrome'})
  const p=await b.newPage()
  p.on('pageerror',e=>console.log(e.message))
  p.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,170))})
  p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(0,140))})
  await p.route('**/sw-test',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
  await p.route('**/probes.mjs',r=>r.fulfill({path:path.resolve(__dirname,'probes.mjs'),contentType:'text/javascript'}))
  await p.route('**/sw.png',r=>r.fulfill({path:path.resolve(__dirname,'../drops.png')}))
  await p.addInitScript(()=>window.process={env:{}})
  await p.goto(v.resolvedUrls.local[0]+'sw-test')
  await p.exposeFunction('save',(f,s)=>fs.writeFileSync(path.join(__dirname,path.basename(f)),s.startsWith('data:')?Buffer.from(s.split(',')[1],'base64'):s))
  await p.evaluate(require('./render.cjs'),{slots,bindings,quick:process.argv.includes('--quick')})
 }finally{if(b)await b.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
