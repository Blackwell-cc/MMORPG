// Compare independent crafting goals on identical, seeded hunting inventories.
import {readFileSync,writeFileSync} from 'node:fs';
import {pickDrop} from '../forest-stairs-01/engine.mjs';
const url=f=>new URL(f,import.meta.url);
const c=JSON.parse(readFileSync(url('catalog.json')));
let seed=655;
function rng(){ seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed/4294967296 }
const recipes=Object.fromEntries(c.recipes.map(r=>[r.output,r]));
const goals={two:['crest','legs'],three:['crest','coat','legs'],warrior:['saber'],mage:['staff'],archer:['bow']};
function can(bag,value,goal){
 let cost=0;const used={};
 for(const key of goal){
  const id='wt-'+key;
  if(bag[id]||(key==='crest'&&bag['wt-diadem'])){
    cost+=c.items[bag[id]?id:'wt-diadem'].sellPrice;continue;
  }
  const recipe=recipes[id];
  cost+=recipe.fee;
  for(const {id:mat,qty} of recipe.ingredients){
   used[mat]=(used[mat]||0)+qty;
   if((bag[mat]||0)<used[mat])return false;
   cost+=c.items[mat].sellPrice*qty;
  }
 }
 return value>=cost;
}
const trials=20000,counts=Object.fromEntries(Object.keys(goals).map(k=>[k,0]));
for(let n=0;n<trials;n++){
 const bag={};let value=0;
 for(const t of c.tables)for(let j=0;j<t.kills;j++){
  const id=pickDrop(t,rng);if(!id)continue;
  bag[id]=(bag[id]||0)+1;value+=c.items[id].sellPrice;
 }
 for(const [key,goal] of Object.entries(goals))if(can(bag,value,goal))counts[key]++;
}
const odds=Object.fromEntries(Object.entries(counts).map(([k,v])=>[k,v/trials]));
console.log(odds);
const mains=[odds.warrior,odds.mage,odds.archer];
if(Math.max(...mains)-Math.min(...mains)>.02||odds.three<.20||odds.three>.35)throw Error('check recipe access');
writeFileSync(url('craft-checks.json'),JSON.stringify({trials,seed:655,goals,odds},null,2)+'\n');
