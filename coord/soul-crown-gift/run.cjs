const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('url');
(async()=>{
 const {createServer}=await import(pathToFileURL(require.resolve('vite').replace(/index\.cjs$/,'dist/node/index.js')).href)
 const v=await createServer({optimizeDeps:{noDiscovery:true},publicDir:path.resolve('packages/client/public'),cacheDir:'../../node_modules/.vite-crown',root:'packages/client',configFile:false,define:{'process.env':'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},resolve:{alias:{'@upclass/shared':path.resolve('packages/shared/src')}},logLevel:'error',server:{watch:null,host:'127.0.0.1',port:5719,fs:{allow:[process.cwd()]}}})
 let b
 try{
  await v.listen();b=await require('playwright-core').chromium.launch({channel:'chrome'})
  const p=await b.newPage()
  p.on('pageerror',e=>console.log(e.message))
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,170))})
  p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(0,140))})
  await p.route('**/crown-test',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
  await p.addInitScript(()=>window.process={env:{}})
  await p.goto(v.resolvedUrls.local[0]+'crown-test')
  await p.exposeFunction('save',(f,s)=>fs.writeFileSync(path.join(__dirname,path.basename(f)),s.startsWith('data:')?Buffer.from(s.split(',')[1],'base64'):s))
  await p.evaluate(require('./render.cjs'), process.argv[2]||"fit")
 }finally{if(b)await b.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
