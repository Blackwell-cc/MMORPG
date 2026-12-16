import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {bundle} from '../mage-b-fit/bridge.mjs'
import {paths} from '../warrior-rig-v99/io.mjs'
import {out,project,createCanvas,loadImage} from './io.mjs'
const dir=fileURLToPath(new URL('./',import.meta.url))
const b64=(p,type='image/png')=>'data:'+type+';base64,'+fs.readFileSync(project+p).toString('base64')
const flat=createCanvas(380,135)
flat.getContext('2d').drawImage(await loadImage(project+'art/proposals/mage-b-fit/meadow.png'),-545,-7)
const assets={source:b64('art/proposals/mage-stills-r3/B.png'),parts:b64(paths.parts),shadow:b64(paths.shadow),
 field:'data:image/png;base64,'+flat.toBuffer('image/png').toString('base64')}
const app=await bundle('../mage-b-strike/controls.mjs','iife')
const html=fs.readFileSync(dir+'viewer.html','utf8').replace('/*APP*/',()=>app)
  .replace('/*DATA*/',()=>JSON.stringify(assets))
  .replace('FONT_URL',b64('previews/field-hud/prompt/Prompt-SemiBold.ttf','font/ttf'))
  .replace('FONT_LICENSE',()=>fs.readFileSync(project+'previews/field-hud/prompt/OFL.txt','utf8'))
fs.writeFileSync(out+'Mage-B-04.html',html)
console.log('Created offline player',html.length)