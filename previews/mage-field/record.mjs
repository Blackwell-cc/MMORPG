import assert from 'node:assert/strict'
import {browser,errors,out,open} from './browser.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
try{
 const page=await open(1280,720)
 await page.evaluate(()=>{
   fieldQA.zoom.setPercent(130,false)
 })
 await page.waitForTimeout(1100)
 await page.evaluate(()=>fieldQA.game.loop.sleep())
 const movie=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','-','-an','-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',out+'Mage-Field.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const finished=once(movie,'exit')
 try{
   for(let frame=0;frame<204;frame++){
     await page.evaluate(n=>{
       const f=fieldQA,s=f.state
       if(n===9)f.keys.add('KeyW')
       if(n===29)f.keys.clear()
       if(n===35)s.attack(s.targets[2])
       if(n===67)f.keys.add('KeyA')
       if(n===86)f.keys.clear()
       if(n===88)s.attack(s.targets[1])
       if(n===128){f.keys.add('KeyD');f.keys.add('KeyS')}
       if(n===148)f.keys.clear()
       if(n===151)s.attack(s.targets[0])
       // Same real scene, camera and animation clock at a fixed timestep.
       f.game.step(f.game.loop.now+(n+1)*1000/30,1000/30)
     },frame)
     const jpg=await page.screenshot({type:'jpeg',quality:95})
     if(!movie.stdin.write(jpg))await once(movie.stdin,'drain')
   }
 }finally{movie.stdin.end()}
 assert.equal((await finished)[0],0)
 const counts=await page.evaluate(()=>[fieldQA.state.fired,fieldQA.state.hits])
 console.log(counts,errors)
 assert.deepEqual(counts,[3,3]);assert.deepEqual(errors,[])
}finally{await browser.close()}
