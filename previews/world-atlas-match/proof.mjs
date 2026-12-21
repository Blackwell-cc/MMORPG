
import fs from 'node:fs';
import {geometry as g} from '../../packages/client/src/ui/atlas-geometry.ts';
import {render} from '../six-fields/common.mjs';
const out="previews/world-atlas-match";
fs.mkdirSync(out,{recursive:true});
const maps=[
['c','หมู่บ้านนักผจญภัย','town-01',819,482],
['ne','ทุ่งใบอ่อน','meadow-01',831,347],
['n','ป่าโพรงไม้','hollowwood-01',620,357],
['nw','บันไดป่า','forest-stairs-01',596,472],
['w','หอคอย','watchtower-01',599,578],
['sw','ค่ายกระโจม','caravan-camp-01',810,610],
['s','กังหันกลางผา','windmill-bluff-01',1033,580],
['se','ป่ารากอำพัน','amber-root-01',1045,479],
['e','ถ้ำผลึก','crystal-cavern-01',1042,356],
['n-05','หุบสนระฆังเก่า','bell-pines-01',910,228],
['n-04','เนินเหมยชายสน','plum-ridge-01',710,175],
['w-02','ซากนครสุริยศิลา','sun-ruins-01',456,239],
['w-01','ป่าพฤกษาบรรพกาล','wildwood-01',174,275],
['w-05','ทุ่งกระดิ่งเกสร','pollen-bells-01',402,500],
['w-03','เนินรวงลม','wind-rise-01',374,367],
['w-07','แอ่งจันทร์สะท้อน','moon-mirror-01',393,594],
['s-02','ที่ราบอัสนีบาต','thunder-plateau-01',551,681],
['s-03','เหมืองเกลียวเหล็ก','ironwhorl-quarry-01',822,708],
['s-04','สุสานเรือวิญญาณ','spirit-wreck-01',1030,636]
];
const img=p=>'data:image/webp;base64,'+fs.readFileSync(p).toString('base64');
const picture=m=>img('packages/client/public/art/v71/map/'+m[2]+'.webp');
const path=k=>g.zones[k]??g.outer.find(o=>o.id===k).d;
const pending=m=>['w-07','s-02','s-03','s-04'].includes(m[0]);
const num=m=>String(maps.indexOf(m)+1).padStart(2,'0');
const total=Object.keys(g.zones).length+g.outer.length;
const base=img('packages/client/public/art/atlas/world-v2.webp');
const paint=maps.map(m=>'<path d="'+path(m[0])+'"/>').join('');
const labels=maps.map(m=>{
const n=maps.indexOf(m)+1,orange=pending(m),w=m[1].length*10+44,c=orange?'#ffd087':'#a1e6d1';
return '<g transform="translate('+m[3]+' '+m[4]+')"><rect x="'+(-w/2)+'" y="-15" width="'+w+'" height="30" rx="15" fill="#0c2929" stroke="'+c+'" stroke-width="1.6"/><text text-anchor="middle" y="5" fill="'+c+'" font-size="15" font-weight="700">'+num(m)+' '+m[1]+'</text></g>'}).join('');
const target=g.outer.find(o=>o.id==='e-05');
const locks=g.outer.filter(o=>!maps.some(m=>m[0]===o.id)&&o.id!=='e-05').map(o=>'<text x="'+o.anchor[0]+'" y="'+(o.anchor[1]+4)+'" text-anchor="middle" font-size="12" fill="#ddddcf">ยังไม่ทำ</text>').join('');
const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1672 941"><defs><clipPath id="made">'+paint+'</clipPath></defs><image href="'+base+'" width="1672" height="941" style="filter:grayscale(.85) brightness(.55)"/><image href="'+base+'" width="1672" height="941" clip-path="url(#made)"/><g fill="none" stroke="#ede0b9" stroke-width="1.7" stroke-dasharray="7 7" stroke-linecap="round"><path d="'+g.rest+'"/><path d="'+g.borders+'"/></g><path d="'+target.d+'" fill="#714c9390" stroke="#ffadf1" stroke-width="4" stroke-dasharray="10 6"/>'+labels+locks+'<g transform="translate(1260 606)"><rect x="-103" y="-26" width="206" height="52" rx="15" fill="#402451" stroke="#ffadf1" stroke-width="2"/><text text-anchor="middle" y="-4" fill="#ffe9ff" font-size="18" font-weight="700">E-05 กำลังเลือกแบบ</text><text text-anchor="middle" y="17" fill="#ffe9ff" font-size="14">A ไฟ · B น้ำแข็ง · C ความมืด</text></g><path d="'+path('s-04')+'" fill="none" stroke="#ffcf79" stroke-width="4"/><g fill="none" stroke="#f7dbaa" stroke-width="2"><path d="M1060 724L1115 819L1280 819"/></g><text x="1300" y="820" fill="#ffe0a5" font-size="20" font-weight="700">19 สุสานเรือวิญญาณ · เสร็จล่าสุด</text></svg>';
const css='*{box-sizing:border-box}body{margin:0;background:#0d2224;color:#f6edda;font-family:Tahoma,sans-serif}header{padding:25px 36px 18px;border-bottom:1px solid #375052}h1{font-size:30px;margin:0 0 12px}p{margin:7px 0;font-size:17px;color:#b9ceca;line-height:1.6}strong{color:#ffe0a5}.legend{display:flex;gap:28px;font-size:16px;padding-top:8px}.green{color:#a1e6d1}.orange{color:#ffd087}.pink{color:#ffadf1}.panel{padding:20px 30px}.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;padding:25px 30px}.card{background:#173537;border:1px solid #415c5a;border-radius:12px;overflow:hidden}.card img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}.card b{display:block;font-size:19px;padding:10px 13px 3px}.card small{display:block;color:#b3cac4;padding:2px 13px 12px;font-size:13px}.foot{padding:17px 34px 25px;border-top:1px solid #375052;font-size:16px;color:#bed1cc}svg{display:block;width:100%}a{color:inherit}';
const header='<header><h1>UPCLASS Online · เราสร้างแมปถึงไหนแล้ว</h1><p>World Map ปรับให้ตรงกับฉากที่เลือก <strong>19 แมป</strong> จากผังโลก <strong>'+total+' เขต</strong> · ล่าสุด <strong>19 สุสานเรือวิญญาณ</strong></p><div class="legend"><span class="green">● 15 แมปมีโค้ดใน main</span><span class="orange">● อีก 4 แมปทำเสร็จในสาขาทีม รอตรวจรวม</span><span class="pink">▧ E-05 มี 3 คอนเซ็ปต์ ยังไม่เลือก</span></div></header>';
const footer='<div class="foot">ภาพโลกปรับตามฉากที่เลือก · ภาพฉบับนี้รอตรวจรับ · E-05 ยังไม่เลือกธีม · สถานะสาขางานไม่ใช่สถานะเปิดออนไลน์</div>';
const world='<!doctype html><meta charset="utf-8"><style>'+css+'</style>'+header+'<div class="panel">'+svg+'</div>'+footer;
const cards=maps.map(m=>'<article class="card"><img src="'+picture(m)+'"><b>'+num(m)+' '+m[1]+'</b><small>'+m[0]+' · '+(pending(m)?'ทำฉากและทดสอบแล้ว · รอตรวจรวม': 'มีโค้ดใน main')+'</small></article>').join('');
const gallery='<!doctype html><meta charset="utf-8"><style>'+css+'</style>'+header+'<div class="cards">'+cards+'</div>'+footer;
fs.writeFileSync(out+'/world.html',world);fs.writeFileSync(out+'/gallery.html',gallery);
await render(async page=>{
await page.setViewportSize({width:1800,height:1200});
for(const [name,html]of [['world',world],['gallery',gallery]]){
 await page.setContent(html);await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));await page.screenshot({path:out+'/'+name+'.jpg',fullPage:true,quality:94});
}
});
console.log(JSON.stringify({maps:maps.length,worldZones:total,main:maps.filter(m=>!pending(m)).length,output:out}));
