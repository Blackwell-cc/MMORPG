const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL:u}=require('url');
const file=p=>u(path.resolve(p)).href, hud=p=>file('previews/field-hud/'+p),out=path.resolve(__dirname,'../outputs');
const preview = process.argv.includes('--conditions');
const svg=(d,w=22)=>'<svg width="'+w+'" height="'+w+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+d+'</svg>';
const symbols={
 check:'<path d="m4 12 5 5L20 6" stroke-width="3"/>',lock:'<rect x="5" y="10" width="14" height="11" rx="2" fill="currentColor"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 plus:'<path d="M5 12h14M12 5v14" stroke-width="3"/>',arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',up:'<path d="m4 13 8-8 8 8m-16 6 8-8 8 8" stroke-width="2.8"/>',
 bolt:'<path fill="currentColor" d="m14 2-11 12h8l-1 8 11-13h-8Z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',drop:'<path fill="currentColor" d="M12 2C9 7 5 10 5 15a7 7 0 0 0 14 0c0-5-4-8-7-13Z"/><path stroke="white" d="M8 15q0 2 2 3"/>',
 star:'<path fill="currentColor" d="m12 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z"/>',
 sword:'<path d="M3 21 9 15M5 11l8 8M8 12 17 3l4-1-1 5-9 9Z"/><path d="m3 19 2 2"/>',
 shield:'<path d="M12 2 3 6v6q1 6 9 10 8-4 9-10V6Z"/><path d="M12 6v12m-5-8h10"/>',
 leaf:'<path d="M4 18Q1 5 21 3q0 20-15 16M3 22l12-12"/>',
 close:'<path d="m6 6 12 12M6 18 18 6"/>',
 crest:'<path fill="#c09242" stroke="#ffe6a6" d="m12 1 9 4v8l-9 9-9-9V5Z"/><path fill="#19493f" stroke="#614627" stroke-width=".5" d="m12 3 7 3v6l-7 7-7-7V6Z"/><path fill="#ffe7a1" stroke="none" d="M12 4l1.6 5L18 11l-4.4 1.4L12 18l-1.6-5.6L6 11l4.4-2Z"/>'
};
const g=(s,w)=>svg(symbols[s],w);
(async()=>{
const {skills,fresh,required}=await import(file('previews/skills/rules.mjs'));
const {atlasOrder}=await import(file('previews/skills/progression.mjs'));
const atlas=file(out+'/warrior-skill-art-v44.png');
const icon=(id,w)=>{let i=atlasOrder.indexOf(id);return '<i class="icon" style="width:'+w+'px;height:'+w+'px;background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%"></i>'};
const group=[['คมดาบ','โจมตีและกวาดฝูงมอน','sword'],['โล่พิทักษ์','ป้องกันและควบคุม','shield'],['ใจนักรบ','ฟื้นฟูและเสริมพลัง','leaf']];
const coords=[
 [['thrust',155,46],['sweep',155,199],['cleave',81,352],['edge',229,352],['storm',81,505]],
 [['bash',155,46],['guard',81,199],['riposte',229,199],['rally',81,352],['pace',229,352],['quake',81,505]],
 [['steadfast',155,46],['breather',81,199],['heart',229,199],['hunt',81,352],['valor',81,505]]
];
const browser=await chromium.launch({channel:'chrome',args:['--allow-file-access-from-files']});
try{const p=await browser.newPage({viewport:{width:1800,height:1080},deviceScaleFactor:1});
for(const mode of ['B'])for(const lv of (preview?[2,3]:[2,5])){
const a=mode==='A',state=fresh();state.ranks.sweep=lv;
const points=14-lv,damage=120+15*(lv-1),angle=lv>=5?160:120;
const status=id=>state.ranks[id]?'known':required(state,id)?'locked':'ready';
const sign=id=>g({known:'check',ready:'plus',locked:'lock'}[status(id)],16);
const category=id=>skills[id].kind==='passive'?'ติดตัว':skills[id].kind==='buff'?'บัฟ':'กดใช้';

const legend='<div class="legend"><span><i class="shine"></i>เรียนแล้ว</span><span class="can">'+(preview?'<i></i>':g('lock',15))+'เรียนได้</span><span class="wait">'+g('lock',15)+'ยังไม่ครบเงื่อนไข</span><small>Lv. บนเส้นคือระดับที่ต้องมีของท่าก่อนหน้า</small></div>';
const across=[
 [['thrust',111,101],['sweep',351,101],['cleave',591,43],['edge',591,158],['storm',831,43]],
 [['bash',111,333],['guard',351,275],['riposte',351,390],['rally',591,275],['pace',591,390],['quake',831,275]],
 [['steadfast',111,565],['breather',351,507],['heart',351,622],['hunt',591,507],['valor',831,622]]
];
let lines='',labels='',tiles='';
for(const [i,branch] of across.entries()){
 const color=['#a85415','#236594','#207455'][i],[,rx,ry]=branch[0],count=branch.filter(([id])=>state.ranks[id]).length;
 labels+='<div class="discipline" style="color:'+color+';left:'+rx+'px;top:'+(ry-61)+'px">'+g(group[i][2],21)+group[i][0]+'<small>'+count+'/'+branch.length+'</small></div>';
 for(const [id,x,y] of branch){
   const s=skills[id],st=status(id),n=state.ranks[id],r=29;
   if(s.need){
     const [parent,level]=s.need,[,px,py]=branch.find(([k])=>k===parent),lit=st!=='locked';
     const bend=px+106,end=x-r-5;
     const line='M'+(px+r)+' '+py+' H'+bend+' V'+y+' H'+end;
     lines+='<path class="'+(lit?'live':'sleep')+'" style="stroke:'+color+'" d="'+line+'"/><path style="stroke:none;fill:'+color+'" d="M'+(end-5)+' '+(y-5)+' l9 5 -9 5Z"/>';
     labels+='<span class="gate '+(lit?'openGate':'')+'" style="left:'+(x-79)+'px;top:'+y+'px;--tone:'+color+'">Lv. '+level+'</span>';
   }
   const badge=n?'':'<i class="badge">'+g('lock',15)+'</i>';
   tiles+='<div class="node '+st+(id===(preview?'cleave':'sweep')?' selected':'')+'" style="left:'+x+'px;top:'+(y-r)+'px;--tone:'+color+'"><div class="medal">'+icon(id,2*r)+badge+'</div><b>'+s.name+'</b><small><span class="pill '+s.kind+'">'+category(id)+'</span>'+(n?'Lv. '+n:st==='ready'?'เรียนได้':'')+'</small></div>';
 }
}
const left='<div class="board"><svg class="lines" width="930" height="704">'+lines+'</svg>'+labels+tiles+'</div>';
const bonus=(v,txt)=>'<div class="bonus '+(lv>=v?'done':'')+'"><i>'+(lv>=v?g('check',18):'')+'</i><b>Lv. '+v+'</b><span>'+txt+'</span>'+(lv>=v?'<strong>ได้รับแล้ว</strong>':g('lock',15))+'</div>';
const pill=(sym,k,v)=>'<div>'+g(sym,20)+'<span>'+k+'</span><b>'+v+'</b></div>';
const compare='<div class="compare"><div><small>ปัจจุบัน · Lv. '+lv+'</small><b>'+damage+'%</b> ของ ATK</div>'+g('arrow',26)+'<div><small>ถัดไป · Lv. '+(lv+1)+'</small><b>'+(damage+15)+'%</b> ของ ATK</div></div>';
const right=preview ? require('./conditions.cjs')({skills,state,icon,g,pill,bonus}) : '<div class="identity">'+icon('sweep',68)+'<div><small>คมดาบ　<span class="pill active">กดใช้</span></small><h1>ดาบกวาด</h1></div><div class="level">Lv. '+lv+' <small>/ 10</small><div class="ticks">'+Array.from({length:10},(_,i)=>'<i class="'+(i<lv?'on':'')+'"></i>').join('')+'</div></div></div>'+
 '<p class="desc">กวาดดาบเป็นมุม '+angle+'° ด้านหน้า สร้าง<b>ความเสียหายกายภาพ</b><br>โดนศัตรูทุกตัวในระยะ ตัวละ 1 ครั้ง</p><div class="cost">'+pill('drop','มานา','8 MP')+pill('clock','คูลดาวน์','3 วินาที')+pill('bolt','ออกท่า','0.2 วินาที')+'</div>'+
 '<h3>ความเสียหายต่อเป้าหมาย</h3>'+compare+'<p class="example">ดาเมจกายภาพ = พลังโจมตี (ATK) × '+(damage/100).toFixed(2)+' ก่อนหักพลังป้องกัน<br>ถ้ามี ATK 100 ดาเมจจะเพิ่มจาก <b>'+damage+' เป็น '+(damage+15)+'</b> <strong>(+15 ต่อเป้าหมาย)</strong></p>'+
 '<h3>โบนัสตามระดับ</h3>'+bonus(5,'เพิ่มมุมกวาดจาก 120° เป็น 160°')+bonus(10,'ทุกครั้งที่ 3 ปล่อยคลื่นเสริม ทำดาเมจ 80% ของ ATK')+
 '<div class="pathway"><div>'+icon('thrust',33)+'<div><small>✓ ผ่านแล้ว</small><b>แทงเปิดทาง Lv. 1</b></div></div>'+g('arrow',16)+'<div>'+icon('sweep',33)+'<div><small>'+(lv>=3?'✓ ครบแล้ว':'ต้องถึง Lv. 3')+'</small><b>ดาบกวาด Lv. '+lv+'</b></div></div>'+g('arrow',16)+'<div>'+icon('cleave',33)+'<div><small>'+(lv>=3?'เรียนได้แล้ว':'ปลดล็อกถัดไป')+'</small><b>ผ่าหนัก</b></div></div></div>'+

 '<div class="purchase"><div class="upgrade">'+g('up',26)+'<div>อัปเป็น Lv. '+(lv+1)+'<small>ใช้ 1 แต้ม　·　เหลือ '+(points-1)+' แต้ม</small></div></div></div>';
const extra={dash:17,basic:1,hp:15,mp:16};
function slot(id,i){let j=extra[id];return '<div class="slot">'+(j!==undefined?'<i class="item" style="background-position:'+j%5*25+'% '+Math.floor(j/5)*25+'%"></i>':id?icon(id,55):'+')+'<kbd>'+'Q1234567'[i]+'</kbd></div>'}
const read47=()=>fs.readFileSync(__dirname+'/extra47.css','utf8');const css=(fs.readFileSync(__dirname+'/art45.css','utf8')+fs.readFileSync(__dirname+'/extra46.css','utf8')+read47()).replace('HERO',file('art/final/warrior-v8/idle.png')).replaceAll('HUD/',hud('')+'/').replace('ATLAS',atlas).replaceAll('DIAL',file('previews/skills/astrolabe.svg'));
const html='<!doctype html><meta charset="utf-8"><style>'+css+'</style><body class="B '+(a?"vertical":"horizontal")+'"><main><header>'+g('crest',43)+'<b>ผังสกิลนักรบ</b><span>Warrior　·　คลาส 1</span><div class="wallet">'+g('star',21)+'แต้มสกิลคงเหลือ <b>'+points+'</b></div><aside>เส้นทางอาชีพ　›</aside>'+g('close',29)+'</header><section><article>'+left+legend+'</article><summary>'+right+'</summary></section><footer><div><b>แถบลัด</b><small>ลากสกิลที่เรียนแล้วลงช่อง</small></div><div class="slots">'+state.slots.map(slot).join('')+'</div><aside>จัดแถบลัด</aside></footer></main>';
if(preview){
 await p.goto(u(__filename).href);
 await p.setContent(html);
 await p.addStyleTag({path:__dirname+'/conditions.css'});
}else{
 const f=__dirname+'/static47.html';fs.writeFileSync(f,html);await p.goto(u(f).href);
}
await p.evaluate(()=>document.fonts.ready);
console.log(await p.evaluate(()=>{
const rect=e=>e.getBoundingClientRect(),nodes=[...document.querySelectorAll('.node')],b=rect(document.querySelector('.board'));
return {skills:nodes.length,types:document.querySelectorAll('.node .pill').length,locks:document.querySelectorAll('.node .badge').length,overflow:nodes.filter(e=>rect(e).bottom>b.bottom).length,overlaps:nodes.filter((e,i)=>nodes.slice(i+1).some(f=>rect(e).left<rect(f).right&&rect(e).right>rect(f).left&&rect(e).bottom>rect(f).top&&rect(e).top<rect(f).bottom)).length}
}));console.log(mode,lv,await p.evaluate(()=>[...document.querySelectorAll('main,article,summary,.bonus,.node,.purchase')].filter(e=>e.scrollHeight>e.clientHeight+2&&e.className!=='node').map(e=>e.className||e.tagName)));
if(preview){
 const assert=require('node:assert/strict');
 assert.equal(await p.locator('.req').count(),2);
 assert.equal(await p.locator('.tick svg').count(),lv===2?1:2);
 assert.deepEqual(await p.locator('.req,summary,.example,.needs').evaluateAll(els=>els.filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1).map(e=>e.className)),[]);
 const prefix=out+'/g415-'+(lv===2?'partial':'ready');
 await p.locator('main').screenshot({path:prefix+'.png'});
 const top=await p.locator('.req-title').boundingBox(), bottom=await p.locator('.purchase').boundingBox();
 await p.screenshot({path:prefix+'-conditions.png',clip:{x:top.x-16,y:top.y-6,width:top.width+32,height:bottom.y+bottom.height-top.y+22}});
 continue;
}
await p.locator('main').screenshot({path:out+'/v47-skill-layout-'+mode+'-lv'+lv+'.png'});
await p.screenshot({path:out+'/v47-skill-hud-'+mode+'-lv'+lv+'.png'});
}
}finally{await browser.close()}
})()
