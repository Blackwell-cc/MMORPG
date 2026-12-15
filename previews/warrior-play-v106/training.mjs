// V106 only. No changes to the game's definitions or the player's growth data.
import {SKILLS as shared} from '@upclass/shared/data/growth.ts';
import {skills} from '../skills/rules.mjs';
import {additions} from '../skills/progression.mjs';

const core=shared.filter(d=>d.id.startsWith('warrior.')&&skills[d.codexId]);
const idOf=key=>core.find(d=>d.codexId===key)?.id??'trial.'+key;
export const SKILLS=[
  ...core.map(d=>({...d,inGame:true})),
  ...additions.map(s=>({id:idOf(s.id),codexId:s.id,name:s.name,kind:s.kind,
    startRank:s.start,maxRank:s.max,mpCost:s.mp,needs:{skillId:idOf(s.need[0]),rank:s.need[1]},
    inGame:true,extra:true}))
];
export const SKILL_BY_ID=new Map(SKILLS.map(d=>[d.id,d]));
export const byKey=Object.fromEntries(SKILLS.map(d=>[d.codexId,d]));
export const extras={
  'trial.edge':{line:'blade',x:473,y:124},
  'trial.storm':{line:'blade',x:665,y:34},
  'trial.quake':{line:'shield',x:665,y:214},
  'trial.heart':{line:'heart',x:281,y:484},
  'trial.valor':{line:'heart',x:665,y:394}
};
const defaults=()=>Object.fromEntries(SKILLS.map(d=>[d.id,d.startRank]));
export const total=SKILLS.reduce((sum,d)=>sum+d.maxRank-d.startRank,0);
export function training(){
  const ranks=defaults();
  const rank=key=>ranks[byKey[key]?.id]??0;
  function spent(){
    return SKILLS.reduce((sum,d)=>sum+ranks[d.id]-d.startRank,0);
  }
  // Project missing prerequisite levels first. Plan is also the exact UI quote.
  function plan(id,target){
    const next={...ranks};
    const seen=new Set();
    function visit(i,n){
      const d=SKILL_BY_ID.get(i);
      if(!d||seen.has(i)||!Number.isInteger(n)||n<d.startRank||n>d.maxRank)throw Error('Invalid path '+i);
      if(n<=next[i])return;
      seen.add(i);
      if(d.needs)visit(d.needs.skillId,d.needs.rank);
      next[i]=n;
    }
    visit(id,target);
    const cost=SKILLS.reduce((v,s)=>v+next[s.id]-ranks[s.id],0);
    return {cost,next};
  }
  function raise(id,n){
    const p=plan(id,n);
    Object.assign(ranks,p.next);return p.cost;
  }
  function floor(id){
    const d=SKILL_BY_ID.get(id);
    return Math.max(d.startRank,...SKILLS.filter(s=>s.needs?.skillId===id&&ranks[s.id]).map(s=>s.needs.rank));
  }
  function lower(id){
    if(ranks[id]<=floor(id))return false;
    ranks[id]--;return true;
  }
  function preset(mode){
    if(mode==='reset')Object.assign(ranks,defaults());
    else for(const d of SKILLS)raise(d.id,mode==='max'?d.maxRank:Math.max(1,d.startRank));
  }
  function quote(mode){
    const keep={...ranks},start=spent();
    try{preset(mode);return spent()-start}finally{Object.assign(ranks,keep)}
  }
  // Changing arena reloads the training scene. Carry this build in that link only.
  function pack(){return SKILLS.map(d=>ranks[d.id].toString(16)).join('')}
  function restore(s){
    if(!s||s.length!==SKILLS.length||!/^[0-9a]+$/.test(s))return false;
    const candidate=Object.fromEntries(SKILLS.map((d,i)=>[d.id,parseInt(s[i],16)]));
    if(!SKILLS.every(d=>candidate[d.id]>=d.startRank&&candidate[d.id]<=d.maxRank&&
      (!candidate[d.id]||!d.needs||candidate[d.needs.skillId]>=d.needs.rank)))return false;
    Object.assign(ranks,candidate);return true;
  }
  return {rank,ranks,plan,raise,lower,preset,spent,floor,quote,pack,restore};
}
export const book=training();
export const learned=key=>book.rank(key)>0;
export function value(key,n=book.rank(key)){
  const d=skills[key];return n>0?d.base+(n-1)*d.step:0;
}
// Keep V103 first-rank results. Apply only the relative change from the existing
// preview table when exploring higher ranks. Never forward a rank to a real server.
export function scaleOf(key){
  const s=skills[key];return s&&s.base&&book.rank(key)>0?value(key)/s.base:1;
}
export function demoDamage(action,sweep){
  const key=sweep?'sweep':action.startsWith('v100-')?'thrust':action.startsWith('v101-')?'bash':
    action.startsWith('v102-')?'cleave':action.startsWith('trial-')?action.split('-')[1]:null;
  return ['sweep','thrust','bash','cleave','storm','quake'].includes(key)?scaleOf(key):1;
}
