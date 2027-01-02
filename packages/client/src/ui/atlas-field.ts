import {RING_TYPES} from "@upclass/shared/data/moon-storm.ts";
import {PLUM_TYPES} from "@upclass/shared/data/plum-ridge-monsters.ts";
import {PINE_TYPES} from "@upclass/shared/data/pine-monsters.ts";
import {pineMonsterUrl} from "../art/world/forest-view.ts";
import { WIND_TYPES } from "@upclass/shared/data/windward-monsters.ts";
import { fieldDrops } from "@upclass/shared/rules/assassin-drops.ts";
import { POLLEN_TYPES } from "@upclass/shared/data/pollen-monsters.generated.ts";
import { CRYSTAL_TYPES } from "@upclass/shared/data/crystal-monsters.generated.ts";
import { windMonsterUrl,crystalMonsterUrl,pollenMonsterUrl } from "../art/world/forest-view.ts";
import { FOREST_TYPES,STAIRS_TYPES,TOWER_TYPES,CAMP_TYPES,MILL_TYPES,AMBER_TYPES } from "@upclass/shared/data/forest-monsters.ts";
import { FIELD_MONSTER_TYPE_IDS, MONSTER_TYPES } from "@upclass/shared/data/slime.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { MEADOW_LEVEL_PROFILES } from "@upclass/shared/data/meadow-levels.ts";
import { chanceByLevel } from "../logic/bag-v88.ts";
import { elementArt } from "../art/world/monster-mark.ts";
import { pickItemIcon } from "../art/ui/item-art.ts";
import { mapPicture } from "../art/ui/v71-art.ts";
import { fieldStyle } from "./atlas-field-style.ts";

const elements = {water:"น้ำ", wind:"ลม", plant:"พืช", earth:"ดิน", normal:"ปกติ", fire:"ไฟ"};
const groups:Record<string,string> = {material:"วัตถุดิบ", herb:"สมุนไพร", trade:"ของซื้อขาย", collectible:"ของสะสม", treasure:"สมบัติ", equipment:"อุปกรณ์", mapRare:"ของหายากประจำแมป"};
const tileOrder = ["slime.leaf","puffcap.sleepy","bun.sprout","crab.pebble","beetle.acorn","goblin.rookie"];
const meadow = FIELD_MONSTER_TYPE_IDS.map(id => MONSTER_TYPES[id]!);
/** (G9.113) มอนทุ่งใบอ่อนชนิดเดียวมีหลายเลเวล (ตารางเดียวกับที่จุดเกิดใช้) */
const meadowLevels = (m:{codexKey?:string;level?:number}) =>
  ((MEADOW_LEVEL_PROFILES as Record<string,readonly {level:number}[]>)[m.codexKey??""]??[{level:m.level!}]).map(l=>l.level);
const element = (kind:keyof typeof elements) =>
  `<span class="el ${kind}"><img src="${elementArt[kind]}" alt="">${elements[kind]}</span>`;
const crown = '<svg class="crown" viewBox="0 0 80 50" aria-hidden="true"><path d="M10 38 4 9l21 13L40 3l15 19L76 9l-6 29z" fill="#ffcf55" stroke="#673915" stroke-width="4" stroke-linejoin="round"/><path d="M10 34H70V44H10Z" fill="#d78b2f" stroke="#633817" stroke-width="3"/><path d="m40 19 7 11-7 11-7-11z" fill="#6ff8ec" stroke="#275754" stroke-width="2"/><path d="M14 36H29M51 36H66" stroke="#ffeb9e" stroke-width="3"/></svg>';

// Display data only. This panel never requests a roll, travel or a boss spawn.
export function meadowCard(box:HTMLElement, current:boolean, risk:string, route:string,
  spots:string, links:string, count:number, forest=false, stairs=false, tower=false, camp=false, mill=false, amber=false, crystal=false,pollen=false,wind=false,pine=false,plum=false,ring="") {
  const fieldTypes=ring?RING_TYPES.filter(m=>m.codexKey?.startsWith(ring)):plum?PLUM_TYPES:pine?PINE_TYPES:wind?WIND_TYPES:pollen?POLLEN_TYPES:crystal?CRYSTAL_TYPES:amber?AMBER_TYPES:mill?MILL_TYPES:camp?CAMP_TYPES:tower?TOWER_TYPES:stairs?STAIRS_TYPES:FOREST_TYPES;
  const monsters=forest ? fieldTypes.filter((m,j)=>fieldTypes.findIndex(x=>x.codexKey===m.codexKey)===j):meadow;
  const atlas=ring||plum||pine||wind||pollen||crystal?"":amber?new URL("../../../../data/Monster/amber-grove-v1/field-review/atlas.png",import.meta.url).href:mill?new URL("../../../../data/Monster/windmill-bluff-v1/field-review/atlas.png",import.meta.url).href:camp?new URL("../../../../data/Monster/caravan-camp-v1/field-review/atlas.png",import.meta.url).href:tower?new URL("../../../../data/Monster/watchtower-v1/field-review/atlas.png",import.meta.url).href:stairs?new URL("../../../../data/Monster/forest-stairs-v1/field-review/atlas.png",import.meta.url).href:forest?new URL("../../../../data/Monster/hollowwood-shapes/field-review/atlas.png",import.meta.url).href:"";
  const get = (selector:string) => box.querySelector<HTMLElement>(selector)!;
  const levels = forest?fieldTypes.map(m=>m.level!):monsters.flatMap(meadowLevels);
  box.innerHTML = `<style>${fieldStyle}</style><section class="ua-field">
    <div id="hero" style="--field:url('${mapPicture(ring==="sv-"?"shadowveil-pavilion-01":ring==="fg-"?"frostglass-basin-01":ring==="sw-"?"spirit-wreck-01":ring==="iq-"?"ironwhorl-quarry-01":ring==="mm-"?"moon-mirror-01":ring==="tp-"?"thunder-plateau-01":plum?"plum-ridge-01":pine?"bell-pines-01":wind?"wind-rise-01":pollen?"pollen-bells-01":crystal?"crystal-cavern-01":amber?"amber-root-01":mill?"windmill-bluff-01":camp?"caravan-camp-01":tower?"watchtower-01":stairs?"forest-stairs-01":forest?"hollowwood-01":"meadow-01")}')">
      <div><small>${current?"◎ ตำแหน่งปัจจุบัน":"✓ เปิดแล้ว"}</small><h2>${ring==="sv-"?"ศาลาม่านเงา":ring==="fg-"?"แอ่งเกลือเหมันต์":ring==="sw-"?"สุสานเรือวิญญาณ":ring==="iq-"?"เหมืองเกลียวเหล็ก":ring==="mm-"?"แอ่งจันทร์สะท้อน":ring==="tp-"?"ที่ราบอัสนีบาต":plum?"เนินเหมยชายสน":pine?"หุบสนระฆังเก่า":wind?"เนินรวงลม":pollen?"ทุ่งกระดิ่งเกสร":crystal?"ถ้ำผลึก":amber?"ป่ารากอำพัน":mill?"กังหันกลางผา":camp?"ค่ายกระโจม":tower?"หอคอย":stairs?"บันไดป่า":forest?"ป่าโพรงไม้":"ทุ่งใบอ่อน"}</h2></div>
      <div class="ua-range">Lv. ${Math.min(...levels)}–${Math.max(...levels)} ${risk}</div>
    </div>
    <div id="pad">${route}
      <div class="line"><h3>มอนสเตอร์ประจำพื้นที่</h3><em>${monsters.length} ชนิด</em></div>
      <div id="roster">${monsters.map(m=>{
        const tile = forest?monsters.indexOf(m):tileOrder.indexOf(m.typeId);
        const picture = ring || plum || pine || wind || crystal || pollen ? `<span class="portrait" style="background-image:url(${(ring?(key:string)=>`${import.meta.env?.BASE_URL ?? "/"}art/moon-storm/${key}.png`:plum?(key:string)=>`${import.meta.env?.BASE_URL ?? "/"}art/plum-ridge/monsters/${key}.png`:pine?pineMonsterUrl:wind?windMonsterUrl:pollen?pollenMonsterUrl:crystalMonsterUrl)(m.codexKey!)});background-size:contain;background-repeat:no-repeat;background-position:center"></span>` : tile < 0 ? "" : `<span class="portrait" style="${forest?"background-image:url("+atlas+");":""}background-position:${(tile%3)*50}% ${tile>2?100:0}%"></span>`;
        return `<button type="button">${picture}<span class="copy"><b>${m.name}</b>
          <span class="props">Lv. ${m.level}${forest&&fieldTypes.some(o=>o.codexKey===m.codexKey&&o.level!==m.level)?"–"+Math.max(...fieldTypes.filter(o=>o.codexKey===m.codexKey).map(o=>o.level!)):forest?"":"–"+Math.max(...meadowLevels(m))} ${element(m.element??"normal")}</span></span></button>`;
      }).join("")}</div>
      <div class="line"><h3>ไอเทมที่ดรอป</h3><em id="from"></em></div>
      <div id="loot"></div><div id="detail" role="status"></div>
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
  if(forest){boss.previousElementSibling?.remove();boss.remove();lore.remove();}
  boss.onclick=()=>{
    lore.hidden=!lore.hidden;
    boss.setAttribute("aria-expanded",String(!lore.hidden));
    get(".more").textContent=lore.hidden?"ดูตัวอย่าง　›":"ย่อข้อมูล　⌃";
    if(!lore.hidden)lore.scrollIntoView({block:"nearest"});
  };
  const roster = Array.from(box.querySelectorAll<HTMLButtonElement>("#roster button"));
  const loot = get("#loot");
  const select = (index:number)=>{
    const m = monsters[index]!;
    roster.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===index)));
    get("#from").textContent=m.name;
    let selected=0;
    const region=ring==="sv-"?"shadowveil-pavilion-01":ring==="fg-"?"frostglass-basin-01":ring==="sw-"?"spirit-wreck-01":ring==="iq-"?"ironwhorl-quarry-01":ring==="mm-"?"moon-mirror-01":ring==="tp-"?"thunder-plateau-01":plum?"plum-ridge-01":pine?"bell-pines-01":wind?"wind-rise-01":pollen?"pollen-bells-01":crystal?"crystal-cavern-01":amber?"amber-root-01":mill?"windmill-bluff-01":camp?"caravan-camp-01":tower?"watchtower-01":stairs?"forest-stairs-01":forest?"hollowwood-01":"meadow-01";
    const profiles=(ring||plum||pine||wind||pollen||crystal?fieldTypes.filter(o=>o.codexKey===m.codexKey):[m]).map(o=>({...o,drops:fieldDrops(region,o)}));
    // มอนทุ่งใบอ่อนชนิดเดียวมีหลายเลเวล (ตารางเดียวกัน) เพดานอุปกรณ์ต่างกันที่ Lv 8
    const oddsLevels=forest?profiles:meadowLevels(m).map(level=>({level,drops:profiles[0]!.drops}));
    const drops=profiles.flatMap(p=>p.drops.map(d=>({...d,level:p.level}))).filter((d,i,all)=>all.findIndex(o=>o.itemTypeId===d.itemTypeId)===i);
    const choices = drops.map(({itemTypeId,pool},j)=>{
      const el=document.createElement("button");
      el.className=pool??"";
      el.type="button";
      el.setAttribute("aria-label",ITEM_TYPES[itemTypeId]!.name);
      const icon=pickItemIcon(itemTypeId,48);
      if(icon.kind==="art"||icon.kind==="unknown"){
        const img=new Image();img.src=icon.url;img.alt="";el.append(img);
      }else el.textContent="?";
      el.onpointerenter=e=>{if(e.pointerType==="mouse")inspect(j)};
      el.onfocus=()=>inspect(j);
      el.onclick=()=>{selected=j;inspect(j)};
      return el;
    });
    const inspect = (j:number)=>{
      const d=drops[j]!;
      choices.forEach((b,k)=>b.setAttribute("aria-pressed",String(k===j)));
      const qty=1;
      get("#detail").innerHTML=`<div><strong>${ITEM_TYPES[d.itemTypeId]!.name}</strong>
        <small>${groups[d.pool??""]??"ไอเทม"} · ${qty} ชิ้น</small></div>
        <div class="chance"><small>โอกาสได้รับ</small><b>${chanceByLevel(oddsLevels,d.itemTypeId)}</b></div>`;
    };
    loot.replaceChildren(...choices);
    loot.onpointerleave=()=>inspect(selected);
    inspect(0);
  };
  roster.forEach((b,i)=>b.onclick=()=>select(i));
  select(0);
}
