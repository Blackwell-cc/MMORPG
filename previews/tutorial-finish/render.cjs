// G10.8 • static concept sheets, reusing G10.6 town and HUD. No input or gameplay.
const {chromium}=require('playwright')
const fs=require('node:fs'),path=require('node:path')
const {scene,hud}=require('../hunt-return/render.cjs')
const root=path.resolve(__dirname,'../..')
const read=file=>fs.readFileSync(file,'utf8')
const img=(file,cls)=>`<img src="../../art/final/${file}" class="${cls}" alt="">`
const crest=img('quest-ui-v71/guild-crest.png','crest')
const seal=img('quest-ui-v71/stamp.png','seal')
const clerk=img('npc-lite-v81/portraits/guild-clerk.webp','clerk')
const hero=img('warrior-v8/idle.png','hero')
const corner=img('quest-ui-v71/corner.png','corner')
const wing=`<svg viewBox="0 0 180 86" class="wing" aria-hidden="true">
 <defs><linearGradient id="foil" x2="0" y2="1"><stop stop-color="#fffcd0"/><stop offset=".46" stop-color="#ffc351"/><stop offset=".75" stop-color="#aa5920"/><stop offset="1" stop-color="#ffdf84"/></linearGradient></defs>
 <g stroke="#603618" stroke-width="2" fill="url(#foil)" stroke-linejoin="round">
 <path d="M176 42Q122 19 4 10Q41 45 158 46L176 60Z"/>
 <path d="M170 54Q95 39 44 39Q68 64 155 61L169 67Z"/>
 <path d="M166 66Q127 57 90 64Q128 85 166 70Z"/>
 </g><path fill="none" stroke="#fff6c3" stroke-width="2.5" d="M14 14Q105 23 154 39M53 42Q115 46 151 54M102 65Q135 63 155 67"/></svg>`
const star=(x,y,w)=>`<i class="star" style="left:${x}px;top:${y}px;width:${w}px;height:${w*1.5}px"></i>`
const stars=[[498,148,20],[533,230,14],[590,91,9],[658,253,8],[729,57,13],[865,71,10],[987,86,14],[1053,222,17],[1098,158,12],[938,262,8],[898,323,10],[700,334,15],[754,442,8],[846,420,14],[743,397,10],[795,255,12]].map(args=>star(...args)).join('')
const glint='<i class="glint"></i>'
const button=t=>`<div class="cta">${t}<i></i></div>`
const line='<div class="line"><i></i></div>'
const tasks=[['jelly','ขายของที่ร้านรับซื้อ'],['hp-s','ซื้อยาฟื้นพลัง'],['traveler-sword','สวมอุปกรณ์']].map(([id,text])=>`<div class="task">${img('items-v93/png/'+id+'.png','item')}${text}<i>✓</i></div>`).join('')
const designs={
 A:`<div class="vignette"></div><div class="burst"></div>
 <div class="notice">
   <div class="ribbon"><div><h1>จบบทสอนแล้ว</h1></div></div>
   <div class="medallion">${wing}${crest}${wing}</div>
   <div class="sub">ออกผจญภัยได้อย่างอิสระ</div>${glint}
 </div><div class="halo"></div>${stars}`,
 B:`<div class="vignette"></div>
 <div class="sendoff">
   <div class="inlay"></div><div class="meadow"></div>
   ${clerk}<div class="name">เจ้าหน้าที่กิลด์</div>
   <div class="message">
   <div class="overline">${seal}จบบทสอนแล้ว${line}</div>
   <h1>พร้อมออกผจญภัยแล้วค่ะ!</h1>
   <p>จะเดินสำรวจหมู่บ้าน หรือกลับไปล่าที่ทุ่งใบอ่อน<br>ก็เลือกได้เลยนะคะ ขอให้โชคดีค่ะ Aster</p></div>
   ${button('ขอบคุณ')}${corner.repeat(2)}
 </div>`,
 C:`<div class="vignette"></div>
 <div class="journal">
  <div class="leather"></div><div class="spine"></div>
  <div class="leaf left">
   <div class="landscape"></div>${corner.repeat(2)}
   <div class="chapter">กิลด์นักผจญภัย</div>
   <div class="heroFrame">${hero}</div>
   <div class="signature"><h2>Aster</h2>ฮันเตอร์ฝึกหัด  ·  Lv. 1</div>
  </div>
  <div class="leaf right">${corner.repeat(2)}
   <div class="chapter">บันทึกการฝึก</div>
   <h1>จบบทสอนแล้ว</h1>${line}
   <div class="record">${tasks}</div>
   <div class="imprint">${crest}</div>
   ${button('ออกผจญภัย')}
  </div>
  <div class="tab">${crest}</div>
  ${[100,205,310,415].map(y=>`<div class="binding" style="top:${y}px"></div>`).join('')}
 </div>`
}
async function render(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const p=await browser.newPage({viewport:{width:1600,height:900}})
  const errors=[]
  p.on('requestfailed',r=>errors.push(r.url()))
  p.on('pageerror',e=>errors.push(e.message))
  const loc={area:'village-v69',player:[6120,1680],target:[6520,1580]}
  const canvas=scene(loc)
  const bars=`const [focusX,focusY,heading]=[${loc.player},0];\n`+hud
   .replaceAll('ทุ่งใบอ่อน','หมู่บ้านนักผจญภัย').replace('วุ้นสไลม์ ×1','ยาฟื้นพลังขวดเล็ก ×1')
   .replace("'ต่อสู้','กำจัดสไลม์ใบไม้ครบแล้ว'","'ระบบ','สวมดาบนักเดินทางแล้ว'")
  await p.route('**/*',async r=>{
   const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname)
   if(url.host!=='preview.local'||!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort()
   const js=body=>r.fulfill({contentType:'text/javascript',body})
   if(file.endsWith('screen.mjs'))return js(canvas)
   if(file.endsWith('hud32.mjs'))return js(bars)
   if(file.endsWith('compact.mjs'))return js(read(file).replace('1,671 / 3,000 WT','2 / 200 ช่อง').replace('1,248','0').replace('function buffs(){','function buffs(){return;'))
   return r.fulfill({path:file})
  })
  await p.goto('http://preview.local/previews/field-hud/compact.html?size=85')
  await p.waitForSelector('body[data-ready=yes]',{timeout:10000}).catch(()=>{throw Error(errors.join(' ')||'HUD unavailable')})
  await p.addStyleTag({content:read(path.join(__dirname,'style.css'))})
  await p.evaluate(()=>{
   const canvas=document.querySelector('canvas')
   document.body.innerHTML='<article><section></section></article>'
   document.querySelector('article').prepend(canvas)
  })
  for(const [id,html] of Object.entries(designs)){
   await p.evaluate(async({id,html})=>{
    document.body.className=id
    document.querySelector('section').innerHTML=html
    await Promise.all([...document.images].map(im=>im.decode()))
    await document.fonts.ready
   },{id,html})
   for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[2560,1080],[1600,900]]){
    await p.setViewportSize({width,height})
    const issues=await p.evaluate(()=>{
     const problems=[]
     const frame=document.querySelector('article').getBoundingClientRect()
     for(const el of document.querySelectorAll('h1,h2,.cta,.message,.journal,.task,.name,.chapter,.notice,.sendoff,.sub,.record,.signature')){
      const r=el.getBoundingClientRect()
      if(r.left<frame.left||r.top<frame.top||r.right>frame.right||r.bottom>frame.bottom)problems.push('bounds '+el.className)
      if(el.matches('h1,h2,.cta,.task,.chapter,.name')&&el.scrollWidth>el.clientWidth+3)problems.push('text '+el.className)
     }
     const b=document.querySelector('.sendoff')?.getBoundingClientRect()
     const a=document.querySelector('.notice')?.getBoundingClientRect()
     if(b&&(b.top<frame.top+frame.height*.52||b.bottom>frame.top+frame.height*.88))problems.push('player or hotbar')
     if(a&&a.bottom>frame.top+frame.height*.32)problems.push('nameplate')
     if(document.querySelectorAll('h1').length!==1||/ฝาก|รางวัล/.test(document.body.innerText))problems.push('copy')
     return problems
    })
    if(issues.length)errors.push([id,width,issues])
    if(width===1600)await p.screenshot({path:path.join(__dirname,id+'.jpg'),quality:97})
   }
   console.log(id,'rendered at five viewport sizes')
  }
  if(errors.length)throw Error(JSON.stringify(errors))
 }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
