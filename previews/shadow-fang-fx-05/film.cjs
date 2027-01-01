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
    // Compare, mirror and slow down the same three contacts. End with a clean hit.
    const slow=frame>=225&&frame<705
    const dir=(frame>=150&&frame<225||frame>=465&&frame<705)?-1:1
    const t=slow?((frame-225)%240)*1000/240:((frame<225?frame:frame-705)%75)*1000/60
    const lit=frame>=75
    const mode=frame>=705&&frame<780?'miss':frame>=780&&frame<855?'cancel':'hit'
    window.review.paint(ctx,t,dir,slow?.25:1,lit,mode)
    return cv.toDataURL('image/jpeg',.965).split(',')[1]
  }
 })
 ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','60','-vcodec','mjpeg','-i','-','-c:v','libx264','-crf','16','-preset','veryfast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',path.join(dir,'Shadow-Fang-05.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(ff,'close')
 for(let frame=0;frame<930;frame++){
  const data=Buffer.from(await page.evaluate(i=>window.record(i),frame),'base64')
  if(!ff.stdin.write(data))await once(ff.stdin,'drain')
 }
 ff.stdin.end()
 const [code]=await done
 if(code)throw Error('ffmpeg '+code)
 console.log('930 frames')
}finally{if(ff&&!ff.stdin.writableEnded)ff.stdin.end();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
