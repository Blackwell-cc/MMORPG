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
  await document.fonts.ready
  const cv=document.createElement('canvas');cv.width=1280;cv.height=720
  const ctx=cv.getContext('2d')
  const {review}=window
  const grass=new Image()
  grass.src=getComputedStyle(document.querySelector('.field')).backgroundImage.match(/url\("([^"]+)"\)/)[1]
  await grass.decode()
  const bg=ctx.createLinearGradient(0,60,0,480);bg.addColorStop(0,'#fff7e5');bg.addColorStop(1,'#f9e8c5')
  const tile=document.createElement('canvas');tile.width=1546;tile.height=1546*grass.height/grass.width
  tile.getContext('2d').drawImage(grass,0,0,tile.width,tile.height)
  const pattern=ctx.createPattern(tile,'repeat')
  let phase=0,dx=0
  window.record=(frame)=>{
    const time=frame/30
    const [mode,dir,outfit]=time<1.5?['idle',1,false]:time<3.7?['walk',1,false]:time<5.55?['run',1,false]:time<7.4?['run',-1,false]:time<8.4?['idle',-1,false]:time<9.7?['idle',1,true]:time<11.6?['walk',1,true]:time<13.5?['run',-1,true]:time<14.9?['idle',1,['cape','body','boots']]:['idle',1,false]
    if(mode!=='idle'){
      const walk=mode==='walk',length=walk?280:1400/3
      const step=1/(30*(walk?.95:length*.228*1.23/220))
      phase+=step;dx+=step*length*dir*.228*1.23*.805
    }
    review.shot(mode,phase,dir,outfit||[],time*1000,dx)
    ctx.fillStyle='#143c36';ctx.fillRect(0,0,1280,720)
    const text=(s,x,y,size,color='#f9ebc5',font='Prompt')=>{ctx.fillStyle=color;ctx.font=size+'px '+font;ctx.fillText(s,x,y)}
    ctx.textAlign='left';text('UPCLASS  ONLINE',36,36,23)
    ctx.textAlign='center';text('เขี้ยวอำมหิต   /   CLASS II',640,36,22)
    ctx.textAlign='right';text(({idle:'ยืน',walk:'เดิน',run:'วิ่ง'})[mode]+(dir===1?'   →':'   ←'),1242,36,22,'#ffcf82')
    ctx.fillStyle=bg;ctx.fillRect(0,58,1280,456)
    ctx.drawImage(document.querySelector('#stage'),0,28,2880,1068,64,86,1152,427.2)
    ctx.textAlign='center';text('Assassin',352,91,26,'#863328','Georgia');text('Shadow Fang',928,91,26,'#62386c','Georgia')
    ctx.save();ctx.translate(-dx,0);ctx.fillStyle=pattern;ctx.fillRect(dx,514,1280,150);ctx.restore()
    ctx.drawImage(document.querySelector('#field'),-80,516)
    ctx.fillStyle='#ca9b54';for(const y of [56,512,664])ctx.fillRect(0,y,1280,2)
    ctx.textAlign='left';text('กล้อง 100%',32,699,18)
    ctx.textAlign='center';text(Array.isArray(outfit)?'สลับเสื้อ ผ้าหลัง และรองเท้า':outfit?'สลับชุดและอาวุธทั้งสองตัว':'ชุดประจำอาชีพ',640,699,21,'#f8d28c')
    ctx.textAlign='right';text('SOP   /   03',1248,699,18)
    return cv.toDataURL('image/jpeg',.965).split(',')[1]
  }
 })
 ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-','-c:v','libx264','-crf','16','-preset','veryfast','-threads','4','-pix_fmt','yuv420p','-movflags','+faststart',path.join(dir,'Shadow-Fang-03.mp4')],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(ff,'close')
 for(let frame=0;frame<480;frame++){
  const data=Buffer.from(await page.evaluate(i=>window.record(i),frame),'base64')
  if(!ff.stdin.write(data))await once(ff.stdin,'drain')
 }
 ff.stdin.end()
 const [code]=await done
 if(code)throw Error('ffmpeg '+code)
 console.log('480 frames')
}finally{if(ff&&!ff.stdin.writableEnded)ff.stdin.end();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
