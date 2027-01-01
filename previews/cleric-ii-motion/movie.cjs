const {chromium}=require('playwright'),{spawn}=require('node:child_process'),{once}=require('node:events')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-i','-','-an','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',__dirname+'/Cleric-II.mp4'],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const end=once(ff,'exit')
 try{
  await p.goto(require('node:url').pathToFileURL(__dirname+'/Cleric-II.html').href+'?capture')
  await p.waitForFunction(()=>window.frame)
  await p.addStyleTag({content:'main{width:1200px}canvas{height:436px}header .row,footer,nav .row{display:none}nav{justify-content:center;min-height:57px}output{font-size:18px}article p{padding:0 0 15px}'})
  await p.evaluate(()=>document.fonts.ready)
  for(let i=0;i<300;i++){
   const move=i<46?0:i<112?1:i<145?0:i<218?-1:i<240?0:i<278?1:0
   await p.evaluate(([n,v])=>{
    if(n===130||n===231)document.getElementById('turn').click()
    window.frame(1/30,v)
    const out=document.querySelector('output')
    out.textContent=out.textContent.split(' · ')[0]
   },[i,move])
   const buf=await p.screenshot({type:'jpeg',quality:96})
   if(!ff.stdin.write(buf))await once(ff.stdin,'drain')
  }
 }finally{ff.stdin.end();await browser.close()}
 if((await end)[0]!==0)throw Error('encode failed')
})().catch(e=>{console.error(e);process.exitCode=1})
