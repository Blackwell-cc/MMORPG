import {project,src,createCanvas,loadImage,img} from './io.mjs'
import {scenery} from '../walk-marker-v96/scenery.mjs'
import {cameraScale} from '../../packages/client/src/logic/camera-zoom.ts'
import {screen} from './motion.mjs'
import fs from 'node:fs'
const zoom=cameraScale(100)
if(Math.abs(screen-.28044*zoom)>1e-6)throw Error('Check active camera')
if(process.argv.includes('--maps')){
 const meadow=async(name,w,h,z,x,y)=>{
  const scene=await scenery({origin:{y}},w,h,z,x,y)
  const c=scene.floor.getContext('2d')
  c.drawImage(scene.front,0,0)
  fs.writeFileSync(src+name+'.webp',scene.floor.toBuffer('image/webp',95))
 }
 await meadow('range',1280,576,.86/.28044,3730,1907)
 await meadow('field',1280,188,zoom,3730,1927)
 const cv=createCanvas(370,380),c=cv.getContext('2d')
 c.drawImage(await loadImage(project+'previews/monster-scale-v1/concepts.png'),78,60,370,380,0,0,370,380)
 fs.writeFileSync(src+'leaf.png',cv.toBuffer('image/png'))
}
export const files={range:'range.webp',field:'field.webp',leaf:'leaf.png'}
for(const [key,f] of Object.entries(files))img[key]=await loadImage(src+f)
