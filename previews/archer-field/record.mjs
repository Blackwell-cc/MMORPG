import assert from 'node:assert/strict'
import {browser,errors,out,open} from './browser.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
// Wall-clock browser capture of one isolated connection to the local server.
try{
 const page=await open(1280,720)
 const client=await page.context().newCDPSession(page)
 await page.mouse.move(611,372)
 await page.mouse.wheel(0,-510)
 await page.waitForTimeout(1400)
 await page.keyboard.press('r')
 await page.waitForTimeout(1850)
 const frames=[]
 client.on('Page.screencastFrame',e=>{
   frames.push({at:e.metadata.timestamp,jpg:Buffer.from(e.data,'base64')})
   client.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})
 })
 await client.send('Page.startScreencast',{format:'jpeg',quality:93,everyNthFrame:1})
 await page.keyboard.down('d')
 await page.waitForTimeout(220)
 await page.keyboard.up('d')
 await page.waitForTimeout(190)
 const pos=await page.evaluate(()=>{
   const cam=fieldQA.cameras.main,t=fieldQA.state.targets.find(t=>t.kind==='sprout-bun')
   return [(t.x-cam.worldView.x)*cam.zoom,(t.cy-cam.worldView.y)*cam.zoom]
 })
 await page.mouse.click(...pos)
 await page.waitForFunction(()=>fieldQA.state.lock==='bun-1@1')
 await page.keyboard.down('a')
 await page.waitForTimeout(700)
 await page.keyboard.up('a')
 await page.waitForFunction(()=>fieldQA.state.targets.find(t=>t.id==='bun-1@1').mode==='chase')
 await page.keyboard.down('d')
 await page.waitForTimeout(800)
 await page.keyboard.up('d')
 await page.waitForFunction(()=>fieldQA.state.hero.hp<100)
 await page.keyboard.down('w')
 await page.waitForTimeout(840)
 await page.keyboard.up('w')
 await page.waitForFunction(()=>fieldQA.state.kills===1,null,{timeout:15000})
 await page.waitForTimeout(980)
 await client.send('Page.stopScreencast')
 const seconds=frames.at(-1).at-frames[0].at
 console.log(frames.length,seconds,'seconds',await page.evaluate(()=>[fieldQA.state.fired,fieldQA.state.hits,fieldQA.state.kills]))
 assert.deepEqual(errors,[]);assert.ok(frames.length>60)
 const movie=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate','30','-i','-','-an','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',out+'Archer-Field-06.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const finished=once(movie,'exit')
 let i=0
 for(let j=0;j<seconds*30;j++){
   while(frames[i+1]&&frames[i+1].at-frames[0].at<=j/30)i++
   if(!movie.stdin.write(frames[i].jpg))await once(movie.stdin,'drain')
 }
 movie.stdin.end();assert.equal((await finished)[0],0)
}finally{await browser.close()}
