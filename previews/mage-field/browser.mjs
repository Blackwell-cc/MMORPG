// Shared browser harness for functional checks and clip capture.
import {createRequire} from 'node:module'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {existsSync,mkdirSync} from 'node:fs'
const {chromium}=createRequire(new URL('../npc-motion-v71/package.json',import.meta.url))('playwright')
const out=fileURLToPath(new URL('../../coord/screens-mage-field/',import.meta.url))
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({headless:true,...(existsSync(chromium.executablePath())?{}:{channel:'chrome'})})
const errors=[]
const url=process.argv[2]?pathToFileURL(process.argv[2]).href:'http://127.0.0.1:5316/'
export async function open(width,height,hasTouch=false){
 const p=await browser.newPage({viewport:{width,height},hasTouch})
 p.setDefaultTimeout(10000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 p.on('request',r=>{if(!r.url().startsWith(url)&&!/^(data:|blob:)/.test(r.url()))errors.push(r.url())})
 p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await p.goto(url+'?qa')
 await p.waitForFunction(()=>window.fieldQA?.loaded&&fieldQA.art.stats().tilesPending===0&&fieldQA.art.stats().imagesLoaded>20)
 await p.evaluate(()=>document.fonts.ready)
 return p
}
export {browser,errors,out}
