function solarFiles(id:string){
 const n=id.startsWith("sr-45-")?1:0;
 if(id==="mm-eclipse-mage-1")return ["sr-part-moonSleeve"];
 if(!id.startsWith("sr-"))return;
 const keys:Record<string,string[]>={head:["rear","brim"],body:["coat","hem","pad0","pad1","arm00","arm01","arm10","arm11"],legs:["boot0","boot1"]};
 const slot=id.slice(6);
 if(keys[slot])return [...keys[slot].map(k=>n+"-"+k),...(n&&slot==="body"?["sunSleeve","doublet"]:[])].map(k=>"sr-part-"+k);
 return ["sr-part-"+(slot==="right-hand"?(n?"rod":"sword"):(n?"book":"shield"))];
}

// Atlas references are shared by the head, sleeves and trousers. No eager image loads.
export const ringUrl=(file:string)=>(import.meta.env?.BASE_URL ?? "/")+"art/moon-storm/"+file+".png";
const pictures=new Map<string,HTMLImageElement>();
export function sheet(file:string){
  let img=pictures.get(file);
  if(!img){
    img=new Image();
    pictures.set(file,img);
    img.onerror=()=>setTimeout(()=>pictures.delete(file),3000);
    img.src=ringUrl(file);
  }
  return img;
}
export function ringFiles(id:string){
  if(id.startsWith("sr-"))return solarFiles(id);
  if(id==="mm-eclipse-mage-1")return ["mm-party","mm-gear","sr-part-moonSleeve"];
  if(id.startsWith("sv-assassin-"))return id.endsWith("-0")?["sv-fit"]:id.endsWith("-1")?["sv-gear"]:id.endsWith("-2")?["sv-gear","sv-fit"]:[id];
  if(id.startsWith("jc-seal45-"))return /-[012]$/.test(id)?["jc-fitted","jc-gear"]:[id];
  if(id.startsWith("fg-"))return [/-[012]$/.test(id)?"fg-gear":id];
  if(id.startsWith("sw-"))return [/-[012]$/.test(id)?"sw-gear":id];
  if(id.startsWith("iq-"))return [/-[012]$/.test(id)?"iq-gear":id];
  if(id.startsWith("mm-eclipse-")){
    if(id.endsWith("-0"))return [id==="mm-eclipse-warrior-0" || id==="mm-eclipse-mage-0"?"hats-v2":"mm-party"];
    if(id.endsWith("-1")||id.endsWith("-2"))return ["mm-party","mm-gear"];
    return [id.endsWith("archer-3")?"bows-v3":id.endsWith("cleric-3")?"arms-v2":id];
  }
  if(id.startsWith("tp-stormseal-"))return [/-[012]$|archer-3$/.test(id)?"tp-gear":id];
}
