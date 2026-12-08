import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const folder=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(folder,'../..');
const assets={};for(const name of ['combo','between','slime','locomotion'])assets[name]='data:image/png;base64,'+(await readFile(path.join(root,name==='locomotion'?'art/final/warrior-v4':name==='slime'?'art/final/warrior-preview':'art/raw/warrior-v2',name+'.png'))).toString('base64');
const sim=(await readFile(path.join(folder,'sim.mjs'),'utf8')).replaceAll('export ','');
const app=(await readFile(path.join(folder,'app.mjs'),'utf8')).replace(/^import .*\r?\n/,'');
const html=(await readFile(path.join(folder,'index.html'),'utf8')).replace('__ASSET_DATA__',JSON.stringify(assets)).replace('__SIM_CODE__',sim).replace('__APP_CODE__',app);
await mkdir(path.join(folder,'dist'),{recursive:true});await writeFile(path.join(folder,'dist/index.html'),html);
const deliverIndex=process.argv.indexOf('--deliverable');if(deliverIndex>=0){const dest=process.argv[deliverIndex+1];await mkdir(path.dirname(dest),{recursive:true});await writeFile(dest,html);}
console.log('Built standalone Warrior preview: '+path.join(folder,'dist/index.html')+' ('+Math.round(Buffer.byteLength(html)/1024)+' KB)');
