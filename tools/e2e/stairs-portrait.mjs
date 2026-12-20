// G6.53 static equipment reference. Run with the current client.
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
const root=resolve(process.env.UPCLASS_GAME_ROOT||process.cwd()), req=createRequire(resolve(root,'package.json'));
const {chromium}=req(process.env.UPCLASS_PLAYWRIGHT||'playwright');
const {createServer}=await import(pathToFileURL(req.resolve('vite')));
const server=await createServer({root:root+'/packages/client',server:{host:'127.0.0.1',port:18228,strictPort:true,hmr:false},logLevel:'error'});
await server.listen();
const b=await chromium.launch(process.env.UPCLASS_PLAYWRIGHT?{channel:'msedge'}:{});
try{
const p=await b.newPage({viewport:{width:1536,height:1160}});
p.on("pageerror",e=>console.log(e.message.slice(0,100)));
await p.route('**/pose',route=>route.fulfill({contentType:'text/html',body:'<body style="margin:0;background:#fff4d9"><canvas width=1536 height=1160></canvas></body>'}));
await p.addInitScript(()=>{globalThis.process={env:{}};globalThis.__name=f=>f});
await p.goto('http://127.0.0.1:18228/pose');
await p.evaluate(async entry=>{
const load=f=>import('/src/art/world/'+f+'.ts');
const {ArcherArt}=await load('archer-art'),{MageArt}=await load('mage-art'),{lookBits}=await import('/src/logic/warrior-look.ts');
const {outfitReady}=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/outfit-layers.ts')).name);
const {ITEM}=await import(entry);
const img={};for(const [k,v] of Object.entries({idle:'v62/warrior/idle.png',rig:'v99g/rig.png',wolfShield:'v93-extra/azure-wolf-shield.png'})){const i=new Image();i.src='/art/'+v;await i.decode();img[k]=i}
const m=new MageArt(),a=new ArcherArt();a.set('archer',true);m.set('mage',true);
const c=document.querySelector('canvas').getContext('2d');
const wait=()=>new Promise(ok=>setTimeout(ok,45));
for(const row of [0,1])for(const i of [0,1,2]){
  const bits=lookBits({head:row?'fs-slate-helm':'fs-maple-band',body:row?'fs-slate-vest':'hw-scarlet-mantle',legs:row?'fs-slate-legs':'fs-maple-legs',
    'right-hand':i===2?undefined:'fs-'+(row?'solar':'ember')+(i===0?'-blade':'-staff'),'left-hand':row?['fs-tide-wall','fs-tide-book','fs-solar-bow'][i]:[undefined,ITEM.puffcapBook,'fs-ember-bow'][i]});
  for(let n=0;!outfitReady(bits);n++){if(n>200)throw Error('outfit timeout');await wait()}
  c.save();c.translate(512*i+55,18+row*580);
  if(i===2){for(let n=0;!a.drawPortrait(c,img,bits);n++){if(n>200)throw Error('archer timeout');await wait()}}
  else for(let n=0;!m.drawPortrait(c,img,bits,i===1);n++){if(n>200)throw Error("mage timeout");await wait()}
  c.restore();
}
},'/@fs/'+resolve(root,'packages/shared/src/data/items.ts').replaceAll('\\','/'));
await p.screenshot({path:resolve(process.argv[2] || 'stairs-portrait.png')});
}finally{await b.close();await server.close()}
