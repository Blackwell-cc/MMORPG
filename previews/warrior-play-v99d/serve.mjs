// Local art review. Compile the project's real Phaser client in memory.
// All edits are confined to this build. No live endpoint or account is used.
import {build} from 'vite';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {extname,resolve,sep} from 'node:path';
import {createServer} from 'node:http';
import {readFile,realpath} from 'node:fs/promises';

const client=fileURLToPath(new URL('../../packages/client/',import.meta.url));
const review=fileURLToPath(new URL('review.mjs',import.meta.url));
const port=Number(process.env.V99D_PORT||5199);
const host='127.0.0.1';
const url='http://'+host+':'+port;
function show(){
  if(process.argv.includes('--open')&&process.platform==='win32'){
    spawn('explorer.exe',[url],{stdio:'ignore',windowsHide:true}).unref();
  }
}
if(process.argv.includes('--open')){
  const existing=await fetch(url+'/v99d-ready',{signal:AbortSignal.timeout(1200)}).catch(()=>null);
  if(existing?.ok&&(await existing.text())==='UPCLASS-V99d'){
    show();process.exit(0);
  }
}
const changed=new Set();
function replaceOne(src,pattern,value){
  const match=src.match(pattern);
  if(!match||match.length!==1)throw Error('Preview hook needs updating: '+pattern);
  return src.replace(pattern,value);
}
const overlay={
  name:'warrior-play-v99d',enforce:'pre',
  resolveId(id){if(id==='virtual:v99d')return review},
  transform(src,id){
    id=id.replaceAll('\\','/');
    if(id.endsWith('/client/src/main.ts')){
      changed.add('entry');
      src=replaceOne(src,/async function createLink\(\)[\s\S]*?\n\}/g,
        `import {prepare} from 'virtual:v99d';
         import {FakeLink} from './fake/fake-link.ts';
         async function createLink(){
           await prepare();
           return new FakeLink({name:'Aster',lagMs:0});
         }`);
      return src.replace('if (import.meta.env.DEV) Object.assign(window','Object.assign(window');
    }
    if(id.endsWith('/art/world/warrior.ts')){
      changed.add('skin');
      const point=/    ctx\.save\(\);\s+ctx\.translate\(x, y\);/g;
      return "import {drawSelf} from 'virtual:v99d';\n"+replaceOne(src,point,
        '    if (this.isSelf && drawSelf(this, ctx, frame, now, x, y)) return;\n$&');
    }
    // Both the predictor and the local simulator must travel the same distance.
    if(id.endsWith('/scenes/FieldScene.ts')){
      changed.add('prediction');
      return "import {pace} from 'virtual:v99d';\n"+replaceOne(src,
        /this\.stepSelf\(dir, delta, now, speedScale\);/g,
        'this.stepSelf(dir, delta, now, speedScale * pace(GAME_RULES.walkSpeed));');
    }
    if(id.endsWith('/fake/fake-link.ts')){
      changed.add('local');
      // Let the reviewer inspect footwork in the same meadow without interruptions.
      // ?hunt=1 retains the standard simulated companion and slime population.
      src="const soloReview=new URLSearchParams(location.search).get('hunt')!=='1';\n"+src;
      src=replaceOne(src,/this\.players\.set\(BUDDY,/g,'if(!soloReview) this.players.set(BUDDY,');
      src=replaceOne(src,/this\.tickBuddy\(now, dt\);/g,'if(!soloReview) this.tickBuddy(now, dt);');
      src=replaceOne(src,/i <= MONSTER_COUNT/g,'!soloReview && i <= MONSTER_COUNT');
      return "import {pace} from 'virtual:v99d';\n"+replaceOne(src,/let walkDt = dt;/g,'let walkDt = dt * pace(WALK_SPEED);');
    }
  }
};
const bundle=await build({
  root:client,configFile:false,publicDir:false,logLevel:'error',plugins:[overlay],
  build:{write:false,copyPublicDir:false,reportCompressedSize:false,assetsInlineLimit:0}
});
if(changed.size!==4)throw Error('Incomplete preview build');
const files=new Map();
for(const item of [bundle].flat().flatMap(b=>b.output)){
  files.set('/'+item.fileName,item.type==='chunk'?item.code:item.source);
}
if(!files.has('/index.html'))throw Error('Missing client entry');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css',
  '.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml',
  '.ttf':'font/ttf','.woff':'font/woff','.woff2':'font/woff2','.ogg':'audio/ogg','.mp3':'audio/mpeg','.wav':'audio/wav'};
const publicArt=await realpath(resolve(client,'public/art'));
const server=createServer(async(req,res)=>{
  try{
    if(req.headers.host!==host+':'+port||!['GET','HEAD'].includes(req.method))return res.writeHead(403).end();
    const path=decodeURIComponent(new URL(req.url,url).pathname);
    const key=path==='/'?'/index.html':path;
    if(key==='/favicon.ico')return res.writeHead(204).end();
    if(key==='/v99d-ready')return res.writeHead(200,{'Content-Type':'text/plain'}).end('UPCLASS-V99d');
    const mime=types[extname(key)];
    let body=files.get(key);
    if(!body&&mime&&key.startsWith('/art/')){
      const asset=await realpath(resolve(publicArt,key.slice(5)));
      if(!asset.startsWith(publicArt+sep))throw Error('outside public art');
      body=await readFile(asset);
    }
    if(!mime||!body)throw Error('not found');
    res.writeHead(200,{'Content-Type':mime,'Cache-Control':key==='/index.html'?'no-store':'private, max-age=600',
      'X-Content-Type-Options':'nosniff','Content-Security-Policy':"connect-src 'self' data: blob:; frame-ancestors 'none'"});
    res.end(req.method==='HEAD'?undefined:body);
  }catch{res.writeHead(404).end()}
});
server.listen(port,host,()=>{console.log('UPCLASS-V99d '+url);show()});
