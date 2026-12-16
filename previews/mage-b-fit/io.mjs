import fs from 'node:fs'
import {art,createCanvas,project,loadImage} from '../warrior-rig-v99/io.mjs'
import {moduleFor} from './bridge.mjs'
export {createCanvas,project,loadImage}
export const out=project+'coord/screens-mage-b-fit/',source=project+'art/proposals/mage-b-fit/'
for(const d of [out,source])fs.mkdirSync(d,{recursive:true})
export const img={...await art(),source:await loadImage(project+'art/proposals/mage-stills-r3/B.png')}
export const rig=await moduleFor('rig.mjs')
export const save=(cv,file)=>fs.writeFileSync(file,cv.toBuffer('image/png'))
