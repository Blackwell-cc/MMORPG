const $=sel=>document.querySelector(sel);
const {geo:g,beasts,icons}=atlas;
const names={n:"ป่าโพรงไม้",ne:"ทุ่งใบอ่อน",e:"ถ้ำผลึก",nw:"บันไดป่า",c:"หมู่บ้าน",se:"ป่ารากอำพัน",w:"หอคอย",sw:"ค่ายกระโจม",s:"กังหันกลางผา"};
const anchors={n:[620,357],ne:[831,347],e:[1042,356],nw:[596,472],c:[819,482],se:[1045,479],w:[599,578],sw:[810,610],s:[1033,580]};
const svg=$("#art");$("#rose").src=atlas.compass;$("#lock").src=atlas.lock;
function draw(zoom){
 const k=zoom?1:1.52;
 $("#near").setAttribute("aria-pressed",zoom);$("#far").setAttribute("aria-pressed",!zoom);
 svg.setAttribute("viewBox",zoom?"425 200 810 500":"0 0 1672 941");
 svg.style.overflow=zoom?"visible":"hidden";
 const pin='<g transform="translate(0 -18)"><path d="M0 0C-4-9-16-17-16-29a16 16 0 1 1 32 0C16-17 4-9 0 0Z" fill="#057675" stroke="#fff7db" stroke-width="2"/><circle cy="-32" r="5" fill="#fff8db"/><path d="M-9-20Q-8-30 0-27Q8-30 9-20Z" fill="#fff8db"/></g>';
 svg.innerHTML=`<defs><image id="land" href="${atlas.terrain}" width="1672" height="941"/><clipPath id="open"><path d="${g.frame}"/></clipPath><g id="closed"><circle r="13" fill="#292116" stroke="#d7b271" stroke-width="1.6"/><image x="-8" y="-8" width="16" height="16" href="${atlas.lock}"/></g></defs>
 <use href="#land" style="filter:grayscale(.9) brightness(.72)"/><use href="#land" clip-path="url(#open)"/>
 <g stroke-linecap="round" fill="none" stroke-dasharray="${6*k} ${5*k}"><path d="${g.rest+g.borders}" stroke="#152724" stroke-width="${3*k}" opacity=".68"/><path d="${g.rest}" stroke="#f2dfbb" stroke-width="${k*1.4}" opacity=".72"/><path d="${g.borders}" stroke="#fff2c6" stroke-width="${k*1.6}"/></g>
 <path d="${g.frame}" fill="none" stroke="#ffe0a0" stroke-width="${2*k}"/><path d="${g.zones.ne}" fill="#ffdd5d2b" stroke="#ffde89" stroke-width="${k*3.4}"/>
 ${g.outer.map(o=>`<use href="#closed" transform="translate(${o.anchor}) scale(${zoom?.88:1.32})"/>`).join("")}
 ${g.matrix.flat().map(key=>{
 const x=[...names[key]].filter(c=>!/[ัิ-ฺ็-๎]/.test(c)).length*9.3+27;
 return `<g transform="translate(${anchors[key]}) scale(${k})">${key==="ne"?pin:""}<rect x="${-x/2}" y="-14" width="${x}" height="28" rx="14" fill="${key==="ne"?"#00665d":"#0b2126ed"}" stroke="${key==="ne"?"#a5ffef":"#eac58d"}" stroke-width="1.4"/><text y="5" font-size="15" text-anchor="middle" fill="#fff3d5">${names[key]}</text></g>`
 }).join("")}`;
}
$("#near").onclick=()=>draw(true);$("#far").onclick=()=>draw(false);draw(true);
const elements={water:"น้ำ",wind:"ลม",plant:"พืช",earth:"ดิน",normal:"ปกติ"};
const groups={material:"วัตถุดิบ",herb:"สมุนไพร",trade:"ของซื้อขาย",collectible:"ของสะสม",treasure:"สมบัติ",equipment:"อุปกรณ์",mapRare:"ของหายากประจำแมป"};
const element=m=>`<span class="el ${m.element}"><img src="${m.symbol}" alt="">${elements[m.element]}</span>`;
const crown='<svg class="crown" viewBox="0 0 80 50" aria-hidden="true"><path d="M10 38 4 9l21 13L40 3l15 19L76 9l-6 29z" fill="#ffcf55" stroke="#673915" stroke-width="4" stroke-linejoin="round"/><path d="M10 34H70V44H10Z" fill="#d78b2f" stroke="#633817" stroke-width="3"/><path d="m40 19 7 11-7 11-7-11z" fill="#6ff8ec" stroke="#275754" stroke-width="2"/><path d="M14 36H29M51 36H66" stroke="#ffeb9e" stroke-width="3"/></svg>';
document.querySelectorAll(".royal").forEach(n=>n.insertAdjacentHTML("beforeend",crown));
$("#boss-elem").innerHTML=$("#bossstat").innerHTML=element(beasts[0])+'<span class="boss-lvl">Lv. 7</span>';
$("#boss").onclick=()=>$("dialog").showModal();
$("#dismiss").onclick=()=>$("dialog").close();
$("dialog").onclick=e=>{if(e.target===$("dialog"))$("dialog").close()};
const roster=$("#roster"),loot=$("#loot");
roster.innerHTML=beasts.map((m,i)=>`<button data-m="${i}" aria-pressed="false"><span class="portrait" style="background-position:${(m.tile%3)*50}% ${m.tile>2?100:0}%"></span><span class="copy"><b>${m.name}</b><span class="props"><span>Lv. ${m.level}</span>${element(m)}</span></span></button>`).join("");
let current=0,chosen=0;
function showItem(i){
 const item=beasts[current].items[i];
 [...loot.children].forEach((el,j)=>el.setAttribute("aria-pressed",i===j));
 const count=item.min===item.max?item.min:item.min+"–"+item.max;
 $("#detail").innerHTML=`<div><strong>${item.name}</strong><small>${groups[item.pool]}　·　${count} ชิ้น</small></div><div class="chance"><small>โอกาสดรอปพื้นฐาน</small><b>${+(100*item.chance).toFixed(3)}%</b></div>`;
}
function pick(i){
 current=i;chosen=0;const m=beasts[i];
 [...roster.children].forEach((el,j)=>el.setAttribute("aria-pressed",i===j));
 $("#from").textContent=m.name;
 loot.innerHTML=m.items.map((a,j)=>`<button class="${a.pool}" aria-label="${a.name}" data-d="${j}"><img src="${icons[a.id]}" alt=""></button>`).join("");
 [...loot.children].forEach((el,j)=>{
  el.onpointerenter=e=>{if(e.pointerType==="mouse")showItem(j)};
  el.onfocus=()=>showItem(j);el.onclick=()=>{chosen=j;showItem(j)};
 });showItem(0);
}
loot.onpointerleave=()=>showItem(chosen);
[...roster.children].forEach((el,i)=>el.onclick=()=>pick(i));
pick(2);
