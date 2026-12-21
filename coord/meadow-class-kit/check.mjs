// Proposal only. Read committed drop weights from the beta checkout, never the player database.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync} from 'node:fs';
const root=process.env.UPCLASS_GAME_ROOT;
assert(root,'Set UPCLASS_GAME_ROOT to beta bb3292c7');
const data=file=>import(pathToFileURL(resolve(root,'packages/shared/src/data',file+'.ts')));
const {MEADOW_DROPS:base}=await data('youngleaf');
const {SELL_PRICES}=await data('shop');
const {ITEM:i}=await data('items');
const counts={'leaf-slime':5,puffcap:6,'sprout-bun':19,'pebble-crab':26,'acorn-beetle':17,'rookie-goblin':38};
const roles=['warrior','mage','archer'];
const quiver='offhand.oakwing-quiver';
const items=[
 {id:quiver,name:'ซองลูกธนูปีกโอ๊ก',kind:'quiver',role:'archer',slot:'left-hand',anchor:'back',stats:{agi:1},bonus:{hp:6},sell:25},
 {id:'hat.oak-guard',name:'หมวกเกราะอัศวินโอ๊ก',kind:'helm',role:'warrior',slot:'head',stats:{vit:2},bonus:{def:2},sell:40},
 {id:'hat.spore-sage',name:'หมวกเวทสปอร์คราม',kind:'wizard-hat',role:'mage',slot:'head',stats:{int:2},bonus:{mp:8},sell:40},
 {id:'hat.ranger-leaf',name:'หมวกพรานปีกใบ',kind:'ranger-cap',role:'archer',slot:'head',stats:{dex:1,agi:1},bonus:{hp:6},sell:40}
].map(x=>({...x,minLevel:10,maxStack:1}));
const heads=items.slice(1).map(x=>x.id);
const groups=[[i.trackerSword,i.leafStaff,i.acornBow],[[i.travelerShield,i.trackerShield],i.puffcapBook,quiver],heads];
const sum=a=>a.reduce((s,v)=>s+v,0);
const close=(a,b)=>assert(Math.abs(a-b)<1e-10, a+' vs '+b);
const price={...SELL_PRICES,...Object.fromEntries(items.map(x=>[x.id,x.sell]))};
const tables={},extra={};
assert.deepEqual(Object.keys(base).sort(),Object.keys(counts).sort());
for(const [monster,rows] of Object.entries(base)){
 const old=Object.fromEntries(rows.map(x=>[x.itemTypeId,x.winnerChance]));
 assert.equal(rows.length,Object.keys(old).length);
 const add={};
 for(const item of items)assert(!(item.id in old));
 if(old[i.puffcapBook])add[quiver]=old[i.puffcapBook];
 if(monster==='rookie-goblin')for(const id of heads)add[id]=0.003;
 const target={...old,...add};
 const p=id=>sum([id].flat().map(k=>target[k]??0));
 for(const g of groups){close(p(g[0]),p(g[1]));close(p(g[1]),p(g[2]));}
 const none=1-sum(Object.values(target));
 assert(none>=0);
 let left=1;
 const ordered=Object.entries(target).sort((a,b)=>a[1]-b[1]).map(([id,final])=>{
  const chance=final/left;left-=final;
  assert(chance>0&&chance<=1);return {id,final,chance};
 });
 // Re-run priority order after conversion. Original winners must keep their absolute rates.
 left=1;
 for(const row of [...ordered].sort((a,b)=>a.chance-b.chance)){
  close(left*row.chance,old[row.id]??add[row.id]);left*=1-row.chance;
 }
 close(left,none);
 tables[monster]={none,ordered};extra[monster]=add;
}
const route=Object.entries(counts);
const chanceFor=ids=>1-route.reduce((q,[k,n])=>q*(1-sum(tables[k].ordered.filter(r=>[ids].flat().includes(r.id)).map(r=>r.final)))**n,1);
const summary=groups.map(g=>g.map(chanceFor));
const extraCoin=sum(route.map(([k,n])=>n*sum(Object.entries(extra[k]).map(([id,p])=>price[id]*p))));
const distinct=new Set(Object.values(tables).flatMap(x=>x.ordered.filter(r=>/^(offhand|weapon|hat|top|bottom)\./.test(r.id)).map(r=>r.id)));
assert.equal(distinct.size,13);
assert.equal(new Set(Object.values(tables).flatMap(t=>t.ordered.map(r=>r.id))).size,40);
const report={status:'proposal',base:'bb3292c7',map:'meadow-01',items,gradeWeights:[65,25,10],affixCounts:[0,1,2],extraFinalChances:extra,counts,roles,main:summary[0],secondary:summary[1],head:summary[2],extraCoin,tables};
writeFileSync(new URL('./proposal.json',import.meta.url),JSON.stringify(report,null,2)+'\n');
console.log({summary,extra,extraCoin,distinct});
