// Local preview only. Reuse the existing gear slots and swappable rig with the real Shadow Fang idle sample.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('url')
const slots=['head','body','legs','right-hand','left-hand']
const bindings=slots.map((slot,index)=>({slot,alias:'tp-stormseal-assassin-'+index}))
const patch=(s,a,b)=>{const t=s.replace(a,b);if(t===s)throw Error(String(a));return t}
function transform(src,id){
 let s=src.replace(/\r/g,'')
 if(id.endsWith('/codex/assassin-ii/fang.mjs'))return patch(s,' draw,coat(fn)',' motionAt,draw,coat(fn)')
 if(id.endsWith('/assassin-art.ts'))return patch(s,'art.rig.pose(0,0));','window.fangIdle());')
 if(id.endsWith('/codex/assassin/assassin.mjs'))return patch(s,'if(near ? img.layers?.plumMain','if(blade.src?.startsWith("data:")) c.drawImage(blade,-64,-166,225,225);else if(near ? img.layers?.plumMain')
 if(id.endsWith('/outfit-layers.ts'))return patch(s,'let img=atlases?.[0]','let img=window.fgHands[i.id]??atlases?.[0]')
 if(id.endsWith('/eclipse-fit.ts'))return patch(s,'fittedNeck(c,r,insetNeck','fittedNeck(c,r,window.fgMark(insetNeck)')
 if(id.endsWith('/storm-fit.ts')){
  s=patch(s,'const cut=hats[p.id];',`if(p.id==="tp-stormseal-assassin-0"){
    if(!back&&!window.fgHide){
      c.save();c.translate(36,6);c.rotate(.065);
      c.drawImage(window.fgPlate,28,90,137,196,-56,-26,57,39);c.drawImage(window.fgPlate,165,90,127,196,.5,-26,31,39);c.restore()
    }return
  }
  const cut=hats[p.id];`)
  s=patch(s,/assassin:\{base:.*\n pad:.*\n/,`assassin:{base:"#281529",chest:[470,174,.702,"M428 0H514L499 48L506 89L520 119L528 155L575 197L612 300L531 317L480 312L420 317L327 299L335 231L400 165L384 110L412 85Z"],
 pad:[382,87,.682,"M317 91 L338 42 L420 31 L436 84 L411 102 L417 150 L332 160Z"]},\n`)
  s=patch(s,/assassin:\[591,.*/, 'assassin:[729,176,.62,"M673 143L721 118L777 156L755 213L724 226L685 196Z"],')
  s=s.replace(/if\(role==="assassin"\)\{\s*fill\(c,"M-70[\s\S]*?\n    \}/,'')
  return s.replace('L48 -84 L38 -27','L32 -84 L35 -27').replace('c.scale(1.10,1.14);boot(c,role);','c.scale(1.10,1.14);c.save();c.beginPath();c.roundRect(-42,-31,75,53,8);c.clip();c.drawImage(window.fgPlate,667,223,109,90,-40,-34,70,54);c.restore();fill(c,"M-23 -31 Q-2 -34 23 -33 L22 -29 Q-7 -29 -23 -27Z","#462134","#22101e",1.8);').replaceAll('sheet("tp-gear")','window.fgPlate')
  .replace('if(role==="assassin")scarfFold(c);','')
   .replace('M-21 23 L0 33 L21 21 L21 27 L0 40 L-21 30Z','M-18 17 L0 22 L18 16 L17 21 L0 27 L-18 21Z').replace('L20 65 H-21','L15 48 H-17').replace('#fd7257','#e6a449').replace('#31314b','#352138').replace('#765447','#86457d')
  .replace('#7d7ba6','#773e6d').replace('#292445','#241728').replace('#302841','#2c1b32')
  .replace('fittedNeck(c,r,insetNeck','fittedNeck(c,r,window.fgMark(insetNeck)')
 }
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
  await p.route('**/iq.png',r=>r.fulfill({path:path.resolve(__dirname,'../gear-loot.png')}))
  await p.addInitScript(()=>window.process={env:{}})
  await p.goto(v.resolvedUrls.local[0]+'iq-test')
  await p.exposeFunction('save',(f,s)=>fs.writeFileSync(path.join(__dirname,path.basename(f)),s.startsWith('data:')?Buffer.from(s.split(',')[1],'base64'):s))
  await p.evaluate(require('./render.cjs'),{slots,bindings,quick:process.argv.includes('--quick')})
 }finally{if(b)await b.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
