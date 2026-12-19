import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
export async function movie(page,slow,mageOnly=false){
 const fps=slow?30:60
 const spans=slow?[[0,550],[2280,2990],[4880,5570],[7010,8250]]:[[0,10100]]
 const times=[]
 for(const [a,b] of spans)for(let i=0;i<Math.round((b-a)*fps/(slow?250:1000));i++)times.push(a+i*(slow?250:1000)/fps)
 const file=fileURLToPath(new URL(mageOnly?'mage.mp4':slow?'grip.mp4':'field.mp4',import.meta.url))
 const ff=spawn('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0','-an','-pix_fmt','yuv420p','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-movflags','+faststart',file],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const closed=once(ff,'close')
 try{
   for(let i=0;i<times.length;i+=8){
     const batch=await page.evaluate(([frames,slow,mageOnly])=>{
       const cv=document.querySelector('canvas')
       return frames.map(t=>{
         if(mageOnly)window.review.mageView(t)
         else window.review.frame(t,{zoom:slow,slow,light:!slow})
         return cv.toDataURL('image/jpeg',.95).split(',')[1]
       })
     },[times.slice(i,i+8),slow,mageOnly])
     for(const jpg of batch)if(!ff.stdin.write(Buffer.from(jpg,'base64')))await once(ff.stdin,'drain')
   }
 }finally{ff.stdin.end()}
 const [code]=await closed
 if(code!==0)throw Error('FFmpeg '+code)
 console.log(file,times.length,'frames',fps,'fps')
}
