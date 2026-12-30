const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path')
const out=process.argv[2]||'dist'
;(async()=>{
 const b=await chromium.launch({channel:'chrome'}),errors=[]
 try{
   const p=await b.newPage({viewport:{width:1366,height:768}})
   p.on('pageerror',e=>errors.push(e.message))
   p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   const shot=name=>p.screenshot({path:path.join(out,name+'.png')})
   const until=fn=>p.waitForFunction(fn,null,{timeout:8500})
   await p.goto('http://127.0.0.1:5366/?qa')
   await p.waitForSelector('#loader',{state:'hidden',timeout:12000})
   for(const style of ['wolf','lion']){
     await p.keyboard.press(style==='wolf'?'1':'2')
     await p.keyboard.press('r');await p.waitForTimeout(160)
     assert.equal(await p.evaluate(()=>fieldQA.state.style),style)
     await p.mouse.move(1000,350)
     await until(()=>fieldQA.state.hero.side===1)
     await p.keyboard.down('a');await until(()=>fieldQA.state.hero.side===-1&&fieldQA.state.walked>12)
     await p.keyboard.up('a');await until(()=>!fieldQA.state.moving)
     await p.mouse.click(820,405,{button:'right'});await until(()=>fieldQA.state.moving&&fieldQA.state.hero.side===1)
     await p.keyboard.press('Escape');await until(()=>!fieldQA.state.moving)
     await p.keyboard.press('r');await p.waitForFunction(()=>fieldQA.state.time<600);await p.waitForTimeout(160)
     // Pause after the actual server event so screenshots show the two impacts.
     await p.evaluate(()=>{
       const onHit=()=>{
         const s=fieldQA.state
         if(s.cast?.next===3&&s.scars.length&&s.time-s.scars[0].at>=40){
           fieldQA.socket.removeEventListener('message',onHit)
           fieldQA.send('pause')
         }
       }
       fieldQA.socket.addEventListener('message',onHit)
     })
     const pos=await p.evaluate(()=>{
       const scene=fieldQA,cam=scene.cameras.main,t=scene.state.targets.find(t=>t.id==='puffcap-1@1')
       return [(t.x-cam.worldView.x)*cam.zoom,(t.cy-cam.worldView.y)*cam.zoom]
     })
     if(style==='wolf')await p.mouse.click(...pos)
     else await p.keyboard.press('q')
     await until(()=>fieldQA.state.lock&&fieldQA.state.moving)
     await until(()=>fieldQA.state.paused)
     assert.equal(await p.evaluate(()=>fieldQA.state.hits),3)
     await p.waitForTimeout(200);await shot(style+'-impact')
     await p.keyboard.press('p')
     await until(()=>fieldQA.state.kills===1)
     await p.keyboard.press('Escape')
     console.log('PASS',style,'turn, walk, approach, three hits, kill')
   }
   await p.click('#pickWolf');await until(()=>fieldQA.state.style==='wolf')
   await p.click('#toggle');await p.selectOption('#main','lion')
   await until(()=>fieldQA.state.kit.main==='lion')
   await p.click('#default');await until(()=>fieldQA.state.kit.main==='wolf')
   await p.click('#close');await p.keyboard.press('r')
   for(const [width,height] of [[390,844],[844,390],[320,640],[1366,768]]){
     await p.setViewportSize({width,height});await p.waitForTimeout(450)
     assert(await p.evaluate(()=>['pickWolf','pickLion','toggle'].every(id=>{
       const el=document.getElementById(id),r=el.getBoundingClientRect()
       return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
     })))
     await shot('field-'+width)
   }
   assert.deepEqual(errors,[])
   console.log('PASS gear, class switches, four viewport sizes, no failed HTTP or page errors')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
