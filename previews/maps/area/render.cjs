const url=require('url').pathToFileURL;
const mobs=[
 ['สไลม์ใบอ่อน',10,['jelly','leaf',15],['วุ้นสไลม์','ใบอ่อน','ยา HP']],
 ['เห็ดหมวกแดง',8,['mushroom','leaf',16],['เห็ดแดง','ใบอ่อน','ยา MP']],
 ['กระต่ายป่า',9,['cloth','leaf','ring'],['ขนนุ่ม','ใบอ่อน','แหวน']],
 ['หมูป่าเขี้ยวสั้น',12,['fang','bone','ore'],['เขี้ยว','กระดูก','แร่']],
 ['หมาป่าสีเทา',15,['fang','cloth','gem'],['เขี้ยว','ขนนุ่ม','อัญมณี']]
];
const faces=['','<path fill="#ffe3a1" d="M20 29h24l4 23Q35 62 16 52Z"/><path fill="#c14c34" d="M4 33Q6 5 32 6Q55 6 60 33Q35 42 4 33Z"/><g fill="#fff3cd" stroke="none"><circle cx="23" cy="18" r="6"/><circle cx="46" cy="25" r="4"/></g>',
'<path fill="#f6dfb7" d="M19 30Q2 -9 18 4Q25 8 31 25Q43 -6 51 5Q54 11 44 31Q68 56 32 58Q-3 55 19 30Z"/><path stroke="#d99882" d="M16 11l7 15m23-15-8 15"/>',
'<path fill="#925434" d="M14 30L6 12l16 6 10-10 11 10 15-6-7 19Q65 57 32 58Q0 58 14 30Z"/><path fill="#fff1ce" d="M23 52Q9 57 8 39l16 8m16 5q14 5 16-13l-16 8"/><ellipse cx="32" cy="48" rx="11" ry="7" fill="#eea073"/><path d="M28 46v4m8-4v4"/>',
'<path fill="#747885" d="M11 30L9 5l17 12 12-1L55 5l-2 26 7 13-11-1-17 17-19-17-9 1Z"/><path fill="#fff1cf" d="M11 36l15 3 6-11 6 11 15-3-21 21Z"/><path d="M28 44h8l-4 4Z"/>'];
function face(i){let y=[0,44,41,33,33][i];return '<div class="face f'+i+'">'+(i?'<svg viewBox="0 0 64 64" stroke="#38291e" stroke-width="2.7" stroke-linejoin="round">'+faces[i]+'<path stroke-linecap="round" stroke-width="4" d="M24 '+y+'v2m16-2v2"/></svg>':'<img src="../../../art/final/warrior-preview/slime.png">')+'</div>'}
const css=`
@font-face{font-family:P;src:url(../../field-hud/prompt/Prompt-Medium.ttf)}@font-face{font-family:P;font-weight:bold;src:url(../../field-hud/prompt/Prompt-SemiBold.ttf)}
*{box-sizing:border-box}body{margin:0;background:linear-gradient(#16232199,#16232199),url(terrain.png) center/cover;color:#293a31;font:18px P}
main{margin:35px auto;width:1596px;border:3px solid #d3aa63;outline:4px solid #30291d;border-radius:17px;background:#fff2d6;overflow:hidden;box-shadow:0 15px 45px #0008}
header,footer,.row,.flex,.items,.tools,.legend{display:flex;align-items:center;gap:14px}
header{background:linear-gradient(#285449,#173930);color:#fff4da;padding:14px 22px;border-bottom:2px solid #bb9353}
h1,h2,h3,p{margin:0}h1{font-size:29px}h2{font-size:25px}h3{font-size:20px}small{font-size:16px;color:#766549}
.grow{flex:1}.pill{font-size:16px;border:1px solid #af9967;border-radius:20px;padding:2px 13px}
button,.tools{font:18px P;border:1.5px solid #886331;background:linear-gradient(#fff9e8,#f0ddb8);color:#342b20;border-radius:9px;padding:8px 16px;box-shadow:0 2px #624624}
button.gold{background:linear-gradient(#ffe6a1,#e8ac4a);font-weight:bold}
section{display:grid;grid-template-columns:1080px 1fr;gap:20px;padding:20px}
.map{height:760px;position:relative;overflow:hidden;border:2px solid #57442a;border-radius:11px;background:#687949}
.land{position:absolute;inset:0;background:url(terrain.png) center/100% 100%}
.face{width:54px;height:54px;display:grid;place-items:center;border-radius:50%;background:radial-gradient(#fff6d7,#cfb17b);border:2px solid #433426;box-shadow:inset 0 0 0 2px #fff4d3;flex:none}
.face>*{width:86%;max-height:45px}.f0{background:#c9dfc5}.f4{background:#c7cfce}
.row{padding:13px 12px;background:#fffaed;border:1px solid #cdb48a;border-radius:10px;margin-top:9px;gap:10px}
.active{background:#e5eedb;border:2px solid #386452;padding:12px 11px}
.items{gap:5px}.item{width:44px;height:44px;display:grid;place-items:center;background:#f7e8c9;border:1px solid #b99d6e;border-radius:7px}.art{width:85%}
.detail{margin-top:18px;border-top:1px solid #bea170;padding-top:15px}.detail .items{justify-content:space-around;margin:12px 0 17px;text-align:center;font-size:16px}.detail .item{margin:0 auto 4px;width:52px;height:52px}
footer{padding:11px 23px;background:#193b34;color:#fff0d0;font-size:16px}.tools{position:absolute;right:15px;bottom:16px;gap:15px;padding:7px 16px}.tools b{font:26px Arial}
.mark,.label{position:absolute;transform:translate(-50%,-50%);text-align:center;color:white;white-space:nowrap;font-size:15px}
.mark .face{margin:auto;box-shadow:0 0 0 2px #ffe8b3,0 3px 6px #0009}
.mark.on .face{box-shadow:0 0 0 4px #ffcf54,0 0 0 6px #573919,0 0 20px #fff4a2}
.mark span,.label{background:#202d25e8;border-radius:6px;padding:1px 8px}.mark.on span{background:#ffda73;color:#352812;border:2px solid #573919}
.label{font-size:17px}.pin{color:#ffcf50}.north{position:absolute;top:15px;right:17px;color:white;text-shadow:0 1px 4px black;text-align:center;font:bold 20px Georgia}
`;
module.exports={css,mobs,face};
if(require.main===module)(async()=>{const b=await require("playwright").chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});try{
const p=await b.newPage({viewport:{width:1680,height:1016}});await p.goto(url(__filename).href);
for(const z of [1,1.6]){
const pos=(x,y)=>'left:'+((x-75)*z+75)+'%;top:'+((y-50)*z+50)+'%';
const marks=[[71,41],[16,41],[49,72],[75,78],[29,13]];
await p.setContent(`<!doctype html><html lang="th"><meta charset="utf-8"><base href="${url(__dirname+'/').href}"><style>${css}</style><main><header><button>←　แผนที่โลก</button><h1>ทุ่งใบอ่อน</h1><span class="pill">Lv. 8 – 15</span><div class="grow"></div>พื้นที่ปัจจุบัน　 CH 1　　✕</header><section><div class="map"><div class="land" style="transform-origin:75% 50%;transform:scale(${z})"><svg viewBox="0 0 1000 1000" preserveAspectRatio="none" width="100%" height="100%">
${marks.map(([x,y],i)=>'<ellipse cx="'+x*10+'" cy="'+y*10+'" rx="82" ry="88" fill="'+(i?'#fff9ca18':'#ffcd4640')+'" stroke="'+(i?'#fff2c8':'#ffda54')+'" stroke-width="3" stroke-dasharray="8 6"/>').join('')}
${['#503821','#ffe383'].map((c,i)=>'<path d="M550 525 C610 515 640 563 695 508 L710 459" stroke="'+c+'" stroke-width="'+(i?5:8)+'" stroke-dasharray="3 10" stroke-linecap="round" fill="none"/>').join('')}</svg></div>
${marks.map(([x,y],i)=>'<div class="mark '+(i?'':'on')+'" style="'+pos(x,y)+'">'+face(i)+'<span>'+(i?'':mobs[i][0]+' · ')+'Lv. '+mobs[i][1]+'</span></div>').join('')}
${[[40,62,'ต้นไม้สองฤดู'],[18,89,'หมู่บ้านกังหัน'],[83,56,'สะพานตะวันออก'],[10,22,'ถ้ำผาหิน']].map(([x,y,t])=>'<div class="label" style="'+pos(x,y)+'">'+t+'</div>').join('')}
<div class="mark" style="${pos(55,52)}"><svg width="44" height="44" style="display:block;margin:auto"><path d="M40 12L5 9l10 14-2 17Z" fill="#ffdc4d" stroke="#29271e" stroke-width="4"/></svg><span>Aster</span></div>
<div class="north">N<br>▲</div><div class="tools" style="${z>1?'left:15px;right:auto;top:16px;bottom:auto':''}"><b>−</b>${Math.round(z*100)}%<b>+</b> │ ◎ กลับหาตัวละคร</div></div>
<aside><h2>มอนสเตอร์และของดรอป</h2><small>เลือกมอนสเตอร์เพื่อดูบริเวณที่พบ</small><div id="list"></div><div class="detail"><div class="flex"><h3 class="grow">สไลม์ใบอ่อน</h3><small>Lv. 10</small></div>ใกล้สะพานตะวันออก · ภารกิจ 4 / 8<div id="loot" class="items"></div><div class="flex"><button class="grow">ปักหมุด</button><button class="gold grow">นำทางไปยังพื้นที่　›</button></div></div></aside></section><footer><span class="pin">➤</span> ตำแหน่งของคุณ　 ◌ เขตที่พบโดยประมาณ　 <span class="pin">••••</span> เส้นทางไปยังเป้าหมาย<div class="grow"></div>ลากเพื่อเลื่อนแผนที่　 ·　 หมุนล้อเมาส์เพื่อซูม</footer></main>`);
await p.evaluate(async({mobs,faces})=>{const atlas=new Image();atlas.src='../../field-hud/icons.png';await atlas.decode();const art=(await import(new URL('../../inventory/art.mjs',document.baseURI))).inventoryArt(atlas);
const item=k=>'<div class="item">'+art(k,({leaf:'#80a242',mushroom:'#be5035',gem:'#9166c5',ring:'#dfae47',cloth:'#cbad88'})[k])+'</div>';
document.querySelector('#list').innerHTML=mobs.map(([n,l,d],i)=>'<div class="row '+(i?'':'active')+'">'+faces[i]+'<div class="grow"><b>'+n+'</b><br><small>Lv. '+l+'</small></div><div class="items">'+d.map(item).join('')+'</div></div>').join('');
document.querySelector('#loot').innerHTML=mobs[0][2].map((k,i)=>'<div>'+item(k)+mobs[0][3][i]+'</div>').join('');
await Promise.all([...document.images].map(x=>x.decode()));await document.fonts.ready},{mobs,faces:mobs.map((_,i)=>face(i))});
await p.screenshot({path:__dirname+(z===1?'/map.png':'/zoom.png')})
}}finally{await b.close()}})()



