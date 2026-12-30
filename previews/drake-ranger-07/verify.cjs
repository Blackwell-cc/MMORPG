// Render the shipped module against the approved step 5 field renderer in Chrome.
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('playwright')
const out=path.resolve(process.argv[2]||path.join(__dirname,'dist'))
;(async()=>{
  const plugin=(await import('../drake-ranger-fx-05/trial-plugin.mjs')).drakePlugin()
  const reference=plugin.load(plugin.resolveId('virtual:drake05'))
    .replace('/src/art/world/codex/archer/archer.mjs','./archer.mjs')
    .replace(/import drakeUrl from .+/, 'const drakeUrl="./drake.png"')
  // Use one software backend for pixel comparisons, including cached layer canvases.
  const browser=await chromium.launch({channel:'chrome',args:['--disable-accelerated-2d-canvas','--disable-gpu']})
  try{
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.route('http://drake.test/**',route=>{
      const name=path.basename(new URL(route.request().url()).pathname)
      if(!name)return route.fulfill({contentType:'text/html',body:'<!doctype html><title>Drake</title>'})
      if(name==='ref.mjs')return route.fulfill({contentType:'text/javascript',body:reference})
      if(!/^[a-zA-Z0-9_-]+\.(png|mjs)$/.test(name))return route.abort()
      return route.fulfill({contentType:name.endsWith('.png')?'image/png':'text/javascript',body:fs.readFileSync(path.join(out,'renderer',name))})
    })
    await page.goto('http://drake.test/')
    console.log(await page.evaluate(async()=>{
      const pack=await import('./drake.mjs'),ref=await import('./ref.mjs'),A=pack.rig
      let same=0,gear=0
      const cv=document.createElement('canvas')
      cv.width=360;cv.height=260
      const c=cv.getContext('2d',{willReadFrequently:true})
      function pixels(fn){
        c.clearRect(0,0,360,260)
        c.save()
        c.translate(180,222)
        fn()
        c.restore()
        if(!c.getTransform().isIdentity)throw Error('Unbalanced canvas stack')
        const data=c.getImageData(0,0,360,260).data
        if(!data.some(v=>v))throw Error('Blank frame')
        return data
      }
      function equal(draw,label){
        const a=pixels(()=>draw(ref)),b=pixels(()=>draw(pack))
        if(!a.every((value,i)=>value===b[i]))throw Error('Frame differs: '+label)
        same++
      }
      for(const side of [-1,1])for(const moving of [false,true]){
        const initial=A.skeleton({kit:A.defaults.archer,time:210,moving,walked:35,gait:'walk'},0)
        const pose=()=>structuredClone(initial)
        for(const ms of [-1,0,100,194,230,360,408,441,444,483,612,799]){
          for(const calm of [false,true])equal(m=>m.body(c,pose(),.4,side,ms,ms>=0,moving,.6,1.5,calm,null),'shot '+ms)
        }
        for(let bits=0;bits<32;bits++)for(const ms of [-1,360,475]){
          const p=pose(),before=JSON.stringify(p)
          pixels(()=>pack.body(c,p,.4,side,ms,ms>=0,moving,.6,1.5,false,null,bits))
          if(JSON.stringify(p)!==before)throw Error('Pose mutated')
          gear++
        }
      }
      for(const calm of [false,true])for(const t of [.05,.27,.61,.85]){
        for(const name of ['muzzle','impactFX','flightFX'])equal(m=>{
          c.translate(0,-100);c.scale(.31,.31)
          if(name==='flightFX')m.flightFX(c,430*t,t*.2,calm)
          else m[name](c,t,calm)
        },name)
      }
      return {same,gear}
    }))
    if(errors.length)throw Error(errors.join('\n'))
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
