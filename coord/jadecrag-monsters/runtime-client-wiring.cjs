// Preview adapter only: proves the new native item IDs and runtime fitting
// module against the game painter without modifying reserved central files.
function patch(s,a,b){if(!s.includes(a))throw Error('Wiring anchor missing: '+a);return s.replace(a,b);}
function transform(src,id){
 let s=src.replace(/\r/g,'');
 if(id.endsWith('/moon-storm-gear.ts')){
  s='import {JADECRAG_ITEMS,JADECRAG_GEAR,JADECRAG_ROLES,JADECRAG_SETS,JADECRAG_FAMILIES} from "./jadecrag-gear.ts";\n'+s;
  for(const [a,b] of [['WRECK_ITEMS','JADECRAG_ITEMS'],['WRECK_GEAR','JADECRAG_GEAR'],['WRECK_ROLES','JADECRAG_ROLES'],['WRECK_FAMILIES','JADECRAG_FAMILIES']])
   s=patch(s,'...'+a+',','...'+a+',\n  ...'+b+',');
  return patch(s,'export const RING_SETS={','export const RING_SETS={\n  ...JADECRAG_SETS,');
 }
 if(id.endsWith('/ring-sheets.ts'))return patch(s,'export function ringFiles(id:string){','export function ringFiles(id:string){\n  if(id.startsWith("jc-seal45-"))return /-[012]$/.test(id)?["jc-fitted","jc-gear"]:[id];');
 if(id.endsWith('/hollowwood-fit.ts')){
  s='import {jadecrag45} from "./jadecrag-fit.ts";\n'+s;
  s=patch(s,'if(crown.id.startsWith("iq-"))return (c:Ctx)=>quarry.windHead(c,crown,true);','if(crown.id.startsWith("jc-seal45-"))return (c:Ctx)=>jadecrag45.windHead(c,crown,true);\n  if(crown.id.startsWith("iq-"))return (c:Ctx)=>quarry.windHead(c,crown,true);');
  s=patch(s,'if(crown.id.startsWith("iq-"))return quarry.windHead(c,crown);','if(crown.id.startsWith("jc-seal45-"))return jadecrag45.windHead(c,crown);\n  if(crown.id.startsWith("iq-"))return quarry.windHead(c,crown);');
  s=patch(s,'if(top.id.startsWith("iq-"))return quarry.windJacket(top,tone);','if(top.id.startsWith("jc-seal45-"))return jadecrag45.windJacket(top,tone);\n  if(top.id.startsWith("iq-"))return quarry.windJacket(top,tone);');
  return patch(s,'if(legs.id.startsWith("iq-"))return quarry.windLegs(legs,top);','if(legs.id.startsWith("jc-seal45-"))return jadecrag45.windLegs(legs,top);\n  if(legs.id.startsWith("iq-"))return quarry.windLegs(legs,top);');
 }
 if(id.endsWith('/outfit-layers.ts')){
  s='import {jadecrag45} from "./jadecrag-fit.ts";\n'+s;
  s=patch(s,'quarryMantle:worn.body?.id==="iq-cleric-1"?quarry:undefined','quarryMantle:worn.body?.id==="jc-seal45-1"?jadecrag45:worn.body?.id==="iq-cleric-1"?quarry:undefined');
  s=patch(s,"stormStaff:worn.rod?.id==='iq-cleric-3'","stormStaff:worn.rod?.id==='jc-seal45-3'||worn.rod?.id==='iq-cleric-3'");
  return patch(s,'stormRod:worn.rod?.id==="sw-mage-3"','stormRod:worn.rod?.id==="jc-seal45-3"||worn.rod?.id==="sw-mage-3"');
 }
 if(id.endsWith('/hollowwood-hands.ts')){
  s=patch(s,'"iq-cleric-4":{kind:"spellbook",angle:-6,width:103,height:111},','"jc-seal45-4":{kind:"spellbook",angle:-6,width:103,height:111},\n  "jc-seal45-3":{kind:"staff",grip:[121,286],jewel:[248,115],angle:-34,width:.92,length:1.2},\n  "iq-cleric-4":{kind:"spellbook",angle:-6,width:103,height:111},');
  return patch(s,'if(fit===FOREST_HAND_FITS["iq-cleric-3"])return staffMount(image,{','if(fit===FOREST_HAND_FITS["jc-seal45-3"])return staffMount(image,{angle:-34,origin:[121,286],scale:.48,split:8,top:-31,bottom:83,colors:["#352029","#99705a","#57402e","#1d191c"],jewel:[248,115]},at);\n      if(fit===FOREST_HAND_FITS["iq-cleric-3"])return staffMount(image,{');
 }
 if(id.endsWith('/character-look.ts')){
  s=patch(s,'if(id==="sw-mage-0"||id?.startsWith("tp-stormseal-")','if(id==="jc-seal45-0"||id==="sw-mage-0"||id?.startsWith("tp-stormseal-")');
  return patch(s,'if(id==="tp-stormseal-cleric-0"||id==="iq-cleric-0")','if(id==="jc-seal45-0"||id==="tp-stormseal-cleric-0"||id==="iq-cleric-0")');
 }
 if(id.endsWith('/codex/cleric/cleric.mjs'))return patch(s,'function stormSleeve(c,b,quarry){','function stormSleeve(c,b,quarry){if(quarry?.jadeSleeve){quarry.jadeSleeve(c,b,b.shoulder.x<0);return;}');
}
module.exports={transform};
