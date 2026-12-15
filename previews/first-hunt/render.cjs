// G10.5: three stills of the same first-hunt objective. Never connects to a game server.
const {chromium}=require('playwright')
const path=require('node:path')
const fs=require('node:fs')
const root=path.resolve(__dirname,'../..')
const read=file=>fs.readFileSync(path.join(root,file),'utf8').replaceAll('\r\n','\n')
const screen=read('previews/field-hud/screen.mjs')
const prefix=screen.slice(0,screen.indexOf('const shade=')).replace("forest?'none':'saturate(65%) brightness(95%)'","'none'")
const drawMob=screen.slice(screen.indexOf('function mob('),screen.indexOf('mobs.forEach('))
const hud=read('previews/field-hud/hud32.mjs')
  .replace(/ c.translate\(0,extraHeight\);[\s\S]*? anchor\(24,1056\);/, ' anchor(24,1056);')
  .replace('กำลังล่า','ปิดอยู่').replace('Lv. 12','Lv. 1').replace("txt('Warrior'","txt('ฮันเตอร์ฝึกหัด'")
  .replace("'246 / 300',.82","'100 / 100',1").replace("'84 / 120',.70","'—',0")
  .replace('Job Lv. 4','Job Lv. 1').replace('62.4%','0.0%').replace('.624,','0,').replace("'Job EXP',.38,","'Job EXP',0,")
  .replace("'ได้รับ','วุ้นสไลม์ ×1'","'กิลด์','รับภารกิจ การล่าครั้งแรก'")
  .replace("'ต่อสู้','ได้รับ 24 Base EXP และ 12 Job EXP'","'ระบบ','คลิกขวาที่พื้นเพื่อเดิน'")
  .replace(/ const slots=\[.*?;/," const slots=[[17,'Shift','#247482'],[1,'ตี','#755942'],[20,'Q','#9c4129'],...[3,4,5,6,7].map(n=>[null,String(n),'#273638'])];")
  .replace('if(i>5)num','if(i>5&&id!==null)num').replace('box(x-2,y-5,23,22','box(x-2,y-5,i?23:46,22')
  .replace('num(key,x+9','num(key,x+(i?9:21)')
if(!drawMob.includes('drawImage(slime')||hud.includes('ผู้พิทักษ์ทุ่งใบอ่อน'))throw Error('HUD template changed')
const scene=prefix+drawMob+`
const mobs=[[436,680],[620,545],[700,659],[1130,570],[1380,398],[1450,670],[551,785],[1390,845]]
mobs.forEach(([x,y])=>mob(x,y,0))
oval(943,571,48,12,'#172a176b')
c.drawImage(hero,894,441,99,144)
txt('Lv. 1  Aster',943,402,20,white,'center',5)
bar(892,417,102,10,1,'#aeff92','#45af67')
const {mount}=await import('./compact.mjs')
mount({c,hero,ink,cream,white,pi,grad,box,oval,txt,num,icon,badge,bar,clip,landscape,mobs})
document.body.dataset.ready='yes'`
const mouse=`<svg class="mouse" viewBox="0 0 52 68" fill="#fff3d1" stroke="#432d1c" stroke-width="3.3" stroke-linejoin="round">
  <rect x="5" y="6" width="42" height="57" rx="20"/>
  <path d="M5 32V26A20 20 0 0126 6V32Z" fill="#ffac39"/>
  <path d="M5 32H47"/><rect x="22" y="16" width="8" height="15" rx="4"/>
  <path d="M2 6L7 11M13 1L14 6M1 18L5 19" stroke="#ffcb52" stroke-linecap="round"/>
</svg>`
const pointer=`<svg class="pointer" viewBox="0 0 44 52" stroke-width="3" stroke-linejoin="round"><path d="M4 3L40 29L26 31L34 46L24 50L17 34L6 44Z" stroke="#402b1b" fill="#ffefb3"/><path d="M9 34V12L29 26" stroke="white" fill="#fff8de"/></svg>`
const tracker=`<aside><header><i></i>การล่าครั้งแรก<span>−</span></header>
  <div class="objective"><img src="../../art/final/warrior-preview/slime.png"><div>กำจัดสไลม์ใบไม้<small>ทุ่งใบอ่อน</small></div><b>0 / 3</b></div>
  <div class="rail"></div></aside>`
const hint=`<div class="hint">${mouse}<div><b>คลิกซ้ายที่สไลม์</b><small>กดค้างเพื่อโจมตีต่อเนื่อง</small></div></div>`
const views={
  A:tracker.replace('</aside>',hint+'</aside>')+'<div class="pin"></div>',
  B:tracker+'<section class="bubble">'+hint+'</section>'+pointer,
  C:tracker+`<section class="dialog">
    <div class="portrait"><img src="../../art/final/npc-lite-v81/portraits/guild-clerk.webp"></div>
    <div class="copy"><b>เจ้าหน้าที่กิลด์</b><p>ลองคลิกซ้ายที่สไลม์ใบไม้ดูสิคะ</p><small>กดค้างไว้เพื่อโจมตีต่อเนื่อง</small></div>${mouse}
  </section><div class="pin"></div>`
}
// B gives the input cue. C explains the objective without repeating the control.
views.BC=views.B+views.C.slice(views.C.indexOf('<section'),views.C.indexOf('</section>')+10)
  .replace(mouse,'')
  .replace('ลองคลิกซ้ายที่สไลม์ใบไม้ดูสิคะ','ช่วยกำจัดสไลม์ใบไม้ 3 ตัวนะคะ')
  .replace('กดค้างไว้เพื่อโจมตีต่อเนื่อง','เริ่มจากตัวที่มีวงสีทองได้เลยค่ะ')
async function render(){
  const browser=await chromium.launch({channel:'chrome'})
  try{
    const p=await browser.newPage({viewport:{width:1920,height:1080}})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('requestfailed',r=>errors.push(r.url()))
    await p.route('**/*',async route=>{
      const url=new URL(route.request().url())
      const file=path.resolve(root,'.'+url.pathname)
      if(url.host!=='preview.local'||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.abort()
      if(file.endsWith('meadow.png'))return route.fulfill({path:path.join(root,'previews/youngleaf-field/ground-B.png')})
      if(file.endsWith('screen.mjs'))return route.fulfill({contentType:'text/javascript',body:scene})
      if(file.endsWith('hud32.mjs'))return route.fulfill({contentType:'text/javascript',body:hud})
      if(file.endsWith('compact.mjs'))return route.fulfill({contentType:'text/javascript',body:read('previews/field-hud/compact.mjs').replace('1,671 / 3,000 WT','0 / 200 ช่อง').replace('1,248','0').replace('function buffs(){','function buffs(){return;')})
      return route.fulfill({path:file})
    })
    await p.goto('http://preview.local/previews/field-hud/compact.html?size=85')
    await p.waitForSelector('body[data-ready=yes]',{timeout:7000})
    await p.addStyleTag({content:read('previews/first-hunt/style.css')})
    await p.evaluate(()=>{
      const canvas=document.querySelector('canvas')
      document.body.innerHTML='<article><div class="ring"></div><div class="name">สไลม์ใบไม้</div><main></main></article>'
      document.querySelector('article').prepend(canvas)
    })
    for(const [key,html] of Object.entries(views)){
      await p.evaluate(async({key,html})=>{
        document.body.className=key
        document.querySelector('main').innerHTML=html
        await document.fonts.ready
        await Promise.all([...document.images].map(img=>img.decode()))
      },{key,html})
      for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[1600,900]]){
        await p.setViewportSize({width,height})
        const bad=await p.evaluate(()=>{
          const issues=[]
          const rect=el=>el.getBoundingClientRect()
          const blocks=[...document.querySelectorAll('section,aside,.name,.pin')].map(rect)
          // Player sprite, health and name are drawn in HUD canvas coordinates.
          const k=rect(document.querySelector('article')).width/1920
          const player={left:880*k,top:382*k,right:1006*k,bottom:582*k}
          blocks.push(player)
          blocks.forEach((a,i)=>{
            if(a.left<0||a.right>innerWidth||a.top<0||a.bottom>innerHeight*.87)issues.push('edge')
            for(const b of blocks.slice(i+1))if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)issues.push('overlap')
          })
          for(const el of document.querySelectorAll('section,aside,header,.hint,.objective,.copy,small')){
            // The speech pointer intentionally extends 22px outside the box. Check its text separately.
            const tail=el.matches('.bubble')?24:0
            if(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+tail+2)issues.push(el.className||el.tagName)
          }
          return issues
        })
        if(bad.length)errors.push({key,width,bad})
        if(width===1600)await p.screenshot({path:path.join(__dirname,key+'.jpg'),quality:96})
      }
    }
    if(errors.length)throw Error(JSON.stringify(errors))
    console.log('PASS: A/B/C/BC, four desktop sizes, resources, text, panel overlap and hotbar clearance')
  }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
