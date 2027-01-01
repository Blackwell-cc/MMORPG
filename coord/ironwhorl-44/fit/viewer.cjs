const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('assert/strict')
const file=f=>path.join(__dirname,f)
const dest=file('wardrobe.html')
const frames=JSON.parse(fs.readFileSync(file('frames.json'),'utf8'))
assert.equal(frames.length,156)
fs.writeFileSync(dest,fs.readFileSync(file('viewer.html'),'utf8').replace('%%FRAMES%%',JSON.stringify(frames)))
;(async()=>{
 const b=await require('playwright').chromium.launch({channel:'chrome'})
 try{
  for(const width of [1520,390]){
   const p=await b.newPage({viewport:{width,height:960}});p.setDefaultTimeout(3000)
   const errors=[];p.on('pageerror',e=>errors.push(e.message))
   await p.goto(pathToFileURL(dest).href)
   const result=await p.evaluate(async()=>{
    const click=(id,n)=>document.querySelector('#'+id+' button[data-i="'+n+'"]').click()
    const images=Array.from(document.images)
    const count=new Set()
    async function check(){
     await Promise.all(images.map(img=>img.decode()))
     for(const img of images){if(img.naturalWidth!==388)throw Error('image failed');count.add(img.src)}
     if(document.body.scrollWidth>innerWidth)throw Error('overflow')
    }
    for(let n=0;n<32;n++){click('controls',-2);for(let i=0;i<5;i++)if(n&(1<<i))click('controls',i);await check()}
    for(let n=0;n<7;n++){click('remove',n);await check()}
    for(let n=0;n<4;n++){click('bg',n);await check()}
    return count.size
   })
   console.log(width,result,errors);assert.equal(result,156);assert.equal(errors.length,0);await p.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
