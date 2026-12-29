import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname} from 'node:path'
process.chdir(dirname(fileURLToPath(import.meta.url)))
const read=p=>fs.readFileSync(p,'utf8').trim()
const data=(p,type)=>'data:'+type+';base64,'+fs.readFileSync(p).toString('base64')
const fonts='../../../packages/client/public/art/v62/fonts/'
const src=['const mapSrc="'+data('../../../previews/wind-rise/overview.jpg','image/jpeg')+'";',read('atlas.js'),'const sheet="'+data('../monsters.png','image/png')+'";','const specs='+JSON.stringify(JSON.parse(read('../catalog.json')).monsters)+';',...['engine','draw','stage','main'].map(s=>read(s+'.js'))].join('\n')
fs.writeFileSync('wind-rise.html',read('page.html').replace('FONTDATA',data(fonts+'Prompt-SemiBold.ttf','font/ttf')).replace('/*SOURCE*/',()=>src)+'\n<!-- '+read(fonts+'Prompt-OFL.txt').replaceAll('--','—').replace(/[ \t]+$/gm,'')+' -->\n')
