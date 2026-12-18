import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
export async function movie(page,slow){
 const fps=slow?30:60
 const spans=slow?[[0,7850]]:[[0,10600]]
 const times=[]
 for(const [a,b] of spans)for(let i=0;i<Math.round((b-a)*fps/(slow?650:1000));i++)times.push(a+i*(slow?650:1000)/fps)
 const file=fileURLToPath(new URL(slow?'steps.mp4':'full.mp4',import.meta.url))
 const ff=spawn('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0','-an','-pix_fmt','yuv420p','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-movflags','+faststart',file],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const closed=once(ff,'close')
 try{
   for(let i=0;i<times.length;i+=6){
     const batch=await page.evaluate(([frames,slow])=>{
       const cv=document.querySelector('canvas')
       return frames.map(t=>{
         const sets=Object.values(window.sets)
         const mode=slow?(t<900?0:t<3250?1:t<6400?2:3):3
         window.frame(t,sets[mode],!slow&&t>=9190?-1:1,slow&&t<6400,slow?.65:1)
         return cv.toDataURL('image/jpeg',.968).split(',')[1]
       })
     },[times.slice(i,i+6),slow])
     for(const jpg of batch)if(!ff.stdin.write(Buffer.from(jpg,'base64')))await once(ff.stdin,'drain')
   }
 }finally{ff.stdin.end()}
 const [code]=await closed
 if(code!==0)throw Error('FFmpeg '+code)
 console.log(file,times.length,'frames',fps,'fps')
}
