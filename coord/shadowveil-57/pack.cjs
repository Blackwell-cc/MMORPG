// Export the same cutouts used in the approved static review.
const fs=require('node:fs'),sharp=require('sharp'),{chromium}=require('playwright')
const dest='packages/client/public/art/moon-storm/'
const src=f=>fs.readFileSync(__dirname+'/'+f)
const data=f=>'data:image/'+(f.endsWith('.jpg')?'jpeg':'png')+';base64,'+src(f).toString('base64')
const keys=['sv-lamp','sv-gate','sv-silk','sv-thorn','sv-echo','sv-hall']
async function main(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const page=await browser.newPage()
 await page.route('**/*',route=>route.fulfill(route.request().url().endsWith('.png')?{contentType:'image/png',body:src(route.request().url().endsWith('iq.png')?'gear-loot.png':'fit-loot-v2.png')}:{contentType:'text/html',body:'<body>'}))
 await page.goto('http://localhost/pack')
 const bindings=Array.from({length:5},(_,i)=>({alias:'sv-assassin-'+i}))
 const render=require('./fit/render.cjs').toString().split(' const {createFang}')[0]+'return {"sv-gear":plate.toDataURL(),"sv-fit":layer.toDataURL(),...Object.fromEntries(Object.entries(window.fgHands).map(([k,v])=>[k,v.src]))}}'
 const layers=await page.evaluate('('+render+')('+JSON.stringify({bindings})+')')
 const review=src('review.cjs').toString().split('p.evaluate(')[1].split(' const scale=cv')[0]+'return [...mobs,...items].map(el=>el.toDataURL())}'
 const images=['concept-v1.png','fit/warrior.png','gear-loot.png','gear-loot.png','gear-loot.png','fit-loot-v2.png'].map(data)
 const parts=await page.evaluate('('+review+')('+JSON.stringify({images})+')')
 const buf=s=>Buffer.from(s.split(',')[1],'base64')
 for(const [k,s] of Object.entries(layers))await sharp(buf(s)).png().toFile(dest+k+'.png')
 for(const [i,key] of keys.entries())await sharp(buf(parts[i])).trim({threshold:1}).png().toFile(dest+key+'.png')
 for(let i=0;i<29;i++){
  const id=i<5?'sv-assassin-'+i:'sv-loot-'+(i-1)
  const raw=parts[6+(i<5?Math.min(i,3):i-1)]
  await sharp(buf(raw)).trim({threshold:1}).resize(176,176,{fit:'contain',background:'#00000000'}).webp({quality:96}).toFile(dest+id+'.webp')
 }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
