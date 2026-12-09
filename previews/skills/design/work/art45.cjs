const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),{pathToFileURL:u}=require('url');
const file=p=>u(path.resolve(p)).href, hud=p=>file('previews/field-hud/'+p),out=path.resolve(__dirname,'../outputs');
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
for(const mode of ['A','B'])for(const lv of [2,5]){
const a=mode==='A',state=fresh();state.ranks.sweep=lv;
const points=14-lv,damage=120+15*(lv-1),angle=lv>=5?160:120;
const status=id=>state.ranks[id]?'known':required(state,id)?'locked':'ready';
const sign=id=>g({known:'check',ready:'plus',locked:'lock'}[status(id)],16);
const category=id=>skills[id].kind==='passive'?'ติดตัว':skills[id].kind==='buff'?'บัฟ':'กดใช้';
const headings=group.map(([name,desc,s],i)=>'<div class="heading h'+i+'">'+g(s,27)+'<div><b>'+name+'</b><small>'+desc+'</small></div><em>'+coords[i].filter(([id])=>state.ranks[id]).length+'/'+coords[i].length+'</em></div>');
function map(nodes,horizontal){
 let edges='',tags='',tiles='';
 for(let [id,x,y] of nodes){
  const s=skills[id],st=status(id),n=state.ranks[id],sel=id==='sweep',r=horizontal?46:33;
  if(s.need){const [parent,need]=s.need,[,px,py]=nodes.find(([k])=>k===parent),met=st!=='locked';
   let d,tx,ty;
   if(horizontal){const m=(x+px)/2;d='M'+(px+r)+' '+py+' H'+m+' V'+y+' H'+(x-r);tx=(m+x-r)/2;ty=y}
   else {let m=py+102;d='M'+px+' '+(py+78)+' V'+m+' H'+x+' V'+(y-r);tx=x;ty=y-53}
   edges+='<path class="'+(met?'lit':'dim')+'" d="'+d+'"/>';
   tags+='<span class="gate '+(met?'met':'')+'" style="left:'+tx+'px;top:'+ty+'px">Lv. '+need+'</span>';
  }
  tiles+='<div class="node '+st+(sel?' selected':'')+'" style="left:'+x+'px;top:'+y+'px"><div class="medal">'+icon(id,r*2)+'<i class="badge">'+sign(id)+'</i></div><b>'+s.name+'</b><small>'+category(id)+' · '+(n?'Lv. '+n:st==='locked'?'ยังล็อก':'เรียนได้')+'</small></div>';
 }
 return '<div class="map"><svg class="lines">'+edges+'</svg>'+tags+tiles+'</div>';
}
const legend='<div class="legend"><span>'+g('check',16)+'เรียนแล้ว</span><span>'+g('plus',16)+'เรียนได้</span><span>'+g('lock',15)+'ยังล็อก</span><small>Lv. บนเส้นคือระดับที่ต้องมีของท่าก่อนหน้า</small></div>';
const left=a?'<div class="lanes">'+coords.map((nodes,i)=>'<div class="lane">'+headings[i]+map(nodes,false)+'</div>').join('')+'</div>':
 '<div class="tabs">'+headings.join('')+'</div><div class="focus"><div class="chapter">สายคมดาบ　·　เรียนแล้ว 2 จาก 5 ท่า</div>'+map([['thrust',99,216],['sweep',329,216],['cleave',573,94],['edge',573,338],['storm',815,94]],true)+'<div class="next">'+icon('cleave',42)+'<div><b>'+(lv<3?'อัปอีก 1 ระดับเพื่อเปิดผ่าหนัก':'ผ่าหนักพร้อมให้เรียน')+'</b><small>ต้องมีดาบกวาด Lv. 3</small></div><span>'+Math.min(lv,3)+' / 3</span></div></div>';
const bonus=(v,txt)=>'<div class="bonus '+(lv>=v?'done':'')+'"><i>'+(lv>=v?g('check',18):'')+'</i><b>Lv. '+v+'</b><span>'+txt+'</span>'+(lv>=v?'<strong>ได้รับแล้ว</strong>':g('lock',15))+'</div>';
const pill=(sym,k,v)=>'<div>'+g(sym,20)+'<span>'+k+'</span><b>'+v+'</b></div>';
const compare='<div class="compare"><div><small>ปัจจุบัน · Lv. '+lv+'</small><b>'+damage+'%</b> ของ ATK</div>'+g('arrow',26)+'<div><small>ถัดไป · Lv. '+(lv+1)+'</small><b>'+(damage+15)+'%</b> ของ ATK</div></div>';
const right='<div class="identity">'+icon('sweep',68)+'<div><small>คมดาบ　/　สกิลกดใช้</small><h1>ดาบกวาด</h1></div><div class="level">Lv. '+lv+' <small>/ 10</small><div class="ticks">'+Array.from({length:10},(_,i)=>'<i class="'+(i<lv?'on':'')+'"></i>').join('')+'</div></div></div>'+
 '<p class="desc">กวาดดาบเป็นมุม '+angle+'° ด้านหน้า สร้าง<b>ความเสียหายกายภาพ</b><br>โดนศัตรูทุกตัวในระยะ ตัวละ 1 ครั้ง</p><div class="cost">'+pill('drop','มานา','8 MP')+pill('clock','คูลดาวน์','3 วินาที')+pill('bolt','ออกท่า','0.2 วินาที')+'</div>'+
 '<h3>ความเสียหายต่อเป้าหมาย</h3>'+compare+'<p class="example">ดาเมจกายภาพ = พลังโจมตี (ATK) × '+(damage/100).toFixed(2)+' ก่อนหักพลังป้องกัน<br>ถ้ามี ATK 100 ดาเมจจะเพิ่มจาก <b>'+damage+' เป็น '+(damage+15)+'</b> <strong>(+15 ต่อเป้าหมาย)</strong></p>'+
 '<h3>โบนัสตามระดับ</h3>'+bonus(5,'เพิ่มมุมกวาดจาก 120° เป็น 160°')+bonus(10,'ทุกครั้งที่ 3 ปล่อยคลื่นเสริม ทำดาเมจ 80% ของ ATK')+
 '<div class="pathway"><div>'+icon('thrust',33)+'<div><small>✓ ผ่านแล้ว</small><b>แทงเปิดทาง Lv. 1</b></div></div>'+g('arrow',16)+'<div>'+icon('sweep',33)+'<div><small>'+(lv>=3?'✓ ครบแล้ว':'ต้องถึง Lv. 3')+'</small><b>ดาบกวาด Lv. '+lv+'</b></div></div>'+g('arrow',16)+'<div>'+icon('cleave',33)+'<div><small>'+(lv>=3?'เรียนได้แล้ว':'ปลดล็อกถัดไป')+'</small><b>ผ่าหนัก</b></div></div></div>'+

 '<div class="purchase"><div class="balance">'+g('star',22)+'<div><small>แต้มสกิลคงเหลือ</small><b>'+points+' แต้ม</b></div></div><div class="upgrade">'+g('up',26)+'<div>อัปเป็น Lv. '+(lv+1)+'<small>ใช้ 1 แต้ม　·　เหลือ '+(points-1)+' แต้ม</small></div></div></div>';
const extra={dash:17,basic:1,hp:15,mp:16};
function slot(id,i){let j=extra[id];return '<div class="slot">'+(j!==undefined?'<i class="item" style="background-position:'+j%5*25+'% '+Math.floor(j/5)*25+'%"></i>':id?icon(id,55):'+')+'<kbd>'+'Q1234567'[i]+'</kbd></div>'}
const css=fs.readFileSync(__dirname+'/art45.css','utf8').replaceAll('HUD/',hud('')+'/').replace('ATLAS',atlas).replace('DIAL',file('previews/skills/astrolabe.svg'));
const html='<!doctype html><meta charset="utf-8"><style>'+css+'</style><body class="'+mode+'"><main><header>'+g('crest',43)+'<b>ผังสกิลนักรบ</b><span>Warrior　·　คลาส 1</span><aside>เส้นทางอาชีพ　›</aside>'+g('close',29)+'</header><section><article>'+left+legend+'</article><summary>'+right+'</summary></section><footer><div><b>แถบลัด</b><small>ลากสกิลที่เรียนแล้วลงช่อง</small></div><div class="slots">'+state.slots.map(slot).join('')+'</div><aside>จัดแถบลัด</aside></footer></main>';
const f=__dirname+'/static45.html';fs.writeFileSync(f,html);await p.goto(u(f).href);await p.evaluate(()=>document.fonts.ready);
console.log(mode,lv,await p.evaluate(()=>[...document.querySelectorAll('main,article,summary,.bonus,.node,.purchase')].filter(e=>e.scrollHeight>e.clientHeight+2&&e.className!=='node').map(e=>e.className||e.tagName)));
await p.locator('main').screenshot({path:out+'/skill-layout-'+mode+'-lv'+lv+'.png'});
await p.screenshot({path:out+'/skill-hud-'+mode+'-lv'+lv+'.png'});
}
}finally{await browser.close()}
})()
