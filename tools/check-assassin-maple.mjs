import {createRequire} from 'node:module'
import fs from 'node:fs'
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1220,height:865}})
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack?.slice(0,380))})
 page.on('console',e=>{if(e.type()==='error')console.error(e.text().slice(0,210))})
 page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url().slice(0,140))})
 await page.goto('http://127.0.0.1:19582/playtest/assassin-maple.html')
 const wait=async()=>{await page.waitForFunction(()=>window.fitReady,null,{timeout:8000});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(105)}
 await wait()
 console.log(await page.evaluate(()=>window.fitState))
 await page.screenshot({path:'coord/assassin-maple.jpg',quality:94,fullPage:true})
 const shots=[]
 const frame=async(name,m=0,t=0)=>{
  await wait()
  const [data,check]=await page.evaluate(([m,t])=>{
   window.fitFrame(m,t)
   return [document.querySelector('#field').toDataURL(),window.fitState]
  },[m,t])
  shots.push({name,data})
  return check
 }
 const click=async(row,btn)=>page.locator('#items .row').nth(row).locator('button').nth(btn).click()
 const full=await frame('เมเปิลชาด  •  ครบชุด')
 // Inspect the live canvas in its resting pose. The far hand is painted first.
 const checkPair=()=>page.evaluate(()=>{
  const c=document.querySelector('#field').getContext('2d')
  const icons=[3,4].map(i=>document.querySelectorAll('#items .row')[i].querySelector('img').src)
  if(!icons[0]||icons[0]!==icons[1])throw Error('Mismatched Maple icons')
  const draw=c.drawImage, blades=[]
  c.drawImage=function(img,...args){
   if(img.src===icons[0]){
    const m=this.getTransform()
    // The straight blade points 45 degrees up and right on the texture.
    blades.push({dx:m.a-m.c,dy:m.b-m.d})
   }
   return draw.call(this,img,...args)
  }
  try{window.fitFrame(0,0)}finally{delete c.drawImage}
  if(blades.length!==2||blades[0].dx>=0||blades[1].dx<=0||blades.some(d=>d.dy<=0))throw Error('Unexpected grip '+JSON.stringify(blades))
 })
 await checkPair()
 await click(3,1)
 const right=await frame('ขวาเงาจันทร์  •  ซ้ายเมเปิล')
 if(right.gear[4]!==full.gear[4])throw Error('Changed offhand')
 await click(3,0);await click(4,1)
 const left=await frame('ขวาเมเปิล  •  ซ้ายเงาจันทร์')
 if(left.gear[3]!==full.gear[3])throw Error('Changed main')
 await click(3,2);await click(4,0)
 await frame('ถือมีดซ้ายเล่มเดียว')
 await click(4,2);await click(3,0);await click(1,1)
 await frame('เสื้อ 03  •  ถือมีดขวา')
 await page.locator('#presets button').last().click()
 const empty=await frame('ถอดทุกชิ้น  •  Novice')
 if(empty.bits!==0)throw Error('Empty')
 await page.locator('#presets button').first().click()
 await page.locator('#motion button').last().click()
 await frame('เมเปิลชาด  •  ตัวละครหญิง')
 await click(2,1)
 await frame('เสื้อเมเปิล  •  กางเกง 03')
 await page.locator('#motion button').nth(3).click()
 await page.locator('#motion button').nth(1).click()
 await frame('เดินกลับด้าน',1,.55)
 await page.locator('#motion button').nth(2).click()
 await frame('ฟันมือแรก',2,.17)
 await frame('ฟันต่อเนื่อง',2,.35)
 await click(4,2)
 await frame('โจมตีถือขวา',2,.35)
 await page.locator('#presets button').first().click()
 await page.locator('#rolls button').last().click()
 const sample=await page.evaluate(()=>window.fitState.equipped)
 if(!sample.every(x=>x.quality))throw Error('Missing rolls')
 await click(3,1);await click(3,0)
 if(JSON.stringify(sample)!==await page.evaluate(()=>JSON.stringify(window.fitState.equipped)))throw Error('Roll changed')
 const portrait=await page.evaluate(async()=>{
  const {paintCharacter}=await import('/src/ui/character-painter.ts')
  const c=document.createElement('canvas')
  const gear=Object.fromEntries(window.fitState.equipped.map(w=>[w.slot,w.itemTypeId]))
  const images=new Set()
  for(const appearance of ['M01:3:0','F01:3:0']){
   for(const outfit of [gear,{...gear,'left-hand':undefined},{}]){
    await paintCharacter(c,{job:'assassin',appearance,gear:outfit})
    images.add(c.toDataURL())
   }
  }
  if(images.size!==6)throw Error('Portrait failed to reflect changed look')
  return Array.from(images)[0].split(',')[1]
 })
 fs.writeFileSync(process.env.TEMP+'/ass-maple-portrait.png',Buffer.from(portrait,'base64'))
 const save=async(start,end,path)=>{
 const data=await page.evaluate(async shots=>{
  const out=document.createElement('canvas');out.width=1392;out.height=968
  const c=out.getContext('2d');c.fillStyle='#0b2020';c.fillRect(0,0,1392,968)
  for(const [j,o] of shots.entries()){
   const img=new Image();img.src=o.data;await img.decode()
   const x=16+(j%3)*456,y=16+Math.floor(j/3)*476
   c.save();c.beginPath();c.roundRect(x,y,446,460,14);c.clip()
   c.fillStyle='#1c403b';c.fillRect(x,y,446,460);c.drawImage(img,x,y,446,411)
   c.font='19px Prompt';c.fillStyle='#ffdf9f';c.textAlign='center';c.fillText(o.name,x+223,y+443)
   c.restore()
  }
  return out.toDataURL('image/jpeg',.95).split(',')[1]
 },shots.slice(start,end))
 fs.writeFileSync(path,Buffer.from(data,'base64'))
 }
 await save(0,6,'coord/assassin-hands.jpg')
 await save(6,12,'coord/assassin-movement.jpg')
 await page.locator('#shared summary').click()
 let total=0
 for(const select of await page.locator('#others select').all()){
  for(const id of await select.locator('option').evaluateAll(opts=>opts.map(o=>o.value).filter(Boolean))){
   await select.selectOption(id)
   await wait()
   if(!await page.evaluate(id=>window.fitState.gear.includes(id),id))throw Error(id)
   total++
  }
 }
 console.log('Common items checked',total)
 await page.locator('#motion button').nth(0).click()
 await page.locator('#motion button').nth(3).click()
 await page.locator('#presets button').first().click()
 const mix=async(body,legs,name)=>{
  await page.locator('#others select').nth(1).selectOption(body)
  await page.locator('#others select').nth(2).selectOption(legs)
  await frame(name)
 }
 await mix('cv-warden-coat','hw-maple-legs','เสื้อแกนผลึก  •  กางเกงเมเปิล')
 await mix('hw-scarlet-mantle','hw-slate-legs','เสื้อเมเปิล  •  กางเกงเกล็ดผา')
 await mix('pb-meadow-coat','pb-meadow-trousers','ชุดทุ่งกระดิ่งเกสร')
 await page.locator('#motion button').last().click()
 await mix('hw-scarlet-mantle','cv-warden-legs','เสื้อเมเปิล  •  กางเกงแกนผลึก')
 await mix('hw-slate-body','hw-maple-legs','เสื้อเกล็ดผา  •  กางเกงเมเปิล')
 await mix('cv-explorer-jacket','cv-explorer-trousers','ชุดนักสำรวจผลึก')
 await save(12,18,'coord/assassin-common.jpg')
 const grip=[]
 for(const preset of [2,0]){
  await page.locator('#presets button').nth(preset).click()
  await wait()
  if(!preset)await checkPair()
  grip.push(await page.evaluate(()=>{window.fitFrame(0,0);return document.querySelector('#field').toDataURL()}))
 }
 const comparison=await page.evaluate(async frames=>{
  const out=document.createElement('canvas')
  out.width=1120;out.height=588
  const c=out.getContext('2d')
  c.fillStyle='#102e2b';c.fillRect(0,0,out.width,out.height)
  for(const [i,data] of frames.entries()){
   const img=new Image();img.src=data;await img.decode()
   const x=14+i*553
   c.save();c.beginPath();c.roundRect(x,14,539,522,14);c.clip()
   c.drawImage(img,x,14,539,522);c.restore()
   c.fillStyle='#ffdf9f';c.textAlign='center';c.font='20px Prompt'
   c.fillText(i?'เมเปิลชาด  •  มีดคู่ทรงตรง':'ชุด 03  •  ท่าจับต้นแบบ',x+269,569)
  }
  return out.toDataURL('image/jpeg',.96).split(',')[1]
 },grip)
 fs.writeFileSync('coord/assassin-grip.jpg',Buffer.from(comparison,'base64'))
 if(errors.length)throw Error(errors.join())
}finally{await browser.close()}
