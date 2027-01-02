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
const pollenFiles:Record<string,string[]>={
  "pb40-archer-head": [
    "pb40-part-0-rear",
    "pb40-part-0-brim"
  ],
  "pb40-archer-body": [
    "pb40-part-0-coat",
    "pb40-part-0-hem",
    "pb40-part-0-arm00",
    "pb40-part-0-arm01",
    "pb40-part-0-arm10",
    "pb40-part-0-arm11",
    "pb40-part-0-pad0",
    "pb40-part-0-pad1"
  ],
  "pb40-archer-legs": [
    "pb40-part-0-boot0",
    "pb40-part-0-boot1"
  ],
  "pb40-archer-right-hand": [
    "pb40-part-bow"
  ],
  "pb40-archer-left-hand": [
    "pb40-part-quiver"
  ],
  "pb40-mage-head": [
    "pb40-part-1-rear",
    "pb40-part-1-brim"
  ],
  "pb40-mage-body": [
    "pb40-part-cape",
    "pb40-part-1-coat",
    "pb40-part-1-hem",
    "pb40-part-bellSleeve",
    "pb40-part-1-arm10",
    "pb40-part-1-arm11",
    "pb40-part-1-pad0",
    "pb40-part-1-pad1"
  ],
  "pb40-mage-legs": [
    "pb40-part-1-boot0",
    "pb40-part-1-boot1"
  ],
  "pb40-mage-right-hand": [
    "pb40-part-rod"
  ],
  "pb40-mage-left-hand": [
    "pb40-part-book"
  ]
};
export function ringFiles(id:string){
  if(id.startsWith("pb40-"))return pollenFiles[id];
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
