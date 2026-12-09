export const tiers={common:'ธรรมดา',good:'ดี',rare:'หายาก',epic:'ยอดเยี่ยม',legend:'ตำนาน'};
export const number=n=>n.toLocaleString('en-US');
export const capacityFor=str=>2100+50*str;
export const stackWeight=it=>it.wt*it.qty;
export const totalWeight=list=>list.reduce((sum,it)=>sum+stackWeight(it),0);
export const canDiscard=(it,worn)=>Boolean(it&&it.qty>0&&!it.protected&&!Object.values(worn).includes(it.id));
export function discard(it,worn,n){
 if(!canDiscard(it,worn)||!Number.isSafeInteger(n)||n<1||n>it.qty)return false;
 it.qty-=n;return true;
}
const rank=it=>Object.keys(tiers).indexOf(it.tier);
const byTier=(a,b)=>rank(b)-rank(a);
const byName=(a,b)=>a.name.localeCompare(b.name,'th');
const byLevel=direction=>(a,b)=>a.level&&b.level?direction*(a.level-b.level):Number(!!b.level)-Number(!!a.level);
export function ordered(list,mode){
 const compare={
   original:()=>0,
   auto:(a,b)=>a.cat-b.cat||byTier(a,b)||byLevel(-1)(a,b)||byName(a,b),
   low:byLevel(1),high:byLevel(-1),rare:byTier,heavy:(a,b)=>stackWeight(b)-stackWeight(a),name:byName
 }[mode];
 return [...list].sort(compare);
}
