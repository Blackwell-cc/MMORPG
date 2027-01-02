const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const root=path.resolve(__dirname,'../..');
(async()=>{
 const {jadecragPopulation}=await import('../../packages/shared/src/data/jadecrag-population.ts');
 const {JADECRAG_BASE}=await import('../../packages/shared/src/data/jadecrag-valley.generated.ts');
 const {JADECRAG_SPECIES}=await import('../../packages/shared/src/data/jadecrag-monsters.ts');
 const {JADECRAG_GROUPS}=await import('../../packages/shared/src/data/jadecrag-groups.generated.ts');
 const map=path.join(root,'previews/jadecrag-valley/overview.jpg');
 const {width:w,height:h}=await sharp(map).metadata(),sx=w/JADECRAG_BASE.width,sy=h/JADECRAG_BASE.height;
 const colors=['#ffcf71','#f39363','#e6a3fc','#53e4ee','#a9f57e','#d581ca'];
 const plans=jadecragPopulation();
 const packCount=JADECRAG_GROUPS.filter(g=>g.kind==='pack').length;
 const soloCount=JADECRAG_GROUPS.filter(g=>g.kind==='solo').length;
 const pairCount=JADECRAG_GROUPS.filter(g=>g.kind==='pair').length;
 const bunches=JADECRAG_GROUPS.filter(g=>g.kind!=='solo').map(g=>{
   const col=colors[JADECRAG_SPECIES.findIndex(s=>s.key===g.key)];
   if(g.kind==='pair'){
     const [a,b]=g.members;
     return '<path d="M'+(a.x*sx)+' '+(a.y*sy)+' L'+(b.x*sx)+' '+(b.y*sy)+'" stroke="'+col+'" stroke-width="2.4" stroke-opacity=".78"/>';
   }
   const x=g.members.reduce((n,p)=>n+p.x,0)/g.members.length,y=g.members.reduce((n,p)=>n+p.y,0)/g.members.length;
   const r=(Math.max(...g.members.map(p=>Math.hypot(p.x-x,p.y-y)))+44)*sx;
   return '<circle cx="'+(x*sx)+'" cy="'+(y*sy)+'" r="'+r+'" fill="'+col+'" fill-opacity=".11" stroke="'+col+'" stroke-width="2.1" stroke-opacity=".92"/>';
 }).join('');
 const pins=plans.map(p=>{const i=JADECRAG_SPECIES.findIndex(s=>s.key===p.def.codexKey);
  return '<circle cx="'+(p.home.x*sx).toFixed(1)+'" cy="'+(p.home.y*sy).toFixed(1)+'" r="'+(p.kind==='solo'?4.2:4.8)+'" fill="'+colors[i]+'" stroke="#15201c" stroke-width="1.5"/>';
 }).join('');
 const legend=JADECRAG_SPECIES.map((s,i)=>'<circle cx="'+(35+i*260)+'" cy="28" r="7" fill="'+colors[i]+'"/><text x="'+(49+i*260)+'" y="34" fill="#f7f2df" font-family="Tahoma" font-weight="bold" font-size="14">'+s.name+' · 36</text>').join('');
 const overlay='<svg width="'+w+'" height="'+h+'" xmlns="http://www.w3.org/2000/svg">'+bunches+pins+
 '<circle cx="'+JADECRAG_BASE.spawn.x*sx+'" cy="'+JADECRAG_BASE.spawn.y*sy+'" r="'+480*sx+'" fill="none" stroke="#f8f8f8" stroke-width="2" stroke-dasharray="7 6"/>'+
 '<rect x="16" y="9" width="'+(w-32)+'" height="38" rx="8" fill="#15221f" fill-opacity=".91"/>'+legend+
 '<rect x="16" y="849" width="652" height="38" rx="8" fill="#15221f" fill-opacity=".93"/><text x="32" y="874" font-family="Tahoma" font-size="18" font-weight="bold" fill="#f7f2df">ฝูง '+packCount+' กลุ่ม · เดี่ยว '+soloCount+' ตัว · คู่ '+pairCount+' กลุ่ม · รวม 216</text></svg>';
 await sharp(map).composite([{input:Buffer.from(overlay)}]).jpeg({quality:92}).toFile(path.join(__dirname,'runtime-spawn-map.jpg'));
 const report={map:JADECRAG_BASE.id,count:plans.length,packs:packCount,solo:soloCount,pairs:pairCount,packMembers:plans.filter(p=>p.kind==='pack').length,bySpecies:Object.fromEntries(JADECRAG_SPECIES.map(s=>[s.key,plans.filter(p=>p.def.codexKey===s.key).length])),positions:plans.map(p=>({id:p.id,level:p.def.level,home:p.home,kind:p.kind,groupId:p.groupId})),scope:'Grouped native roster on actual map layout; pending team A review in integrated branch'};
 fs.writeFileSync(path.join(__dirname,'runtime-spawn-checks.json'),JSON.stringify(report,null,2)+'\n');
 console.log({count:report.count,packs:packCount,solo:soloCount,pairs:pairCount});
})().catch(e=>{console.error(e);process.exitCode=1});
