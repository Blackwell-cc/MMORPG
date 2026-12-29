import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
const here=dirname(fileURLToPath(import.meta.url));
const root=resolve(here,'../..'), d='data/Monster/bosses/meadow-01/';
const art='packages/client/public/art/', field='art/final/meadow-v64/';
const assets={concept:d+'concept.png', jelly:art+'v93/items/png/jelly.png', floor:field+'floor.webp'};
for(const k of ['amber','resin','jelly-pearl'])assets[k]=art+'youngleaf/icons/'+k+'.png';
for(const k of ['oak','bush','rock','fern','daisy','stump','iris'])assets[k]=field+k+'.png';
const raw=p=>readFileSync(resolve(root,p));
const boss=JSON.parse(raw(d+'boss.json'));
for (const row of [boss.reward.guaranteed,...boss.reward.bonusRoll]) if (row.icon)assets[row.key]=d+row.icon;
const files={};
for(const [key,path] of Object.entries(assets)){
  const mime=path.endsWith('.svg')?'svg+xml':path.split('.').pop();
  files[key]='data:image/'+mime+';base64,'+raw(path).toString('base64');
}
import {stripTypeScriptTypes} from "node:module";
import {OPTIONS} from "../../packages/shared/src/data/meadow-quality.ts";
import {consumableOf} from "../../packages/shared/src/data/consumables.ts";
import {NOVICE,CLASS_PROFILES} from "../../packages/shared/src/data/novice.ts";

const potions=Object.fromEntries(boss.reward.recipes.map(({output})=>[output,consumableOf(output)]));
const novice=stripTypeScriptTypes(raw("packages/shared/src/rules/novice.ts").toString()).replace(/^import .+$/gm,"").replaceAll("export ","");
const globals={boss,files,options:OPTIONS,potions,NOVICE,CLASS_PROFILES};
const script='const {'+Object.keys(globals).join(',')+'}='+JSON.stringify(globals)+';\n'+
  'const statsFor=(()=>{'+novice+';return noviceCombat})();\n'+raw(d+'loot.mjs').toString().replace('export function','function');
const read=name=>readFileSync(resolve(here,name),'utf8');
const output=read('page.html').replace('<!--LOOT-->',()=>read('loot.html'))
  .replace('/*PAYLOAD*/',()=>script)
  .replace('/*ANIMATION*/',()=>read('motion.js'))
  .replace('/*REWARDS*/',()=>read('trial.js'));
writeFileSync(process.argv[2]||resolve(here,'board.html'),output.replace(/[ \t]+$/gm,""));
