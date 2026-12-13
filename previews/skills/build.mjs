import {readFile,writeFile} from 'node:fs/promises';
const read=(p,enc='utf8')=>readFile(new URL(p,import.meta.url),enc);
async function embed(s){
 for(const p of new Set(s.match(/(?:\.\.\/)+(?:[\w-]+\/)*[\w-]+\.(?:png|ttf)/g)||[]))
  s=s.replaceAll(p,'data:'+(p.endsWith('png')?'image/png':'font/ttf')+';base64,'+(await read(p,null)).toString('base64'));
 return s;
}
const js=(await Promise.all(['../warrior-skill-planner/catalog.mjs','../inventory/art.mjs','progression.mjs','rules.mjs','tree.mjs','app.mjs'].map(p=>read(p)))).join('\n').replace(/^import .*$/gm,'').replace(/^export /gm,'');
const ornament='data:image/svg+xml;base64,'+(await read('astrolabe.svg',null)).toString('base64');
let style40=await read('v40.css')+await read('layout41.css');
for(const f of ['icons41.png','classes41.png'])style40=style40.replace('./'+f,'data:image/png;base64,'+(await read(f,null)).toString('base64'));
const page=(await read('index.html')).replace('<link rel="stylesheet" href="layout41.css">','').replace('<link rel="stylesheet" href="tree.css">','').replace('<link rel="stylesheet" href="v40.css">','').replace('<link rel="stylesheet" href="style.css">',()=>'<style>STYLE</style>').replace('STYLE',await read('style.css')+(await read('tree.css')).replace('./astrolabe.svg',ornament)+style40).replace('<script type="module" src="app.mjs"></script>',()=>'<script type="module">'+js+'</script>');
await writeFile(process.argv[2],await embed(page)+'\n<!-- '+await read('../field-hud/prompt/OFL.txt')+' -->');
