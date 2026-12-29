import {createRequire} from 'node:module'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {tmpdir} from 'node:os'
import {dirname} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
process.chdir(dirname(fileURLToPath(import.meta.url)))
const {chromium}=createRequire(import.meta.url)(process.env.UPCLASS_PLAYWRIGHT||'playwright')
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage({viewport:{width:1370,height:880}})
 page.on('console',e=>console.log(e.text().slice(0,450)))
 page.on('pageerror',e=>console.log(e.message.slice(0,200)))
 await page.goto(new URL('wind-rise.html?proof',import.meta.url).href)
 await page.waitForFunction(()=>window.ready||window.problem,null,{timeout:8000})
 const error=await page.evaluate(()=>window.problem)
 if(error)throw Error(error)
 for(let i=0;i<2;i++){
  const data=await page.evaluate(i=>board(!!i).toDataURL('image/jpeg',.95).split(',')[1],i)
  fs.writeFileSync(i?'effects.jpg':'compare.jpg',Buffer.from(data,'base64'))
 }
 fs.writeFileSync("zones.jpg",Buffer.from(await page.evaluate(()=>$("points").firstElementChild.nextElementSibling.toDataURL("image/jpeg",.94).split(",")[1]),"base64"))
 const results=await page.evaluate(()=>specs.map((m,i)=>{
  const a=at(i,3.5),b=start(i,false)
  const hits=a.events.filter(e=>e.type==='hit')
  if(hits.map(e=>e.damage).join()!==[a.p.hit,a.p.echo].filter(Boolean).join())throw Error('Hit '+i+' '+JSON.stringify(a.events))
  if(!free(a,a.hero.x,a.hero.y)||!free(a,a.mob.x,a.mob.y))throw Error('Blocked '+i)
  if(i===5&&Math.abs(hits[1].time-hits[0].time-.65)>STEP*1.1)throw Error('Return')
  if(i===3&&Math.abs(hits[1].time-hits[0].time-.55)>STEP*1.1)throw Error('Bells')
  if(i===4&&a.hero.x>250)throw Error('Horn')
  if(i===0){
   const f=start(0,false)
   f.hero.x=f.mob.x-361;tick(f)
   if(f.cast)throw Error('Early pursuit')
   f.hero.x++;const x=f.mob.x;tick(f)
   if(Math.abs(x-f.mob.x-390*STEP)>.01)throw Error('First stride')
  }
  for(let k=0;k<298;k++){
   if(!i){b.keys.w=k>=65&&k<89;b.keys.shift=k===65}
   else if([1,2,4].includes(i)){b.keys.a=!!b.cast}
   else b.keys.w=k>6&&k<85
   tick(b)
  }
  if(b.hero.hp!==1000||b.hero.slow||b.hero.stun)throw Error('Dodge '+i+' '+JSON.stringify(b.events))
  if(i===2||i===1){
   const q=start(i,false)
   while(q.t<3&&q.hero.hp===1000)tick(q)
   if(q.hero.hp===1000||dist(q.mob,q.hero)>approach[i])throw Error('No contact')
   const x=q.hero.x;q.keys.a=true
   for(let k=0;k<24;k++)tick(q)
   if(Math.abs(q.hero.x-x+(i===2?0:35.7))>.05)throw Error('Stun/slow')
   q.keys.a=false
   for(let k=0;k<125;k++)tick(q)
   if(q.hero.slow||q.hero.stun||walkSpeed(q.hero)!==210)throw Error('Expiry')
   let side=start(i,false)
   for(let k=0;k<300&&!side.cast;k++)tick(side)
   side.hero.y+=39
   for(let k=0;k<56;k++)tick(side)
   if(side.hero.hp!==1000-(i===2?side.p.hit:0)||side.hero.stun||side.hero.slow)throw Error('Edge '+i)
  }
  const q=start(i,false);q.hero.x=q.mob.x-83;q.keys.space=true
  let broke=false
  for(let k=0;k<720;k++){
   q.keys.d=q.mob.x>q.hero.x+115;q.keys.a=q.mob.x<q.hero.x-115
   tick(q);if(q.mob.break)broke=true
  }
  if(!broke||q.over!=='ชนะ')throw Error('Break '+i+' '+JSON.stringify(q.events))
  return [m.name,hits.map(e=>[e.damage,e.time.toFixed(2)]),b.hero.hp]
 }))
 console.log(JSON.stringify(results))
 await page.locator('#list button').last().click()
 await page.locator('#play').click()
 await page.keyboard.down('w')
 if(!await page.evaluate(()=>s.i===5&&!s.demo&&s.keys.w))throw Error('Keyboard')
 await page.keyboard.up('w')
 await page.locator('#chart').click()
 await page.locator('#compare canvas').waitFor()
 await page.evaluate(()=>{select(5,true);render(ctx,at(5,2.67))})
 await page.locator('#map').click()
 await page.locator('#points canvas').scrollIntoViewIfNeeded()
 const bounds=await page.locator('#points canvas').boundingBox()
 await page.locator('#points canvas').click({position:{x:bounds.width*.233,y:bounds.height*.719}})
 if(!await page.evaluate(()=>s.i===2))throw Error('Pin')
 await page.evaluate(()=>{
  const q=start(5,false)
  for(let k=0;k<420;k++){q.keys.w=q.t>1.00&&q.t<1.55;tick(q)}
  if(q.hero.hp!==935)throw Error('Echo dodge')
 })
 await page.goto(new URL('wind-rise.html',import.meta.url).href)
 await page.waitForFunction(()=>window.ready)
 await page.locator('#play').click()
 await page.keyboard.down('d')
 await page.waitForFunction(()=>s.hero.x>315)
 await page.keyboard.up('d')
 await page.locator('#pause').click()
 await page.locator('#reset').click()
 await page.waitForFunction(()=>s.hero.hp<1000)
 console.log('Movement, controls, zone selection, delayed dodge passed')
 if(process.argv.includes('--inspect')){
  const b=await page.evaluate(()=>{
   const v=canvas(1200,900),c=v.getContext('2d')
   for(const [i,t] of [[0,.54],[0,.64],[1,1.37],[2,1.27],[3,.84],[4,1.42],[4,1.57],[5,.72],[5,1.6]].map((p,k)=>[k,p])){
    const q=at(...t)
    c.save();c.translate(i%3*400,Math.floor(i/3)*300);c.beginPath();c.rect(0,0,400,300);c.clip()
    c.scale(1.55,1.55);c.translate(129-q.mob.x,174-q.mob.y)
    field(c,q);c.restore()
   }
   return v.toDataURL('image/png').split(',')[1]
  })
  fs.writeFileSync(tmpdir()+'/wind-rise-poses.png',Buffer.from(b,'base64'))
 }
 if(process.argv.includes('--video')){
  const ff=spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-framerate','24','-i','-','-vf','scale=1280:720','-pix_fmt','yuv420p','-c:v','libx264','-threads','3','-preset','veryfast','-crf','17','-movflags','+faststart','skills.mp4'],{stdio:['pipe','ignore','inherit']})
  const done=once(ff,'exit')
  const durations=await page.evaluate(()=>[...demoDuration,2.5])
  for(let i=0;i<7;i++)for(let j=0;j<24*durations[i];j++){
   const data=await page.evaluate(([i,t])=>{if(i===6){
    const q=start(5,false)
    for(let k=0;k<Math.round(t/STEP);k++){q.keys.w=q.t>1.00&&q.t<1.55;tick(q)}
    render(ctx,q)
    label(ctx,'เดินหลบตอนมังกรวกกลับ',450,102,18,'#fff6dc','center',4)
   }else render(ctx,at(i,t));return screenEl.toDataURL('image/jpeg',.94).split(',')[1]},[i,j/24])
   if(!ff.stdin.write(Buffer.from(data,'base64')))await once(ff.stdin,'drain')
  }
  ff.stdin.end();console.log(await done)
 }
}finally{await browser.close()}
