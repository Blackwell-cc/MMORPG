import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const kit=JSON.parse(read('../../data/Monster/bosses/hollowwood-01/boss.json'));
let pack='<script id="spec" type="application/json">'+JSON.stringify(kit)+'</script>';
for(const key of ['field','poses','warrior'])pack+='<script id="'+key+'" type="text/plain">data:image/png;base64,'+read(key+'.png').toString('base64')+'</script>';
write('board.html',read('page.html','utf8').replace('<!--ASSETS-->',()=>pack).replace('/*MOTION*/',()=>read('motion.js','utf8')));
