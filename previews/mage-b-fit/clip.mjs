// Render an offline review at the exact same timestamps as the interactive player.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createCanvas,loadImage,source,out,img} from './io.mjs'
import {moduleFor} from './bridge.mjs'
const {director,stage,size:[w,h],length}=await moduleFor('stage.mjs')
img.map=await loadImage(source+'meadow.png')
const fps=30,page=createCanvas(w,h),ctx=page.getContext('2d')
const proc=spawn('ffmpeg',['-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',w+'x'+h,'-r',String(fps),'-i','pipe:0',
 '-filter_complex','[0:v]fps=15,crop=1280:522:0:0,scale=840:-1:flags=lanczos,split[x][y];[x]palettegen=stats_mode=diff[p];[y][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle[g]',
 '-map','[g]','-loop','0',out+'Mage-B.gif','-map','0:v','-an','-c:v','libx264','-preset','veryfast','-threads','4','-pix_fmt','yuv420p','-crf','16','-movflags','+faststart',out+'Mage-B.mp4'],
 {stdio:['pipe','ignore','inherit'],windowsHide:true})
const finished=once(proc,'close')
for(let i=0;i<Math.round(fps*length);i++){
  const s=director(i/fps)
  stage(ctx,img,s)
  const data=ctx.getImageData(0,0,w,h).data
  if(!proc.stdin.write(Buffer.from(data.buffer)))await once(proc.stdin,'drain')
  if(i%90===0)console.log('frame',i)
}
proc.stdin.end()
if((await finished)[0]!==0)throw Error('video export')
console.log('Done',fps*length,'frames')
