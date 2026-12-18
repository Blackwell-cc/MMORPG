import {draw,order} from '../hollowwood-fitting/fit.mjs'
const {items,monsters}=window.data
const el=id=>document.getElementById(id)
const maps={'':'สองแมพ','meadow-01':'ทุ่งใบอ่อน','hollowwood-01':'ป่าโพรงไม้'}
const pools={material:'วัตถุดิบ',herb:'สมุนไพร',trade:'ของขาย',collectible:'ของสะสม',treasure:'สมบัติ',equipment:'อุปกรณ์',mapRare:'แรร์ประจำแมพ'}
const slots={body:'เสื้อ',legs:'กางเกง',head:'หมวก','right-hand':'มือขวา','left-hand':'มือซ้าย'}
const groups={'อุปกรณ์':a=>a.fit,'ของทั้งหมด':a=>true,'วัสดุ / สมุนไพร':a=>['material','herb'].includes(a.pool),'ของขาย':a=>['trade','collectible','treasure'].includes(a.pool),'แรร์':a=>a.pool==='mapRare','ภาพใหม่':a=>a.fresh}
const rate=n=>Number((n*100).toFixed(6))+'%'
const line=(a,b)=>'<div class="line"><span>'+a+'</span><b>'+b+'</b></div>'
const initial=items.find(a=>a.key===decodeURIComponent(location.hash.slice(1)))
let map='',group=initial?.fresh?'ภาพใหม่':initial&&!initial.fit?'ของทั้งหมด':'อุปกรณ์',selected=initial?.key||'bottom.traveler-pants'
const art={}
function tabs(id,labels,fn){
 for(const [key,text] of Object.entries(labels)){
   const b=document.createElement('button')
   b.value=key;b.textContent=text;b.onclick=()=>{el('search').value='';fn(key);render()}
   el(id).append(b)
 }
}
function options(){
 el('monster').replaceChildren(new Option('ทุกมอนสเตอร์',''))
 for(const [key,m] of Object.entries(monsters)){
   if(!map||items.some(a=>a.map===map&&a.sources.some(s=>s.monster===key)))el('monster').add(new Option(m.name,key))
 }
}
function show(a){
 const from=a.sources.map(s=>{
   const m=monsters[s.monster],q=s.min===s.max?s.min:s.min+'–'+s.max
   return line(m.name+' <small>Lv.'+m.range.join('–')+'</small>',rate(s.chance)+' · '+q+' ชิ้น')
 }).join('')
 const stats=Object.entries(a.stats||{}).filter(([,v])=>v).map(([k,v])=>k.toUpperCase()+' +'+v).join('　')
 el('info').innerHTML='<div class="heading"><a href="'+a.icon+'"><img id="hero" alt="'+a.name+'" src="'+a.icon+'"></a><div><small class="gold">'+maps[a.map]+'　/　'+pools[a.pool]+(a.fit?' · '+slots[a.slot]+' Lv.'+a.level:'')+'</small><h2>'+a.name+'</h2><code>'+a.key+'</code></div></div>'+
 line(a.id?'ราคาขายในโค้ด':'ราคาขายที่เสนอ',a.sell+' เหรียญ')+
 '<div style="margin-top:10px" class="muted">'+(a.id?'แหล่งดรอปตามตารางในเกม':'แหล่งดรอปที่เสนอ · ยังไม่มีรหัสในเกม')+' · ช่วงเลเวลตามแบบมอนสเตอร์</div>'+from+
 (a.fit?line('เรททดลองรวมทุกเกรด',rate(a.trial))+
 '<div class="slots">'+['ขาว','เขียว','ฟ้า'].map((name,i)=>'<div style="color:'+['#faf4df','#86e3a5','#88ceff'][i]+'"><span>'+name+' ต่อการล่า</span>'+rate(a.gradeOdds[i])+'</div>').join('')+'</div>':'')+
 (stats?'<div class="gold">'+stats+'</div>':'')+
 (a.fit&&a.id?'<a href="six.html">ดูออปชันสุ่มของอุปกรณ์ทุ่งใบอ่อน ↗</a>':'')+
 (a.description?'<p class="note">'+a.description+'</p>':'')+
 (a.fit&&a.key!=='bottom.traveler-pants'?'<div class="line"><small>ภาพสวมเก่า G7.32 · ใช้เทียบเท่านั้น</small><a href="../hollowwood-fitting/index.html?item='+a.key+'">เปิดภาพเดิม ↗</a></div><div class="comparison">'+['Warrior','Mage'].map(t=>'<figure><canvas width="470" height="549"></canvas>'+t+'</figure>').join('')+'</div>':
 '<div id="solo">'+[40,64,156].map(n=>'<img src="'+a.icon+'" width="'+n+'" height="'+n+'" alt="'+a.name+'">').join('')+'<div class="muted">40 / 64 / 156 px</div></div>')+
 (a.fresh?'<div class="note">ภาพเสนอใหม่ · เกมยังใช้ป้ายชั่วคราว</div>':'')+
 (a.key==='ring.amber'?'<div class="note">ขายได้ในโค้ดปัจจุบัน · รอข้อสรุปเรื่องสวมใส่</div>':'')+
 (a.key==='bottom.traveler-pants'?'<div class="note">คงไอคอนผ้าสีทรายผูกเชือก · ถอนภาพทรงรัดแล้ว รอภาพสวมใหม่</div>':'')+
 (a.key==='top.traveler-outfit'?'<div class="note">ไอคอนมีเข็มขัดที่เอว · <a href="../traveler-body-slot/equipped.png">ภาพนิ่ง A ที่รับแล้ว</a> เป็นชายเสื้อเรียบ</div>':'')
 if(a.fit){
   const kit=order.map(o=>o===a.slot?a.fit:0)
   el('info').querySelectorAll('canvas').forEach((cv,i)=>draw(cv.getContext('2d'),art,i?'mage':'warrior',kit))
 }
}
function render(){
 const q=el('search').value.trim().toLowerCase(),m=el('monster').value
 const list=items.filter(a=>(!map||a.map===map)&&groups[group](a)&&(!m||a.sources.some(s=>s.monster===m))&&(a.name+' '+a.key).toLowerCase().includes(q))
 const pick=list.find(a=>a.key===selected)||list[0]
 for(const [id,value] of [['maps',map],['groups',group]])for(const b of el(id).children)b.setAttribute('aria-pressed',String(b.value===value))
 el('count').textContent=list.length+' จาก '+items.length+' ชิ้น'
 el('items').replaceChildren()
 if(!pick){el('info').textContent='ไม่พบรายการ ลองเปลี่ยนหมวดหรือล้างคำค้น';return}
 selected=pick.key
 for(const a of list){
   const b=document.createElement('button')
   b.className='tile';b.value=a.key;b.setAttribute('aria-pressed',String(a===pick))
   b.innerHTML='<img alt="" src="'+a.icon+'">'+(a.fit?'<i>Lv.'+a.level+'</i>':'')+'<span>'+a.name+'</span><small>'+maps[a.map]+'</small>'
   b.onclick=()=>{selected=a.key;render();location.hash=selected;if(innerWidth<=950)el('info').scrollIntoView({block:'start'})}
   el('items').append(b)
 }
 show(pick)
}
async function init(){
 const paths={face:'../../art/final/warrior-v8/idle.png',parts:'../../art/raw/warrior-v2/rig.png',shadow:'../../art/final/warrior-v8/shadow.png',...Object.fromEntries(items.filter(a=>a.fit).map(a=>[a.fit,a.icon]))}
 await Promise.all(Object.entries(paths).map(async([key,path])=>{const i=new Image();i.src=path;await i.decode();art[key]=i}))
 tabs('maps',maps,k=>{map=k;options()})
 tabs('groups',Object.fromEntries(Object.keys(groups).map(k=>[k,k])),k=>{group=k;el('monster').value=''})
 options()
 el('search').oninput=render;el('monster').onchange=render
 render();window.ready=true
}
init().catch(e=>{el('info').textContent=String(e);window.failed=String(e)})
