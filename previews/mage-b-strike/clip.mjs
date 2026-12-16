// Emit the same clean action twice at normal speed, then quarter speed,
// the isolated release frame, and a final mirrored pass.
import {moduleFor} from '../mage-b-fit/bridge.mjs'
import {out,img,createCanvas,loadImage,project} from './io.mjs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const {view,count,showAt,fps}=await moduleFor('../mage-b-strike/stage.mjs')
const flat=createCanvas(380,135)
flat.getContext('2d').drawImage(await loadImage(project+'art/proposals/mage-b-fit/meadow.png'),-545,-7)
img.field=flat
const page=createCanvas(1280,720),c=page.getContext('2d')
const args=['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1280x720','-r',String(fps),'-i','pipe:0',
 '-filter_complex','[0:v]fps=20,scale=768:432:flags=lanczos,split[x][y];[x]palettegen=stats_mode=diff[p];[y][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle[g]',
 '-map','[g]','-loop','0',out+'Mage-B-04.gif','-map','0:v','-an','-c:v','libx264','-preset','veryfast','-threads','3','-pix_fmt','yuv420p','-crf','15','-movflags','+faststart',out+'Mage-B-04.mp4']
const proc=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit'],windowsHide:true})
const closed=once(proc,'close')
const cache=new Map()
let previous,buffer
for(let i=0;i<count;i++){
 const s=showAt(i),key=[s.ms,s.rate,s.face].join('/')
 if(previous!==key){
   if(!cache.has(key)){
     view(c,img,s)
     buffer=Buffer.from(c.getImageData(0,0,1280,720).data.buffer)
     if(s.face===1&&s.rate===1&&i<85)cache.set(key,buffer)
   }else buffer=cache.get(key)
   previous=key
 }
 if(i===162)cache.clear()
 if(!proc.stdin.write(buffer))await once(proc.stdin,'drain')
 if(i%120===0)console.log('frame',i,'of',count)
}
proc.stdin.end()
if((await closed)[0]!==0)throw Error('encoding failed')
console.log('PASS',count,'frames @',fps)
