// Static design boards for G8.14. All data below are sample stacks, never live inventory.
const {chromium} = require('playwright')
const path = require('node:path')
const {pathToFileURL} = require('node:url')
const base = pathToFileURL(__dirname + path.sep).href
const art = '../../art/final/'
const img = (url, cls='') => `<img class="${cls}" src="${url}.png">`
const shop = (name, cls) => img(art+'shop-v86/'+name, cls)
const item = (name, cls) => img(art+'items-v93/png/'+name, cls)
const hud = id => `<i class="hud" style="background-position:${(id%5)*25}% ${Math.floor(id/5)*25}%"></i>`
const close = img(art+'quest-ui-v71/close','close')
const lock = shop('badge-locked','badge')
const check = shop('badge-checked','badge')
const search = text => `<div class="search"><i></i>${text}</div>`
const menu = text => `<div class="menu">${text}<em></em></div>`
const arrow = (left=false) => `<svg class="${left?'left':''}" width="24" height="18" viewBox="0 0 24 18"><path d="M2 9h19m-7-7 7 7-7 7" stroke="currentColor" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`
const capacity = (used,max) => `<div class="capacity"><div><i style="width:${used*100/max}%"></i></div><b>${used}</b> / ${max} ช่อง</div>`
const gear = set => ['sword','shield','outfit','pants'].map(part=>set+'-'+part)
const vault = ['jelly:64','hp-s:18','hp-m:30','hp-l:8','mp-m:16','mp-l:5','cap','tracker-shield',
  ...gear('azure-wolf'),...gear('moon-alpha'),...gear('traveler'), 'tracker-sword','tracker-outfit','tracker-pants','cap',
  'moon-alpha-shield','azure-wolf-sword','cap','traveler-sword']
const bag = ['jelly:12','hp-s:24','hp-m:9','mp-m:17','hp-l:3','mp-l:4','cap','azure-wolf-sword!',
  ...gear('tracker'),...gear('traveler'),'azure-wolf-shield','azure-wolf-outfit','azure-wolf-pants','moon-alpha-sword!']
const slot = (code,selected=false,marked=false) => {
  if(!code) return '<div class="slot empty"></div>'
  const [id,qty]=code.replace('!','').split(':')
  return `<div class="slot ${selected?'chosen':''}">${item(id)}${qty?`<strong>${qty}</strong>`:''}${code.endsWith('!')?lock:marked?check:''}</div>`
}
const grid = (items,pick=-1) => `<div class="grid">${Array.from({length:40},(_,i)=>slot(items[i],i===pick)).join('')}</div>`
const frame = (head,body,foot) => `<main><header>${head}</header><section>${body}</section><footer>${foot}</footer></main>`
const info = text => `<div class="info"><i>i</i>${text}</div>`
function twin(isBag){
  const items = isBag ? bag : vault
  const title = isBag?'กระเป๋า':'คลังเก็บของ'
  const heading = hud(isBag?0:14)+title+capacity(items.length,isBag?200:40)+(isBag?close:'')
  return frame(heading,`
    <div class="tools">${search('ค้นหาใน'+(isBag?'กระเป๋า':'คลัง'))}${menu('ทุกหมวด')}</div>
    ${grid(items)}
    <div class="actions">
      <div>${isBag?arrow(true):''}${isBag?'ฝากเข้าคลัง':'ถอนเข้ากระเป๋า'}${isBag?'':arrow()}</div>
      <b class="gold">${isBag?'ฝากทั้งหมด':'ถอนทั้งหมด'}</b>
    </div>`,isBag?`<div class="hint">${lock} ของที่ล็อกไว้จะอยู่ในกระเป๋า</div>`:
    `<div class="hint">คลิกเพื่อย้ายทั้งกอง <kbd>Shift</kbd> + คลิก ย้าย 1 ชิ้น</div>`)
}
const categories = [['all','ทั้งหมด'],['weapon','อาวุธ'],['gear','อุปกรณ์'],['use','ยา / ของใช้'],['refine','วัสดุตีบวก'],['drop','ของดรอป'],['quest','ของเควส']]
const tabs = categories.map(([icon,label],i)=>`<b class="${i?'':'active'}">${img('../../art/proposals/bag-shop-v97/bag-'+icon)}${label}</b>`).join('')
const mode = withdraw => `<nav><b class="${withdraw?'':'active'}">${hud(0)}ฝากของ</b><b class="${withdraw?'active':''}">${hud(14)}ถอนของ</b></nav>`
const title = `${hud(14)}คลังเก็บของ${close}`
const detail = `<aside class="detail">
  <div class="scene">${item('jelly')}</div>
  <h2>เยลลี่สไลม์</h2><small>ของดรอปจากมอนสเตอร์</small>
  <div class="sep"></div>
  <div class="row">จำนวนที่ถอน <b>จาก 64 ชิ้น</b></div>
  <div class="stepper"><b>−</b><output>10</output><b>+</b><b>สูงสุด</b></div>
  <div class="after"><div class="row">ในคลัง <span>64 ${arrow()} <b>54</b></span></div>
  <div class="row">ในกระเป๋า <span>12 ${arrow()} <b>22</b></span></div></div>
  <b class="gold">ถอน 10 ชิ้น</b></aside>`
const B = frame(title,`<div class="source">
  <div class="row">${mode(true)}${capacity(vault.length,40)}</div>
  <div class="tools">${search('ค้นหาชื่อไอเทมในคลัง')}${menu('ลำดับเดิม')}</div>
  <div class="shelf"><div class="categories">${tabs}</div>${grid(vault,0)}</div>
  </div>${detail}`,`${info('เลือกไอเทมเพื่อระบุจำนวนที่ต้องการถอน')}<b class="pale">ถอนทั้งหมด</b>`)
const entries = ['เยลลี่สไลม์','ยาฟื้นพลังขวดเล็ก','ยาฟื้นพลังขวดกลาง','ยาฟื้นมานาขวดกลาง','ยาฟื้นพลังขวดใหญ่','ยาฟื้นมานาขวดใหญ่','หมวกหนัง','ดาบหมาป่าคราม','ดาบพรานป่า','โล่พรานป่า','เสื้อพรานป่า','กางเกงพรานป่า']
const picked = [0,6,9]
const labelQty = code=>'×'+(code.split(':')[1]||1)
function listRow(name,i){
  const active=picked.includes(i), code=bag[i]
  return `<div class="line ${active?'selected':''}">${slot(code)}<div>${name}<small>${labelQty(code)}</small></div>
  ${code.endsWith('!')?'<small>'+lock+'ล็อก</small>':active?check:'<i></i>'}</div>`
}
const receipt = `<aside class="receipt">
  <div class="scene">${hud(0)}${arrow()}${hud(14)}</div>
  <h2>รายการฝาก <b>${picked.length}</b></h2>
  ${picked.map(i=>`<div class="line">${item(bag[i].split(':')[0])}${entries[i]}<b>${labelQty(bag[i])}</b></div>`).join('')}
  <div class="after"><div class="row">ช่องคลังหลังฝาก <b>30 / 40</b></div>
  <div class="row">ช่องกระเป๋าหลังฝาก <b>17 / 200</b></div></div>
  <b class="gold">ยืนยันฝาก 3 รายการ</b>
  </aside>`
const C = frame(title,`<div class="source"><div class="row">${mode(false)}${capacity(bag.length,200)}</div>
   <div class="tools">${search('ค้นหาในกระเป๋า')}${menu('ทุกหมวด')}</div>
   <div class="listing">${entries.map(listRow).join('')}</div>
   <div class="page"><b>เลือกทั้งหมด</b><span>‹　 1 / 2　 ›</span><b>ล้างที่เลือก</b></div></div>${receipt}`,
   `${info('เลือกได้หลายกองพร้อมกัน ระบบจะข้ามของที่ล็อกไว้')}<span>คลัง ${capacity(vault.length,40)}</span>`)
const layouts = {A:twin(false)+twin(true),B,C}
async function render(){
  const browser=await chromium.launch({channel:'chrome'})
  try {
    const page=await browser.newPage()
    await page.goto(base+'style.css')
    const errors=[]
    page.on('requestfailed',r=>errors.push(r.url()))
    for (const [id,html] of Object.entries(layouts)){
      await page.setContent(`<!doctype html><html lang="th"><base href="${base}"><link rel="stylesheet" href="style.css">
        <body class="${id}"><article>${html}</article></body></html>`)
      for (const [width,height] of [[1280,720],[1366,768],[1920,1080],[1600,900]]){
        await page.setViewportSize({width,height})
        const report=await page.evaluate(async()=>{
          await document.fonts.ready
          const err=[]
          for(const font of document.fonts)if(font.status!=='loaded')err.push(font.family)
          for(const img of document.images)if(!img.naturalWidth)err.push(img.src)
          for(const el of document.querySelectorAll('main, section, header, footer, .source, aside, .line, .row, .tools, .gold, .grid, .listing, .capacity, .actions, .stepper, .categories b')){
            const box=el.getBoundingClientRect()
            // Frame content deliberately sits inside the nine-slice border.
            // Check against the outer frame, including its painted border.
            const frame=el.closest('main').getBoundingClientRect()
            if(box.left<frame.left-1 || box.right>frame.right+1 || box.top<frame.top-1 || box.bottom>frame.bottom+1) err.push('outside frame: '+el.tagName)
            const overflow=el.tagName!=='MAIN' && (el.scrollWidth>el.clientWidth+2||el.scrollHeight>el.clientHeight+2)
            if(box.x<6||box.y<6||box.right>innerWidth-6||box.bottom>innerHeight-6||overflow)
              err.push([el.className||el.tagName,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
          }
          return err
        })
        if(report.length) errors.push({id,width,report})
        if(width===1600)await page.screenshot({path:path.join(__dirname,id+'.jpg'),quality:96})
      }
    }
    if(errors.length)throw Error(JSON.stringify(errors))
    console.log('PASS A/B/C at 1280×720, 1366×768, 1600×900 and 1920×1080. Checked frame bounds, overflow, images and fonts.')
  }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
