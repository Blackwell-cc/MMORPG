// Default: approved C on the left. --options renders the original vote. --chat renders G11.13.
const chat=process.argv.includes('--chat'),old=!chat&&process.argv.includes('--options')
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {chromium}=require('playwright')
const root=path.resolve(__dirname,'../..')
const portraits=['proposals/mage-class1/A','final/village-v69/hunter','final/village-v69/healer','final/village-v69/gate-guard']
const members=[
 ['Mali',14,93,64,'7 ม.','หัวหน้า','lead','↖'],
 ['Rin',13,68,89,'8 ม.','ติดพิษ','poison','↘'],
 ['Luna',12,21,38,'18 ม.','HP ต่ำ','low','↙'],
 ['Theo',15,0,0,'24 ม.','รอชุบ 18 วิ','fallen','↗']
]
async function run(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1920,height:1080}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.route('**/*',route=>{
   const u=new URL(route.request().url()),file=path.resolve(root,'.'+decodeURIComponent(u.pathname))
   if(u.origin!=='http://review.local'||!file.startsWith(root+path.sep)||!fs.existsSync(file))return route.fulfill({status:404})
   if(!file.endsWith('.mjs'))return route.fulfill({path:file})
   let body=fs.readFileSync(file,'utf8')
   if(file.endsWith('screen.mjs')){
    // Select meadow B and leave space around the two visible party members.
    body=body.replace("art+'final/skill-vfx/ground.jpg'","'../youngleaf-field/ground-B.png'")
     .replace(/const mobs=.*?;/,'const mobs=[[453,612,0],[609,519,1],[771,745,0],[1094,565,0],[1304,393,1],[1422,606,0],[1024,801,1],[562,774,1],[1474,468,0],[848,306,0],[1414,777,0]];')
   }
   if(file.endsWith('compact.mjs'))body=body.replace("358,223,17","361,223,15")
   if(file.endsWith('hud32.mjs')){
    body=body.replace("'โลก','Mali   มีใครไปล่าสไลม์ด้วยกันไหม'","'ปาร์ตี้','Mali   ฉันจะไปช่วย Theo เอง'")
     .replace("shell(548,953","shell(548,893,242,56,grad(893,56,'#28544e','#13292e'),14);icon(17,574,921,36);txt('Shift',625,921,16,cream);icon(1,691,921,36);txt('คลิกซ้าย',750,921,16,cream);shell(548,953")
     .replace(/const slots=.+?;/,"const slots=[[20,'1','#9c4129'],[21,'2','#187793',3,.53],[22,'3','#3d5683'],[1,'4','#755942',8,.73],[null,'5','#273638'],[null,'6','#273638'],[15,'7','#653940'],[16,'8','#294976']];")
   }
   if(chat&&file.endsWith('hud32.mjs')){
    // Replace just the existing text feed for the three review stills.
    const a=body.indexOf('anchor(24,1056);'),b=body.indexOf('anchor(1896,1056);',a)
    assert(a>0&&b>a)
    body=body.slice(0,a)+body.slice(b)
   }
   return route.fulfill({contentType:'text/javascript',body})
  })
  await page.goto('http://review.local/previews/field-hud/compact.html?map=forest&size=85')
  await page.waitForSelector('body[data-ready=yes]',{timeout:9000})
  await page.addStyleTag({path:path.join(__dirname,'stills.css')})
  await page.evaluate(async({portraits,members})=>{
   const field=document.querySelector('canvas')
   document.body.replaceChildren(field)
   const imgs=portraits.map(src=>'../../art/'+src+'.png')
   const art={
    lead:'<path fill="#ffc44b" d="M5 22 2 7l8 6 6-10 6 10 8-6-3 15Z"/><path fill="#ffdb6c" d="M5 22h22v5H5z"/><path fill="#ec5834" d="m16 11 4 5-4 5-4-5z"/>',
    poison:'<path fill="#edccff" d="M9 22Q3 20 3 13C3-1 29-1 29 13q0 7-6 9v6H9z"/><path fill="#602471" d="M8 13q1 9 7 4Zm16 0q-1 9-7 4Z"/><path d="M14 25v3m4-3v3"/>',
    low:'<path fill="#ff785c" d="M16 29 4 16C-3 6 10-1 16 8c6-9 19-2 12 8Z"/><path stroke="#fffcdc" stroke-width="2.7" d="M4 16h8l3-6 3 11 2-5h8"/>',
    fallen:'<path fill="#fff9d8" d="M11 2h10v9h9v10h-9v9H11v-9H2V11h9z"/>'
   }
   const mark=key=>'<svg viewBox="0 0 32 32" stroke="#442725" stroke-width="1.8" stroke-linejoin="round">'+art[key]+'</svg>'
   function insert(tag,cls,html){
    const el=document.createElement(tag);el.className=cls;el.innerHTML=html;document.body.append(el);return el
   }
   const meter=(kind,v)=>'<div class="gauge '+kind+'"><div style="width:'+v+'%"></div></div>'
   for(const [i,x,y] of [[0,706,451],[1,1236,743]]){
    const [name,lv,hp,mp,,,key]=members[i]
    const unit=insert('div','ally '+key,'<div class="id">'+mark(key)+'Lv. '+lv+'　'+name+'</div>'+meter('hp',hp)+meter('mp',mp)+'<div class="feet"></div><img src="'+imgs[i]+'">')
    Object.assign(unit.style,{left:x+'px',top:y+'px'})
   }
   const party=insert('aside','','')
   const portrait=(i,key)=>'<div class="pic"><div><img src="'+imgs[i]+'"></div><span>'+mark(key)+'</span></div>'
   const bar=(v,type,max)=>'<div class="meter">'+meter(type,v)+'<b>'+(max?Math.round(max*v/100)+'/'+max:v+'%')+'</b></div>'
   const title='<div class="title"><i></i>ปาร์ตี้ <b>5 / 5</b><span>−</span></div>'
   window.layout=async function(k){
    party.className=k
    party.innerHTML=title+members.map(([name,lv,hp,mp,dist,label,key,dir],i)=>{
     const status='<div class="state">'+mark(key)+label+'</div>'
     const range='<span class="range"><strong>'+dir+'</strong>'+dist+'</span>'
     const nameplate='<div class="name">'+name+'<small>Lv. '+lv+'</small></div>'
     const bars=key==='fallen'?'<div class="revive"><div></div></div>':bar(hp,'hp',k==='C'?[215,260,185][i]:0)+bar(mp,'mp',k==='C'?[256,140,248][i]:0)
     const head='<div class="line">'+nameplate+(k==='A'?range:'')+'</div>'
     const bottom='<div class="foot">'+status+(k!=='A'?range:'')+'</div>'
     return '<section class="'+key+'">'+portrait(i,key)+'<div class="info">'+head+bars+bottom+'</div></section>'
    }).join('')
    await Promise.all([...document.images].map(im=>im.decode()))
    await document.fonts.ready
   }
  },{portraits,members})
  if(chat){
   await page.addStyleTag({path:path.join(__dirname,'chat.css')})
   await page.addScriptTag({path:path.join(__dirname,'chat.js')})
  }
  const variants=chat?['A','B','C']:old?['A','B','C']:['C-left']
  for(const k of variants){
   const box=await page.evaluate(async({k,old,chat})=>{
    await window.layout(old?k:'C')
    if(!old)document.querySelector('aside').classList.add('left')
    if(chat)await window.placeChat(k)
    const p=document.querySelector('aside').getBoundingClientRect()
    const over=[...document.querySelectorAll('aside,.info,.line,.foot,.title,.meter,.state,.range,.name,section')].filter(el=>el.offsetWidth&&(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)).map(el=>[el.className,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
    if(!document.fonts.check("600 20px Prompt"))throw Error("font")
    for(const e of document.querySelectorAll('.ally .gauge>div')){
     if(e.offsetHeight<3||e.offsetWidth<50)throw Error('field ally gauge')
    }
    return {x:p.x,y:p.y,right:p.right,bottom:p.bottom,over,count:document.querySelectorAll('section').length}
   },{k,old,chat})
   console.log(k,box)
   assert.equal(box.count,4)
   if(!old)assert(box.x===25&&box.y===231&&box.bottom<740&&box.right<=324)
   else assert(k==='A'?box.y>=222&&box.bottom<866&&box.right<=386:k==='B'?box.x>=353&&box.right<1224&&box.bottom<200:box.x>1540&&box.y>364&&box.bottom<880)
   if(box.over.length)errors.push([k,box.over])
   await page.screenshot({path:path.join(__dirname,(chat?'chat-':'')+k+'.jpg'),quality:96})
  }
  if(chat){
   await page.evaluate(()=>window.compareChat())
   await page.locator('#compare').screenshot({path:path.join(__dirname,'comparison.jpg'),quality:96})
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
