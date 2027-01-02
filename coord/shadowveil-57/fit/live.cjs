// Local preview only. Reuse the existing gear slots and swappable rig with the real Shadow Fang idle sample.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('url')
const slots=['head','body','legs','right-hand','left-hand']
const bindings=slots.map((slot,index)=>({slot,alias:'sv-assassin-'+index}))
const patch=(s,a,b)=>{const t=s.replace(a,b);if(t===s)throw Error(String(a));return t}
function transform(src,id){
 let s=src.replace(/\r/g,'')
 if(id.endsWith('/codex/assassin-ii/fang.mjs'))return patch(s,' draw,coat(fn)',' motionAt,draw,coat(fn)')
 if(id.endsWith('/assassin-art.ts'))return patch(s,'art.rig.pose(0,0));','window.fangIdle());')
 if(id.endsWith('/shadowveil-fit.ts'))return patch(s.replace('if(!back){','if(!back&&!window.fgHide){').replace('const seam=-16','window.svFeet.push({dx,dy});const seam=-16'),'fittedNeck(c,r,insetNeck','fittedNeck(c,r,window.fgMark(insetNeck)')
}

;(async()=>{
 const {createServer}=await import(pathToFileURL(require.resolve('vite').replace(/index\.cjs$/,'dist/node/index.js')).href)
 const publicDir=process.env.UPCLASS_ART||path.resolve('packages/client/public')
 const v=await createServer({publicDir,optimizeDeps:{noDiscovery:true},cacheDir:'../../node_modules/.vite-sv',root:'packages/client',configFile:false,define:{'process.env':'{}',__UPCLASS_ART_V__:'{}',__UPCLASS_ART_SAME__:'{}'},resolve:{alias:{'@upclass/shared':path.resolve('packages/shared/src')}},logLevel:'error',server:{host:'127.0.0.1',port:5316,fs:{allow:[process.cwd(),publicDir]}},plugins:[{name:'iq-preview',enforce:'pre',transform}]})
 let b
 try{
  await v.listen();b=await require('playwright').chromium.launch({channel:'chrome'})
  const p=await b.newPage()
  p.on('pageerror',e=>console.log(e.message))
  p.on('console',m=>{if(m.type()!=='warning')console.log(m.text().slice(0,170))})
  p.on('response',r=>{if(r.status()>=400)console.log(r.status(),r.url().slice(0,140))})
  await p.route('**/iq-test',r=>r.fulfill({contentType:'text/html',body:'<body></body>'}))
  await p.route('**/probes.mjs',r=>r.fulfill({path:path.resolve(__dirname,'../../../skills/upclass-equipment-fit/scripts/probes.mjs'),contentType:'text/javascript'}))
  await p.addInitScript(()=>window.process={env:{}})
  await p.goto(v.resolvedUrls.local[0]+'iq-test')
  await p.exposeFunction('save',(f,s)=>fs.writeFileSync(path.join(process.cwd(),"node_modules","verify-"+path.basename(f)),s.startsWith('data:')?Buffer.from(s.split(',')[1],'base64'):s))
  const render=require('./render.cjs').toString().replace(/ const atlas=[\s\S]*?(?= const \{createFang)/,'');await p.evaluate(eval('('+render+')'),{slots,bindings,quick:process.argv.includes('--quick')})
 }finally{if(b)await b.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
