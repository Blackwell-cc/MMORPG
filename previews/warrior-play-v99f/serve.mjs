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

// Room, inputs, rendering hooks and safety checks stay identical across art revisions.
export async function servePreview(version,port,profile,extensions=[],attachRoom){
  const label='UPCLASS-'+version,endpoint='/'+version.toLowerCase()+'-ready';
  const host='127.0.0.1';
  const url='http://'+host+':'+port;
  function show(){
    if(process.argv.includes('--open')&&process.platform==='win32'){
      spawn('explorer.exe',[url],{stdio:'ignore',windowsHide:true}).unref();
    }
  }
  if(process.argv.includes('--open')){
    const existing=await fetch(url+endpoint,{signal:AbortSignal.timeout(1200)}).catch(()=>null);
    if(existing?.ok&&(await existing.text())===label){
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
    name:'warrior-play-'+version,enforce:'pre',
    resolveId(id){
      if(id==='virtual:v99f')return review;
      if(id==='virtual:warrior-profile')return fileURLToPath(profile);
    },
    transform(src,id){
      id=id.replaceAll('\\','/');
      if(id.endsWith('/client/src/main.ts')){
        changed.add('entry');
        src=replaceOne(src,/async function createLink\(\)[\s\S]*?\n\}/g,
          `import {prepare} from 'virtual:v99f';
           import {FakeLink} from './fake/fake-link.ts';
           async function createLink(){
             await prepare();
             return new FakeLink({name:'Aster',lagMs:0});
           }`);
        return src.replace('if (import.meta.env.DEV) Object.assign(window','Object.assign(window');
      }
      const inject=(names,src)=>"import {"+names+"} from 'virtual:v99f';\n"+src;
      const edit=(pattern,body)=>{src=replaceOne(src,pattern,body)};
      if(id.endsWith('/art/world/warrior.ts')){
        changed.add('skin');
        edit(/    ctx\.save\(\);\s+ctx\.translate\(x, y\);/g,
          '    if (this.isSelf && drawSelf(this, ctx, frame, now, x, y)) return;\n$&');
        edit(/  tick\(now: number\): void \{/g,'$&\n    beforeTick(this,now);');
        edit(/    const pose = WARRIOR_POSES\[index\]!;/g,
          '    const sample=sampledBlade(this); if(sample)return sample;\n$&');
        edit(/    this\.action = a;/g,'$&\n    if(this.isSelf)logSwing(a);');
        return inject('drawSelf,beforeTick,sampledBlade,logSwing',src);
      }
      if(id.endsWith('/art/world/world.ts')){
        changed.add('effects');
        edit(/this\.drawWalkMarkers\(ctx, view, now\);/g,'$&\n    drawArea(ctx,this.players,now,CALM);');
        edit(/const foot = frame\.type === "run" \?/g,
          'const foot = !inRoll(now*1000) && frame.type === "run" ?');
        // The local rig draws both sides of the blade and the spinning seal.
        // Leave stock effects on other actors and preserve the sound triggers.
        edit(/const charging = (.+)\.filter\(\(p\) => p\.action\?\.kind/g,
          'const charging = $1.filter((p) => !p.isSelf && p.action?.kind');
        edit(/if \(p\.samples\.length\) paintBlade\(/g,
          'if (!p.isSelf && p.samples.length) paintBlade(');
        edit(/this\.drawBladeFront\(ctx, p, now\);/g,'if (!p.isSelf) $&');
        edit(/this\.effects\.push\(\{\s+type: "slash",/g,'if (!p.isSelf) $&');
        return inject('drawArea,inRoll',src);
      }
      if(id.endsWith('/logic/action-gate.ts')){
        changed.add('cut');
        edit(/this\.cutAt = arrival;/g,
          '$& this.comboIndex=null;this.comboEndsAt=-Infinity;');
        edit(/if \(!move\) return undefined;\s+this\.actionEndsAt = Math\.max/g,
          'if(!move)return undefined; if(e.startedAt<=this.cutAt)return move; this.actionEndsAt = Math.max');
        return src;
      }
      if(id.endsWith('/scenes/FieldScene.ts')){
        changed.add('prediction');
        edit(/this\.stepSelf\(dir, delta, now, speedScale\);/g,
          'driving(dir,canMove && speedScale>0); this.stepSelf(dir, delta, now, speedScale * pace(GAME_RULES.walkSpeed));');
        edit(/const plan = this\.gate\.plan\(kind,/g,'if(inRoll(now))return false;\n    $&');
        edit(/this\.cutAttackForDash\(now\);/g,'$& leap(now,dir);this.queuedSwing=undefined;this.basicQueuedAt=-Infinity;');
        edit(/if \(!this\.link\.sendAttack\(msg\)\)/g,
          'msg.reviewContinuation=kind==="basic"&&chain.active(now)&&plan.comboIndex>0;\n    $&');
        edit(/const startLocal = now \+ plan\.waitMs;/g,'const startLocal=chain.start;');
        edit(/this\.world\.playSwing\(\{ \.\.\.q\.spec,/g,
          '$& elapsedMs: Math.max(0,performance.now()-q.at),');
        edit(/this\.gate\.sent\(requestId, plan\);/g,'$& chain.accept(plan,now);');
        edit(/if \(skillPressed === GAME_RULES\.skillMoveId\) \{/g,'$& chain.reset();');
        edit(/clickQueued \|\| pointer\.leftButtonDown\(\)/g,'$& || chain.active(now)');
        edit(/q\.spec = this\.swingSpecFor\(move, \{ kind,/g,
          'if(e.angle!==undefined)q.angle=e.angle;\n      $&');
        return inject('pace,driving,chain,leap,inRoll',src);
      }
      if(id.endsWith('/fake/fake-link.ts')){
        changed.add('local');
        src="const soloReview=new URLSearchParams(location.search).get('solo')==='1';\n"+src;
        edit(/this\.players\.set\(BUDDY,/g,'if(!soloReview&&!practice) this.players.set(BUDDY,');
        edit(/this\.tickBuddy\(now, dt\);/g,'if(!soloReview&&!practice) this.tickBuddy(now, dt);');
        edit(/this\.knockDown\(BUDDY, now\);/g,'if(!soloReview&&!practice) $&');
        edit(/i <= MONSTER_COUNT/g,'!soloReview && i <= (practice?dummyOffsets.length:MONSTER_COUNT)');
        edit(/const \{ x, y \} = at;\s+this\.monsters\.set/g,
          'const [ox,oy]=practice?dummyOffsets[Number(id.slice(1))-1]:[0,0];\n'+
          '    const {x,y}=practice?{x:SPAWN.x+ox,y:SPAWN.y+60+oy}:at;\n    this.monsters.set');
        edit(/    if \(brain\.slam\) \{/g,'    if(practice)return;\n$&');
        edit(/    this\.dashing = \{ dir:/g,'    interrupt(this,now);\n$&');
        edit(/    if \(kind === "basic" \? now - this\.lastBasicAt[\s\S]*?(?=\r?\n  \}\r?\n\r?\n  pickup\()/g,
          '    simulate(this,me,msg,kind,now,SELF,SELF_ID,sweep);');
        edit(/let walkDt = dt;/g,'let walkDt = dt * pace(WALK_SPEED) * (busy(this,now)?GAME_RULES.attackMoveFactor:1);');
        return inject('pace,simulate,interrupt,busy,sweep,practice,dummyOffsets',src);
      }
    }
  };
  const bundle=await build({
    root:client,configFile:false,publicDir:false,logLevel:'error',plugins:[overlay,...extensions],
    build:{write:false,copyPublicDir:false,reportCompressedSize:false,assetsInlineLimit:0}
  });
  if(changed.size!==6)throw Error('Incomplete preview build');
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
      if(key===endpoint)return res.writeHead(200,{'Content-Type':'text/plain'}).end(label);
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
  attachRoom?.(server,url);
  server.listen(port,host,()=>{console.log(label+' '+url);show()});
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  await servePreview('V99f',Number(process.env.V99F_PORT||5201),new URL('profile.mjs',import.meta.url));
}
