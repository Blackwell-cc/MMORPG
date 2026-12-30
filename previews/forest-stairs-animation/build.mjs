import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const kit=JSON.parse(read('../../data/Monster/bosses/forest-stairs-01/boss.json'));
let pack='<script id="spec" type="application/json">'+JSON.stringify(kit)+'</script>';
for(const [key,file] of Object.entries({field:"field.jpg",queen:"../forest-stairs-boss/queen.png",warrior:"warrior.png"})){
 const mime=file.endsWith('.jpg')?'jpeg':'png';
 pack+='<script id="'+key+'" type="text/plain">data:image/'+mime+';base64,'+read(file).toString('base64')+'</script>';
}
write('board.html',read('page.html','utf8').replace('<!--ASSETS-->',()=>pack).replace('/*MOTION*/',()=>read('motion.js','utf8')));
