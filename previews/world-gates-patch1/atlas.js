const {names,matrix,links}=globalThis.gatePlan;
const atlas=globalThis.worldGateAtlas;
const select=s=>document.querySelector(s);
const scene=select('#scene');
const svg=select('#atlas');
const pairs=[...links].sort((a,b)=>a[0]-b[0]);
const areas=matrix.flat();
const isOpen=key=>atlas.open.includes(key);
const fmtName=(key,detail)=>key==='c'&&!detail?'เมืองหลัก':names[key];
const ns='http://www.w3.org/2000/svg';
function add(root,tag,attrs,content){
  const el=document.createElementNS(ns,tag);
  for(const [key,v] of Object.entries(attrs))el.setAttribute(key,v);
  if(content!==undefined)el.textContent=content;
  root.append(el);
  return el;
}
function item(root,tag,attrs,key,label,focus=true){
  const el=add(root,tag,{...attrs,'role':'button','aria-label':label,tabindex:focus?0:-1});
  el.dataset.key=key;
  add(el,'title',{},label);
  el.onclick=()=>pick(key);
  el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(key)}};
  return el;
}
const place=(x,y,scale=1)=>'translate('+x+' '+y+') scale('+scale+')';
// A continuous background spans all nine zones. Fade its apron outside
// the common perimeter, leaving the original distant terrain in place.
// One feathered woodland overlay. Preserve the rest of the approved atlas and all gate coordinates.
function woodland(defs,ground,layout){
  const bounds={x:420,y:180,width:660,height:275};
  const blur=add(defs,'filter',{id:'woodland-fade',filterUnits:'userSpaceOnUse',...bounds});
  add(blur,'feGaussianBlur',{stdDeviation:aligned?8:3});
  const mask=add(defs,'mask',{id:'woodland-mask',maskUnits:'userSpaceOnUse',...bounds});
  const basin='M465 288 Q490 214 593 207 Q685 203 730 268 L755 330 Q753 357 694 378 L613 419 L577 425 L536 391 Q459 394 465 288Z';
  add(mask,'path',{d:aligned?basin:layout.zones.n,fill:'white',stroke:'white','stroke-width':5,filter:'url(#woodland-fade)'});
  const box=aligned?{x:350,y:153,width:960,height:600}:{x:478,y:144,width:1250,height:625};
  add(ground,'image',{...box,href:'forest.png',mask:'url(#woodland-mask)',preserveAspectRatio:'none',id:'woodland'});
}
function drawTerrain(defs,layout){
  const ground=add(scene,'g',{id:'terrain'});
  add(ground,'use',{href:'#land'});
  if(!aligned)return woodland(defs,ground,layout);
  const rect={x:350,y:153,width:960,height:600};
  const soft=add(defs,'filter',{id:'rim-fade',filterUnits:'userSpaceOnUse',...rect});
  add(soft,'feGaussianBlur',{stdDeviation:12});
  const mask=add(defs,'mask',{id:'rim-mask',maskUnits:'userSpaceOnUse',...rect});
  add(mask,'path',{d:atlas.artRim,fill:'white',stroke:'white',
    'stroke-width':60,'stroke-linejoin':'round',filter:'url(#rim-fade)'});
  add(ground,'image',{...rect,href:'../../art/final/world-atlas-seams/terrain.png',
    preserveAspectRatio:'none',mask:'url(#rim-mask)'});
  woodland(defs,ground,layout);
}
const tags={
  proposed:{n:[620,357],ne:[831,347],e:[1042,356],nw:[596,472],c:[819,482],
    se:[1045,479],w:[599,578],sw:[810,610],s:[1033,580]},
  original:{n:[827,344],ne:[1010,389],e:[1084,482],nw:[624,375],c:[824,493],
    se:[1005,584],w:[594,463],sw:[618,559],s:[802,607]}
};
let detail=location.hash==='#patch'||location.hash==='#original';
let aligned=!location.hash.startsWith('#original');
let selection=null;
let routes=false;
function lines(parent,d,light,thickness,dash){
  for(const [stroke,w] of [['#1220279e',thickness+1.35], [light,thickness]])
    add(parent,'path',{d,stroke,'stroke-width':w,'stroke-dasharray':dash,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'});
}
function namePlate(root,key,x,y){
  const live=isOpen(key),label=fmtName(key,detail);
  const group=item(root,'g',{class:'name',transform:place(x,y)},key,names[key]+' · '+(live?'เปิดแล้ว':'ยังไม่เปิด'));
  const font=detail?11.7:13.65;
  const text=add(group,'text',{x:live?0:font*.68,y:font*.34,'font-size':font,
    'text-anchor':'middle',fill:live?'#cdfff2':'#fff6d8'},label);
  const w=Math.ceil(text.getComputedTextLength()+font*(live?1.5:2.75)),h=font*1.75;
  const back=add(group,'rect',{x:-w/2,y:-h/2,width:w,height:h,rx:h/2,
    stroke:live?'#98e7ce':'#ddc896b8','stroke-width':.85,fill:live?'#0c4740f5':'#142025ea'});
  group.insertBefore(back,text);
  if(!live)add(group,'use',{href:'#padlock',transform:place(-w/2+font,font*-.04,font/13.7)});
}
function marker(root,layout,link){
  const [id,a,b,type]=link;
  const [d,t]=layout.gates[id];
  const edge=add(root,'path',{d,fill:'none',stroke:'none','data-edge':id});
  const p=edge.getPointAtLength(edge.getTotalLength()*t);
  const label=type+' · '+names[a]+' ↔ '+names[b];
  const button=item(root,'g',{class:'gate',transform:place(p.x,p.y,detail ? 0.84:1.005)},id,label);
  button.dataset.x=p.x;button.dataset.y=p.y;
  // Keep the pair's real location and an accessible hit area. The overview has no gate badges.
  const live=isOpen(a)&&isOpen(b);
  const across=areas.indexOf(b)-areas.indexOf(a)===1;
  add(button,'circle',{r:18,fill:'transparent'});
  const glyph=add(button,'g',{transform:aligned&&!across?'rotate(90)':''});
  add(glyph,'path',{class:'rim',d:'M-12 0L0 -8L12 0L0 8Z',fill:live?'#035951':'#291f15',stroke:live?'#92ffde':'#f7db9f','stroke-width':1.3,'stroke-linejoin':'round'});
  add(glyph,'path',{d:'M-6 0H6 M-3 -3L-6 0L-3 3 M3 -3L6 0L3 3',fill:'none',stroke:'#fff0c4','stroke-width':1.35,'stroke-linecap':'round','stroke-linejoin':'round'});
}
function draw(){
  const mode=aligned?'proposed':'original';
  const layout=atlas[mode];
  const view=detail?'418 218 827 465.45':'0 0 1672 941';
  svg.setAttribute('viewBox',view);
  svg.classList.toggle('overview',!detail);
  scene.replaceChildren();
  const defs=add(scene,'defs',{});
  drawTerrain(defs,layout);
  // Apply exploration status to the shared terrain only. Both open zones keep their source colours.
  const locked=add(defs,'clipPath',{id:'locked'});
  add(locked,'path',{'clip-rule':'evenodd',d:'M0 0H1672V941H0Z'+atlas.open.map(k=>layout.zones[k]).join('')});
  const fog=add(scene,'g',{'clip-path':'url(#locked)',id:'locked-status','pointer-events':'none'});
  add(fog,'use',{href:'#terrain',filter:'url(#mist)'});
  add(scene,'path',{d:'M0 0H1672V941H0Z'+atlas.frame,'fill-rule':'evenodd',fill:detail?'#0d1e2b51':'#0d1e2b38'});
  const outer=add(scene,'g',{opacity:detail ? 0.58:.75});
  lines(outer,atlas.rest,'#efe8ce',detail?1.25:1.95,detail?'6 6':'9 10');
  for(const [x,y] of atlas.outside){
    const lock=add(outer,'g',{transform:place(x,y,detail ? 0.67:1.06),class:'outer-lock',visibility:detail&&(y>673||x<430)?'hidden':'visible'});
    add(lock,'circle',{r:12.2,fill:'#271c15',stroke:'#ebc17c','stroke-width':1.3});
    add(lock,'use',{href:'#padlock',transform:'scale(1.14)'});
  }
  const strokes=add(scene,'g',{'pointer-events':'none'});
  lines(strokes,layout.borders,'#fff1cb',detail?1.55:2.2,detail?'6 5':'8 7');
  const outline={d:atlas.frame,fill:'none','stroke-linejoin':'round','stroke-linecap':'round'};
  add(strokes,'path',{...outline,stroke:'#0c1a21a0','stroke-width':detail?3.2:4.4,filter:'url(#soft-ink)'});
  add(strokes,'path',{...outline,class:'perimeter',stroke:'url(#rim-gold)','stroke-width':detail?1.35:2.1});
  const hits=add(scene,'g',{});
  for(const key of areas)item(hits,'path',{class:'zone',d:layout.zones[key],fill:'transparent'},key,names[key],false);
  add(scene,'use',{id:'player',href:'#pin',transform:place(...(aligned?[876,323]:[1057,362]),detail ? 0.66:.87),'pointer-events':'none'});
  const plaques=add(scene,'g',{});
  for(const key of areas)namePlate(plaques,key,...tags[mode][key]);
  const markers=add(scene,'g',{});
  for(const link of pairs)marker(markers,layout,link);
  for(const [id,state] of Object.entries({world:!detail,close:detail,new:aligned,old:!aligned}))
    select('#'+id).setAttribute('aria-pressed',String(state));
  update();
  centerSelection();
}
function centerSelection(){
  const box=select('.scroll');
  if(box.scrollWidth<=box.clientWidth)return;
  const target=selection && svg.querySelector('.chosen:not(.zone)');
  if(target){
    const r=target.getBoundingClientRect();
    box.scrollLeft+=r.left+r.width/2-box.getBoundingClientRect().left-box.clientWidth/2;
  }else{
    box.scrollLeft=(box.scrollWidth-box.clientWidth)/2;
  }
}
new ResizeObserver(centerSelection).observe(select('.scroll'));
function pick(key){
  selection=selection===key?null:key;
  update();
  centerSelection();
}
function update(){
  const active=pairs.filter(([id,a,b])=>!selection||selection===id||selection===a||selection===b);
  const places=new Set(active.flatMap(l=>l.slice(1,3)));
  const numbers=active.map(l=>l[0]);
  const show=routes||selection!==null;
  for(const el of document.querySelectorAll('[data-key]')){
    const k=el.dataset.key;
    const match=places.has(k)||numbers.includes(+k);
    const on=k===String(selection);
    el.setAttribute('aria-pressed',String(on));
    if(el.matches('.zone')){
      el.setAttribute('fill',!match?'#05182688':on?'#dbffcf12':'transparent');
    }else if(el.matches('.gate')){
      el.style.display=show&&match?'':'none';
      el.classList.toggle('chosen',on);
    }else if(el.matches('button')){
      el.hidden=!match && !routes;
    }else{
      el.classList.toggle('faint',!match);
      el.classList.toggle('chosen',on);
    }
  }
  select('#pairs').hidden=!show;
  select('#routes').textContent=show?'กลับสู่ภาพรวม':'ดูทางเชื่อม';
  select('#routes').setAttribute('aria-pressed',String(show));
  const status=select('#status');
  if(typeof selection==='number'){
    const [,a,b,type,p,q]=active[0];
    const across=areas.indexOf(b)-areas.indexOf(a)===1;
    const note=aligned?(across?'ตะวันออก ↔ ตะวันตก':'ใต้ ↔ เหนือ'):'ทาบแนวเดิม';
    status.innerHTML='<strong>'+type+'</strong><span>'+names[a]+' ↔ '+names[b]+'</span><span>'+note+'</span><span>'+p+' ↔ '+q+'</span>';
  }else if(selection){
    status.innerHTML='<strong>'+names[selection]+'</strong><span>'+(isOpen(selection)?'เปิดแล้ว':'ยังไม่เปิด')+'</span><span class="hint">เลือกทางเชื่อมเพื่อดูปลายทาง</span>';
  }else{
    status.innerHTML='<span><i class="live-mark"></i>เปิดแล้ว</span><span><img src="../../art/final/map-ui-v71/lock.png" alt="">ยังไม่เปิด</span><span class="hint">'+
      (show?'เลือกทางเชื่อมเพื่อดูทั้งสองฝั่ง':aligned?'เลือกพื้นที่เพื่อดูทางเชื่อม':'แนวเขตเดิมก่อนจัดทิศ')+'</span>';
  }
}
for(const [id,a,b,type] of pairs){
  const btt=document.createElement('button');
  btt.dataset.key=id;
  btt.innerHTML='<b>'+type+'</b><span>'+names[a]+' ↔ '+names[b]+'</span>';
  btt.onclick=()=>pick(id);
  select('#pairs').append(btt);
}
select('#new').onclick=()=>{aligned=true;draw()};
select('#old').onclick=()=>{aligned=false;draw()};
select('#world').onclick=()=>{detail=false;draw()};
select('#close').onclick=()=>{detail=true;draw()};
function setArtMode(showArt){
  select('main').classList.toggle('art-mode',showArt);
  select('#art').setAttribute('aria-pressed',String(showArt));
  select('#art').textContent=showArt?'แสดงผัง':'ซ่อนผัง';
  svg.setAttribute('aria-label',showArt?'ภูมิประเทศโดยไม่มีเครื่องหมาย':'เลือกพื้นที่เพื่อดูทางเชื่อม');
}
select('#art').onclick=()=>setArtMode(!select('main').classList.contains('art-mode'));
select('#routes').onclick=()=>{routes=!routes&&selection===null;selection=null;update();centerSelection()};
window.addEventListener('keydown',e=>{if(e.key==='Escape'){setArtMode(false);selection=null;routes=false;update();centerSelection()}});
document.fonts.load('600 15px Prompt','ทุ่งใบอ่อน').then(draw);
