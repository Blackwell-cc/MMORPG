// Render G11.14 as review stills only. No game or chat services are used.
const {chromium}=require('playwright')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
async function render(){
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({viewport:{width:1486,height:900}})
  const errors=[]
  page.on('requestfailed',r=>errors.push(r.url()))
  page.on('pageerror',e=>errors.push(e.message))
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(path.join(__dirname,'actions.html')).href)
  const overflow=await page.evaluate(async()=>{
   await document.fonts.ready
   await Promise.all([...document.images].map(i=>i.decode()))
   if(!document.fonts.check('600 20px Prompt'))throw Error('Missing Prompt')
   const rect=s=>document.querySelector(s).getBoundingClientRect()
   if(rect('#nameMenu .chat').right+10>rect('.menu').left)throw Error('menu obscures chat')
   return [...document.querySelectorAll('article,.scene,.composer,.entry,.channels,.do,.dialog,.choice,.cap,.buttons,.btn,.peer')].filter(el=>el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1).map(el=>el.className)
  })
  assert.equal(await page.locator('article').count(),4)
  assert.deepEqual(await page.locator('.entry strong').allTextContents(),['Mali:', 'Rin:', 'Aster:', 'Rin:', 'Aster:'])
  assert.equal(await page.locator('.peer strong').textContent(),'Rin')
  assert.equal(await page.locator('#whisper .composer b').textContent(),'ถึง Rin')
  assert.deepEqual(await page.locator('.entry time').allTextContents(),['14:32','14:32','14:33','14:34','14:34'])
  await page.locator('main').screenshot({path:path.join(__dirname,'actions.jpg'),quality:97})
  assert.deepEqual([...errors,...overflow],[])
  console.log('PASS 4 static panels, offline, Thai type and bounds')
 }finally{await browser.close()}
}
render().catch(e=>{console.error(e);process.exitCode=1})
