// Rebuild the display geometry of two views from the same plan and native atlas.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import '../youngleaf-gate-plan/plan.js';

const configURL = new URL('../../data/World/default-atlas.json', import.meta.url);
const read = u => readFileSync(u, 'utf8');
const config = JSON.parse(read(configURL));
const atlas = JSON.parse(read(new URL(config.manifest, configURL)));
const {width, height, edges, zones} = atlas;
const {matrix, links, names} = globalThis.gatePlan;
const ids = matrix.flat();
const original = Object.fromEntries(zones.filter(z=>z.id.startsWith('core-')).map(z=>[z.id.slice(5),z.ring]));
const others = zones.filter(z=>!z.id.startsWith('core-'));
const open = Object.keys(config.maps).map(k=>k.slice(5));
const player = open.find(k=>config.maps['core-'+k].mapId===config.previewMapId);
assert.deepEqual([width,height,others.length,player],[1672,941,28,'ne']);
assert.deepEqual(open.sort(),['c','ne']);
assert.equal(new Set(ids).size,9);
assert.equal(links.length,12);
assert.equal(new Set(links.map(l=>l[0])).size,12);
assert.deepEqual(ids.toSorted(),Object.keys(original).sort());

// Local presentation only. Outer junctions and all internal gate paths keep their atlas coordinates.
// Key 100+n is the boundary carrying gate n. Negative means traversed in reverse.
const proposed = {
  n:  [20,93,22,116,-115],
  ne: [23,109,-101,-116],
  e:  [-61,62,63,-110,-109],
  nw: [19,115,107,-114,30],
  c:  [101,103,-105,-107],
  se: [110,86,-111,-103],
  w:  [114,113,-52,-50],
  sw: [105,112,74,75,-55,-113],
  s:  [111,70,71,72,-112]
};
const curves={
  116: [711,274, 683,319,727,351,703,392],
  109: [978,266, 977,326,931,335,945,389],
  115: [530,400, 578,375,649,419,703,392],
  101: [703,392, 767,378,877,389,945,389],
  110: [945,389, 1004,395,1082,401,1136,382],
  107: [703,392, 667,431,700,476,706,512],
  103: [945,389, 979,431,932,466,941,514],
  114: [508,545, 561,521,631,499,706,512],
  105: [706,512, 798,520,867,532,941,514],
  111: [941,514, 992,499,1073,536,1120,535],
  113: [706,512, 694,563,647,568,641,607],
  112: [941,514, 927,563,967,576,949,621]
};
function xy(k){
  const a=curves[Math.abs(k)] || edges[Math.abs(k)-1];
  const pts=[];
  for(let i=0;i<a.length;i+=2)pts.push(a.slice(i,i+2));
  return k<0?pts.reverse():pts;
}
function curve(k,start=true){
  const [p,...q]=xy(k);
  return (start?'M'+p:'')+(q.length===1?'L':'C')+q.join(' ');
}
function outline(ring){
  ring.forEach((k,i)=>assert.deepEqual(xy(k)[0],xy(ring.at(i-1)).at(-1),'open polygon '+k));
  return ring.map((k,i)=>curve(k,!i)).join('')+'Z';
}
function inspect(layout){
  const keys=Object.values(layout).flat();
  assert.equal(keys.length,new Set(keys).size);
  const outer=keys.filter(k=>!keys.includes(-k)).sort((a,b)=>a-b);
  const inner=keys.filter(k=>k>0 && keys.includes(-k));
  return {outer,inner};
}
const baseline=inspect(original);
assert.deepEqual(baseline.outer,inspect(proposed).outer);
assert.equal(inspect(proposed).inner.length,12);
assert.ok(baseline.outer.every(k=>others.some(z=>z.ring.includes(-k))));
// Keep the original feathered painting mask independent of the UI boundary.
const artRim=ids.map(k=>outline(proposed[k])).join('');

// Construct a single periodic spline through the 18 junctions of the perimeter.
// The two handles at a junction share a direction, including the closing join.
// Additional knots follow the ridges of the atlas along the longest spans.
const perimeter=[20,93,22,23,-61,62,63,86,70,71,72,74,75,-55,-52,-50,30,19];
assert.deepEqual(perimeter.toSorted((a,b)=>a-b),baseline.outer);
const bends={
  20:[[502,357],[512,330]], 23:[[762,269],[847,244]],
  63:[[1139,335]], 86:[[1164,438],[1153,486]],
  72:[[1002,608]],75:[[841,669]],30:[[521,498]]
};
function roundPerimeter(){
  const knots=perimeter.flatMap(k=>[xy(k)[0],...bends[k]||[]]);
  const next=i=>knots[(i+1)%knots.length];
  const unit=([x,y])=>[x/Math.hypot(x,y),y/Math.hypot(x,y)];
  const diff=(a,b)=>a.map((v,i)=>v-b[i]);
  const tangents=knots.map((p,i)=>{
    const prev=unit(diff(p,knots.at(i-1))), after=unit(diff(next(i),p));
    return unit([prev[0]+after[0],prev[1]+after[1]]);
  });
  const handle=(p,t,d)=>p.map((v,i)=>+(v+t[i]*d).toFixed(3));
  let i=0;
  for(const k of perimeter){
    const points=[knots[i]], end=xy(k).at(-1);
    for(let j=0;j<= (bends[k]?.length??0);j++,i++){
      const p=knots[i],q=next(i),d=Math.hypot(...diff(q,p))*.35;
      points.push(handle(p,tangents[i],d),handle(q,tangents[(i+1)%knots.length],-d),q);
    }
    assert.deepEqual(points.at(-1),end);
    curves[Math.abs(k)]=(k<0?points.reverse():points).flat();
  }
  assert.equal(i,knots.length);
}
roundPerimeter();
const frame=outline(perimeter);
const spans=perimeter.flatMap(k=>{
  const points=xy(k), chunks=[];
  for(let i=0;i<points.length-1;i+=3)chunks.push(points.slice(i,i+4));
  return chunks;
});
for(const [i,[p,q]] of spans.entries()){
  const before=spans.at(i-1)[2];
  const dir=Math.atan2(q[1]-p[1],q[0]-p[0]);
  const prevDir=Math.atan2(p[1]-before[1],p[0]-before[0]);
  assert.ok(Math.cos(dir-prevDir)>0.999999,'perimeter tangent at '+p);
}
const used=new Set();
function view(layout,aligned){
  const zones=Object.fromEntries(ids.map(k=>[k,outline(layout[k])]));
  const borders=inspect(layout).inner;
  const gates={};
  for(const [i,a,b] of links){
    const shared=layout[a].filter(k=>layout[b].includes(-k));
    assert.equal(shared.length,1,'pair '+i);
    const k=Math.abs(shared[0]);
    if(aligned){
      assert.equal(k,100+i);
      const d=ids.indexOf(b)-ids.indexOf(a);
      assert.ok(d===3 || (d===1 && ids.indexOf(b)%3!==0));
      for(const side of [a+(d===1?'E':'S'),b+(d===1?'W':'N')]){
        assert.ok(!used.has(side)); used.add(side);
      }
    }
    // Use true arc length in the browser, including multi-segment curves.
    const t=aligned?({1:.51,15:.45,10:.57,11:.57,14:.48,5:.5,13:.54,12:.53})[i]:
      ({1:.46,3:.40,5:.47,7:.47,9:.26,10:.30,11:.55,12:.53,13:.48,14:.42,15:.45,16:.54})[i];
    gates[i]=[curve(k),t??.5];
  }
  return {zones,gates,borders:borders.map(k=>curve(k)).join('')};
}
const excluded=baseline.inner.concat(baseline.outer.map(Math.abs));
const data={
  width,height,open,player,
  outside:others.map(z=>z.anchor),
  frame,artRim,
  rest:edges.slice(0,atlas.firstFrameEdge-1).map((_,i)=>i+1).filter(k=>!excluded.includes(k)).map(k=>curve(k)).join(''),
  proposed:view(proposed,true), original:view(original,false)
};
assert.equal(used.size,24);
assert.ok(!links.some(([,a,b])=>[a,b].includes('c')&&[a,b].includes('e')));
assert.equal(names.ne,config.maps['core-ne'].name);
const output='// Generated by build.mjs for local file viewing.\nglobalThis.worldGateAtlas = '+JSON.stringify(data,null,2)+';\n';
const file=new URL('geometry.js',import.meta.url);
if(process.argv.includes('--check'))assert.equal(read(file).replaceAll('\r\n','\n'),output);
else writeFileSync(file,output);
console.log('Checked both views: 37 zones, 28 outer anchors, smooth closed perimeter, 12 paired borders, 24 distinct sides, 2 existing areas.');
