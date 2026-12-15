const {places,links,forks} = patchRoutes;
const {width,height,paths,borders,outline,marks,open,live} = patchGeometry;
const $ = s=>document.querySelector(s);
const nameOf = id=>places[id][0];
const num = i=>String(i+1).padStart(2,'0');
const xy = id=>places[id].slice(1);
const pair = i=>links[i].slice(0,2);
const road = i=>['ตะวันออก','ใต้','ตะวันตก','เหนือ'][Math.floor(i/2)];
const opposite = (i,id)=>pair(i).find(p=>p!==id);
const compact = id=>id==='c'?'เมืองกลาง':nameOf(id);
const all = links.map((_,i)=>i);
const panel=$('#panel');
const at = ([x,y])=>'left:'+((x-470)/720*100)+'%;top:'+((y-216)/480*100)+'%';
const shortNames={c:'เมืองกลาง',ne:'ทุ่งใบอ่อน',e:'ถ้ำผลึก',se:'ป่าอำพัน',s:'กังหัน',sw:'ค่าย',w:'หอคอย',nw:'บันไดป่า',n:'หอดูดาว'};
const routeLines=[];
const svgns='http://www.w3.org/2000/svg';
function draw(parent,tag,attrs) {
  const node=document.createElementNS(svgns,tag);
  for(const [k,v] of Object.entries(attrs)) node.setAttribute(k,v);
  parent.append(node);
  return node;
}

$('#land').setAttribute('width',width);
$('#land').setAttribute('height',height);
for(const [id,d] of Object.entries(paths)){
  draw($('#cutout'),'path',{d});
  const area=draw($('#linework'),'path',{d,fill:'transparent','data-area':id});
  area.style.cursor='pointer';
  area.addEventListener('click',()=>choose(id));
  const key=document.createElement('button');
  key.className=open.includes(id)?'open':'';
  key.dataset.zone=id;
  key.dataset.short=shortNames[id];
  key.setAttribute('aria-label', nameOf(id)+(open.includes(id)?' เปิดแล้ว':' ยังไม่เปิด'));
  key.style.cssText=at(xy(id));
  key.innerHTML=(open.includes(id)?'':'<img src="../../art/final/map-ui-v71/lock.png" alt="ยังไม่เปิด">')+'<span>'+nameOf(id)+'</span>';
  key.addEventListener('click',()=>choose(id));
  $('#regions').append(key);
}
for(const d of [borders,outline]){
  for(const [stroke,w] of [['#132223e6',2.8],['#fff1cd',1.35]]){
    draw($('#linework'),'path',{d,stroke,'stroke-width':w,'stroke-dasharray':'4 4','pointer-events':'none'});
  }
}
for(const [i,[from,to]] of links.entries()) {
  const [x,y]=marks[i];
  const d='M'+xy(from)+(i<8?' L'+forks[i>>1]:'')+' L'+x+','+y+' L'+xy(to);
  const trail=draw($('#trails'),'g',{'pointer-events':'none'});
  draw(trail,'path',{d,stroke:'#1b150fe6','stroke-width':5.1});
  draw(trail,'path',{d,stroke:live.includes(i)?'#69ffdc':'#ffcf74','stroke-width':live.includes(i)?3.4:2.4});
  routeLines.push(trail);
  const key=document.createElement('button');
  key.dataset.index=i;
  key.style.cssText=at(marks[i]);
  key.textContent=num(i);
  key.className=live.includes(i)?'live':'';
  key.title=nameOf(from)+' ↔ '+nameOf(to)+' · '+links[i][3];
  key.setAttribute('aria-label',num(i)+' '+key.title);
  key.addEventListener('click',()=>choose(i));
  $('#gates').append(key);
}
function row(i,origin) {
  const [from,to,,type]=links[i];
  const label=origin ? nameOf(opposite(i,origin)) : compact(from)+'<em>↔</em>'+compact(to);
  const state=live.includes(i)?'live':'';
  return '<button class="row '+state+'" data-link="'+i+'"><span class="num '+state+'">'+num(i)+'</span><span>'+label+'</span><span class="via">'+type+'</span></button>';
}
function group(title,subtitle,list,origin) {
  return '<section class="group"><h2>'+title+'<small>'+subtitle+'</small></h2>'+list.map(i=>row(i,origin)).join('')+'</section>';
}
const back='<button class="back" data-go="all">‹ &nbsp; ดูผังทั้งหมด</button>';
function focusPlace(id,list){
  const isCity=id==='c';
  const state=open.includes(id)?'เปิดแล้ว':'ยังไม่เปิด';
  let intro='<div class="kicker">'+state+' &nbsp; / &nbsp; '+list.length+' ทางเชื่อม</div><h2>'+nameOf(id)+'</h2>';
  if(isCity) intro+='<p>ถนนตะวันออกแยกไป 01–02 &nbsp; ถนนใต้ 03–04<br>ถนนตะวันตก 05–06 &nbsp; ถนนเหนือ 07–08</p>';
  else intro+='<p>หนึ่งทางไปเมือง และอีกสองทางวนรอบเมืองได้ทั้งสองทิศ</p>';
  return '<div class="detail">'+back+intro+'<div>'+list.map(i=>row(i,id)).join('')+'</div><p>เลือกเลขเพื่อดูจุดเข้าและจุดออกของทั้งสองฝั่ง</p></div>';
}
function focusLink(i){
  const [a,b,,type,left,right]=links[i];
  const tag=live.includes(i)?'เปิดแล้ว':'ข้อเสนอ · ยังไม่เปิด';
  const note=i===0?'ใช้ประตูเดิมทั้งสองฝั่ง ประตูอยู่ด้านขวาบนของฉากเมืองและฉากทุ่ง จุดยืนหลังข้ามอยู่ถัดจากประตูเดิม'
    :i===8?'เสนอให้อุโมงค์ใต้เขาคดลงสู่ถ้ำผลึก ตำแหน่งปากถ้ำเดิมอยู่ซ้ายบนของฉากทุ่ง ปลายทางยังไม่กำหนดในเกม'
    :i===9?'เสนอให้ออกที่ถ้ำขวาบนของป่ารากอำพันตามภาพแมป B แยกจากปากถ้ำผาหมอกของทุ่ง'
    :'ออกอีกฝั่งแล้วยืนพ้นจุดเปลี่ยนแมป เดินย้อนทางเดิมเพื่อกลับได้';
  const stop=(id,label)=>'<button class="stop" data-go="'+id+'"><strong>'+nameOf(id)+' &nbsp; ›</strong>'+label+'</button>';
  return '<div class="detail">'+back+'<div class="kicker">จุด '+num(i)+' &nbsp; / &nbsp; '+tag+'</div><h2>'+type+'</h2><p>'+
    (i<8?'ถนนสาย'+road(i)+'ของเมือง':'เส้นทางวงรอบนอก')+'</p>'+stop(a,left)+'<div class="swap">↕ &nbsp; จุดเชื่อมไปและกลับ</div>'+stop(b,right)+'<p>'+note+'</p></div>';
}
function choose(mode) {
  const zone=Object.hasOwn(places,mode),single=typeof mode==='number';
  const visible=single?[mode]:zone?all.filter(i=>pair(i).includes(mode)):mode==='hub'?all.slice(0,8):mode==='rim'?all.slice(8):all;
  const placesInView=new Set(visible.flatMap(pair));
  for(const [i,trail] of routeLines.entries()){
    const show=visible.includes(i);
    trail.setAttribute('opacity',show?'1':'.08');
    const key=$('#gates [data-index="'+i+'"]');
    key.classList.toggle('faded',!show);
    key.classList.toggle('selected',mode===i);
    key.setAttribute('aria-pressed',String(mode===i));
  }
  for (const i of visible.slice().reverse()) $('#trails').append(routeLines[i]);
  for(const key of document.querySelectorAll('[data-zone]')){
    const id=key.dataset.zone;
    key.classList.toggle('selected',mode===id||single&&placesInView.has(id));
    key.setAttribute('aria-pressed',String(mode===id));
    $('[data-area="'+id+'"]').setAttribute('fill',!placesInView.has(id)?'#021316a6':mode===id?'#f9de9225':'transparent');
  }
  for(const el of document.querySelectorAll('nav button:not(#zoom)')) el.setAttribute('aria-pressed',String(mode===el.id));
  const fromPanel=panel.contains(document.activeElement);
  if(single) panel.innerHTML=focusLink(mode);
  else if(zone) panel.innerHTML=focusPlace(mode,visible);
  else panel.innerHTML=(mode==='rim'?'':group('จากเมืองกลาง','ถนนหลัก 4 สาย · 8 ทางออก',all.slice(0,8),'c'))+
    (mode==='hub'?'':group('วงรอบนอก','8 ทางเชื่อมระหว่างเพื่อนบ้าน',all.slice(8)));
  if(fromPanel) panel.querySelector('button')?.focus({preventScroll:true});
}
panel.addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(!button)return;
  choose(button.dataset.go??Number(button.dataset.link));
});
for(const btn of document.querySelectorAll('nav button:not(#zoom)'))btn.addEventListener('click',()=>choose(btn.id));
window.addEventListener('keydown',e=>{if(e.key==='Escape')choose('all')});
choose('all');
const holder=$('.left');
$('#zoom').addEventListener('click',e=>{
  const on=holder.classList.toggle('zoomed');
  e.currentTarget.textContent=on?'ย่อ':'ขยาย';
  e.currentTarget.setAttribute('aria-pressed',String(on));
  holder.scrollLeft=(holder.scrollWidth-holder.clientWidth)/2;
});
