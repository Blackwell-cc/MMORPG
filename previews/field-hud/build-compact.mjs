// Package the review as one offline HTML including the font licence.
import {readFile,writeFile} from 'node:fs/promises';
const read=(name,enc='utf8')=>readFile(new URL(name,import.meta.url),enc);
const data=async(file,mime)=>'data:'+mime+';base64,'+(await read(file,null)).toString('base64');
let html=await read('compact.html'),screen=await read('screen.mjs');
for(const w of ['Medium','SemiBold']){
 const f='prompt/Prompt-'+w+'.ttf';html=html.replace(f,await data(f,'font/ttf'));
}
const assets={};
for(const f of ['meadow.png','icons.png','../../art/final/skill-vfx/ground.jpg','../../art/final/warrior-v8/idle.png','../../art/raw/warrior-v2/combo.png','../../art/final/warrior-preview/slime.png']){
 assets[f]=await data(f,f.endsWith('.jpg')?'image/jpeg':'image/png');
}
screen=screen.replace('im.src=src','im.src=embedded[src]').replace("const {mount}=await import('./compact.mjs');",'');
const hud=(await read('hud32.mjs')).replace('export function','function');
const compact=(await read('compact.mjs')).replace(/^import .*$/m,'').replace('export function','function');
const code='const embedded='+JSON.stringify(assets)+';\n'+hud+'\n'+compact+'\n'+screen;
html=html.replace('<script type="module" src="screen.mjs"></script>',()=>'<script type="module">'+code+'</script>');
html+='\n<!-- Prompt licence\n'+await read('prompt/OFL.txt')+'\n-->';
await writeFile(process.argv[2],html);
