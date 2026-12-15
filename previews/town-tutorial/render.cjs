// G10.7 · Still concepts. No game session, network, rewards or inventory changes.
const {chromium}=require('playwright')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const base=pathToFileURL(__dirname+path.sep).href
const art='../../art/final/',v97='../../art/proposals/bag-shop-v97/'
const img=(src,cls='')=>`<img src="${src}" class="${cls}">`
const icon=(name,cls)=>img(art+name+'.png',cls)
const item=id=>icon('items-v93/png/'+id,'item')
const npc=id=>img(art+'npc-lite-v81/portraits/'+id+'.webp','npc')
const hud=id=>`<i class="hud" style="background-position:${id%5*25}% ${Math.floor(id/5)*25}%"></i>`
const coin=icon('coin-v63/coin','coin'),close=icon('quest-ui-v71/close','close')
const money=n=>`<span class="money">${coin}${n}</span>`
const wallet=n=>`<div class="wallet">${money(n)}</div>`
const frame=(cls,title,content,foot)=>`<main class="${cls}"><header>${title}</header><section>${content}</section><footer>${foot}</footer></main>`
const tools=(t='ค้นหาในกระเป๋า',sort='ทุกหมวด')=>`<div class="tools"><div class="search"><i></i>${t}</div><div class="menu">${sort}<em></em></div></div>`
const capacity=(n,limit)=>`<div class="capacity"><div><i style="width:${100*n/limit}%"></i></div><b>${n}</b> / ${limit} ช่อง</div>`
function grid(size,items,pick='',index=0){
 return '<div class="grid">'+Array.from({length:size},(_,i)=>{
   if(!items[i])return '<div class="slot empty"></div>'
   const [id,n]=items[i]
   return `<div class="slot ${i===index?pick:''}">${item(id)}${n?`<strong>${n}</strong>`:''}</div>`
 }).join('')+'</div>'
}
const jelly=['jelly',1],hp=['hp-s',1],sword=['traveler-sword']
const gold=(label,target=true)=>`<b class="gold ${target?'target':''}">${label}</b>`
const steps=[
 ['01-sell','ขายของ','ขายเยลลี่สไลม์ 6 ชิ้น','ตรวจยอดก่อนขายนะคะ 12 เหรียญซื้อยาขวดเล็กได้พอดีค่ะ'],
 ['02-buy','ซื้อยา','ซื้อยาฟื้นพลังขวดเล็ก 1 ขวด','ดูยอดเงินหลังซื้อก่อนกดยืนยัน เก็บยาไว้ใช้ตอนออกล่าค่ะ'],
 ['03-equip','สวมอุปกรณ์','สวมดาบนักเดินทาง','เลือกดาบที่มีในกระเป๋า กดสวมใส่เพื่อย้ายไปช่องมือขวาค่ะ']
]
function trade(buy){
 const balance=buy?12:0, name=buy?'ยาฟื้นพลังขวดเล็ก':'เยลลี่สไลม์',id=buy?'hp-s':'jelly'
 const qty=buy?1:6, price=buy?12:2, change=qty*price*(buy?-1:1)
 const left=frame('satchel',hud(0)+'กระเป๋าของฉัน',
   tools()+`<div class="row">${capacity(2,200)}<b class="pale">ล็อกไอเทม</b></div>`+
   grid(20,[['jelly',buy?1:'6/7'],sword],buy?'':'chosen')+
   `<div class="vendor">${npc(buy?'potion-seller':'merchant')}<div><b>${buy?'แม่ค้าน้ำยา':'ร้านรับซื้อ'}</b><small>${buy?'ยาขวดเล็กฟื้น HP ได้ 40 หน่วย':'ขายของดรอปเพื่อรับเหรียญ'}</small></div></div>`,
   buy?'ยาที่ซื้อจะอยู่ในกระเป๋า':'ของที่ล็อกไว้จะขายไม่ได้')
 const stock=buy?[
   ['hp-s',name,12],['hp-m','ยาฟื้นพลังขวดกลาง',30],['hp-l','ยาฟื้นพลังขวดใหญ่',75],
   ['mp-m','ยาฟื้นมานาขวดกลาง',30],['mp-l','ยาฟื้นมานาขวดใหญ่',75]
 ]:[[id,name,2],[sword[0],'ดาบนักเดินทาง',30]]
 const cards=stock.map(([itemId,title,cost],i)=>`<div class="product ${i?'':'chosen'}">${item(itemId)}<b>${title}</b>${money(cost)}${i?'':icon('shop-v86/badge-checked','check')}</div>`).join('')
 const summary=`<div class="total"><div class="row">ยอด${buy?'ซื้อ':'ขาย'}${money((buy?'−':'+')+Math.abs(change))}</div><div class="row">เงินที่มี${money(balance)}</div><div class="row">เงินหลัง${buy?'ซื้อ':'ขาย'}${money(balance+change)}</div></div>`
 const right=frame('trade',icon('quest-ui-v71/guild-crest','crest')+(buy?'ร้านน้ำยา':'ร้านรับซื้อ')+wallet(balance)+close,
   `<div class="catalog"><nav>${['ซื้อ','ขาย','ซื้อคืน'].map((t,i)=>`<b class="${i===Number(!buy)?'active':''}">${t}</b>`).join('')}</nav>
   ${tools('ค้นหาสินค้า','ลำดับร้าน')}<div class="products">${cards}</div>
   <div class="detailrow">${item(id)}<div>${name}<small>${buy?'ฟื้น HP 40 หน่วย  ·  คูลดาวน์ 3 วิ':'ของดรอป  ·  ชิ้นละ 2 เหรียญ'}</small></div></div></div>
   <div class="cart"><div class="row"><b>${hud(7)}ตะกร้า</b><small>1 รายการ  ·  ${qty} ชิ้น</small></div>
   <div class="order"><div class="row">${item(id)}<b>${name}</b>${money(price)}</div>
   <div class="stepper"><b>−</b><output>${qty}</output><b>+</b><b>สูงสุด</b></div></div>
   ${summary}<div class="btns">${gold(buy?'ยืนยันซื้อ':'ยืนยันขาย')}<b class="pale">ล้าง</b></div></div>`,
   buy?'ตรวจจำนวนและราคาก่อนยืนยันซื้อ':'หลังขายจะเหลือเยลลี่สไลม์ 1 ชิ้นในกระเป๋า')
 return left+right
}
function equip(){
 const sockets=[['head','หมวก'],['right-hand','มือขวา'],['left-hand','มือซ้าย'],['accessory-1','ประดับ 1'],['body','เสื้อ'],['legs','กางเกง'],['accessory-2','ประดับ 2']]
 const slots=sockets.map(([id,name])=>`<div class="socket ${id}">${img(v97+'empty-'+id+'.png')}${name}</div>`)
 const left=frame('paper',icon('quest-ui-v71/guild-crest','crest')+'ตัวละคร',
  `<div class="stage"><div>${slots.slice(0,4).join('')}</div><div class="avatar">Aster<small>ฮันเตอร์ฝึกหัด · Lv. 1</small>${icon('warrior-v8/idle','hero')}</div><div>${slots.slice(4).join('')}</div></div>
  <div class="hp"><b>HP</b><div>82 / 100</div></div>`,
  'คลิกช่องอุปกรณ์ที่สวมอยู่เพื่อถอด')
 const tabs=[['all','ทั้งหมด'],['weapon','อาวุธ'],['gear','อุปกรณ์'],['use','ยา / ของใช้'],['refine','วัสดุตีบวก'],['drop','ของดรอป'],['quest','ของเควส']]
 const right=frame('pack',hud(0)+'กระเป๋า'+wallet(0)+close,
  `${tools('ค้นหาในกระเป๋า','ลำดับเดิม')}<div class="shelf"><div class="categories">${tabs.map(([id,t],i)=>`<b class="${i?'':'active'}">${img(v97+'bag-'+id+'.png')}${t}</b>`).join('')}</div>
  ${grid(24,[jelly,sword,hp],'chosen',1)}</div>
  <div class="detailrow">${item(sword[0])}<div>ดาบนักเดินทาง<small>อาวุธ  ·  มือขวา  ·  ต้องการ Lv. 1</small></div>${gold('สวมใส่')}</div>`,
  capacity(3,200)+'<div>เลือกอุปกรณ์เพื่อดูรายละเอียด</div>')
 return left+right
}
function vault(){
 return [false,true].map(bag=>frame('vault',hud(bag?0:14)+(bag?'กระเป๋า':'คลังเก็บของ')+capacity(bag?2:0,bag?200:40)+(bag?close:''),
   tools(bag?'ค้นหาในกระเป๋า':'ค้นหาในคลัง')+grid(40,bag?[jelly,hp]:[])+
   `<div class="actions"><div>${bag?'← ฝากเข้าคลัง':'ถอนเข้ากระเป๋า →'}</div>${gold(bag?'ฝากทั้งหมด':'ถอนทั้งหมด',false)}</div>`,
   bag?'กระเป๋าของฉัน':'คลังส่วนตัว')).join('')
}
function layout(i){
 if(i===steps.length)return `<article><div class="panels">${vault()}</div></article>`
 const track=steps.map(([,title],j)=>`<div class="${i===j?'current':i>j?'done':''}"><b>${i>j?'✓':j+1}</b>${title}</div>`).join('')
 const guide=`<div class="guide">${npc('guild-clerk')}<div><b>${steps[i][2]}</b><small>${steps[i][3]}</small></div></div>`
 return `<article><div class="track">${track}</div><div class="panels">${i<2?trade(!!i):equip()}</div>${guide}</article>`
}
async function render(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const [i,[id]] of [...steps,['04-deposit']].entries()){
   const p=await browser.newPage(),failures=[]
   p.on('requestfailed',r=>failures.push(r.url()))
   p.on('pageerror',e=>failures.push(e.message))
   await p.goto(base+'style.css')
   await p.setContent(`<!doctype html><meta charset="utf-8"><base href="${base}"><link rel="stylesheet" href="../storage-ui/style.css"><link rel="stylesheet" href="style.css"><body class="A">${layout(i)}</body>`)
   await p.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(im=>im.decode()))})
   for(const [width,height] of [[1280,720],[1366,768],[1920,1080],[2560,1080],[1600,900]]){
    await p.setViewportSize({width,height})
    const bad=await p.evaluate(isVault=>{
     const errors=[],rect=el=>el.getBoundingClientRect()
     const blocks=[...document.querySelectorAll('.track,main,.guide')].map(rect)
     for(const [i,r] of blocks.entries()){
      if(r.left<1||r.top<1||r.right>innerWidth-1||r.bottom>innerHeight-1)errors.push('edge')
      for(const b of blocks.slice(i+1))if(r.left<b.right&&r.right>b.left&&r.top<b.bottom&&r.bottom>b.top)errors.push('overlap')
     }
     for(const el of document.querySelectorAll('section,.vendor,.product,.order,.row,.guide,.detailrow,header,.categories,.stepper,.btns,.cart,.catalog,.socket,.track,.grid,.stage,.panels')){
      if(el.scrollWidth>el.clientWidth+3||el.scrollHeight>el.clientHeight+4)errors.push([el.className||el.tagName,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
     }
     if(isVault){
      if(document.querySelector('.guide,.target,.track,.hint')||document.querySelectorAll('main.vault').length!==2)errors.push('vault')
     }else if(document.querySelectorAll('.track>div').length!==3||document.querySelectorAll('.target').length!==1||document.body.textContent.includes('ฝาก'))errors.push('tutorial')
     return errors
    },id==='04-deposit')
    if(bad.length)failures.push([width,bad])
    if(width===1600)await p.screenshot({path:path.join(__dirname,id+'.jpg'),quality:96})
   }
   console.log(id,failures.length?JSON.stringify(failures.slice(0,2)):'PASS 5 sizes')
   if(failures.length)process.exitCode=1
   await p.close()
  }
 }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
