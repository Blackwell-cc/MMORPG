// Read-only study. World pixels. The live town-gate link is never rewritten.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MEADOW_01 as field,TOWN_01,PROP_DEFS} from '../../packages/shared/src/data/maps.ts';
import {MEADOW_V64_PLACEMENTS as base} from '../../packages/shared/src/data/meadow-v64.generated.ts';
import {PLAYER} from '../../packages/shared/src/data/player.ts';
import {compileCollision,isBlocked,moveBody} from '../../packages/shared/src/rules/collision.ts';
import '../youngleaf-gate-plan/plan.js';
const read=file=>JSON.parse(readFileSync(new URL('../../'+file,import.meta.url)));
const {tracks,matrix}=globalThis.gatePlan;
assert.deepEqual(matrix[0],['n','ne','e']);
assert.equal(matrix[1][1],'c');
const routes=Object.fromEntries(tracks.map(t=>[t.id,t.path.map(p=>p.map(x=>x*4))]));
// Start south across the empty part of the clearing instead of detouring around it.
const south=[routes[1][0],[3840,2360],...routes[1].slice(8)];
function roundTurns(points){
  const out=[points[0]];
  for(let i=1;i<points.length-2;i++){
    const p=points[i];
    const cut=q=>p.map((v,k)=>v+.19*(q[k]-v));
    const a=cut(points[i-1]),b=cut(points[i+1]);
    for(let j=0;j<=8;j++){
      const t=j/8;
      out.push(p.map((v,k)=>(1-t)**2*a[k]+2*t*(1-t)*v+t*t*b[k]));
    }
  }
  return out.concat(points.slice(-2));
}
routes[1]=roundTurns(south);
routes.north=[...routes[9].slice(0,9),[5410,1880],[5390,1490],[5490,1060],[5940,945],[6280,1060],[6620,755],[6620,650]];
const cave=field.links.find(l=>l.id==='cave');
const original=field.links.find(l=>l.id==='town-gate');
assert.equal(original.to,'town-01');
assert([[6620,560],[5500,3990]].some(([x,y])=>x===original.x&&y===original.y));
assert.deepEqual([cave.x,cave.y,cave.to],[960,762,null]);
const townGate=TOWN_01.links.find(l=>l.to==='meadow-01');
assert.deepEqual([townGate.x,townGate.y,townGate.arrive.x,townGate.arrive.y],[6060,550,6060,785]);
const rect=(dx,dy,w,h)=>({shape:'rect',dx,dy,w,h});
export const fixtures=[
  // sprite sheet, cell, world width, anchor, art placement, estimated solids
  ['south','gates',0,720,[444,805],5500,4140,[rect(-198,-60,206,144),rect(198,-60,206,144)]],
  ['north','gates',1,558,[444,798],6620,566,[rect(0,-64,474,132)]],
  ['west','passes',0,537,[624,765],249,2088,[rect(-133,-94,176,166),rect(25,-130,195,87)]],
  ['east','passes',1,558,[321,805],7440,2056,[rect(143,-88,180,181),rect(-12,-137,160,90)]]
];
export const clear=new Set(['town-gate:6620:572','elm:5333:3992','bush:5335:4066','fern:5390:3965','rock:5660:4094','rock:5663:3802','elm:342:2272','bush:227:2281','birch:5466:4283','oak:5665:4285','oak:99:2194','oak:51:2307','oak:7595:2194','elm:7615:2307']);
const props=base.filter(p=>!clear.has([p.id,p.x,p.y].join(':')));
assert.equal(base.length-props.length,clear.size);
const defs={...PROP_DEFS}, art=read('packages/client/public/art/v64/manifest.json');
for(const [id,sheet,cell,worldWidth,anchor,x,y,colliders] of fixtures){
  defs[id]={id,label:id,height:worldWidth,colliders};
  props.push({id,x,y});
  art.sprites[id]={id,file:sheet+'.png',atlas:cell,cell:[887,887],anchor,worldWidth,worldHeight:worldWidth,layer:'depth',shadow:id==='south'?null:[worldWidth*.42,49]};
}
const w=compileCollision({...field,props,defs});
const r=PLAYER.bodyRadius;
for(const [id,points] of Object.entries(routes)){
  const [x,y]=points.at(-1),[ax,ay]=points.at(-2);
  const radius=id==='north'?48:56;
  assert(!isBlocked(w,x,y,radius),id+' ring');
  assert(Math.hypot(ax-x,ay-y)>radius+r);
  for(const path of [points,points.slice().reverse()]){
    for(let i=1;i<path.length;i++){
      const [a,b]=path[i-1],[c,d]=path[i];
      const n=Math.ceil(Math.hypot(c-a,d-b)/3);
      let p={x:a,y:b};
      for(let j=0;j<n;j++){
        const q=moveBody(w,p.x,p.y,(c-a)/n,(d-b)/n,r);
        assert(Math.hypot(q.x-a-(c-a)*(j+1)/n,q.y-b-(d-b)*(j+1)/n)<.01,id+' blocked near '+Math.round(p.x)+','+Math.round(p.y));
        p=q;
      }
    }
  }
  console.log('Clear approach and return',id,x,y);
}
export const scene={props,art,routes,town:TOWN_01.props,village:read('packages/client/public/art/v69/manifest.json'),townGate};
