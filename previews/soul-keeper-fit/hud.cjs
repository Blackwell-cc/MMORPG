process.env.HUD_MOVIE='1'
const {join,inspect}=require('./check.cjs')
const fs=require('fs'),{execFileSync:run}=require('node:child_process')
;(async()=>{
 const {b,p}=await join()
 const video=p.video()
 try{
  await inspect(p)
  await p.waitForFunction(()=>window.sk?.loaded&&document.elementsFromPoint(innerWidth/2,innerHeight/2)[0].tagName==='CANVAS')
  const t=Date.now()
  const walk=async (d,ms)=>{await p.keyboard.down(d);await p.waitForTimeout(ms);await p.keyboard.up(d)}
  await p.waitForTimeout(1770);await walk('KeyD',1120);await p.waitForTimeout(760)
  await p.keyboard.press('F2')
  await p.waitForTimeout(1600)
  await walk('KeyA',2230);await p.waitForTimeout(1050);await walk('KeyD',1130);await p.waitForTimeout(1820)
  const secs=(Date.now()-t)/1000
  await p.context().close()
  const raw=await video.path()
  const len=+run('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',raw],{encoding:'utf8'})
  console.log({len,secs})
  run('ffmpeg',['-loglevel','error','-y','-ss',String(Math.max(0,len-secs-.22)),'-i',raw,'-vf','fps=25,format=yuv420p','-c:v','libx264','-crf','16','-an','-movflags','+faststart','gameplay.mp4'])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
