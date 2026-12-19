// Three views of the same item. No item stats or grant decisions live in this UI.
const {rules}=globalThis.GearBook;
const sampler=globalThis.FieldGrades.create(rules);
const {items,monsters}=JSON.parse(document.querySelector('#data').textContent);
const $=id=>document.getElementById(id);
const groups=[
  ['Archer　·　ธนู และอุปกรณ์แรร์ประจำป่า',['amberwing-bow','maple-bow','moss-crown','gate-lantern']],
  ['Warrior　·　ดาบและโล่',['wasp-foil','log-buckler','maple-saber','shale-wall']],
  ['Mage　·　คทาและตำรา',['fin-staff','mossring-book','maple-staff','slate-book']],
  ['ทุกอาชีพ　·　เสื้อและกางเกง',['fin-collar','burr-knees','scarlet-mantle','silk-knot']]
];
const role={warrior:'Warrior',archer:'Archer',mage:'Mage',all:'ทุกอาชีพ'};
const pct=x=>Number((100*x).toFixed(7))+'%';
const stats=i=>[i.stats,i.bonus??{}].flatMap((o,j)=>Object.entries(o).filter(([,n])=>n>0)
  .map(([k,n])=>`<span class="s${j}">${k.toUpperCase()} <b>+${n}</b></span>`)).join('');
const option=({id,value})=>{
 const {unit,name}=rules.affixes[id];
 return `<li>${name} <b>+${unit==='bp'?Number((value/100).toFixed(2))+'%':value}</b></li>`;
};
// Reproducible first examples for the printed sheets. A new seed only affects examples.
let seed=51;
function stream(key){
 let n=seed;
 for(const c of key)n=(Math.imul(n,31)+c.charCodeAt(0))>>>0;
 // Mix adjacent grade seeds before extracting a sample (Mulberry32).
 return ()=>{
  n=(n+0x6D2B79F5)>>>0;
  let t=Math.imul(n^(n>>>15),1|n);
  t^=t+Math.imul(t^(t>>>7),61|t);
  return ((t^(t>>>14))>>>0)/4294967296;
 };
}
function card(i,k){
 const copy=sampler.preview('hollowwood-01',i,k,stream(i.catalogKey+'-'+k));
 const grade=rules.grades[k],p=i.grades[grade.key];
 return `<article data-grade="${k+1}" style="--color:${grade.color}">
 <div class="face"><div class="pic"><img alt="${i.name}" src="${i.icon}"><em>${'I'.repeat(k+1)}</em><b>Lv.${i.minLevel}</b></div>
 <div><h3>${grade.name}</h3><div class="en">${grade.key.toUpperCase()}</div>
 <div class="rate"><b>${pct(p)}</b> เมื่อได้ชิ้นนี้</div></div></div>
 <div class="base"><label>ค่าพื้นฐาน</label><div class="numbers">${stats(i)}</div></div>
 <div class="options"><label>ออปชันสุ่ม　${grade.rows} แถว</label>
 <ul>${copy.options.map(option).join('')||'<li class="none">ใช้ค่าพื้นฐานเท่านั้น</li>'}</ul></div>
 <div class="per">โอกาสได้ต่อมอน 1 ตัว <b>${pct(i.sources[0].winnerChance*p)}</b></div></article>`;
}
function item(key){
 const i=items['hw-'+key],s=i.sources[0];
 const from=i.pool==='mapRare'?'มอนสเตอร์ทั้ง 6 ชนิด':monsters.find(m=>m.key===s.monster).name;
 return `<section><div class="head"><div><h2>${i.name} <span>Lv.${i.minLevel}</span></h2>
 <div class="source">${role[i.classes==='all'?'all':i.classes[0]]}　 /　ดรอปจาก${from}　 /　ขาย ${i.sellPrice} เหรียญ</div></div>
 <div class="total">โอกาสรวมทุกสี <b>${pct(s.winnerChance)}</b></div></div>
 <div class="cards">${[0,1,2].map(k=>card(i,k)).join('')}</div></section>`;
}
for(const [name,keys] of groups){
 const group=document.createElement('optgroup');group.label=name;
 for(const key of keys)group.append(new Option(items['hw-'+key].name,key));
 $('choose').append(group);
}
function show(){
 const all=$('all').checked;
 $('choose').disabled=all;
 $('sheets').innerHTML=all?groups.map(([name,keys],j)=>`<div class="sheet" id="page${j}"><h4>UPCLASS ONLINE　 /　 ป่าโพรงไม้　 •　 0${j+1}　　 ${name}</h4>${keys.map(item).join('')}<footer>ตัวอย่างออปชันสุ่ม　·　ค่าพื้นฐานเท่ากันทุกสี　·　เปอร์เซ็นต์แถวล่างรวมโอกาสดรอปแล้ว</footer></div>`).join(''):item($('choose').value);
}
$('choose').onchange=()=>{location.hash=$('choose').value;show()};
$('all').onchange=show;
$('roll').onclick=()=>{
 const prev=$('sheets').textContent;
 for(let n=0;n<8;n++){seed=Math.floor(Math.random()*4294967296);show();if($('sheets').textContent!==prev)break}
 $('status').textContent='สุ่มตัวอย่างใหม่แล้ว';
};
function openHash(){
 const key=location.hash.slice(1);
 if([...$('choose').options].some(o=>o.value===key))$('choose').value=key;
 show();
}
window.onhashchange=openHash;
openHash();
