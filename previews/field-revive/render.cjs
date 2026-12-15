// Static G3.4 review only. Use existing HUD drawing primitives on an isolated file-backed page.
const {chromium} = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const root=path.resolve(__dirname,'../..')
const read=name=>fs.readFileSync(path.join(root,name),'utf8').replaceAll('\r\n','\n')
const sheet=JSON.parse(read('art/final/warrior-down-v63/manifest.json'))
const screen=read('previews/field-hud/screen.mjs')
const prefix=screen.slice(0,screen.indexOf('const shade=')).replace("forest?'none':'saturate(65%) brightness(95%)'","'none'")
const monsters=screen.slice(screen.indexOf('function mob('),screen.indexOf('mobs.forEach('))
if(!monsters.includes('drawImage(slime') || !prefix.includes('landscape(0,0'))throw Error('Review changed HUD primitives first')
const scene=prefix+monsters+`
const mobs=[[395,677],[605,570],[807,849],[1118,560],[1298,420],[1452,620],[532,773],[1330,761]]
mobs.forEach(([x,y])=>mob(x,y,0))
const down=new Image()
down.src=art+'final/warrior-down-v63/down.png'
await down.decode()
const {cell:[w,h],worldHeight,anchor:[ax,ay],frames}=${JSON.stringify(sheet)}
const k=worldHeight/h
oval(965,556,62,13,'#1a190f72')
c.drawImage(down,(frames-1)*w,0,w,h,960-ax*k,556-ay*k,w*k,h*k)
const {mount}=await import('./compact.mjs')
mount({c,hero,ink,cream,white,pi,grad,box,oval,txt,num,icon,badge,bar,clip,landscape,mobs})
document.body.dataset.ready='yes'
`
// This is a captured illustration at one second into the existing 3-second field respawn.
const hud=read('previews/field-hud/hud32.mjs')
  .replace("'246 / 300',.82","'0 / 300',0")
  .replace('Lv. 12','Lv. 8').replace('กำลังล่า','ปิดอยู่')
  .replace('ได้รับ 24 Base EXP และ 12 Job EXP','คุณล้มลงในทุ่งใบอ่อน')
const grad=`<svg width="0" height="0" style="position:absolute"><defs>
  <linearGradient id="gold" x2="0" y2="1"><stop stop-color="#fffbd5"/><stop offset=".5" stop-color="#ffde91"/><stop offset="1" stop-color="#cf8d3d"/></linearGradient>
  <linearGradient id="ivory" x2=".3" y2="1"><stop stop-color="#fffee4"/><stop offset="1" stop-color="#fbe5ac"/></linearGradient>
  <g id="wing" stroke="#815222" stroke-width="2.6" stroke-linejoin="round">
    <path d="M83 47Q68 27 46 26Q15 24 4 8Q2 34 27 44L17 43Q20 57 44 59L34 61Q42 74 70 66L83 65Z" fill="url(#gold)"/>
    <path d="M72 47Q61 34 40 33Q20 30 9 20Q14 39 48 45L24 43Q32 57 55 55L40 61Q54 68 72 56" fill="url(#ivory)" stroke="#d49443" stroke-width="2"/>
  </g>
</defs></svg>`
const wings=`<svg class="wings" viewBox="0 0 200 90"><use href="#wing"/><use href="#wing" transform="translate(200 0) scale(-1 1)"/></svg>`
const heart='<i class="heart"></i>'
const ring=`<svg viewBox="0 0 100 100" class="timer"><circle cx="50" cy="50" r="44" fill="#0e3333" stroke="#5b6954" stroke-width="6"/><circle cx="50" cy="50" r="44" fill="none" stroke="#ffdf8c" stroke-width="6" stroke-linecap="round" stroke-dasharray="184.3 276.5" transform="rotate(-90 50 50)"/></svg>`
const banner='<div class="status"><b>ฟื้นอัตโนมัติที่จุดเกิด</b><span>ไอเทมและ EXP อยู่ครบ</span></div>'
const layouts={
 A:`<div class="panel"><div class="seal">${heart}</div>${banner}<div class="count">${ring}<b>2</b>วินาที</div></div>`,
 B:`<div class="sigil">${wings}<div class="count">${ring}<b>2</b>วินาที</div></div>${banner}`,
 C:`<div class="panel"><div class="portrait"><img src="../../art/final/npc-lite-v81/portraits/healer.webp"></div>
 <div class="message"><b>จะฟื้นที่จุดเกิดใน <strong>2</strong> วินาที</b><span>ไอเทมและ EXP ยังอยู่ครบค่ะ</span>
 <div class="bar"><i></i></div></div></div>`
}
const particles=Array.from({length:20},(_,i)=>{
  const x=50+Math.sin(i*2.4)*(48+i*3),y=58+Math.cos(i*2.4)*(12+i*2)-(i%3)*21
  return `<i style="left:${x+80}px;top:${y+18}px;transform:scale(${.35+i%4*.28})"></i>`
}).join('')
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
    await route.fulfill({path:file})
  })
  await p.goto('http://preview.local/previews/field-hud/compact.html?size=85')
  await p.waitForSelector('body[data-ready=yes]',{timeout:7000})
  await p.addStyleTag({content:read('previews/field-revive/style.css')})
  await p.evaluate(({grad,particles})=>{
    const canvas=document.querySelector('canvas')
    document.body.replaceChildren()
    document.body.insertAdjacentHTML('afterbegin','<article>'+grad+'<div class="aura">'+particles+'</div><section></section></article>')
    document.querySelector('article').prepend(canvas)
  },{grad,particles})
  for(const [key,html] of Object.entries(layouts)){
    await p.evaluate(async({key,html})=>{
      document.body.className=key
      document.querySelector('section').innerHTML=html
      await document.fonts.ready
      await Promise.all([...document.images].map(img=>img.decode()))
    },{key,html})
    for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[1600,900]]){
      await p.setViewportSize({width,height})
      const bad=await p.evaluate(()=>{
        const invalid=[]
        for(const item of document.querySelectorAll('section,.panel,.status,.message,.count,section b,section span')){
          const b=item.getBoundingClientRect()
          if(b.left<0||b.right>innerWidth||b.top<0||b.bottom>innerHeight*.845||item.scrollWidth>item.clientWidth+1||item.scrollHeight>item.clientHeight+2)invalid.push([item.className||item.textContent,item.scrollHeight-item.clientHeight,item.scrollWidth-item.clientWidth])
        }
        return invalid
      })
      if(bad.length)errors.push({key,width,bad})
      if(width===1600)await p.screenshot({path:path.join(__dirname,key+'.jpg'),quality:96})
    }
  }
  if(errors.length)throw Error(JSON.stringify(errors))
  console.log('PASS: stills A/B/C • desktop sizes 1280/1366/1920/1600 • resources, text bounds and hotbar clearance')
 }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
