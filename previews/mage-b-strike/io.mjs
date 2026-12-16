import {moduleFor} from '../mage-b-fit/bridge.mjs'
import {img,project,createCanvas,loadImage,save} from '../mage-b-fit/io.mjs'
import fs from 'node:fs'
export {createCanvas,loadImage,save,img,project}
export const out=project+'coord/screens-mage-b-strike/',source=project+'art/proposals/mage-b-strike/'
for(const d of [out,source])fs.mkdirSync(d,{recursive:true})
export const animation=await moduleFor('../mage-b-strike/action.mjs')
