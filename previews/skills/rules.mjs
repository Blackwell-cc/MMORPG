import {additions} from './progression.mjs';
import {classes} from '../warrior-skill-planner/catalog.mjs';
// Preview values only. Reuse the first class descriptions and stable IDs.
const tuning={
 sweep:[2,10,'พลังโจมตี',120,15,'%',8,3,['thrust',1]],
 thrust:[1,10,'พลังโจมตี',135,15,'%',12,5],
 bash:[1,10,'พลังโจมตี',100,15,'%',10,6],
 cleave:[0,10,'พลังโจมตีเป้าหลัก',210,25,'%',16,7,['sweep',3]],
 guard:[0,10,'ลดความเสียหาย',20,5,'%',10,12,['bash',1],'นาน 4 วินาที'],
 rally:[0,10,'รัศมีเรียกมอน',4,0.5,' ม.',14,10,['guard',1]],
 steadfast:[1,10,'ลดระยะเวลาเซ',8,4,'%'],
 riposte:[0,10,'โบนัสโจมตีครั้งถัดไป',15,5,'%',0,0,['bash',2]],
 breather:[0,10,'ฟื้น HP ทุก 5 วินาที',1,0.5,'%',0,0,['steadfast',1]],
 pace:[0,10,'คืนความเร็วไวขึ้น',10,4,'%',0,0,['guard',1]],
 hunt:[0,10,'คืน MP เมื่อกำจัดมอน',2,1,'',0,0,['breather',2]]
};
export const skills=Object.fromEntries(classes.find(c=>c.id==='warrior').skills.map(s=>{
 const [start,max,label,base,step,unit,mp,cd,need,extra]=tuning[s.id];
 return [s.id,{...s,start,max,label,base,step,unit,mp,cd,need,extra}];
}));
for(const s of additions)skills[s.id]=s;
export const fresh=()=>({points:12,ranks:Object.fromEntries(Object.values(skills).map(s=>[s.id,s.start])),slots:['dash','basic','sweep','thrust','bash',null,'hp','mp']});
export function required(state,id){
 const n=skills[id].need;
 return n&&state.ranks[n[0]]<n[1]?'ต้องเรียน'+skills[n[0]].name+' Lv. '+n[1]:'';
}
export function learn(state,id){
 if(!skills[id]||state.points<1||state.ranks[id]>=skills[id].max||required(state,id))return false;
 state.points--;state.ranks[id]++;return true;
}
export const usable=(state,id)=>state.ranks[id]>0&&skills[id]?.kind!=='passive';
export function bind(state,id,index){
 if(!Number.isInteger(index)||index<0||index>=state.slots.length)return false;
 const from=state.slots.indexOf(id);
 if(!usable(state,id)&&!(from>=0&&['dash','basic','hp','mp'].includes(id)))return false;
 // Preserve general actions and potions when adding a new skill.
 const old=state.slots[index];
 if(from>=0)state.slots[from]=old;
 else if(old&&!skills[old]){
   const empty=state.slots.indexOf(null);
   if(empty<0)return false;
   state.slots[empty]=old;
 }
 state.slots[index]=id;return true;
}
