import fs from 'node:fs';import assert from 'node:assert/strict';
import {paths} from '../../previews/whitecrown-glacier/roads.mjs';
import {WHITE_CROWN_BASE} from '../../packages/shared/src/data/whitecrown-glacier.generated.ts';
import {WHITECROWN_SPECIES} from '../../packages/shared/src/data/whitecrown-monsters.ts';
import {compileCollision} from '../../packages/shared/src/rules/collision.ts';
import {openGround} from '../../packages/shared/src/data/field-crowd.ts';
import {WHITECROWN_CROWD_RULES} from '../../packages/shared/src/data/whitecrown-spawn-rules.ts';
import {planPacks,planLoose,matchMin} from '../../packages/shared/src/data/field-packs.ts';
import {FARM_PACK_RULES,FARM_LOOSE_RULES,PACK_SHARE,wildPackInput,farmLooseInput} from '../../packages/shared/src/data/farm-packs.ts';
const world=compileCollision(WHITE_CROWN_BASE),low=WHITE_CROWN_BASE.spawn;
export const crowdRules=WHITECROWN_CROWD_RULES;
const baseOpen=openGround(WHITE_CROWN_BASE,world,crowdRules,low);
const reserved=[{x:6559,y:6269},{x:2069,y:2141}]; const boss={x:9789,y:5427,rx:1367,ry:790};
const open=p=>baseOpen(p)&&reserved.every(s=>Math.hypot(p.x-s.x,p.y-s.y)>=380)&&((p.x-boss.x)/(boss.rx+170))**2+((p.y-boss.y)/(boss.ry+170))**2>1;
const habitats=WHITECROWN_SPECIES.flatMap(s=>s.profiles.map(p=>({key:s.key,level:p.level,x:s.xy[0],y:s.xy[1]})));
function parsePath(path,index){const tokens=path.match(/[MLQC]|-?\d+(?:\.\d+)?/g),segments=[];let points=[],previous=[0,0];const add=(x,y)=>points.push([Math.round(x*world.width/1672),Math.round(y*world.height/941)]);const flush=()=>{if(points.length>1)segments.push({half:index?35:69,line:points});points=[];};let at=0;const pair=()=>[Number(tokens[at++]),Number(tokens[at++])];while(at<tokens.length){const cmd=tokens[at++];if(cmd==='M'){flush();previous=pair();add(...previous);}else if(cmd==='L'){previous=pair();add(...previous);}else if(cmd==='Q'||cmd==='C'){const p0=previous,p1=pair(),p2=pair(),p3=cmd==='C'?pair():null;for(let i=1;i<=16;i++){const t=i/16,u=1-t;if(p3)add(u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]);else add(u*u*p0[0]+2*u*t*p1[0]+t*t*p2[0],u*u*p0[1]+2*u*t*p1[1]+t*t*p2[1]);}previous=p3??p2;}else throw Error(cmd);}flush();return segments;}
const roads=paths.flatMap(parsePath);
const members=gs=>gs.reduce((n,g)=>n+g.members.length,0);
let total=336,packs,loose;
for(;total>=300;total-=6){const pr={...FARM_PACK_RULES,limit:Math.round(total*PACK_SHARE),memberMin:100,memberMax:135};packs=planPacks(wildPackInput(world,crowdRules.edge,open,habitats,low,roads,pr));loose=planLoose(farmLooseInput(world,crowdRules.edge,open,packs,habitats,low,roads,[],{...FARM_LOOSE_RULES,limit:total,pairMin:100}));if(members(packs)+members(loose)===total)break;}
assert.ok(total>=300);const speciesQuotas=[total/6,total/6,total/6,total/6,total/6,total/6];
const groups=[...packs.map(g=>({...g,kind:'pack'})),...loose.map(g=>({...g,kind:g.members.length===1?'solo':'pair'}))];
const quota=[...speciesQuotas],assignment=new Map();const distance=(g,s)=>Math.hypot(g.x-s.xy[0],g.y-s.xy[1]);const candidates=g=>WHITECROWN_SPECIES.map((s,i)=>({i,d:distance(g,s)})).sort((a,b)=>a.d-b.d);const regret=g=>{const c=candidates(g);return c[1].d-c[0].d;};
for(const g of groups.filter(g=>g.members.length>1).sort((a,b)=>b.members.length-a.members.length||regret(b)-regret(a))){const c=candidates(g).find(v=>quota[v.i]>=g.members.length);assert.ok(c);quota[c.i]-=g.members.length;assignment.set(g,c.i);}
const singles=groups.filter(g=>g.members.length===1);const remaining=quota.flatMap((n,i)=>Array.from({length:n},()=>i));assert.equal(singles.length,remaining.length);const match=matchMin(singles.length,remaining.length,(a,b)=>distance(singles[a],WHITECROWN_SPECIES[remaining[b]])**2);match.forEach((slot,i)=>{assert.ok(slot>=0);assignment.set(singles[i],remaining[slot]);});
const next=WHITECROWN_SPECIES.map(()=>0),site=WHITECROWN_SPECIES.map(()=>0);const final=groups.map(g=>{const i=assignment.get(g),s=WHITECROWN_SPECIES[i],level=s.profiles[next[i]++%s.profiles.length].level;return{id:g.kind==='pack'?g.id:'l-'+g.id,kind:g.kind,key:s.key,level,x:g.x,y:g.y,members:g.members.map(p=>({n:++site[i],x:p.x,y:p.y}))};});
assert.deepEqual(site,speciesQuotas);assert.equal(new Set(final.map(g=>g.key+'.'+g.level)).size,23);
const points=final.flatMap(g=>g.members);assert.equal(new Set(points.map(p=>`${p.x},${p.y}`)).size,total);assert.ok(points.every(open));
const target=new URL('../../packages/shared/src/data/whitecrown-groups.generated.ts',import.meta.url);fs.writeFileSync(target,'// G6.228 · Generated from approved N-03 habitats, actual authored roads and native pack rules.\nexport const WHITECROWN_GROUPS = [\n'+final.map(g=>'  '+JSON.stringify(g)+',').join('\n')+'\n] as const;\nexport const WHITECROWN_ROADS = '+JSON.stringify(roads)+' as const;\n');
const report={total,packCount:packs.length,packMembers:members(packs),singles:loose.filter(g=>g.members.length===1).length,pairs:loose.filter(g=>g.members.length===2).length,perSpecies:speciesQuotas,profiles:23,reserved,boss,spawn:low};fs.writeFileSync(new URL('runtime-spawn-checks.json',import.meta.url),JSON.stringify(report,null,2)+'\n');console.log(report);
