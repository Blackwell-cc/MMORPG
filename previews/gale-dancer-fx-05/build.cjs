// Standalone review. Use the checked-in Assassin skeleton and motion without touching the game.
const fs=require('node:fs'),path=require('node:path')
const from=f=>path.resolve(__dirname,f)
const read=f=>fs.readFileSync(from(f),'utf8')
const url=(f,mime='image/png')=>'data:'+mime+';base64,'+fs.readFileSync(from(f)).toString('base64')
const pub='../../packages/client/public/art/'
const sprites={
 slime:url(pub+'v62/slime/slime.png'),
 gale:url('../gale-dancer-sop-01/idle-01.png'),
 approved:url('../assassin-concept/02-A-intermediate.png'),
 partsAtlas:url('../assassin-rig/parts.png'),
 shadow:url('../../art/final/warrior-v8/shadow.png')
}
const engine=read('../../packages/client/src/art/world/codex/assassin/assassin.mjs')
const end=engine.indexOf('// previews/assassin-rig/attack.mjs')
if(end<1)throw Error('Review the Assassin rig exports')
const js=engine.slice(0,end)+'\nconst sources='+JSON.stringify(sprites)+';\n'+read('../gale-dancer-rig-03/gale.js')+'\n'+read('../gale-dancer-attack-04/combo.js')+'\n'+read('wind.js')+'\n'+read('review.js').replace('// SCENE',()=>read('stage.js'))
const html=read('template.html').replace('FONT_DATA',()=>url(pub+'v62/fonts/Prompt-Medium.ttf','font/ttf')).replace('GROUND_DATA',()=>url(pub+'v64/ground/3-2.webp','image/webp')).replace('MODULE_DATA',()=>js)
fs.writeFileSync(path.resolve(process.argv[2]||from('review.html')),html)
