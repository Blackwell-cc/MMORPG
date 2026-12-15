// Build assets for G4.10 from the approved V44 atlas and original scalable UI components.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const root=path.resolve(__dirname,'../..'),out=path.join(root,'art/proposals/growth-v109')
const source='previews/skills/design/outputs/warrior-skill-art-v44.png'
const bytes=fs.readFileSync(path.join(root,source))
const sha=b=>crypto.createHash('sha256').update(b).digest('hex')
const check=process.argv.includes('--check')
const art={}
function graphic(id,w,h,svg,extra={}){
 art[id]={size:[w,h],svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}">${svg}</svg>`,...extra}
}
function shade(colors){
 return '<defs><linearGradient id="g" x2="0" y2="1">'+colors.map((c,i)=>`<stop offset="${i/(colors.length-1)}" stop-color="#${c}"/>`).join('')+'</linearGradient></defs>'
}
function plate(id,w,h,r,outline,colors,rim,ends){
 const rect=(p,fill,line,weight)=>`<rect x="${p}" y="${p}" width="${w-2*p}" height="${h-2*p}" rx="${r-p}" fill="${fill}" stroke="${line}" stroke-width="${weight}"/>`
 const edge=ends?{stretchCenter:[ends,w-ends]}:{}
 graphic(id,w,h,shade(colors)+rect(1,'url(#g)',outline,2)+rect(3,'none',rim,1.2),edge)
}
for(const [id,c,b] of [
 ['skill-node',['fff2ad','d9983e','ffe093','b47627'],'#623716'],
 ['skill-node-ready',['fff6be','ffcb3e','ff9d13','ffc74c'],'#92540b'],
 ['skill-node-locked',['e2ddcd','a29e92','c4bfae','928b7d'],'#595953']
]){
 graphic(id,52,52,shade(c)+`<path fill="url(#g)" fill-rule="evenodd" stroke="${b}" stroke-width="1.3"
 d="M11 .7H41Q51.3 .7 51.3 11V41Q51.3 51.3 41 51.3H11Q.7 51.3 .7 41V11Q.7 .7 11 .7Z
 M11 4H41Q48 4 48 11V41Q48 48 41 48H11Q4 48 4 41V11Q4 4 11 4Z"/>`)
}
plate('skill-points',170,40,11,'#102d29',['245046','102f2c'],'#c8974a',40)
plate('stat-btn',34,34,8,'#895e29',['fffee9','f4ce84'],'#fff7cb')
plate('stat-btn-off',34,34,8,'#ad9e89',['f6eee0','ded0bb'],'#fffbe9')
plate('btn-secondary',115,40,9,'#7a522a',['fff9e7','efd298'],'#fff8e2',18)
plate('btn-primary',175,40,9,'#19372b',['348269','144236'],'#e9c17b',18)
const gem='M12 1L15 8.5 23 12 15 15 12 23 9 15 1 12 9 8.5Z'
const bolt='M13.5 1L3 14H10L8 23 21 9H14Z'
function glyph(id,n,a,b,d,details=''){
 graphic(id,n,n,shade([a,b])+ `<g transform="scale(${n/24})" stroke="#4b2b1a" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="url(#g)">
 <path d="${d}"/>${details}</g>`)
}
const glint='<path fill="#fff8ce" stroke="none" d="M12 5L13 11 17 12 12 13 11 18 10 12 7 12 11 10Z"/>'
glyph('icon-skill-point',20,'fff7be','ff9608',gem,glint)
glyph('icon-mp',18,'96fcff','0876e2','M12 1Q3.7 10 3.7 15A8.3 8 0 0 0 20.3 15Q20.3 10 12 1Z','<path fill="none" stroke="white" d="M8 12L7 15"/>')
glyph('icon-cooldown',18,'fffdee','efae45','M12 2A10 10 0 1 1 11.99 2Z','<path fill="none" d="M12 6V12L17 14"/>')
glyph('icon-cast',18,'fffdaa','fc8a12',bolt)
const blade='<path d="M4 2L2 3 4 10 16 20 19 17 9 4Z"/><path d="M13 20L20 13M18 18L22 22" stroke-width="2.7" stroke="#7b4015"/><path d="M13 20L20 13" stroke="#ffb533" stroke-width="1.3"/>'
glyph('stat-atk',22,'fbffff','849eb7','',blade+'<g transform="translate(24) scale(-1 1)">'+blade+'</g>')
glyph('stat-def',22,'fff19f','c4791e','M12 1A11 11 0 1 1 11.99 1Z','<circle cx="12" cy="12" r="7.7" fill="#447dbb"/><circle cx="12" cy="12" r="3.6"/>')
glyph('stat-matk',22,'ffd1ff','8126ab','M1 22L4 23 16 11 12 8Z','<path fill="#ecab38" d="M9 7L14 2 22 2 22 10 16 15 10 14Z"/><path d="M12 8L17 4 20 5 19 10 15 12Z"/>')
glyph('stat-hit',22,'fffcd6','edb178','M10.5 4A9 9 0 1 1 10.4 4Z','<circle cx="10.5" cy="13" r="6.2" fill="#cb3a2e"/><circle cx="10.5" cy="13" r="3" fill="#fff0c3"/><path d="M11 13L20 4M17 7V3L20 1V4H23L21 7Z"/>')
glyph('stat-crit',22,'ffde41','ee4912','M13 1L15 7 22 4 19 11 23 14 16 16 16 23 11 18 4 22 6 15 1 12 7 9 5 3 11 7Z',glint)
glyph('stat-aspd',22,'ecff9c','2ca86a',bolt)
glyph('stat-maxhp',22,'ff9691','ca202a','M12 22C-7 10 3 -3 12 6C21 -3 31 10 12 22Z','<path d="M5 9Q5 6 8 6" stroke="#fff3df"/>')

async function run(){
 const {atlasOrder}=await import('../skills/progression.mjs')
 const {skills}=await import('../skills/rules.mjs')
 const db=fs.readFileSync(path.join(root,'packages/shared/src/data/growth.ts'),'utf8')
 const mapping=Object.fromEntries([...db.matchAll(/id: "(warrior\.[^"]+)", codexId: "([^"]+)"/g)].map(([,key,id])=>[id,key]))
 assert.equal(Object.keys(mapping).length,11)
 assert.equal(new Set(atlasOrder).size,16)
 for(const id in mapping)assert(atlasOrder.includes(id))
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1460,height:900}})
  const assets={}
  const pngs=await page.evaluate(async({art,atlas,ids})=>{
   const load=async url=>{const im=new Image();im.src=url;await im.decode();return im}
   const sheet=await load(atlas)
   const result={}
   const render=(id,w,h,draw)=>{
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
    const ctx=canvas.getContext('2d');ctx.imageSmoothingQuality='high';draw(ctx)
    const alpha=ctx.getImageData(0,0,w,h).data
    if(!alpha.some((c,i)=>i%4===3&&c))throw Error('empty '+id)
    if(id.startsWith('skill-node')&&alpha[4*(w*h/2+w/2)+3])throw Error('opaque frame')
    result[id]=canvas.toDataURL()
   }
   // Round the boundaries of each atlas cell and leave the adjacent cell out of resampling.
   const bound=(i,d)=>Math.round(d*i/4)
   for(const [i,id] of ids.entries()){
    const col=i%4,row=Math.floor(i/4),x=bound(col,sheet.width),y=bound(row,sheet.height)
    const sprite=await createImageBitmap(sheet,x,y,bound(col+1,sheet.width)-x,bound(row+1,sheet.height)-y)
    render('skill-'+id,128,128,c=>c.drawImage(sprite,0,0,128,128));sprite.close()
   }
   for(const [id,{size:[w,h],svg}] of Object.entries(art)){
    const im=await load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg))
    render(id,w*2,h*2,c=>c.drawImage(im,0,0))
   }
   return result
  },{art,atlas:'data:image/png;base64,'+bytes.toString('base64'),ids:atlasOrder})
  if(!check)fs.mkdirSync(out,{recursive:true})
  for(const [id,url] of Object.entries(pngs)){
   const file=id+'.png',target=path.join(out,file)
   const data=Buffer.from(url.split(',')[1],'base64')
   const codexId=id.slice(6),skill=atlasOrder.includes(codexId)
   const dim=art[id]?.size??[64,64]
   const cell=[data.readUInt32BE(16),data.readUInt32BE(20)]
   assert.deepEqual(cell,dim.map(v=>2*v))
   const item={file,cell,screenSize:dim,anchor:[0,0],sha256:sha(data),status:skill?'approved':'proposal'}
   if(skill)Object.assign(item,{label:skills[codexId].name,codexId,gameId:mapping[codexId]??null})
   if(art[id]?.stretchCenter)item.stretchCenter=art[id].stretchCenter
   assets[id]=item
   if(check)assert.equal(sha(fs.readFileSync(target)),item.sha256,id)
   else fs.writeFileSync(target,data)
  }
  assert.equal(Object.keys(assets).length,35)
  assert.equal(new Set(Object.values(assets).map(i=>i.sha256)).size,35)
  const manifest={id:'growth-v109',date:'2026-12-16',base:'4ef24ef',scale:2,source,sourceSha256:sha(bytes),status:'mixed',units:'cell in pixels, screenSize and stretchCenter [start,end) in logical units',assets}
  const dest=path.join(out,'manifest.json')
  if(check)assert.deepEqual(JSON.parse(fs.readFileSync(dest,'utf8')),manifest)
  else fs.writeFileSync(dest,JSON.stringify(manifest,null,2)+'\n')
  const icon=id=>`<img src="${pngs[id]}" style="width:${assets[id].screenSize[0]}px">`
  const fmt=(id,txt)=>`<span>${icon(id)}${txt}</span>`
  const cards=atlasOrder.map(id=>`<div class="skill">${icon('skill-'+id)}<div>${skills[id].name}<small>${mapping[id]||'ภาพสำรอง'}</small></div></div>`).join('')
  const nodes=['เรียนแล้ว','เรียนได้','ยังล็อก'].map((txt,i)=>`<div class="group"><div class="node n${i}">${icon('skill-sweep')}${icon(['skill-node','skill-node-ready','skill-node-locked'][i])}${i===2?'<i></i>':''}</div>${txt}</div>`).join('')
  const stats=['atk','def','matk','hit','crit','aspd','maxhp'].map((id,i)=>fmt('stat-'+id,['โจมตี','ป้องกัน','โจมตีเวท','แม่นยำ','คริติคอล','ความเร็วโจมตี','HP สูงสุด'][i])).join('')
  const btn=(id,txt)=>`<b class="${id}">${icon(id)}<em>${txt}</em></b>`
  const fonts=fs.readFileSync(path.resolve(__dirname,'../field-hud/prompt/Prompt-SemiBold.ttf')).toString('base64')
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
   @font-face{font-family:Prompt;src:url(data:font/ttf;base64,${fonts})}*{box-sizing:border-box}
   body{margin:0;background:radial-gradient(ellipse at top,#25514a,#102b29);padding:44px 70px;color:#fff4d4;font:19px Prompt}
   header,.skill,.row,.group,span,b,em{display:flex;align-items:center;gap:12px}
   header,.row{justify-content:space-between}header{border-bottom:1px solid #c69b53;padding-bottom:13px}
   h1{margin:0;font-size:33px}header span{font-size:16px;color:#f1cf8b}
   .grid{display:grid;grid-template-columns:repeat(4,1fr);gap:13px;margin:26px 0}
   .skill{background:#0d2927;border:1px solid #507364;padding:13px;border-radius:12px;gap:17px}
   .skill img{border-radius:9px;outline:2px solid #c49b59}.skill small{display:block;color:#aaccbe;font:15px monospace;margin-top:4px}
   section{padding:17px 31px;background:linear-gradient(#fff7e3,#f4dbab);border:4px double #916632;border-radius:15px;color:#443119}
   .row{height:85px}.row+.row{border-top:1px solid #c7a871}span{gap:8px}
   .node{position:relative;width:52px;height:52px}.node img:first-child{width:44px!important;border-radius:8px;position:absolute;inset:4px}
   .node img+img{position:absolute;inset:0}.n1 img:first-child,.n2 img:first-child{filter:grayscale(1) brightness(.87)}
   i{position:absolute;right:-4px;bottom:0;width:17px;height:14px;background:#534738;border:2px solid #fff2d2;border-radius:4px}
   i:before{position:absolute;content:'';top:-11px;left:0;width:7px;height:9px;border-radius:8px 8px 0 0;border:3px solid #534738}
   b{position:relative}em{position:absolute;inset:0;justify-content:center;font:17px Prompt;gap:6px}
   .skill-points,.btn-primary{color:#fff2bd}.stat-btn-off{color:#938372}
   </style><header><h1>Warrior　·　ไอคอนสกิลและค่าสเตตัส</h1><span>UPCLASS ONLINE　 /　 V109</span></header>
   <div class="grid">${cards}</div><section>
   <div class="row">${nodes}${btn('skill-points',icon('icon-skill-point')+'แต้มสกิล  9')}${fmt('icon-mp','มานา')}${fmt('icon-cooldown','คูลดาวน์')}${fmt('icon-cast','ออกท่า')}</div>
   <div class="row">${stats}</div><div class="row"><span>ปรับค่าสเตตัส　${btn('stat-btn-off','−')}　12　${btn('stat-btn','+')}</span><span>${btn('btn-secondary','คืนแต้ม')}${btn('btn-primary','ยืนยันการปรับ')}</span></div></section>`)
  await page.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));await document.fonts.ready})
  assert(await page.evaluate(()=>document.querySelector('section').getBoundingClientRect().bottom<innerHeight&&[...document.querySelectorAll('.skill,em')].every(e=>e.scrollWidth<=e.clientWidth)))
  if(!check)await page.screenshot({path:path.join(__dirname,'overview.png')})
  console.log('PASS: 35 assets at 2x, 16 distinct skills, 11 mapped, 5 spare; transparent frame centers, valid preview layout')
 }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})
