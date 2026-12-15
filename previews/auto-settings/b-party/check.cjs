// From the repository root: node previews/auto-settings/b-party/check.cjs [output folder]
const {chromium}=require('playwright')
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const out=path.resolve(process.argv[2]||require('node:os').tmpdir())
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
function data(file){
 const type={png:'image/png',ttf:'font/ttf',webp:'image/webp'}[path.extname(file).slice(1)]
 assert(type,file)
 return 'data:'+type+';base64,'+fs.readFileSync(file).toString('base64')
}
function pack(){
 const css=href=>read(href).replace(/^\.forest\{[^}]+\}/gm,'').replace(/url\(([^)]+)\)/g,(_,url)=>'url('+data(path.resolve(__dirname,path.dirname(href),url))+')')
 const js=read('party.js').replace(/'\.\.\/\.\.\/\.\.\/art\/[^']+\.png'/g,u=>"'"+data(path.resolve(__dirname,u.slice(1,-1)))+"'")
 const html=read('index.html').replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,file)=>'<style>'+css(file)+'</style>')
 .replace(/src="([^"]+\.png)"/g,(_,file)=>'src="'+data(path.resolve(__dirname,file))+'"')
 .replace('<script src="party.js"></script>',()=>'<script>'+js+'</script>')
 fs.mkdirSync(out,{recursive:true})
 const file=path.join(out,'AUTO-B.html')
 fs.writeFileSync(file,html)
 return file
}
async function test(){
 const file=pack()
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1366,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('requestfailed',r=>errors.push(r.url().slice(0,100)))
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(file).href)
  page.setDefaultTimeout(3000)
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(x=>x.decode()))})
  const click=sel=>page.locator(sel).click()
  const shot=async id=>{
   await page.locator('#window').screenshot({path:path.join(__dirname,id+'.png')})
   const bad=await page.evaluate(()=>[...document.querySelectorAll('section,.inside,.extra,.bar,.rules,.basic,.pot,.row,footer,.partyhead')].filter(e=>e.offsetWidth&&(e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2)).map(e=>[e.className,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]))
   if(bad.length)errors.push([id,bad])
  }
  await shot('main')
  await click('#monsters button:nth-child(3)');await click('#monsters button:nth-child(4)')
  await click('#monsters button:nth-child(5)');assert.equal(await page.locator('.mob.picked').count(),4)
  await click('#monsters button:nth-child(3)');await click('#monsters button:nth-child(4)')
  await page.mouse.move(2,2)
  await click('#more');await page.mouse.move(2,2);await shot('advanced')
  await click('#follow')
  assert(await page.isDisabled('#back'))
  await click('#save')
  assert(!await page.isChecked('#follow'))
  await click('#mode button:last-child');await click('#more')
  assert(await page.isDisabled('#radius'));await click('#follow');assert(!await page.isDisabled('#radius'))
  await page.locator('#radius').press('ArrowRight')
  await click('#start');assert.match(await page.textContent('#brief'),/20/)
  assert.equal(await page.locator('#slots input').count(),4)
  await click('#tray button:nth-child(1)');await click('#tray button:nth-child(2)')
  assert(await page.isChecked('#slots label:nth-child(2) input'))
  assert(!await page.isChecked('#slots label:nth-child(1) input'))
  await click('#attack')
  await click('#slots label:nth-child(2)');await click('#slots label:nth-child(4)')
  await click('#start');assert.match(await page.textContent('#message'),/สกิลโจมตี/)
  await click('#attack');await click('#start');await click('#open')
  assert.match(await page.textContent('#picked'),/1 \/ 4/)
  for(const [width,height] of [[1366,768],[1920,1080],[1280,720]]){
   await page.setViewportSize({width,height})
   for(const sel of ['#more','#start']){
    await click(sel)
    const box=await page.locator('#window').boundingBox()
    assert(box.x>=0&&box.y>=0&&box.x+box.width<=width+1&&box.y+box.height<=height+1)
   }
  }
  assert.deepEqual(errors,[])
  console.log('PASS offline review, 2 views, three viewport sizes, hotbar swap, non-skills, damage guard, radius, party, apply and cancel')
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1})
