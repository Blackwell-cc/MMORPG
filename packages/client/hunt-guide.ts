import { Atlas } from "./src/ui/atlas.ts";
// Read-only local review. The village is an orientation marker, not a connected character.
const atlas=new Atlas(document.body,()=>{},()=>{},()=>false);
atlas.open("town-01",0);
const initial = new URLSearchParams(location.search).get("map") ?? "sw";
const choices=document.querySelectorAll<HTMLButtonElement>(".ua-picks button");
for(const b of choices)if(b.dataset.key===initial)b.click();
const home=document.querySelector<HTMLButtonElement>(".ua-home")!;
home.textContent="◎ กลับไปดูหมู่บ้าน";
document.querySelector(".ua-land")!.addEventListener("contextmenu",e=>{
  e.stopImmediatePropagation();e.preventDefault();
},true);
