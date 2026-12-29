import {createRequire} from 'node:module'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
 const p=await browser.newPage({viewport:{width:1270,height:960}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await p.goto('http://127.0.0.1:19582/playtest/assassin-pairs.html')
 const wait=async()=>{await p.waitForFunction(()=>window.pairReady,null,{timeout:6500})}
 await wait()
 await p.evaluate(()=>document.fonts.ready)
 const shots=[]
 const icons=new Set()
 const output=process.env.UPCLASS_ICON_DIR
 if(output)fs.mkdirSync(output,{recursive:true})
 for(let group=0;group<2;group++){
  await p.locator('#groups button').nth(group).click()
  for(const btn of await p.locator('#cards button').all()){
   const key=await btn.getAttribute('data-art')
   console.log(key)
   await btn.click()
   await wait()
   const shot=await p.evaluate(()=>{
    const canvas=document.getElementById('view'),c=canvas.getContext('2d')
    const card=document.querySelector('#cards .on'),url=card.querySelector('img').src
    const draw=c.drawImage, hands=[]
    c.drawImage=function(img,...args){
     if(img.src===url){
      const m=this.getTransform()
      hands.push({dx:m.a-m.c,dy:m.b-m.d,length:Math.hypot(m.a,m.b)*219})
     }
     return draw.call(this,img,...args)
    }
    try{window.pairFrame(0,0)}finally{delete c.drawImage}
    const info={hands,url,name:card.childNodes[1].textContent,label:card.querySelector('small').textContent,data:canvas.toDataURL(),key:window.pairState.key}
    window.pairFrame(1,.41);window.pairFrame(2,.17);window.pairFrame(2,.35)
    return info
   })
   assert.equal(shot.key,key)
   assert.equal(shot.hands.length,2,key)
   const [far,near]=shot.hands
   assert(far.dx<0&&near.dx>0&&far.dy>0&&near.dy>0,key)
   if(shots.length)for(const i of [0,1])assert(Math.abs(shots[0].hands[i].length-shot.hands[i].length)<.001,key)
   assert(!icons.has(shot.url));icons.add(shot.url)
   if(output){
    await p.evaluate(()=>{
     const out=document.createElement('canvas')
     out.width=out.height=256
     const g=out.getContext('2d')
     g.drawImage(document.querySelector('#cards .on img'),0,0)
     const pixels=g.getImageData(0,0,256,256).data
     if(!pixels.some((v,i)=>i%4===3&&v>200))throw Error('No opaque pixels')
     for(let i=0;i<256;i++)for(const pos of [i,255*256+i,i*256,i*256+255]){
      if(pixels[4*pos+3])throw Error('Icon touches canvas edge')
     }
    })
    const base=output+'/'+String(shots.length+1).padStart(2,'0')+'-'+key
    fs.copyFileSync('packages/client/src/art/ui/knives/'+key+'.png',base+'.png')
   }
   shots.push(shot)
  }
 }
 assert.equal(icons.size,21)
 // Every hand choice including empty, with the existing outfit held constant.
 const combinations=await p.evaluate(()=>{
  const right=document.getElementById('right'),left=document.getElementById('left')
  const ctx=document.getElementById('view').getContext('2d')
  const draw=ctx.drawImage
  let n=0
  try{
   for(const a of right.options)for(const b of left.options){
    const seen=[]
    right.value=a.value;left.value=b.value;left.onchange()
    ctx.drawImage=function(img,...args){
     if(img.src?.includes('/knives/'))seen.push(img.src.split('/').pop().split('.')[0])
     return draw.call(this,img,...args)
    }
    window.pairFrame(0,0)
    const expected=[b.value,a.value].filter(Boolean)
    if(seen.join()!==expected.join())throw Error('Wrong hand art '+seen+' expected '+expected)
    n++
   }
  }finally{delete ctx.drawImage}
  return n
 })
 assert.equal(combinations,22*22)
 console.log('Hand combinations',combinations)
 for(const [right,left] of [['amber','mill'],['','mill'],['tower',''],['',''],['solar','slate']]){
  await p.locator('#right').selectOption(right)
  await p.locator('#left').selectOption(left)
  await wait()
  const w=await p.evaluate(()=>window.pairState.worn)
  assert.equal(!!w['right-hand'],!!right)
  assert.equal(!!w['left-hand'],!!left)
 }
 await p.locator('#motion button').last().click()
 await p.locator('#motion button').nth(3).click()
 await p.locator('#groups button').first().click()
 const mirrored=[]
 for(let group=0;group<2;group++){
  await p.locator('#groups button').nth(group).click()
  for(const b of await p.locator('#cards button').all()){
   await b.click();await wait()
   const data=await p.evaluate(()=>{
    window.pairFrame(1,.33);window.pairFrame(2,.2);window.pairFrame(0,0)
    return document.getElementById('view').toDataURL()
   })
   mirrored.push({...shots[mirrored.length],data})
  }
 }
 for(const width of [390,1280]){
  await p.setViewportSize({width,height:940})
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 assert.deepEqual(errors,[])
 for(const [name,entries,wear] of [['icons',shots,false],['field',shots.slice(0,14),true],['extra',shots.slice(14),true],['mirrored',mirrored,true]]){
  const image=await p.evaluate(async({entries,wear})=>{
   const out=document.createElement('canvas'),n=7,w=wear?289:233,h=wear?352:252
   out.width=n*w+22;out.height=Math.ceil(entries.length/n)*h+22
   const c=out.getContext('2d')
   c.fillStyle='#092222';c.fillRect(0,0,out.width,out.height)
   for(const [j,entry] of entries.entries()){
    const icon=new Image(),hero=new Image()
    icon.src=entry.url;hero.src=entry.data
    await Promise.all([icon.decode(),hero.decode()])
    const x=18+j%n*w,y=18+Math.floor(j/n)*h
    c.save();c.translate(x,y)
    c.beginPath();c.roundRect(0,0,w-14,h-14,16);c.clip()
    c.fillStyle='#183e3a';c.fillRect(0,0,w,h)
    if(wear){
     c.drawImage(hero,72,5,756,791,0,0,w-14,h-79)
     c.beginPath();c.roundRect(7,7,70,70,12);c.fillStyle='#fff1d3';c.fill()
     c.drawImage(icon,10,10,64,64)
    }else{
     const g=c.createRadialGradient(w/2,80,12,w/2,82,143)
     g.addColorStop(0,'#fffcef');g.addColorStop(1,'#efd6b4')
     c.fillStyle=g;c.fillRect(0,0,w,175);c.drawImage(icon,(w-181)/2,5,167,167)
    }
    c.textAlign='center';c.fillStyle='#ffdd9f';c.font='19px Prompt'
    c.fillText(entry.name,(w-14)/2,h-50,w-26)
    c.fillStyle='#c5dfd7';c.font='15px Prompt';c.fillText(entry.label,(w-14)/2,h-26,w-24)
    c.restore()
   }
   return out.toDataURL('image/jpeg',.96).split(',')[1]
  },{entries,wear})
  fs.writeFileSync('coord/assassin-pairs-'+name+'.jpg',Buffer.from(image,'base64'))
 }
 console.log('PASS',shots.length)
}finally{await browser.close()}
