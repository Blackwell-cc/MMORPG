// Record deterministic frames from the same skeleton and wardrobe as the review page.
const {chromium}=require('playwright')
const {spawn}=require('node:child_process')
const {pathToFileURL}=require('node:url')
const {once}=require('node:events')
const path=require('node:path')
const dir=process.argv[2]
;(async()=>{
const browser=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']})
let ff
try{
 const page=await browser.newPage({viewport:{width:1440,height:852}})
 await page.goto(pathToFileURL(path.join(dir,'index.html')).href)
 await page.waitForFunction(()=>window.review!=null)
 await page.evaluate(async()=>{
  window.review.frame(0)
  await document.fonts.ready
  const cv=document.createElement('canvas');cv.width=1280;cv.height=720
  const ctx=cv.getContext('2d')
  window.record=(frame)=>{
    // Open with the new motion, then align the two classes on the same clock.
    const sec=frame/60, slow=sec>=4.5&&sec<12.5
    const dir=sec<1.5?1:sec<3?-1:sec<8.5?1:sec<12.5?-1:1
    const t=slow?((sec-4.5)%4)*250:((sec>=12.5?sec-12.5:sec)%1.5)*1000
    const compare=sec>=3&&sec<8.5
    window.review.paint(ctx,t,dir,slow?.25:1,false,compare)
    return cv.toDataURL('image/jpeg',.965).split(',')[1]
  }
 })
 ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-c:v','libx264','-crf','16','-preset','veryfast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',path.join(dir,'Shadow-Fang-04.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(ff,'close')
 for(let frame=0;frame<960;frame++){
  const data=Buffer.from(await page.evaluate(i=>window.record(i),frame),'base64')
  if(!ff.stdin.write(data))await once(ff.stdin,'drain')
 }
 ff.stdin.end()
 const [code]=await done
 if(code)throw Error('ffmpeg '+code)
 console.log('960 frames')
}finally{if(ff&&!ff.stdin.writableEnded)ff.stdin.end();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
