import {readFileSync} from 'node:fs';
import {records,validate} from '../youngleaf-break/rules.mjs';

export const plan=JSON.parse(readFileSync(new URL('../../data/Monster/meadow-levels/sites.json',import.meta.url)));
export function profile(record,level){
  const {design:d}=record;
  const row=d.levelProfiles.find(p=>p.level===level);
  if(!row)throw Error('Missing level '+record.key+' '+level);
  const {maxShield,...stats}=row;
  const combat={...d.combat,...stats,shield:{...d.combat.shield,max:maxShield}};
  const result={...record,design:{...d,level,combat,moves:d.moves.map(m=>
    m.key===d.attackCycle[0]?{...m,damage:row.basicDamage}:m)}};
  validate(result);
  return result;
}
export const homes=new Map(plan.sites.map(({id,key,level,x,y},slot)=>{
  const i=records.findIndex(r=>r.key===key);
  if(i<0||id!=='m'+(slot+1))throw Error('Invalid site '+id);
  return [id,{slot,i,home:{x,y},r:profile(records[i],level)}];
}));
