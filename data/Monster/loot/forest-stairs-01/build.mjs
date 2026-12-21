import {readFileSync,writeFileSync} from 'node:fs';
import {route,projectedXp,resources,sets,gear,rules,classes,grades,caps,roles} from './design.mjs';
const read=f=>JSON.parse(readFileSync(new URL(f,import.meta.url),'utf8'));
const save=(f,v)=>writeFileSync(new URL(f,import.meta.url),JSON.stringify(v,null,2)+'\n');
const hw=read('../hollowwood-01/review-v2/catalog.json'), {species}=read('../../forest-stairs-v1/levels.json');
const items={},legacy={},recipes=[];
const tables=species.map((s,i)=>({key:s.key,name:s.name,kills:route[i],levels:s.levels.map(l=>l.level),rows:[]}));
function add(item,sources){
  const id=item.id;
  items[id]=item;
  for(const [i,pct] of sources) tables[i].rows.push({itemTypeId:id,pool:item.pool,winnerChance:pct/100,min:1,max:1});
}
for(const [family,set] of Object.entries(sets))for(const key of set.legacy){
  const i=hw.items[key];
  legacy[key]={id:key,name:i.name,family,slot:i.slot,kind:i.kind,minLevel:i.minLevel,classes:i.classes,sellPrice:i.sellPrice};
}
const material=i=>'fs-'+species[i].key+'-material';
for(const [i,list] of resources.entries()){
  for(const [j,pool] of ['material','trade','collectible','treasure'].entries()){
    const [name,sellPrice,rate]=list[j];
    add({id:'fs-'+species[i].key+'-'+pool,name,pool,sellPrice,maxStack:99},[[i,rate]]);
  }
}
for(const id of new Set(resources.map(r=>r[4]))){
  const {name,sellPrice}=hw.items[id];
  add({id,name,pool:'herb',sellPrice,maxStack:99,reuse:true},resources.flatMap((r,i)=>r[4]===id?[[i,31]]:[]));
}
for(const [icon,[key,name,family,kind,minLevel,sellPrice,stats,sources,parts]] of gear.entries()){
  const id='fs-'+key;
  add({id,name,family,slot:rules[kind],kind,classes:classes[kind]?[classes[kind]]:'all',
    minLevel,stats,sellPrice,maxStack:1,pool:family?'equipment':'mapRare',icon,
    role:['bow','sword','staff'].includes(kind)?'primary':['shield','spellbook'].includes(kind)?'secondary':'armor'},sources);
  if(parts){
    const ingredients=parts.map(([index,qty])=>({id:material(index),qty}));
    const inputValue=ingredients.reduce((v,x)=>v+x.qty*items[x.id].sellPrice,0);
    recipes.push({output:id,quantity:1,grade:'common',options:[],ingredients,fee:Math.ceil((sellPrice+20-inputValue)/5)*5});
  }
}
add({id:'fs-noon-core',name:'แก่นตะวันในศิลา',pool:'mapRare',sellPrice:1200,maxStack:99,icon:14},route.map((_,i)=>[i,.01]));
// Exclusive map relics, then one categorical draw over the final intervals.
// Also provide the equivalent independent chances for a rarest-success adapter.
for(const t of tables){
  t.rows.sort((a,b)=>Number(b.pool==='mapRare')-Number(a.pool==='mapRare')||a.winnerChance-b.winnerChance);
  let free=1;
  for(const r of t.rows){
    r.chance=r.winnerChance/(r.pool==='mapRare'?1:free);
    free-=r.winnerChance;
  }
  t.none=free;
}
const sum=(ts,fn)=>ts.reduce((v,t)=>v+t.kills*t.rows.reduce((a,r)=>a+r.winnerChance*fn(items[r.itemTypeId],r),0),0);
const atLeast=(ts,fn)=>-Math.expm1(ts.reduce((v,t)=>v+t.kills*Math.log1p(-t.rows.reduce((a,r)=>a+r.winnerChance*fn(items[r.itemTypeId],r),0)),0));
const total=route.reduce((a,b)=>a+b);
const spentXp=projectedXp.reduce((a,b)=>a+b);
const predictedXp=species.reduce((a,s,i)=>a+route[i]*s.levels.reduce((v,l)=>v+l.exp,0)/s.levels.length,0);
function summary(ts){
  const count=ts.reduce((v,t)=>v+t.kills,0);
  const prob=f=>atLeast(ts,f);
  const units=sum(ts,()=>1);
  return {kills:count,units,none:1-units/count,gear:sum(ts,i=>+!!i.slot),coins:sum(ts,i=>i.sellPrice),
    perKill:sum(ts,i=>i.sellPrice)/count,nonGearPerKill:sum(ts,i=>!i.slot&&i.pool!=='mapRare'?i.sellPrice:0)/count,
    anyBlue:prob(i=>i.slot?grades.rare.probability:0),anyRare:prob(i=>+(i.pool==='mapRare')),
    relic:prob(i=>+(i.id==='fs-noon-core')),diadem:prob(i=>+(i.id==='fs-sun-band')),
    roles:Object.fromEntries(roles.map(role=>{
      const main=i=>+(i.role==='primary'&&i.classes.includes(role));
      return [role,{primary:prob(main),bluePrimary:prob(i=>main(i)*grades.rare.probability),
        secondary:prob(i=>+(i.role==='secondary'&&i.classes.includes(role)))}]
    }))};
}
// Exact family completion probabilities by distinct equipped slot. All hands count as one.
function completion(family,role,includeOld){
  const bits={head:1,body:2,legs:4,'right-hand':8,'left-hand':8};
  let d=Array(16).fill(0);d[0]=1;
  function step(rows,n){
    const relevant=rows.flatMap(([id,p])=>{
      const i=items[id]||legacy[id];
      return i?.family===family&&(i.classes==='all'||i.classes.includes(role))?[[bits[i.slot],p]]:[];
    });
    for(let k=0;k<n;k++){
      const out=d.slice();
      d.forEach((v,mask)=>{for(const [b,p] of relevant){out[mask]-=v*p;out[mask|b]+=v*p}});
      d=out;
    }
  }
  if(includeOld)for(const t of hw.monsters){
    step(Object.values(hw.items).flatMap(i=>i.sources.filter(s=>s.monster===t.key).map(s=>[i.catalogKey,s.winnerChance])),t.kills);
  }
  for(const t of tables)step(t.rows.map(r=>[r.itemTypeId,r.winnerChance]),t.kills);
  return [2,3].map(min=>d.reduce((a,v,i)=>a+(i.toString(2).split('1').length-1>=min?v:0),0));
}
const report={route,projectedXp,spentXp,predictedXp,prior:{...hw.report.after,kills:hw.report.route.total},
  current:summary(tables),short:summary(tables.map(t=>({...t,kills:Math.round(t.kills*.6)}))),
  zones:tables.map(t=>summary([t])),
  sets:roles.map(role=>({role,sets:Object.keys(sets).map(family=>({family,local:completion(family,role,false),both:completion(family,role,true)}))}))};
save('catalog.json',{mapId:'forest-stairs-01',status:'proposal',live:false,policy:'one-final-winner-per-eligible-kill',grades,caps,items,legacy,sets,tables,recipes});
save('report.json',report);
console.log(total,spentXp,predictedXp,report.current,report.zones.map(z=>[z.none,z.perKill]),JSON.stringify(report.sets[0]));
