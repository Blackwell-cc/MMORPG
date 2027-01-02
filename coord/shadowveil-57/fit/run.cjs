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
      c.save()
      // Three-quarter mask. The gold crest follows the nose rather than the midline of the sprite.
      c.translate(36,10);c.rotate(-.014);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
      c.drawImage(window.fitV2,112,18,424,279,-62,-33,94,40)
      c.restore()
    }return
  }
  const cut=hats[p.id];`)
  s=patch(s,/assassin:\{base:.*\n pad:.*\n/,`assassin:{base:"#281529",chest:[470,174,.702,"M428 0H514L499 48L506 89L520 119L528 155L575 197L612 300L531 317L480 312L420 317L327 299L335 231L400 165L384 110L412 85Z"],
 pad:[382,87,.682,"M317 91 L338 42 L420 31 L436 84 L411 102 L417 150 L332 160Z"]},\n`)
  s=patch(s,/assassin:\[591,.*/, 'assassin:[729,176,.62,"M673 143L721 118L777 156L755 213L724 226L685 196Z"],')
  s=s.replace(/if\(role==="assassin"\)\{\s*fill\(c,"M-70[\s\S]*?\n    \}/,'')
  s=patch(s,/    c.save\(\);c.translate\(l.knee.x,l.knee.y\);[\s\S]*?    at\(c,l.hip,90\);/,`
    // Near and far boot have different toe projections. Keep soles level.
    const dx=l.knee.x-l.ankle.x,dy=l.ankle.y-l.knee.y
    c.save();c.translate(l.ankle.x,l.ankle.y);c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'
    const seam=-16
    const boot=j?[910,6,284,288,-24,80]:[658,4,203,298,-26,64]
    const [sx,sy,sw,sh,x0,width]=boot
    const height=dy+19
    const sole=j?25:22;const top=sole-height
    const cuff=dx*(-top/dy)*(j?1:.78)+(j?3:1)
    const split=sh*(seam-top)/height
    c.save()
    c.translate(0,seam);c.transform(1,0,cuff/(top-seam),1,0,0)
    c.drawImage(window.fitV2,sx,sy,sw,split,x0,top-seam,width,seam-top+.6)
    c.restore()
    c.drawImage(window.fitV2,sx,sy+split,sw,sh-split,x0,seam,width,sole-seam)
    window.svFeet.push({side:j?'far':'near',dx,dy,cuff,top,sole})
    c.restore()
    at(c,l.hip,90);`)
  return s.replace('L48 -84 L38 -27','L32 -84 L35 -27').replaceAll('sheet("tp-gear")','window.fgPlate')
  .replace('if(role==="assassin")scarfFold(c);','')
  .replace('#fd7257','#e6a449').replace('#31314b','#352138').replace('#765447','#86457d')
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
  await p.route('**/second.png',r=>r.fulfill({path:path.resolve(__dirname,'../fit-loot-v2.png')}))
  await p.route('**/iq.png',r=>r.fulfill({path:path.resolve(__dirname,'../gear-loot.png')}))
  await p.addInitScript(()=>window.process={env:{}})
  await p.goto(v.resolvedUrls.local[0]+'iq-test')
  await p.exposeFunction('save',(f,s)=>fs.writeFileSync(path.join(__dirname,path.basename(f)),s.startsWith('data:')?Buffer.from(s.split(',')[1],'base64'):s))
  await p.evaluate(require('./render.cjs'),{slots,bindings,quick:process.argv.includes('--quick')})
 }finally{if(b)await b.close();await v.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
