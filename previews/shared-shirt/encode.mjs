import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {fileURLToPath} from 'node:url'
export async function movie(page,slow,swap=false,mode=''){
 const fps=slow?30:60
 const spans=mode==='pair'?[[0,10600]]:swap?[[3600,8900]]:slow?[[1180,1810],[2870,3820],[5610,6205],[7630,8750],[9190,10250]]:[[0,10600]]
 const times=[]
 for(const [a,b] of spans)for(let i=0;i<Math.round((b-a)*fps/(slow?250:1000));i++)times.push(a+i*(slow?250:1000)/fps)
 const file=fileURLToPath(new URL(mode?mode+'.mp4':swap?'swap.mp4':slow?'detail.mp4':'duo.mp4',import.meta.url))
 const ff=spawn('ffmpeg',['-nostdin','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0','-an','-pix_fmt','yuv420p','-c:v','libx264','-threads','4','-preset','veryfast','-crf','16','-movflags','+faststart',file],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const closed=once(ff,'close')
 try{
   for(let i=0;i<times.length;i+=6){
     const batch=await page.evaluate(([frames,slow,swap,mode])=>{
       const cv=document.querySelector('canvas')
       return frames.map(t=>{
         const select=document.querySelector('select')
         if(swap){
           select.selectedIndex=t<4800?0:t<5950?[...select.options].findIndex(o=>!o.value):t<7900?1:0
           select.dispatchEvent(new Event('change'))
         }
         if(mode==='pair')window.compare(t)
         else if(mode==='close')window.compare(t,t>=9190?-1:1,.25)
         else window.frame(t,slow&&t>=9190?-1:1,slow?.25:1)
         return cv.toDataURL('image/jpeg',.968).split(',')[1]
       })
     },[times.slice(i,i+6),slow,swap,mode])
     for(const jpg of batch)if(!ff.stdin.write(Buffer.from(jpg,'base64')))await once(ff.stdin,'drain')
   }
 }finally{ff.stdin.end()}
 const [code]=await closed
 if(code!==0)throw Error('FFmpeg '+code)
 console.log(file,times.length,'frames',fps,'fps')
}
