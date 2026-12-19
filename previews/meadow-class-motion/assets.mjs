import * as archer from '../../packages/client/src/art/world/codex/archer/archer.mjs'
import {cutOutfit,oak} from '../../packages/client/src/art/world/outfit03.mjs'
export async function load(){
  const art = '../../packages/client/public/art/'
  const files = {
    face:art+'v62/warrior/idle.png',parts:art+'v99g/rig.png',
    archer:'../archer-stills-v1/a.png',hunter:'../archer-a-rig/hunter.png',mantles:'../archer-a-rig/mantles.png',
    body:art+'outfit03/travelBody.png',legs:art+'outfit03/travelLegs.png',atlas:art+'outfit03/travelAtlas.png',
    band:art+'outfit03/oakBand.png',...Object.fromEntries(['bow','staff','book'].map(k=>[k,'../../art/proposals/meadow-class-drops/'+k+'.png']))
  }
  const images = {}
  for(const [name,url] of Object.entries(files)) {
    const im = new Image()
    im.src=url
    await im.decode()
    images[name]=im
  }
  images.tailor=archer.prepare(images,'forest')
  const {lower,pelvis,arm,chest} = cutOutfit(images)
  images.outfit03 = {
    head:c=>oak(c,images.band),
    legs(c,r){lower(c,r.far,1,true);lower(c,r.near,0,true);pelvis(c,r,true,true)},
    chest,arm:(c,r,s)=>arm(c,r[s],s==='left'?1:0,true)
  }
  return images
}
