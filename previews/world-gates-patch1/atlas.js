const {names,matrix,links}=globalThis.gatePlan;
const atlas=globalThis.worldGateAtlas;
const select=s=>document.querySelector(s);
const fmt=id=>String(id).padStart(2,'0');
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
function drawTerrain(defs,layout){
  const ground=add(scene,'g',{id:'terrain'});
  add(ground,'use',{href:'#land'});
  if(!aligned)return;
  const rect={x:350,y:153,width:960,height:600};
  const soft=add(defs,'filter',{id:'rim-fade',filterUnits:'userSpaceOnUse',...rect});
  add(soft,'feGaussianBlur',{stdDeviation:12});
  const mask=add(defs,'mask',{id:'rim-mask',maskUnits:'userSpaceOnUse',...rect});
  add(mask,'path',{d:Object.values(layout.zones).join(''),fill:'white',stroke:'white',
    'stroke-width':60,'stroke-linejoin':'round',filter:'url(#rim-fade)'});
  add(ground,'image',{...rect,href:'../../art/final/world-atlas-seams/terrain.png',
    preserveAspectRatio:'none',mask:'url(#rim-mask)'});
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
function lines(parent,d,light,thickness,dash){
  for(const [stroke,w] of [['#141611ef',thickness+1.9], [light,thickness]])
    add(parent,'path',{d,stroke,'stroke-width':w,'stroke-dasharray':dash,fill:'none','stroke-linecap':'round','stroke-linejoin':'round'});
}
function namePlate(root,key,x,y){
  const live=isOpen(key),label=fmtName(key,detail);
  const group=item(root,'g',{class:'name',transform:place(x,y)},key,names[key]+' · '+(live?'เปิดแล้ว':'ยังไม่เปิด'));
  const font=detail?11.7:13.65;
  const text=add(group,'text',{x:live?0:font*.68,y:font*.34,'font-size':font,
    'text-anchor':'middle',fill:live?'#cdfff2':'#fff6d8'},label);
  const w=Math.ceil(text.getComputedTextLength()+font*(live?1.5:2.75)),h=font*1.75;
  const back=add(group,'rect',{x:-w/2,y:-h/2,width:w,height:h,rx:h/3,
    stroke:live?'#8bf6d3':'#ceb789','stroke-width':1,fill:live?'#0b413bf5':'#141e22ef'});
  group.insertBefore(back,text);
  if(!live)add(group,'use',{href:'#padlock',transform:place(-w/2+font,font*-.04,font/13.7)});
}
function marker(root,layout,link){
  const [id,a,b,type]=link;
  const [d,t]=layout.gates[id];
  const edge=add(root,'path',{d,fill:'none',stroke:'none','data-edge':id});
  const p=edge.getPointAtLength(edge.getTotalLength()*t);
  const label=fmt(id)+' '+type+' · '+names[a]+' ↔ '+names[b];
  const button=item(root,'g',{class:'gate',transform:place(p.x,p.y,detail ? 0.84:1.005)},id,label);
  button.dataset.x=p.x;button.dataset.y=p.y;
  const rim=id===1?'#88ffe4':'#ffda88';
  const horizontal=areas.indexOf(b)-areas.indexOf(a)===1;
  add(button,'circle',{r:19,fill:'transparent'});
  if(aligned)add(button,'path',{d:'M-21 0L-12 -5V5Z M21 0L12 -5V5Z',transform:horizontal?'':'rotate(90)',fill:rim,stroke:'#1a1914','stroke-width':1.35});
  add(button,'circle',{cy:.4,r:15.3,fill:'#100f0c',stroke:'#090f11','stroke-width':1.2});
  add(button,'circle',{class:'rim',r:13.1,fill:id===1?'url(#teal)':'url(#brass)',stroke:rim,'stroke-width':1.65});
  add(button,'text',{y:4.65,'text-anchor':'middle','font-size':13.5,fill:id===1?'#d2fff4':'#ffe3a5'},fmt(id));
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
  const all=Object.values(layout.zones).join('');
  // Dim the rest of the continent without losing the established dashed borders and locks.
  add(scene,'path',{d:'M0 0H1672V941H0Z'+all,'fill-rule':'evenodd',fill:detail?'#051a2657':'#07172140'});
  const outer=add(scene,'g',{opacity:detail ? 0.58:.78});
  lines(outer,atlas.rest,'#fff4d5',detail?1.65:2.5,detail?'6 6':'9 10');
  for(const [x,y] of atlas.outside){
    const lock=add(outer,'g',{transform:place(x,y,detail ? 0.67:1.06),class:'outer-lock',visibility:detail&&(y>673||x<430)?'hidden':'visible'});
    add(lock,'circle',{r:12.2,fill:'#271c15',stroke:'#ebc17c','stroke-width':1.3});
    add(lock,'use',{href:'#padlock',transform:'scale(1.14)'});
  }
  for(const key of areas){
    const d=layout.zones[key];
    if(!isOpen(key))add(scene,'path',{d,fill:aligned?'#19283740':'#1824371f'});
  }
  const strokes=add(scene,'g',{'pointer-events':'none'});
  add(strokes,'path',{d:atlas.frame,fill:'none',stroke:'#1b1a13bb','stroke-width':detail?4:6});
  add(strokes,'path',{d:atlas.frame,fill:'none',stroke:'#fed587','stroke-width':detail?1.7:2.6});
  lines(strokes,layout.borders,'#fff2c5',detail?1.95:2.65,detail?'6 5':'8 7');
  const hits=add(scene,'g',{});
  for(const key of areas)item(hits,'path',{class:'zone',d:layout.zones[key],fill:'transparent'},key,names[key],false);
  add(scene,'use',{id:'player',href:'#pin',transform:place(...(aligned?[876,323]:[1057,362]),detail ? 0.66:.87),'pointer-events':'none'});
  const plaques=add(scene,'g',{});
  for(const key of areas)namePlate(plaques,key,...tags[mode][key]);
  const markers=add(scene,'g',{});
  for(const link of pairs)marker(markers,layout,link);
  for(const [id,state] of Object.entries({world:!detail,close:detail,new:aligned,old:!aligned}))
    select('#'+id).setAttribute('aria-pressed',String(state));
  select('#rule').textContent=aligned?'ผังเสนอ · คงเส้นรอบนอกทั้ง 28 เขต':'เทียบภูมิประเทศเดิม · ทิศยังต่างจากผังเสนอ';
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
  for(const el of document.querySelectorAll('[data-key]')){
    const k=el.dataset.key;
    const match=places.has(k)||numbers.includes(+k);
    const on=k===String(selection);
    el.setAttribute('aria-pressed',String(on));
    if(el.matches('.zone')){
      el.setAttribute('fill',!match?'#0518269e':on?'#dbffcf29':'transparent');
    }else{
      el.classList.toggle(el.matches('button')?'inactive':'faint',!match);
      el.classList.toggle('chosen',on);
    }
  }
  const status=select('#status');
  if(typeof selection==='number'){
    const [id,a,b,type,p,q]=active[0];
    const across=areas.indexOf(b)-areas.indexOf(a)===1;
    const note=aligned?(across?'ตะวันออก ↔ ตะวันตก':'ใต้ ↔ เหนือ'):'ทาบแนวเดิม';
    status.innerHTML='<strong>'+fmt(id)+'　'+type+'</strong><span>'+names[a]+' ↔ '+names[b]+'</span><span>'+note+'</span><span>'+p+' ↔ '+q+'</span>';
  }else if(selection){
    status.innerHTML='<strong>'+names[selection]+' · '+active.length+' ทาง</strong><span>'+active.map(([id,a,b])=>fmt(id)+' '+names[selection===a?b:a]).join('　·　')+'</span>';
  }else{
    status.innerHTML='<strong>'+(aligned?'9 เขต · ด้านละไม่เกินหนึ่งประตู':'แนวเขตเดิม · ทุ่งอยู่ทางตะวันออกเฉียงเหนือของเมือง')+'</strong><span>เลือกชื่อเขตเพื่อดูทางออก หรือเลือกเลขประตูเพื่อดูทั้งสองฝั่ง</span>';
  }
}
for(const [id,a,b,type] of pairs){
  const btt=document.createElement('button');
  btt.dataset.key=id;
  btt.innerHTML='<span class="number">'+fmt(id)+'</span>'+type;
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
  svg.setAttribute('aria-label',showArt?'ภูมิประเทศโดยไม่มีเครื่องหมาย':'เลือกเขตหรือประตูเพื่อดูคู่ทางเข้าออก');
}
select('#art').onclick=()=>setArtMode(!select('main').classList.contains('art-mode'));
select('#reset').onclick=()=>{selection=null;update();centerSelection()};
window.addEventListener('keydown',e=>{if(e.key==='Escape'){setArtMode(false);selection=null;update();centerSelection()}});
document.fonts.load('600 15px Prompt','ทุ่งใบอ่อน').then(draw);
