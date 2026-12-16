// Rebuild the approved gate cutouts, terrain strips and minimap without editing v64.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {scene,fixtures,clear} from './study.mjs';
const root=new URL('../../',import.meta.url);
const output=new URL('art/final/meadow-gates-live/',root);
mkdirSync(output,{recursive:true});
const pw=createRequire(resolve(process.env.PLAYWRIGHT_DIR??fileURLToPath(new URL('../npc-motion-v71/',import.meta.url)),'package.json'));
const {chromium}=pw('playwright');
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH});
const items=[],files={};
function save(name,uri){
  assert(uri.startsWith('data:image/webp;base64,'));
  const bytes=Buffer.from(uri.split(',')[1],'base64');
  files[name]=createHash('sha256').update(bytes).digest('hex');
  writeFileSync(new URL(name,output),bytes);
  console.log(name,bytes.length);
}
try{
  const page=await browser.newPage();
  await page.goto(new URL('sheet.html',import.meta.url).href);
  // Inline images so the offline renderer may read back its own canvas.
  const data={};
  for(const file of ['passes.png','gates.png','../../packages/client/public/art/v62/warrior/idle.png',
    ...[...scene.art.tiles,...Object.values(scene.art.sprites),scene.art.shadow].filter(t=>t.atlas===undefined).map(t=>'../../packages/client/public/art/v64/'+t.file)]){
    if(data[file])continue;
    data[file]='data:image/'+file.split('.').pop()+';base64,'+readFileSync(new URL(file,import.meta.url)).toString('base64');
  }
  await page.evaluate(async data=>{
    for(const [file,url] of Object.entries(data)){
      const image=new Image();image.src=url;await image.decode();files.set(file,image);
    }
  },data);
  for(const [id,sheet,index,width,anchor,x,y,colliders] of fixtures){
    const name=id+'.webp';
    save(name,await page.evaluate(([file,i])=>{
      canvas.width=canvas.height=887;
      ctx.drawImage(files.get(file),887*i,0,887,887,0,0,887,887);
      return canvas.toDataURL('image/webp',.95);
    },[sheet+'.png',index]));
    items.push({id:'field-'+id,file:'gates/'+name,x,y,cell:[887,887],anchor,worldWidth:width,worldHeight:width,layer:'depth',colliders,shadow:scene.art.sprites[id].shadow});
  }
  const strips=[
    ['glade',[3840,2190],[3840,2484],50],['south',[5500,3470],[5500,4320],68],
    ['west',[1124,2160],[140,2140],64],['east',[7170,2100],[7540,2100],62]
  ];
  for(const [id,a,b,r] of strips){
    const x=Math.min(a[0],b[0])-110,y=Math.min(a[1],b[1])-110;
    const width=Math.abs(a[0]-b[0])+220,height=Math.min(4320-y,Math.abs(a[1]-b[1])+220);
    const name='path-'+id+'.webp';
    save(name,await page.evaluate(({x,y,width,height,a,b,r})=>{
      canvas.width=width;canvas.height=height;ctx.translate(-x,-y);trail(a,b,r);
      return canvas.toDataURL('image/webp',.91);
    },{x,y,width,height,a,b,r}));
    items.push({id:'path-'+id,file:'gates/'+name,x,y:y+height,cell:[width,height],anchor:[0,height],worldWidth:width,worldHeight:height,layer:'water',colliders:[],shadow:null});
  }
  save('meadow-01.webp',await page.evaluate(async s=>{
    canvas.width=1920;canvas.height=1080;
    await view(s,[0,0,1920,1080],[0,0,7680]);
    return canvas.toDataURL('image/webp',.94);
  },{...scene,name:'minimap'}));
}finally{await browser.close()}
writeFileSync(new URL('manifest.json',output),JSON.stringify({status:'approved',map:'meadow-01',source:'../../../previews/meadow-gate-study/',remove:[...clear],items,files},null,2)+'\n');
