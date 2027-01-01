const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('url')
const read=f=>fs.readFileSync(path.resolve(__dirname,f),'utf8').replace(/\r/g,'')


const slots=['head','body','legs','right-hand','left-hand']
const spec=JSON.parse(read('../drops.json')).result.flatMap(m=>m.list).filter(x=>x.index>=16).sort((a,b)=>a.index-b.index)
const bindings=spec.map(({name,role,slot,index,itemTypeId})=>{
 const job=index<21?'warrior':'cleric',k=(index-16)%5
 if(slot!==slots[k])throw Error(name)
 return {name,role,slot,itemTypeId,alias:'iq-'+job+'-'+k}
})
;(async()=>{
 const {createServer}=await import(pathToFileURL(require.resolve('vite').replace(/index\.cjs$/,'dist/node/index.js')).href)
 const v=await createServer({cacheDir:'../../node_modules/.vite-iq',root:'packages/client',configFile:false,define:{'process.env':'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},resolve:{alias:{'@upclass/shared':path.resolve('packages/shared/src')}},logLevel:'error',server:{host:'127.0.0.1',port:5198,fs:{allow:[process.cwd()]}}})
 let b
 try{
  await v.listen();b=await require('playwright').chromium.launch({channel:'chrome'})
  const p=await b.newPage()
  p.on('pageerror',e=>console.log(e.message))
  p.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,170))})
  p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(0,140))})
  await p.route('**/iq-test',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
  await p.route('**/probes.mjs',r=>r.fulfill({path:path.resolve(__dirname,'probes.mjs'),contentType:'text/javascript'}))

  await p.addInitScript(()=>window.process={env:{}})
  await p.goto(v.resolvedUrls.local[0]+'iq-test')
  await p.exposeFunction('save',(f,s)=>fs.writeFileSync(path.join('node_modules','live-'+path.basename(f)),s.startsWith('data:')?Buffer.from(s.split(',')[1],'base64'):s))
  await p.evaluate(require('./render.cjs'),{slots,bindings,live:true,quick:process.argv.includes('--quick')})
  for(const file of ['party','mix','detail','layers']){
    // Canvas filtering of the decoded production PNG differs slightly from the in-memory source.
    const png=require('pngjs').PNG.sync
    const actual=png.read(fs.readFileSync('node_modules/live-'+file+'.png'))
    const expected=png.read(fs.readFileSync(path.join(__dirname,file+'.png')))
    if(actual.width!==expected.width||actual.height!==expected.height)throw Error(file)
    const mean=actual.data.reduce((n,v,i)=>n+Math.abs(v-expected.data[i]),0)/actual.data.length
    console.log(file,'mean absolute difference',mean)
    if(mean>1)throw Error('Image differs: '+file)
  }
 }finally{if(b)await b.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
