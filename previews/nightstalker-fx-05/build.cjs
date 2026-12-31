// Node 24. Bundle only at review time, always from the checked-out client.
const fs = require('node:fs')
const path = require('node:path')
const {stripTypeScriptTypes} = require('node:module')
const out = path.resolve(process.argv[2] || path.join(__dirname,'dist'))
const read = file => fs.readFileSync(path.resolve(__dirname,file))
const inline = (mime,b) => 'data:'+mime+';base64,'+b.toString('base64')
const moduleURL = code => inline('text/javascript', Buffer.from(code))
const world = '../../packages/client/src/art/world/'
const lean = stripTypeScriptTypes(read(world+'stride-lean.ts').toString())
const archer = read(world+'codex/archer/archer.mjs').toString()
const assets = {
  night:'../nightstalker-sop-01/idle-01.png',
  archer:'../archer-stills-v1/a.png',
  hunter:'../archer-a-rig/hunter.png',
  mantles:'../archer-a-rig/mantles.png'
}
const src = Object.fromEntries(Object.entries(assets).map(([k,file])=>[k,inline('image/png',read(file))]))
// Keep the live Archer painter unchanged. Let a two-hand prop paint both grips.
const hook='glove3(r.left, true, true);'
if(archer.split(hook).length!==2)throw Error('Check Archer grip hook')
const reviewArcher=archer.replace(hook,'if(!layers?.twoHands) '+hook)
const mantleHook='if (!layers?.chest) mantle(c, img, r, k.shoulders);'
if(reviewArcher.split(mantleHook).length!==2)throw Error('Check mantle hook')
const code = [
  'import * as A from "'+moduleURL(reviewArcher.replace(mantleHook,mantleHook+' layers?.clothes?.(c,r);')+'\nexport {joint,brush,fist,hunter,profiles,scale,under,sleeve,trouser,boot,cloth,leather,glove};')+'"',
  'import {leanStride,StrideLean} from "'+moduleURL(lean)+'"',
  'const sources='+JSON.stringify(src),
  read('../nightstalker-rig-03/parts.js'),read('../nightstalker-shot-04/shot.js'),read('effects.js'),read('review.js')
].join('\n')
const page = read('template.html').toString()
  .replace('FONT_SRC',inline('font/ttf',read('../../packages/client/public/art/v62/fonts/Prompt-SemiBold.ttf')))
  .replace('CODE_HERE',()=>code)
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(path.join(out,'index.html'),page)
console.log(path.join(out,'index.html'))
