import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { compileCollision, moveBody, isBlocked } from '../../packages/shared/src/rules/collision.ts';
import { W,H, CW,CH,sharp,read,save,out,proof,blocksOf,gap,xy } from './common.mjs';
import { knots, paths } from './routes.mjs';

const m=read(out+'manifest.json'), props=read(out+m.placement), defs=read(out+m.definitions);
const map=read(out+'map.json');
const blocks=blocksOf(props,defs);
const world=compileCollision({...map,props},defs);
const files=readdirSync(out,{recursive:true}).filter(p=>statSync(join(out,p)).isFile());
const report={
  map:m.id, world:[W,H], ground:m.tiles.length, sources:new Set(Object.values(m.sprites).map(s=>s.file)).size,
  definitions:Object.keys(defs).length, placements:props.length, colliders:blocks.length,
  files:files.length, bytes:files.reduce((n,f)=>n+statSync(join(out,f)).size,0),
};
assert.equal(blocks.length,world.circles.length+world.rects.length);
assert.deepEqual([map.width,map.height],[W,H]);
assert.equal(map.paintedInGround,false);
assert.deepEqual(map.spawn,m.spawn);
assert.equal(m.tiles.length,48);
assert.deepEqual(Object.keys(defs).sort(),Object.keys(m.sprites).sort());
assert.deepEqual(new Set(props.map(p=>p.id)),new Set(Object.keys(defs)));
assert(!map.links?.length && !m.links?.length);
for(const p of props) assert(p.x>=0&&p.y>=0&&p.x<=W&&p.y<=H&&Number.isInteger(p.x)&&Number.isInteger(p.y));
const locations=new Set();
for(const t of m.tiles){
  assert(t.x%CW===0 && t.y%CH===0 && t.x>=0 && t.x<W && t.y>=0 && t.y<H);
  locations.add(t.x+','+t.y);
  const info=await sharp(out+t.file).metadata();
  assert.deepEqual([info.width,info.height],t.cell);
  assert.deepEqual([t.worldWidth,t.worldHeight],[CW,CH]);
  assert.equal(info.format,'webp');
}
assert.equal(locations.size,m.tiles.length);
const seen=new Set();
for(const s of [...Object.values(m.sprites),m.shadow,m.minimap]){
  assert(s.anchor.every((n,i)=>n>=0 && n<s.cell[i]));
  if(s.layer){
    assert(['water','deck','depth'].includes(s.layer));
    assert.deepEqual(s.colliders,defs[s.id].colliders);
    assert.equal(s.worldHeight,defs[s.id].height);
  }
  if(seen.has(s.file))continue;
  seen.add(s.file);
  const img=sharp(out+s.file);
  const {width:w,height:h,hasAlpha}=await img.metadata();
  assert.deepEqual([w,h],s.cell);
  if(s===m.minimap) continue;
  assert(hasAlpha,s.id);
  if(!s.sourceRect)continue;
  const {data}=await img.extractChannel('alpha').raw().toBuffer({resolveWithObject:true});
  assert(data.some(x=>x===255),s.id);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    if(i<4||i>=w-4||j<4||j>=h-4)assert.equal(data[j*w+i],0,s.id+' gutter');
  }
  if(s.id==='root-arch') assert.equal(data[s.anchor[1]*w+s.anchor[0]],0,'opening');
}
const data=read(out+m.paths);
assert.deepEqual(data.knots,knots);
const trail=await sharp(out+data.mask).greyscale().raw().toBuffer();
assert.equal(trail.length,W*H);
const clearance=(x,y)=>blocks.reduce((d,b)=>Math.min(d,gap(x,y,b)),Infinity);
report.spawnClearance=Math.floor(clearance(map.spawn.x,map.spawn.y));
assert(report.spawnClearance>=map.spawn.clearRadius);
for(const [x,y,r] of m.clearings)assert(clearance(x,y)>=r);
let minimum=Infinity, step=0;
for(const path of paths) for(const [i,[x,y]] of path.entries()){
  assert(trail[Math.round(y)*W+Math.round(x)]>128,'trail mask');
  if(i)step=Math.max(step,Math.hypot(x-path[i-1][0],y-path[i-1][1]));
  for(const b of blocks)if(Math.abs(b.x-x)<600&&Math.abs(b.y-y)<480)minimum=Math.min(minimum,gap(x,y,b));
}
report.pathClearanceLowerBound=Math.floor(minimum-step/2);
assert(report.pathClearanceLowerBound>=48);
report.paths=paths.length;
report.landmarks=m.landmarks.length;
report.clearings=m.clearings.length;

// Reachable fraction on a conservative 4 px grid. Inflate by a half-diagonal so that any
// step between adjacent cell centres fits even where the collision boundary grazes a corner.
function flood(radius){
  const pitch=4, w=W/pitch, h=H/pitch, mask=new Uint8Array(w*h), queue=new Uint32Array(w*h);
  const pad=radius+Math.SQRT2*pitch/2;
  for(const b of blocks){
    const dx=(b.r??b.w/2)+pad,dy=(b.r??b.h/2)+pad;
    for(let y=Math.max(0,Math.floor((b.y-dy)/pitch));y<Math.min(h,(b.y+dy)/pitch);y++)
      for(let x=Math.max(0,Math.floor((b.x-dx)/pitch));x<Math.min(w,(b.x+dx)/pitch);x++)
        if(gap(pitch*x+2,pitch*y+2,b)<=pad)mask[y*w+x]=1;
  }
  const at=(x,y)=>Math.floor(y/pitch)*w+Math.floor(x/pitch);
  const start=at(map.spawn.x,map.spawn.y);
  assert.equal(mask[start],0);
  for(let i=0;i<w;i++)assert(mask[i] && mask[(h-1)*w+i]);
  for(let i=0;i<h;i++)assert(mask[i*w] && mask[(i+1)*w-1]);
  let first=0,last=1;queue[0]=start;mask[start]=2;
  while(first<last){
    const i=queue[first++];
    for(const j of [i-1,i+1,i-w,i+w]) if(!mask[j]){mask[j]=2;queue[last++]=j;}
  }
  for(const p of m.landmarks)assert.equal(mask[at(p.x,p.y)],2,p.id);
  for(const [x,y] of m.clearings) assert.equal(mask[at(x,y)],2);
  assert(last/(w*h)>.7);
  return +(last*100/(w*h)).toFixed(2);
}
report.reachablePercent4px={};
for(const r of [16,22]){
  report.reachablePercent4px[r]=flood(r);
  for(const p of m.landmarks)assert(!isBlocked(world,p.x,p.y,r),p.id);
  for(const path of paths){
    for(let i=1;i<path.length;i++){
      const [x,y]=path[i-1], [u,v]=path[i];
      const p=moveBody(world,x,y,u-x,v-y,r);
      assert(Math.hypot(p.x-u,p.y-v)<.01);
    }
  }
  for(const [x,y] of [[280,718],[905,204],[811,209],[1431,444],[895,340]]){
    assert(isBlocked(world,...xy(x,y),r),'expected obstacle '+x+','+y);
  }
  for(const [x,y,u,v] of [[860,222,860,143],[806,318,983,318],[443,258,443,330],
    [1080,230,1080,386],[332,800,332,768]]){
    const [i,j]=xy(x,y),[a,b]=xy(u,v), p=moveBody(world,i,j,a-i,b-j,r);
    assert(Math.hypot(p.x-a,p.y-b)<.01,'crossing '+x+','+y);
  }
}
report.checked='V64 geometry, placement, alpha, layer order keys, trail mask, flood, shared collision and moveBody at radii 16/22. No live game or portal changes.';
save(proof+'checks.json',report);
console.log(report);
