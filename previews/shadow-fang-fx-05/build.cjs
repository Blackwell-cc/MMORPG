// Standalone review. Use the checked-in Assassin skeleton and motion without touching the game.
const fs=require('node:fs'),path=require('node:path')
const from=f=>path.resolve(__dirname,f)
const read=f=>fs.readFileSync(from(f),'utf8')
const url=(f,mime='image/png')=>'data:'+mime+';base64,'+fs.readFileSync(from(f)).toString('base64')
const pub='../../packages/client/public/art/'
const sprites={
 slime:url(pub+'v62/slime/slime.png'),
 fang:url(pub+'assassin-career/shadow-fang.webp','image/webp'),
 approved:url('../assassin-concept/02-A-intermediate.png'),
 partsAtlas:url('../assassin-rig/parts.png'),
 shadow:url('../../art/final/warrior-v8/shadow.png')
}
const engine=read('../../packages/client/src/art/world/codex/assassin/assassin.mjs')
const end=engine.indexOf('function whirl(')
if(end<1)throw Error('Review the Assassin rig exports')
const js=engine.slice(0,end)+'\nconst sources='+JSON.stringify(sprites)+';\n'+read('../shadow-fang-rig-03/motion.js')+'\n'+read('../shadow-fang-rig-03/fang.js')+'\n'+read('../shadow-fang-attack-04/combo.js')+'\n'+read('venom.js')+'\n'+read('review.js').replace('// SCENE',()=>read('stage.js'))
new (async()=>{}).constructor(js)
const html=read('template.html').replace('FONT_DATA',()=>url(pub+'v62/fonts/Prompt-Medium.ttf','font/ttf')).replace('GROUND_DATA',()=>url(pub+'v64/ground/3-2.webp','image/webp')).replace('MODULE_DATA',()=>js)
fs.writeFileSync(path.resolve(process.argv[2]||from('review.html')),html)
