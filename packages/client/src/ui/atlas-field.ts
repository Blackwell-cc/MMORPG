import { CRYSTAL_TYPES } from "@upclass/shared/data/crystal-monsters.generated.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { AMBER_TYPES,CAMP_TYPES,FOREST_TYPES,MILL_TYPES,STAIRS_TYPES,TOWER_TYPES } from "@upclass/shared/data/forest-monsters.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { meadowLevel } from "@upclass/shared/data/meadow-quality.ts";
import { PINE_TYPES } from "@upclass/shared/data/pine-monsters.ts";
import { PLUM_TYPES } from "@upclass/shared/data/plum-ridge-monsters.ts";
import { POLLEN_TYPES } from "@upclass/shared/data/pollen-monsters.generated.ts";
import type { MonsterTypeDef } from "@upclass/shared/data/slime.ts";
import { WIND_TYPES } from "@upclass/shared/data/windward-monsters.ts";
import { DROP_GROUPS,mapDrops,mapMonsters,monsterChance,monsterDrops } from "../logic/map-drops.ts";
import { TH } from "../logic/text-th.ts";
import { touchMode } from "../logic/touch-mode.ts";
import { elementArt } from "../art/world/monster-mark.ts";
import { crystalMonsterUrl,pineMonsterUrl,pollenMonsterUrl,windMonsterUrl } from "../art/world/forest-view.ts";
import { pickItemIcon } from "../art/ui/item-art.ts";
import { mapPicture } from "../art/ui/v71-art.ts";
import { fieldStyle } from "./atlas-field-style.ts";

const elements = {water:"น้ำ", wind:"ลม", plant:"พืช", earth:"ดิน", normal:"ปกติ", fire:"ไฟ"};
const groups:Record<string,string> = {material:"วัตถุดิบ", herb:"สมุนไพร", trade:"ของซื้อขาย", collectible:"ของสะสม", treasure:"สมบัติ", equipment:"อุปกรณ์", mapRare:"ของหายากประจำแมพ"};
const tileOrder = ["slime.leaf","puffcap.sleepy","bun.sprout","crab.pebble","beetle.acorn","goblin.rookie"];
/** ภาพมอนในแผ่นรวม 3 × 2 ช่อง เรียงตามลำดับชนิดของแมพเจ้าของ */
const sheets:readonly (readonly [readonly MonsterTypeDef[],string])[]=[
  [FOREST_TYPES,new URL("../../../../data/Monster/hollowwood-shapes/field-review/atlas.png",import.meta.url).href],
  [STAIRS_TYPES,new URL("../../../../data/Monster/forest-stairs-v1/field-review/atlas.png",import.meta.url).href],
  [TOWER_TYPES,new URL("../../../../data/Monster/watchtower-v1/field-review/atlas.png",import.meta.url).href],
  [CAMP_TYPES,new URL("../../../../data/Monster/caravan-camp-v1/field-review/atlas.png",import.meta.url).href],
  [MILL_TYPES,new URL("../../../../data/Monster/windmill-bluff-v1/field-review/atlas.png",import.meta.url).href],
  [AMBER_TYPES,new URL("../../../../data/Monster/amber-grove-v1/field-review/atlas.png",import.meta.url).href],
];
const art=(path:string)=>(key:string)=>`${import.meta.env?.BASE_URL ?? "/"}art/${path}/${key}.png`;
const pictures:readonly (readonly [readonly MonsterTypeDef[],(key:string)=>string])[]=[
  [CRYSTAL_TYPES,crystalMonsterUrl],[POLLEN_TYPES,pollenMonsterUrl],[WIND_TYPES,windMonsterUrl],[PINE_TYPES,pineMonsterUrl],[PLUM_TYPES,art("plum-ridge/monsters")],
];
/** ภาพประจำตัวของมอน: แผ่นรวมกับช่องที่เท่าไร หรือไฟล์ของตัวเอง */
export function portraitOf(m:MonsterTypeDef):{url?:string;tile?:number}{
  const field=tileOrder.indexOf(m.typeId);
  if(field>=0)return{tile:field};
  for(const [types,url] of sheets)if(types.some(t=>t.typeId===m.typeId))
    return{url,tile:[...new Set(types.map(t=>t.codexKey))].indexOf(m.codexKey)};
  const own=pictures.find(([types])=>types.some(t=>t.typeId===m.typeId));
  return{url:(own?.[1]??art("moon-storm"))(m.codexKey!)};
}
const portrait=(m:MonsterTypeDef)=>{
  const {url,tile}=portraitOf(m);
  return `<span class="portrait" style="${url?`background-image:url(${url});`:""}${tile===undefined?"background-size:contain;background-repeat:no-repeat;background-position:center":`background-position:${(tile%3)*50}% ${tile>2?100:0}%`}"></span>`;
};
const span=(levels:readonly number[])=>[...new Set([Math.min(...levels),Math.max(...levels)])].join("–");
const element = (kind:keyof typeof elements) =>
  `<span class="el ${kind}"><img src="${elementArt[kind]}" alt="">${elements[kind]}</span>`;
const crown = '<svg class="crown" viewBox="0 0 80 50" aria-hidden="true"><path d="M10 38 4 9l21 13L40 3l15 19L76 9l-6 29z" fill="#ffcf55" stroke="#673915" stroke-width="4" stroke-linejoin="round"/><path d="M10 34H70V44H10Z" fill="#d78b2f" stroke="#633817" stroke-width="3"/><path d="m40 19 7 11-7 11-7-11z" fill="#6ff8ec" stroke="#275754" stroke-width="2"/><path d="M14 36H29M51 36H66" stroke="#ffeb9e" stroke-width="3"/></svg>';

/** ช่องไอเทม 1 ช่อง · kind = กลุ่มของ ใช้เป็นสีพื้น · boss = มีแต่บอสที่ให้ */
interface Slot{itemTypeId:string;kind:string;boss?:boolean}

// Display data only. This panel never requests a roll, travel or a boss spawn.
export function meadowCard(box:HTMLElement, current:boolean, risk:string, route:string,
  spots:string, links:string, count:number, mapId:string) {
  const monsters=mapMonsters(mapId);
  const get = (selector:string) => box.querySelector<HTMLElement>(selector)!;
  const levels = monsters.flatMap(m=>m.levels);
  box.innerHTML = `<style>${fieldStyle}</style><section class="ua-field">
    <div id="hero" style="--field:url('${mapPicture(mapId)}')">
      <div><small>${current?"◎ ตำแหน่งปัจจุบัน":"✓ เปิดแล้ว"}</small><h2>${TH.mapNames[mapId]}</h2></div>
      <div class="ua-range">Lv. ${span(levels)} ${risk}</div>
    </div>
    <div id="pad">${route}
      <div class="line"><h3>มอนสเตอร์ประจำพื้นที่</h3><em>${monsters.length} ชนิด</em></div>
      <div id="roster">${monsters.map(({def,levels})=>`<button type="button">${portrait(def)}<span class="copy"><b>${def.name}</b>
          <span class="props">Lv. ${span(levels)} ${element(def.element??"normal")}</span></span></button>`).join("")}</div>
      <div class="line"><h3>ไอเทมที่ดรอป</h3><em id="from"></em><button type="button" id="whole">ภาพรวม</button></div>
      <div id="drops"><div id="loot"></div><div class="dock"><div id="detail" role="status"></div></div></div>
      <div class="line"><h3>บอสประจำพื้นที่</h3><em>ยังไม่เปิดในเบต้า</em></div>
      <button id="boss" aria-expanded="false" aria-controls="ua-lore">
        <span class="royal"><span class="portrait"></span>${crown}</span>
        <span class="spec"><small>ตัวอย่างบอส</small><strong>ราชาสไลม์ใบไม้</strong>
          <span id="boss-elem">${element("water")}<span class="boss-lvl">Lv. 7</span></span></span>
        <span class="more">ดูตัวอย่าง　›</span>
      </button>
      <div id="ua-lore" hidden>ผู้พิทักษ์ลานใบอ่อนที่ออกจากพุ่มไม้เมื่อฝูงสไลม์ตกอยู่ในอันตราย<br>ยังไม่กำหนดเวลาเกิดและรางวัล</div>
      <details id="travel"><summary>จุดสำคัญและทางเชื่อม ${count} ประตู</summary><p>${spots}</p>${links}</details>
    </div>
  </section>`;
  const boss = get("#boss"), lore = get("#ua-lore");
  if(mapId!=="meadow-01"){boss.previousElementSibling?.remove();boss.remove();lore.remove();}
  boss.onclick=()=>{
    lore.hidden=!lore.hidden;
    boss.setAttribute("aria-expanded",String(!lore.hidden));
    get(".more").textContent=lore.hidden?"ดูตัวอย่าง　›":"ย่อข้อมูล　⌃";
    if(!lore.hidden)lore.scrollIntoView({block:"nearest"});
  };
  const roster = Array.from(box.querySelectorAll<HTMLButtonElement>("#roster button"));
  const loot = get("#loot"), detail = get("#detail"), whole = get("#whole");
  const tag = (kind:string,text:string)=>{const el=document.createElement("i");el.className=kind;el.textContent=text;return el;};
  const icon = ({itemTypeId,kind,boss}:Slot,inspect:()=>void,choose:()=>void)=>{
    const el=document.createElement("button");
    el.className=kind;
    el.type="button";
    el.setAttribute("aria-label",ITEM_TYPES[itemTypeId]!.name);
    const pick=pickItemIcon(itemTypeId,48);
    if(pick.kind==="art"||pick.kind==="unknown"){
      const img=new Image();img.loading="lazy";img.decoding="async";img.src=pick.url;img.alt="";el.append(img);
    }else el.textContent="?";
    if(equipmentOf(itemTypeId))el.append(tag("lv","Lv."+meadowLevel(itemTypeId)));
    if(boss)el.append(tag("boss","บอส"));
    // ขยับเมาส์จริงเท่านั้น: หน้าเลื่อนแล้วมีชิ้นอื่นมาอยู่ใต้เมาส์ที่นิ่งอยู่ ไม่เปลี่ยนชิ้นที่กำลังดู
    el.onpointermove=e=>{if(e.pointerType==="mouse"&&el.getAttribute("aria-pressed")!=="true")inspect()};
    el.onfocus=inspect;
    el.onclick=choose;
    return el;
  };
  /** ชุดช่องไอเทม: ชี้หรือโฟกัส = ดูรายละเอียด · กด = ค้างที่ชิ้นนั้น */
  const fill = (items:readonly Slot[],first:number,describe:(j:number)=>void)=>{
    let selected=first;
    const inspect=(j:number)=>{
      choices.forEach((b,k)=>b.setAttribute("aria-pressed",String(k===j)));
      describe(j);
    };
    const choices=items.map((item,j)=>icon(item,()=>inspect(j),()=>{selected=j;inspect(j);if(touchMode())detail.scrollIntoView({block:"nearest"})}));
    loot.replaceChildren(...choices);
    loot.onpointerleave=()=>inspect(selected);
    inspect(first);
    return choices;
  };
  const mode = (index:number)=>{
    roster.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===index)));
    whole.setAttribute("aria-pressed",String(index<0));
    get("#drops").classList.toggle("whole",index<0);
  };
  /** ของของมอนตัวเดียว · item = ชิ้นที่เลือกไว้ตอนกดมาจากรายการ "ดรอปจาก" */
  const select = (index:number,item?:string)=>{
    const m = monsters[index]!, drops=monsterDrops(m);
    mode(index);
    get("#from").textContent=m.def.name;
    fill(drops.map(d=>({itemTypeId:d.itemTypeId,kind:d.pool??""})),Math.max(0,drops.findIndex(d=>d.itemTypeId===item)),j=>{
      const d=drops[j]!;
      detail.innerHTML=`<div><strong>${ITEM_TYPES[d.itemTypeId]!.name}</strong>
        <small>${groups[d.pool??""]??"ไอเทม"} · 1 ชิ้น</small></div>
        <div class="chance"><small>โอกาสได้รับ</small><b>${monsterChance(m,d.itemTypeId)}</b></div>`;
    });
  };
  /** (G9.129) ของทั้งแมพ: มอนทุกชนิดและบอส จัดเป็นกลุ่ม · รายละเอียดบอกทุกตัวที่ดรอป */
  const overview = ()=>{
    const drops=mapDrops(mapId,monsters);
    mode(-1);
    get("#from").textContent=`ทั้งแมพ · ${drops.length} ชิ้น`;
    const choices=fill(drops.map(d=>({itemTypeId:d.itemTypeId,kind:d.pool??d.group,boss:d.sources[0]!.monster===undefined})),0,j=>{
      const d=drops[j]!;
      detail.innerHTML=`<div class="what"><strong>${ITEM_TYPES[d.itemTypeId]!.name}</strong>
        <small>${groups[d.pool??d.group]??"ของจากบอส"}</small></div><small class="by">ดรอปจาก ${d.sources.length} แหล่ง</small>
        <div class="sources">${d.sources.map(o=>{
          const text=`<span>${o.name}${o.qty>1?" ×"+o.qty:""}</span><b>${o.chance}</b>`, kind=o.chance.startsWith("Lv.")?' class="long"':"";
          return o.monster===undefined?`<div${kind}>${text}</div>`:`<button type="button" data-monster="${o.monster}"${kind}>${text}</button>`;
        }).join("")}</div>`;
      detail.querySelectorAll<HTMLButtonElement>("[data-monster]").forEach(b=>b.onclick=()=>{
        select(Number(b.dataset.monster),d.itemTypeId);
        whole.scrollIntoView({block:"nearest"});
      });
    });
    for(const [group,title] of DROP_GROUPS){
      const first=drops.findIndex(d=>d.group===group);
      if(first<0)continue;
      const head=document.createElement("h4");
      head.textContent=`${title} · ${drops.filter(d=>d.group===group).length}`;
      choices[first]!.before(head);
    }
  };
  roster.forEach((b,i)=>b.onclick=()=>b.getAttribute("aria-pressed")==="true"?overview():select(i));
  whole.onclick=overview;
  overview();
}
