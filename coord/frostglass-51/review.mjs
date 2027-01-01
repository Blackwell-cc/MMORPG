import fs from 'node:fs'
const dir=f=>new URL(f,import.meta.url), read=f=>fs.readFileSync(dir(f),'utf8')
const groups=JSON.parse(read('profiles.json')), {result}=JSON.parse(read('drops.json'))
if(groups.length!==6 || groups.some((g,i)=>g.name!==result[i].name))throw Error('Mismatched drops')
fs.writeFileSync(dir('review.html'),read('template.html').replace('%%DATA%%',JSON.stringify({groups,result})))
