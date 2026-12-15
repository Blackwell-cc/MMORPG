// G10.6 • static tutorial review. No account, actions, rewards or game session.
const {chromium}=require('playwright')
const path=require('node:path'), fs=require('node:fs')
const root=path.resolve(__dirname,'../..')
const read=name=>fs.readFileSync(path.join(root,name),'utf8').replaceAll('\r\n','\n')
const steps=[
 {id:'01-pickup',area:'meadow-v64',player:[6590,1320],target:[6665,1312],
  task:'เก็บเยลลี่สไลม์',place:'ทุ่งใบอ่อน',key:'F',action:'เก็บของ',label:'เยลลี่สไลม์',
  say:'เก็บเยลลี่ที่สไลม์ทำตกไว้สิคะ',tip:'เอาไปขายที่ตลาดในหมู่บ้านได้ค่ะ',icon:'items-v93/png/jelly.png'},
 {id:'02-gate',area:'meadow-v64',player:[6530,795],target:[6620,560],
  task:'กลับหมู่บ้าน',place:'ประตูเมืองนักผจญภัย',key:'WASD',action:'เดินเข้าวงแสง',label:'ทางเข้าหมู่บ้าน',
  say:'ถึงประตูเมืองแล้วค่ะ',tip:'เดินผ่านประตูนี้เพื่อไปตลาดกลางนะคะ',icon:'quest-ui-v71/guild-crest.png'},
 {id:'03-market',area:'village-v69',player:[5912,1731],target:[5800,1710],
  task:'คุยกับร้านรับซื้อ',place:'ตลาดกลาง',key:'E',action:'เปิดร้านรับซื้อ',label:'ร้านรับซื้อ',
  say:'พ่อค้าคนนี้รับซื้อเยลลี่ค่ะ',tip:'เปิดร้านแล้วเลือกของที่จะขายได้เลยค่ะ',icon:'npc-lite-v81/portraits/merchant.webp'}
]
const screen=read('previews/field-hud/screen.mjs')
const prefix=screen.slice(0,screen.indexOf('function landscape('))
if(!prefix.includes('function oval('))throw Error('HUD template changed')
const hud=read('previews/field-hud/hud32.mjs')
  .replace(/ c.translate\(0,extraHeight\);[\s\S]*? anchor\(24,1056\);/, ' anchor(24,1056);')
  .replace('กำลังล่า','ปิดอยู่').replace('Lv. 12','Lv. 1').replace("txt('Warrior'","txt('ฮันเตอร์ฝึกหัด'")
  .replace("'246 / 300',.82","'82 / 100',.82").replace("'84 / 120',.70","'—',0")
  .replace('Job Lv. 4','Job Lv. 1').replace('ได้รับ 24 Base EXP และ 12 Job EXP','กำจัดสไลม์ใบไม้ครบแล้ว')
  .replace(/ const slots=\[.*?;/," const slots=[[17,'Shift','#247482'],[1,'ตี','#755942'],[20,'Q','#9c4129'],...[3,4,5,6,7].map(n=>[null,String(n),'#273638'])];")
  .replace('if(i>5)num','if(i>5&&id!==null)num').replace('box(x-2,y-5,23,22','box(x-2,y-5,i?23:46,22')
  .replace('num(key,x+9','num(key,x+(i?9:21)')
  .replaceAll('1866,95+i','1866,164+i').replaceAll('1866,94+i','1866,163+i')
  .replace("const pin=new Path2D", "c.save();c.translate(1642+244*focusX/7680,72+148*focusY/4320);c.rotate(heading);c.translate(-1764,-151);const pin=new Path2D")
  .replace('c.stroke(pin)','c.stroke(pin);c.restore()')
function scene(step) {
 const dir='art/final/'+step.area+'/'
 const m=JSON.parse(read(dir+'manifest.json'))
 const props=JSON.parse(read(dir+m.placement))
 const [px,py]=step.player
 const ox=px-960, oy=py-540
 const visible=(x,y,w,h)=>x+w>ox&&x<ox+1920&&y+h>oy&&y<oy+1080
 const parts=[]
 for(const t of m.tiles) if(visible(t.x,t.y,t.worldWidth,t.worldHeight))
   parts.push([t.file,t.x,t.y,t.worldWidth,t.worldHeight,-2])
 for(const p of [...props,...(m.actors||[])]){
   const s=p.sprite?m.cast[p.sprite]:m.sprites[p.id]
   const h=s.worldHeight,w=s.worldWidth,k=h/s.cell[1]
   const x=p.x-(p.flip?w-s.anchor[0]*k:s.anchor[0]*k),y=p.y-s.anchor[1]*k
   if(!visible(x,y,w,h))continue
   const layer=p.sprite||s.layer==='depth'?p.y:s.layer==='water'?-1:0
   if(s.shadow||p.sprite){
     const [a,b]=s.shadow||[48,12]
     parts.push([m.shadow.file,p.x-a,p.y-b,2*a,2*b,layer-.1])
   }
   parts.push([s.file,x,y,w,h,layer,!!p.flip])
 }
 parts.sort((a,b)=>a[5]-b[5])
 return prefix+`
 const focusX=${px},focusY=${py},base='../../${dir}',parts=${JSON.stringify(parts)},mobs=[]
 const pics={}
 await Promise.all([...new Set([...parts.map(p=>p[0]),'minimap.png'])].map(async key=>{
   const im=new Image();im.src=base+key;await im.decode();pics[key]=im
 }))
 function landscape(x,y,w,h){c.drawImage(pics['minimap.png'],x,y,w,h)}
 for(const [file,x,y,w,h,z,flip] of parts){
   c.save();c.translate(x-focusX+960+(flip?w:0),y-focusY+540)
   if(flip)c.scale(-1,1)
   c.drawImage(pics[file],0,0,w,h);c.restore()
 }
 const fade=c.createRadialGradient(960,540,190,960,540,1140)
 fade.addColorStop(0,'#07272200');fade.addColorStop(1,'#061e2650')
 c.fillStyle=fade;c.fillRect(0,0,1920,1080)
 oval(960,540,49,12,'#17261672')
 c.save();c.translate(960,540);c.scale(${step.target[0]<px?-1:1},1);c.drawImage(hero,-49.5,-129,99,144);c.restore()
 txt('Lv. 1  Aster',960,372,20,white,'center',5)
 bar(909,387,102,10,.82,'#aeff92','#45af67')
 const {mount}=await import('./compact.mjs')
 mount({c,hero,ink,cream,white,pi,grad,box,oval,txt,num,icon,badge,bar,clip,landscape,mobs})
 document.body.dataset.ready='yes'`
}
function overlay(s){
 const x=s.target[0]-s.player[0]+960,y=s.target[1]-s.player[1]+540
 return `<aside><header><i></i>การล่าครั้งแรก<span>−</span></header>
 <div class="objective"><img src="../../art/final/${s.icon}"><div>${s.task}<small>${s.place}</small></div><b>0 / 1</b></div><div class="rail"></div></aside>
 <div class="target" style="left:${x}px;top:${y}px">
  <div class="beacon"></div>${s.key==='F'?'<img class="loot" src="../../art/final/items-v93/png/jelly.png">':''}
  <div class="focus"><div class="cue"><kbd>${s.key}</kbd>${s.action}</div><div class="label">${s.label}</div></div>
 </div>
 <section class="dialog"><div class="portrait"><img src="../../art/final/npc-lite-v81/portraits/guild-clerk.webp"></div>
 <div class="copy"><b>เจ้าหน้าที่กิลด์</b><p>${s.say}</p><small>${s.tip}</small></div></section>`
}
async function render(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const s of steps){
   const p=await browser.newPage({viewport:{width:1920,height:1080}})
   const errors=[]
   p.on('requestfailed',r=>errors.push(r.url()))
   p.on('pageerror',e=>errors.push(e.message))
   const town=s.key==='E',picked=s.key!=='F',draw=scene(s)
   await p.route('**/*',async r=>{
     const url=new URL(r.request().url()),file=path.resolve(root,'.'+url.pathname)
     if(url.host!=='preview.local'||!file.startsWith(root+path.sep)||!fs.existsSync(file))return r.abort()
     const js=body=>r.fulfill({contentType:'text/javascript',body})
     if(file.endsWith('screen.mjs'))return js(draw)
     const bearing=Math.atan2(s.target[1]-s.player[1],s.target[0]-s.player[0])
     if(file.endsWith('hud32.mjs'))return js(`const [focusX,focusY,heading]=[${s.player},${bearing}];\n`+hud.replace('วุ้นสไลม์ ×1',picked?'เยลลี่สไลม์ ×1':'ค่าประสบการณ์').replaceAll('ทุ่งใบอ่อน',town?'หมู่บ้านนักผจญภัย':'ทุ่งใบอ่อน'))
     if(file.endsWith('compact.mjs'))return js(read('previews/field-hud/compact.mjs').replace('1,671 / 3,000 WT',picked?'1 / 200 ช่อง':'0 / 200 ช่อง').replace('1,248','0').replace('function buffs(){','function buffs(){return;'))
     return r.fulfill({path:file})
   })
   await p.goto('http://preview.local/previews/field-hud/compact.html?size=85')
   await p.waitForSelector('body[data-ready=yes]',{timeout:10000}).catch(()=>{throw Error('Incomplete scene: '+errors.join(' '))})
   await p.addStyleTag({content:read('previews/first-hunt/style.css')+read('previews/hunt-return/style.css')})
   await p.evaluate(async({html,key})=>{
     const canvas=document.querySelector('canvas')
     document.body.className=key
     document.body.innerHTML='<article>'+html+'</article>'
     document.querySelector('article').prepend(canvas)
     await document.fonts.ready
     await Promise.all([...document.images].map(img=>img.decode()))
   },{html:overlay(s),key:s.key})
   for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[1600,900]]){
     await p.setViewportSize({width,height})
     const bad=await p.evaluate(()=>{
       const rect=el=>el.getBoundingClientRect(), k=rect(document.querySelector('article')).width/1920
       const blocks=[...document.querySelectorAll('aside,.focus,.dialog')].map(rect)
       blocks.push({left:897*k,right:1023*k,top:353*k,bottom:555*k})
       const out=[]
       for(const [i,a] of blocks.entries()){
         if(a.top<5||a.left<5||a.right>innerWidth-5||a.bottom>innerHeight*.87)out.push('edges')
         for(const b of blocks.slice(i+1))if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)out.push('overlap')
       }
       for(const el of document.querySelectorAll('aside,.cue,.copy,.objective'))if(el.scrollWidth>el.clientWidth+2)out.push(el.className)
       return out
     })
     if(bad.length)errors.push({width,bad})
     if(width===1600)await p.screenshot({path:path.join(__dirname,s.id+'.jpg'),quality:96})
   }
   if(errors.length)throw Error(s.id+JSON.stringify(errors))
   await p.close()
   console.log(s.id,'PASS: 4 desktop sizes, local art, text and player clearance')
  }
 }finally{await browser.close()}
}
module.exports={scene,hud}
if(require.main===module)render().catch(e=>{console.error(e);process.exitCode=1})
