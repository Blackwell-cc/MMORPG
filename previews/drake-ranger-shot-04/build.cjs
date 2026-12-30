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
  drake:'../drake-ranger-sop-01/idle-02.png',
  archer:'../archer-stills-v1/a.png',
  hunter:'../archer-a-rig/hunter.png',
  mantles:'../archer-a-rig/mantles.png'
}
const src = Object.fromEntries(Object.entries(assets).map(([k,file])=>[k,inline('image/png',read(file))]))
const code = [
  'import * as A from "'+moduleURL(archer+'\nexport {joint,brush,profiles,scale,under,sleeve,trouser,boot,cloth,leather,glove,solve,track,shot,at,fingers,ends,tension};')+'"',
  'import {leanStride,StrideLean} from "'+moduleURL(lean)+'"',
  'const sources='+JSON.stringify(src),
  read('../drake-ranger-rig-03/parts.js'),read('shot.js'),read('review.js')
].join('\n')
const page = read('template.html').toString()
  .replace('FONT_SRC',inline('font/ttf',read('../../packages/client/public/art/v62/fonts/Prompt-SemiBold.ttf')))
  .replace('CODE_HERE',()=>code)
fs.mkdirSync(out,{recursive:true})
fs.writeFileSync(path.join(out,'index.html'),page)
console.log(path.join(out,'index.html'))
