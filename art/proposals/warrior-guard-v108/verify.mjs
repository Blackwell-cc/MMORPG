// Node 24. No client checkout, no server, no database. Use --pair only with trusted code.
// Compare a client tree and shared definitions directly from Git, without a merge.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {posix} from 'node:path';
import {build} from 'esbuild';
import * as art from './guard-v108.mjs';
import * as source from './entry.mjs';
import './build.mjs';

const cwd=fileURLToPath(new URL('../../../',import.meta.url));
const read=p=>readFileSync(cwd+p,'utf8').replaceAll('\r\n','\n');
const manifest=JSON.parse(read('previews/warrior-play-v108/manifest.json'));
const sha=s=>createHash('sha256').update(s).digest('hex');
const files=[...manifest.modules,...manifest.dependencies];
assert.equal(files.length,7);
for(const f of [...files,...manifest.portable])assert.equal(sha(read(f.path)),f.sha256,f.path);
const standalone=read(manifest.portable[0].path);
assert.doesNotMatch(standalone,/\b(document|window|performance|process|fetch|makeWard|mitigate|Date)\b|Math\.random|^import /m);
assert.deepEqual(Object.keys(art),Object.keys(source));
assert.deepEqual(art.times.map(t=>Math.round(1000*t)),manifest.cast.timesMs);
art.warmGuard();
assert.deepEqual(art.shimmer(),source.shimmer());
const points=(strike,face)=>Array.from({length:16},(_,bits)=>strike.point({x:931,y:300,face},bits,.228*1.23));
function compare(other){
  for(const k of ['id','moveId','wind','impact','durationS','lightS','burstS','shake','harmless','cues','labelS']){
    assert.deepEqual(other[k],art.guardStrike[k],k);
  }
  for(const t of [...art.times,.105,.346,.534,.856,1.19,1.43,1.53]){
    assert.deepEqual(other.pose(t,1,false),art.guardStrike.pose(t));
    for(const calm of [false,true])assert.equal(other.label(t,calm),art.guardStrike.label(t,calm));
  }
  for(const face of [-1,1])assert.deepEqual(points(other,face),points(art.guardStrike,face));
}
compare(source.guardStrike);
const view={x:130,y:200,start:4,until:14,rank:5};
for(const layer of ['ground','front']){
  for(const t of [3,14,14.5])art.paintWard(null,layer,t,view);
  art.paintWard(null,layer,6,{...view,rank:0});
}
console.log('PASS source hashes, no application imports, audio, motion, mirrored equipment, inactive and expired wards');

const git=(...args)=>execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:8<<20});
const ref=name=>git('rev-parse','--verify','--end-of-options',name+'^{commit}').trim();
const base='packages/client/src/art/world/';
const dir=base+'codex/warrior-v99g/';
const shared='packages/shared/src/data/warrior.ts';
async function pair(client,server){
  const show=(commit,p)=>git('show',commit+':'+p).replaceAll('\r\n','\n');
  for(const f of files){
    const path=dir+f.path.slice('previews/'.length),copy=show(client,path);
    assert([copy,copy.slice(copy.indexOf('\n')+1)].some(s=>sha(s)===f.sha256),'Stale client copy: '+path);
  }
  const table=show(server,shared);
  assert(table.includes('WARRIOR_GUARD_BUFF'),'G5.16 DEF table missing from server ref');
  const entry=base+'warrior-strikes.ts';
  const bundle=await build({
    stdin:{contents:`export {strikeOf} from "${entry}";export {WARRIOR_GUARD,warriorGuardBuff} from "${shared}";`},
    write:false,treeShaking:true,bundle:true,platform:'browser',format:'esm',target:'es2022',
    plugins:[{name:'read-committed-visuals',setup(b){
      b.onResolve({filter:/.*/},({path,importer})=>{
        const id=path.startsWith('@upclass/shared/')?path.replace('@upclass/shared/','packages/shared/src/'):
          path.startsWith('.')?posix.join(posix.dirname(importer),path):path;
        if(!id.startsWith(base)&&!id.startsWith('packages/shared/src/'))throw Error(id);
        return {path:id,namespace:'snapshot'};
      });
      b.onLoad({filter:/.*/,namespace:'snapshot'},({path})=>({
        contents:show(path.startsWith(base)?client:server,path),loader:path.endsWith('.ts')?'ts':'js'
      }));
    }}]
  });
  const code=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'));
  const move=code.WARRIOR_GUARD,beat=move.beats[0];
  assert.deepEqual([0,beat.swingAtMs,beat.atMs,move.durationMs],manifest.cast.timesMs);
  assert.equal(move.targeting,'self');assert.equal(beat.damage,0);
  compare(code.strikeOf(move.moveId));
  const ranks=Array.from({length:5},(_,i)=>code.warriorGuardBuff(i+1));
  assert.deepEqual(ranks.map(r=>r.defPct),[10,15,20,25,30]);
  assert.deepEqual(ranks.map(r=>r.durationMs),[8000,8000,8000,8000,10000]);
  console.log('PASS G5.19 '+client.slice(0,7)+' and G5.16 '+server.slice(0,7)+' V108 art + five ranks (offline contract only)');
}
if(process.argv[2]==='--pair'){
  await pair(ref(process.argv[3]||'HEAD'),ref(process.argv[4]||process.argv[3]||'HEAD'));
}
