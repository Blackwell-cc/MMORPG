import fs from 'node:fs'
import path from 'node:path'
import {sources,dir,project,out,bundle,fabrics} from './io.mjs'
const walk=process.argv.includes('--walk'),shot=process.argv.includes('--shot')
const fx=process.argv.includes('--fx')
const entry=fx?'effects':shot?'range':walk?'walk':'viewer'
const template=fs.readFileSync(dir+(fx?'range':entry)+'.html','utf8')
const script=await bundle(entry,'iife')
const font=project+'previews/field-hud/prompt/'
const files=Object.fromEntries(Object.entries(sources).filter(([k])=>k!=='shield').map(([k,file])=>[k,project+file]))
for(const k of fabrics)files[k]=dir+k+'.png'
// The portable build embeds the original art and makes no network requests.
const destination=process.argv.slice(2).find(a=>!a.startsWith('--'))||out+(fx?'effects.html':shot?'range.html':walk?'walk.html':'try-on.html')
const data=(file,type='image/png')=>'data:'+type+';base64,'+fs.readFileSync(file).toString('base64')
const urls=Object.fromEntries(Object.entries(files).map(([k,p])=>[k,data(p)]))
if(walk||shot||fx)urls.bg=data(out+'field.webp','image/webp')
const license=fs.readFileSync(font+'OFL.txt','utf8')
const html=template.replace('__SCRIPT__',()=>script).replace('__FONT__',()=>data(font+'Prompt-SemiBold.ttf','font/ttf'))
 .replace('__FIELD__',()=>data(out+'field.webp','image/webp')).replace('__ART__',()=>JSON.stringify(urls))
fs.mkdirSync(path.dirname(destination),{recursive:true})
fs.writeFileSync(destination,html+'\n<!-- Prompt SemiBold\n'+license+'\n-->')
console.log(destination,fs.statSync(destination).size)
