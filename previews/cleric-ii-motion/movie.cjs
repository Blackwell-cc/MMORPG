const {chromium}=require('playwright'),{spawn}=require('node:child_process'),{once}=require('node:events')
;(async()=>{
 const fx=process.argv.includes("--fx")
 const attack=process.argv.includes("--attack")
 const browser=await chromium.launch({channel:'chrome'})
 const p=await browser.newPage({viewport:{width:1280,height:720}})
 const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-i','-','-an','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',__dirname+(fx?'/Cleric-II-fx.mp4':attack?'/Cleric-II-attack.mp4':'/Cleric-II.mp4')],{windowsHide:true,stdio:['pipe','ignore','inherit']})
 const end=once(ff,'exit')
 try{
  await p.goto(require('node:url').pathToFileURL(__dirname+'/Cleric-II.html').href+'?capture')
  await p.waitForFunction(()=>window.frame)
  await p.addStyleTag({content:'main{width:1200px}canvas{height:412px!important}.results,.motion,header .row,footer,nav .row{display:none}nav{justify-content:center;min-height:57px}output{font-size:18px}article p{padding:0 0 15px}'})
  await p.evaluate(()=>document.fonts.ready)
  if(!fx)await p.click('#fx')
  const timeline=[]
  if(fx){
   // Each clip contains one full 1150 ms attack, sampled at 30 fps.
   for(const [mode,rate,side] of [['hit',1,1],['hit',1,1],['plain',1,1],['hit',.25,1],['miss',1,1],['cancel',1,1],['hit',1,-1],['hit',1,-1]]){
    for(let i=0;i<Math.ceil(34.5/rate);i++)timeline.push([mode,rate,i,side])
   }
  }
  for(let i=0;i<(fx?timeline.length:attack?330:300);i++){
   const move=i<46?0:i<112?1:i<145?0:i<218?-1:i<240?0:i<278?1:0
   if(fx)await p.evaluate(([mode,rate,index,side])=>{
    if(index===0){
     const click=id=>document.getElementById(id).click()
     click(mode==='plain'?'hit':mode)
     if((document.getElementById('fx').getAttribute('aria-pressed')==='true')===(mode==='plain'))click('fx')
     if(document.querySelector('output').textContent.includes('ซ้าย')!==(side<0))click('turn')
    }
    window.frame(rate/30,0,index*rate*1000/30)
    const label={hit:'โดนเป้า',plain:'ปิดเอฟเฟกต์',miss:'พลาด',cancel:'ยกเลิกก่อนปล่อย'}
    document.querySelector('output').textContent=label[mode]+(rate===1?' · ความเร็วปกติ':' · ภาพช้า ¼×')
   },timeline[i])
   else await p.evaluate(([n,v,attack])=>{
    if(attack){
     if(n===207)document.getElementById('turn').click()
     const slow=n>=69&&n<207,walk=n>=276
     if(walk)window.frame(1/30,-1)
     else window.frame(slow?1/120:1/30,0,slow?(n-69)*1000/120:(n%34.5)*1000/30)
     document.querySelector('output').textContent=walk?'เดินซ้าย · ท่าเดิม':(n<207?'โจมตีขวา':'โจมตีซ้าย')+(slow?' · ภาพช้า ¼×':' · ความเร็วปกติ')
     return
    }
    if(n===130||n===231)document.getElementById('turn').click()
    window.frame(1/30,v)
    const out=document.querySelector('output')
    out.textContent=out.textContent.split(' · ')[0]
   },[i,move,attack])
   const buf=await p.screenshot({type:'jpeg',quality:96})
   if(!ff.stdin.write(buf))await once(ff.stdin,'drain')
  }
 }finally{ff.stdin.end();await browser.close()}
 if((await end)[0]!==0)throw Error('encode failed')
})().catch(e=>{console.error(e);process.exitCode=1})
