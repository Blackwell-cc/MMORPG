import {files,backdrop} from './assets.mjs'
import {project,out} from './io.mjs'
import {paths} from '../warrior-rig-v99/io.mjs'
import {bundle} from '../mage-b-fit/bridge.mjs'
import fs from 'node:fs'
const enc=(p,m='image/png')=>'data:'+m+';base64,'+fs.readFileSync(p).toString('base64')
const data={}
for(const [id,f] of Object.entries(files))data[id]=enc(backdrop+f,f.endsWith('webp')?'image/webp':'image/png')
for(const id of ['face','parts','shadow','shield'])data[id]=enc(project+paths[id])
const app=await bundle('../mage-folio/controls.mjs','iife')
const html=fs.readFileSync(new URL('viewer.html',import.meta.url),'utf8').replace('/*APP*/',()=>app)
 .replace('/*DATA*/',()=>JSON.stringify(data))
 .replace('FONT_URL',()=>enc(project+'previews/field-hud/prompt/Prompt-SemiBold.ttf','font/ttf'))
 .replace('FONT_LICENSE',()=>fs.readFileSync(project+'previews/field-hud/prompt/OFL.txt','utf8'))
fs.writeFileSync(out+'Mage-Folio.html',html)
console.log('Offline viewer',html.length)