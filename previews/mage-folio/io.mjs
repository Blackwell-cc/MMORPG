import {art,createCanvas,loadImage,project} from '../warrior-rig-v99/io.mjs'
import {moduleFor} from '../mage-b-fit/bridge.mjs'
import fs from 'node:fs'
export {createCanvas,project,loadImage}
export const out=project+'coord/screens-mage-folio/',src=project+'art/proposals/mage-folio/'
fs.mkdirSync(src,{recursive:true});fs.mkdirSync(out,{recursive:true})
export const save=(cv,file)=>fs.writeFileSync(file,cv.toBuffer('image/png'))
export const img=await art()
export const mod=name=>moduleFor('../mage-folio/'+name+'.mjs')
