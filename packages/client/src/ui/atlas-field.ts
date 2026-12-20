import { meadowLevel } from "@upclass/shared/data/meadow-quality.ts";
import { hunts,rateText } from "../logic/hunt-index.ts";
import { sellPriceOf } from "@upclass/shared/data/shop.ts";
import { equipmentOf } from "@upclass/shared/data/equipment.ts";
import { ITEM_TYPES } from "@upclass/shared/data/items.ts";
import { elementArt } from "../art/world/monster-mark.ts";
import { pickItemIcon } from "../art/ui/item-art.ts";
import { mapPicture } from "../art/ui/v71-art.ts";
import { fieldStyle } from "./atlas-field-style.ts";

const elements = {water:"น้ำ", wind:"ลม", plant:"พืช", earth:"ดิน", normal:"ปกติ", fire:"ไฟ"};
const groups:Record<string,string> = {material:"วัตถุดิบ", herb:"สมุนไพร", trade:"ของซื้อขาย", collectible:"ของสะสม", treasure:"สมบัติ", equipment:"อุปกรณ์", mapRare:"ของหายากประจำแมป"};
const tileOrder = ["slime.leaf","puffcap.sleepy","bun.sprout","crab.pebble","beetle.acorn","goblin.rookie"];
const element = (kind:keyof typeof elements) =>
  `<span class="el ${kind}"><img src="${elementArt[kind]}" alt="">${elements[kind]}</span>`;
const crown = '<svg class="crown" viewBox="0 0 80 50" aria-hidden="true"><path d="M10 38 4 9l21 13L40 3l15 19L76 9l-6 29z" fill="#ffcf55" stroke="#673915" stroke-width="4" stroke-linejoin="round"/><path d="M10 34H70V44H10Z" fill="#d78b2f" stroke="#633817" stroke-width="3"/><path d="m40 19 7 11-7 11-7-11z" fill="#6ff8ec" stroke="#275754" stroke-width="2"/><path d="M14 36H29M51 36H66" stroke="#ffeb9e" stroke-width="3"/></svg>';

// Display data only. This panel never requests a roll, travel or a boss spawn.
export function meadowCard(box:HTMLElement, current:boolean, risk:string, route:string,
  spots:string, links:string, count:number, mapId:string) {
  const field=hunts.get(mapId)!, monsters=field.species;
  const forest=mapId!=="meadow-01",stairs=mapId==="forest-stairs-01",tower=mapId==="watchtower-01",camp=mapId==="caravan-camp-01";
  const atlas=camp?new URL("../../../../data/Monster/caravan-camp-v1/field-review/atlas.png",import.meta.url).href:tower?new URL("../../../../data/Monster/watchtower-v1/field-review/atlas.png",import.meta.url).href:stairs?new URL("../../../../data/Monster/forest-stairs-v1/field-review/atlas.png",import.meta.url).href:forest?new URL("../../../../data/Monster/hollowwood-shapes/field-review/atlas.png",import.meta.url).href:"";
  const get = (selector:string) => box.querySelector<HTMLElement>(selector)!;
  box.innerHTML = `<style>${fieldStyle}</style><section class="ua-field">
    <div id="hero" style="--field:url('${mapPicture(mapId)}')">
      <div><small>${current?"◎ ตำแหน่งปัจจุบัน":"✓ เปิดแล้ว"}</small><h2>${camp?"ค่ายกระโจม":tower?"หอคอย":stairs?"บันไดป่า":forest?"ป่าโพรงไม้":"ทุ่งใบอ่อน"}</h2></div>
      <div class="ua-range">Lv. ${field.range.join("–")} ${risk}</div>
    </div>
    <div id="pad">
      <div class="line"><h3>มอนสเตอร์ประจำพื้นที่</h3><em>${monsters.length} ชนิด</em></div>
      <div id="roster">${monsters.map(m=>{
        const tile = forest?monsters.indexOf(m):tileOrder.indexOf(m.typeId);
        const picture = tile < 0 ? "" : `<span class="portrait" style="${forest?"background-image:url("+atlas+");":""}background-position:${(tile%3)*50}% ${tile>2?100:0}%"></span>`;
        return `<button type="button">${picture}<span class="copy"><b>${m.name}</b>
          <span class="props">Lv. ${m.low}–${m.high} ${element(m.element??"normal")}</span></span></button>`;
      }).join("")}</div>
      <div class="line"><h3>ไอเทมที่ดรอป</h3><em id="from"></em></div>
      <div id="loot"></div><div id="detail" role="status"></div>
      <details id="catalog"><summary>ของดรอปทั้งหมดในแมพ <b>${field.items.size} รายการ</b></summary>
        <input type="search" id="find-loot" placeholder="ค้นหาชื่อไอเทมหรือมอนสเตอร์" aria-label="ค้นหาชื่อไอเทมหรือมอนสเตอร์">
        <div class="ua-filters"><button data-filter="all" aria-pressed="true">ทั้งหมด</button><button data-filter="gear" aria-pressed="false">อุปกรณ์</button><button data-filter="rare" aria-pressed="false">แรร์ประจำแมพ</button><small id="loot-total"></small></div>
        <div id="all-drops"></div>
      </details>
      ${route}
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
  const list=get("#all-drops"),search=box.querySelector<HTMLInputElement>("#find-loot")!;
  const price=(id:string)=>{
    const n=sellPriceOf(id);
    return (equipmentOf(id)?" · Lv."+meadowLevel(id):"")+(n===undefined?"":" · ขาย "+n.toLocaleString("en-US")+" เหรียญ");
  };
  const iconNode=(id:string)=>{
    const pick=pickItemIcon(id,48);
    if(pick.kind==="art"||pick.kind==="unknown"){
      const img=new Image();img.src=pick.url;img.alt="";return img;
    }
    return document.createTextNode(pick.kind==="coin"?"🪙":"?");
  };
  let filter="all";
  const redraw=()=>{
    const q=search.value.trim().toLowerCase();
    const rows=[];
    for(const [id,sources] of field.items){
      const item=ITEM_TYPES[id]!,pool=sources[0]!.pool;
      if(filter==="gear"?!equipmentOf(id):filter==="rare"&&pool!=="mapRare")continue;
      if(q&&![item.name,...sources.map(s=>s.monster)].some(n=>n.toLowerCase().includes(q)))continue;
      const row=document.createElement("div");
      row.className="ua-source";
      row.innerHTML=`<div><b>${item.name}</b><small>${groups[pool]??"ไอเทม"}${price(id)}</small></div>
        <div class="ua-origins">${sources.map(s=>`<span>${s.monster} <strong>${rateText(s.chance)}</strong></span>`).join("")}</div>`;
      row.prepend(iconNode(id));rows.push(row);
    }
    get("#loot-total").textContent=rows.length+" รายการ";
    list.replaceChildren(...(rows.length?rows:["ไม่พบของดรอปที่ค้นหา"]));
  };
  const catalog=box.querySelector<HTMLDetailsElement>("#catalog")!;
  catalog.ontoggle=()=>{if(catalog.open){redraw();catalog.scrollIntoView({block:"start"})}};
  search.oninput=redraw;
  search.onkeydown=e=>{if(e.key!=="Escape"&&e.key!=="Tab")e.stopPropagation()};
  const buttons=box.querySelectorAll<HTMLButtonElement>("[data-filter]");
  for(const btn of buttons)btn.onclick=()=>{
    filter=btn.dataset.filter!;
    for(const b of buttons)b.setAttribute("aria-pressed",String(btn===b));
    redraw();
  };
  const roster = Array.from(box.querySelectorAll<HTMLButtonElement>("#roster button"));
  const loot = get("#loot");
  const select = (index:number)=>{
    const m = monsters[index]!;
    roster.forEach((b,j)=>b.setAttribute("aria-pressed",String(j===index)));
    get("#from").textContent=m.name+" · "+m.drops.length+" รายการ";
    let selected=0;
    const choices = m.drops.map(({itemTypeId,pool},j)=>{
      const el=document.createElement("button");
      el.className=pool??"";
      el.type="button";
      el.setAttribute("aria-label",ITEM_TYPES[itemTypeId]!.name);
      el.append(iconNode(itemTypeId));
      el.onpointerenter=e=>{if(e.pointerType==="mouse")inspect(j)};
      el.onfocus=()=>{selected=j;inspect(j)};
      el.onclick=()=>{selected=j;inspect(j)};
      return el;
    });
    const inspect = (j:number)=>{
      const d=m.drops[j]!;
      choices.forEach((b,k)=>b.setAttribute("aria-pressed",String(k===j)));

      get("#detail").innerHTML=`<div><strong>${ITEM_TYPES[d.itemTypeId]!.name}</strong>
        <small>${groups[d.pool??""]??"ไอเทม"}${price(d.itemTypeId)}</small></div>
        <div class="chance"><small>โอกาสดรอปเดี่ยว</small><b>${rateText(d.winnerChance??d.chance)}</b></div>`;
    };
    loot.classList.toggle("ua-eight",choices.length===8);
    loot.replaceChildren(...choices);
    loot.onpointerleave=()=>inspect(selected);
    inspect(0);
  };
  roster.forEach((b,i)=>b.onclick=()=>{select(i);get("#detail").scrollIntoView({block:"nearest"})});
  select(0);
}
