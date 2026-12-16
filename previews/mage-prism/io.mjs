import {art,createCanvas,loadImage,project} from '../warrior-rig-v99/io.mjs'
import {moduleFor} from '../mage-b-fit/bridge.mjs'
import fs from 'node:fs'
export {createCanvas,project,loadImage}
export const out=project+'coord/screens-mage-prism/',src=project+'art/proposals/mage-prism/'
export const save=(cv,file)=>fs.writeFileSync(file,cv.toBuffer('image/png'))
export const img=await art()
export const mod=name=>moduleFor('../mage-prism/'+name+'.mjs')
