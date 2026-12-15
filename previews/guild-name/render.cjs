// Still-image renderer for G1.8. No name is reserved or sent to a game session.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const base=pathToFileURL(__dirname+path.sep).href
const art='../../art/final/'
const icon=(file,cls)=>`<img class="${cls}" src="${art+file}">`
const avatar=icon('warrior-v8/idle.png','hero')
const clerk=icon('npc-lite-v81/portraits/guild-clerk.webp','clerk')
const crest=icon('quest-ui-v71/guild-crest.png','crest')
const book=icon('quest-ui-v71/ledger.png','book')
const corner=icon('quest-ui-v71/corner.png','corner')
const dice=`<svg viewBox="0 0 42 42" class="dice">
  <g transform="rotate(-16 21 21)" stroke="#673b1b" stroke-linejoin="round" stroke-width="2.5">
    <path fill="#d18a39" d="M6 10l23-6 8 7v20l-24 6-7-8Z"/>
    <path fill="#ffde8b" d="m6 10 23-6 8 7-24 6Z"/>
    <path fill="#fffae4" d="m13 17 24-6v20l-24 6Z"/>
    <path d="m6 10 7 7v20" fill="none"/>
  </g>
  <g fill="#633719"><circle cx="18" cy="20" r="2.4"/><circle cx="26" cy="15" r="2.4"/><circle cx="24" cy="31" r="2.4"/><circle cx="32" cy="26" r="2.4"/><ellipse cx="18" cy="10" rx="3" ry="1.7"/><ellipse cx="10" cy="26" rx="1.7" ry="3"/></g>
</svg>`
const name='Aster'
const tag=`<span class="tag">${name}</span>`
const form=`<div class="form"><label>ชื่อตัวละคร</label>
  <div class="row"><div class="entry"><span>${name}</span><small>${[...name].length} / 16</small></div>
  <div class="roll">${dice}สุ่มชื่อ</div></div>
  <div class="submit">เริ่มผจญภัย <i></i></div></div>`
const screens={
  A:`<main class="panel"><header>${crest}ลงทะเบียนนักผจญภัย</header>
    <div class="stage">${tag}${avatar}</div>
    <div class="text"><h1>ตั้งชื่อตัวละคร</h1><p>เพื่อนร่วมทางจะเห็นชื่อนี้เหนือหัวคุณ</p>${form}</div>
    <footer>หมู่บ้านนักผจญภัย</footer></main>`,
  B:`<div class="actor">${tag}${avatar}</div>
    <main class="panel"><div class="portrait">${clerk}<b>เจ้าหน้าที่กิลด์</b></div>
    <div class="text"><h1>ยินดีต้อนรับสู่กิลด์ค่ะ</h1><p>ให้ฉันเขียนชื่ออะไรลงในสมุดทะเบียนดีคะ?</p>${form}</div></main>`,
  C:`<main class="panel">${corner.repeat(4)}<div class="ticket">
    <header>${book}<h1>บัตรนักผจญภัย</h1><small>กิลด์นักผจญภัย</small></header>
    <div class="identity"><div class="medal">${avatar}</div><div><h2>${name}</h2>
    <p>ฮันเตอร์ฝึกหัด</p><small>หมู่บ้านนักผจญภัย</small></div>${crest}</div>
    <div class="perforation"></div>${form}</div></main>`
}
async function render(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  const errors=[]
  page.on('requestfailed',r=>errors.push(r.url()))
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(base+'style.css')
  for(const [id,html] of Object.entries(screens)){
    await page.setContent(`<!doctype html><html lang="th"><head><base href="${base}"><link rel="stylesheet" href="style.css"></head>
    <body class="${id}"><article>${html}</article></body></html>`)
    await page.evaluate(async()=>{
      await document.fonts.ready
      await Promise.all([...document.images].map(i=>i.decode()))
    })
    for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[1600,900]]){
      await page.setViewportSize({width,height})
      const bad=await page.evaluate(()=>{
        const issues=[]
        for(const font of document.fonts)if(font.status!=='loaded')issues.push(font.family)
        for(const el of document.querySelectorAll('main, .form, .row, .tag, .entry, .roll, .submit, .text, h1, h2, p, .identity, .clerk, label')){
          const b=el.getBoundingClientRect()
          if(b.x<8||b.y<8||b.right>innerWidth-8||b.bottom>innerHeight-8)issues.push('outside '+el.className)
          if(!el.matches('main,.clerk')&&(el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2))issues.push('overflow '+(el.className||el.tagName))
        }
        const actor=document.querySelector('.actor')
        if(actor&&actor.getBoundingClientRect().bottom>=document.querySelector('main').getBoundingClientRect().top)issues.push('player covered')
        return issues
      })
      if(bad.length)errors.push({id,width,bad})
      if(width===1600)await page.screenshot({path:path.join(__dirname,id+'.jpg'),quality:96})
    }
  }
  if(errors.length)throw Error(JSON.stringify(errors))
  console.log('PASS: 3 name entry layouts, 4 desktop sizes. Fonts, asset loads, text bounds and actor clearance.')
 }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
