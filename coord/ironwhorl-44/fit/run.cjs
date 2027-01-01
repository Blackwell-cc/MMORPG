const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('url')
const read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8').replace(/\r/g,'')


const slots=['head','body','legs','right-hand','left-hand']
const spec=JSON.parse(read('../drops.json')).result.flatMap(m=>m.list).filter(x=>x.index>=16).sort((a,b)=>a.index-b.index)
const bindings=spec.map(({name,role,slot,index,itemTypeId})=>{
 const job=index<21?'warrior':'cleric',k=(index-16)%5
 if(slot!==slots[k])throw Error(name)
 return {name,role,slot,itemTypeId,alias:'tp-stormseal-'+job+'-'+k}
})
const patch=(s,a,b)=>{const t=s.replace(a,b);if(s===t)throw Error(String(a));return t}
function transform(src,id){
 const s=src.replace(/\r/g,'')
 if(id.endsWith('/storm-fit.ts'))return s.slice(0,s.indexOf('const hats:'))+read('layers.ts')
 if(id.endsWith('/outfit-layers.ts'))return patch(s,'let img=atlases?.[0]','let img=window.iqHands[i.id]??atlases?.[0]')
 if(id.endsWith('/hollowwood-hands.ts'))return patch(patch(s,'hilt:[59,198],angle:45,scale:.74','hilt:[105,401],angle:44,scale:.36'),/angle:-38,origin:\[79,177\][\s\S]*?jewel:\[162,77\]/,'angle:-42.9,origin:[187,324],scale:.414,split:9,top:-42,bottom:74,colors:["#291729","#87716b","#40313a","#231818"],jewel:[404,86]')
 if(id.endsWith('/codex/cleric/cleric.mjs'))return patch(patch(patch(s.replace('#097a87','#13514c'),
   'if (k.cape === "sun") mantle2(c, r, cut2, true','if (gear?.stormMantle)window.iqBack(c,r);else if (k.cape === "sun") mantle2(c, r, cut2, true'),
   'if(gear?.stormMantle||gear?.eclipseMantle)mantle2','if(gear?.eclipseMantle)mantle2'),
   /else joint\(c,r.chest,\(\)=>\{const z=brush\(c\);z.p\("M-13 -80.*?\}\);/, 'else window.iqPad(c,r);')
 if(id.endsWith('/character-look.ts'))return patch(patch(s,'const cover = id === TRAINING_CAP','const cover = id==="tp-stormseal-warrior-0"?"hat.iq":id === TRAINING_CAP'),'74 -44 L66 -8 L21 10 L-47 -25 Z','74 -44 L75 24 L-42 24 Z')
 if(id.endsWith('/headwear.ts'))return patch(patch(s.replace('if (id === "M01") c.scale','if (id === "M01" && hat!=="hat.iq") c.scale').replace('const windows = {','const windows = {"hat.iq":new Path2D("M-60 -65 Q-14 -137 63 -112 L79 -67 L69 3 Q25 26 -49 -12Z"),').replace('long && hat==="hat.field-helm"','long && (hat==="hat.field-helm"||hat==="hat.iq")'),'if (external && bounds) c.clip(bounds);\n      else if (item','if (external && bounds && hat!=="hat.iq") c.clip(bounds);\n      else if (item'),'const result = { key, back, front, fit, hatSheet };','const measure=(fn,part)=>c=>{const {a,b,f}=c.getTransform();window.iqProbe?.push([part,Math.hypot(a,b),f]);fn(c)};const result={key,back:measure(back,"back"),front:measure(front,"front"),fit,hatSheet};')
}
;(async()=>{
 const {createServer}=await import(pathToFileURL(require.resolve('vite').replace(/index\.cjs$/,'dist/node/index.js')).href)
 const v=await createServer({cacheDir:'../../node_modules/.vite-iq',root:'packages/client',configFile:false,define:{'process.env':'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},resolve:{alias:{'@upclass/shared':path.resolve('packages/shared/src')}},logLevel:'error',server:{host:'127.0.0.1',port:5198,fs:{allow:[process.cwd()]}},plugins:[{name:'iq-preview',enforce:'pre',transform}]})
 let b
 try{
  await v.listen();b=await require('playwright').chromium.launch({channel:'chrome'})
  const p=await b.newPage()
  p.on('pageerror',e=>console.log(e.message))
  p.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,170))})
  p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(0,140))})
  await p.route('**/iq-test',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
  await p.route('**/probes.mjs',r=>r.fulfill({path:path.resolve(__dirname,'probes.mjs'),contentType:'text/javascript'}))
  await p.route('**/iq.png',r=>r.fulfill({path:path.resolve(__dirname,'../gear.png')}))
  await p.addInitScript(()=>window.process={env:{}})
  await p.goto(v.resolvedUrls.local[0]+'iq-test')
  await p.exposeFunction('save',(f,s)=>fs.writeFileSync(path.join(__dirname,path.basename(f)),s.startsWith('data:')?Buffer.from(s.split(',')[1],'base64'):s))
  await p.evaluate(require('./render.cjs'),{slots,bindings,quick:process.argv.includes('--quick')})
 }finally{if(b)await b.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
