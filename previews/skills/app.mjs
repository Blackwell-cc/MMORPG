import {atlasOrder,description,skillInfo,classView,milestones,kindLabel} from './progression.mjs';
import {tree,links} from './tree.mjs';
import {inventoryArt} from '../inventory/art.mjs';
import {skills,fresh,required,learn,usable,bind} from './rules.mjs';
const $=id=>document.getElementById(id),panel=document.querySelector('dialog');
const atlas=new Image();atlas.src='../field-hud/icons.png';await atlas.decode();
const art=inventoryArt(atlas),keys='Q1234567';
const fixed={dash:'พุ่งหลบ',basic:'โจมตีปกติ',hp:'ยา HP',mp:'ยา MP'};
const names=id=>skills[id]?.name||fixed[id]||'ช่องว่าง';
const icons={dash:17,basic:1,hp:15,mp:16};
function icon(id){
 if(!id)return '<span class="empty">+</span>';
 const i=atlasOrder.indexOf(id);
 return i>=0?'<span class="sig" style="background-position:'+(i%4*100/3)+'% '+(Math.floor(i/4)*100/3)+'%"></span>':'<span class="icon">'+art(icons[id])+'</span>';
}
let state=fresh(),pick='sweep',drag=null;
const tell=s=>$('msg').textContent=s;
function scene(s){
 const self=s.kind!=='active',ring=['rally','storm','quake'].includes(s.id),line=s.id==='thrust',color=self?'#8affd0':line?'#73f7ff':'#ffce47';
 const area=self||ring?'<ellipse cx="180" cy="113" rx="'+(ring?147:59)+'" ry="'+(ring?39:19)+'"/><ellipse cx="180" cy="113" rx="46" ry="14"/>':line?'<path d="M76 92H302L332 108 302 124H76Z"/>':s.id==='sweep'&&state.ranks.sweep>=5?'<path d="M90 111L124 36Q308 23 293 108Q290 158 124 153Z"/>':'<path d="M90 111L245 48Q326 100 253 148Z"/>';
 const flash=s.id==='storm'?'<path d="M29 105Q80 38 290 66Q54 61 29 105M327 91Q290 157 64 121Q284 139 327 91"/>':s.id==='quake'?'<path d="M46 122L121 100 87 124 152 110 56 144 87 121ZM217 112L281 117 259 101 332 132 253 121 285 142Z"/>':self?'<path d="M155 112Q120 82 204 55Q171 75 155 112M213 103Q204 115 145 86Q181 96 213 103"/>':ring?'<ellipse cx="180" cy="110" rx="130" ry="35" fill="none" stroke="white" stroke-width="5"/>':line?'<path d="M75 83L324 71 273 64 348 71 274 89 311 78Z"/>':s.id==='cleave'?'<path d="M192 5Q239 42 239 97L222 82 228 110Q217 43 192 5"/>':'<path d="M102 85Q321 5 255 97Q249 105 210 120Q314 49 102 85M147 58Q225 28 264 43Q227 34 147 58"/>';
 return '<div class="scene '+s.id+'" aria-label="ภาพสาธิตพื้นที่สกิล"><svg viewBox="0 0 360 155" aria-hidden="true"><g fill="'+color+'" fill-opacity=".34" stroke="'+color+'" stroke-width="2">'+area+'</g>'+(!self?[ring?56:221,ring?286:285].map((x,i)=>'<ellipse cx="'+x+'" cy="'+(i?118:97)+'" rx="23" ry="6" fill="#253e2266"/><image href="../../art/final/warrior-preview/slime.png" x="'+(x-32)+'" y="'+(i?61:40)+'" width="64" height="64"/>').join(''):'')+'<g class="hero" transform="translate('+(self||ring?180:82)+' 0)"><ellipse cx="0" cy="114" rx="34" ry="8" fill="#34422666"/><image href="../../art/final/warrior-v8/idle.png" x="-42" y="13" width="84" height="116"/></g><g class="flash" style="color:'+color+'" fill="#fffbd8">'+flash+'<path d="M206 58l4 12 12 4-12 4-4 13-4-13-12-4 12-4z M249 38l2 6 7 2-7 2-2 7-2-7-7-2 7-2z"/></g></svg><button id="play">↻ ดูภาพสาธิต</button></div>';
}
function detail(){
 const s=skills[pick],n=state.ranks[pick],lock=required(state,pick),max=n===s.max;
 const reason=lock||(max?'เลเวลสูงสุดแล้ว':!state.points?'แต้มสกิลหมด':'');
 $('detail').innerHTML='<h2>รายละเอียดสกิล <small>'+kindLabel(s)+'</small></h2>'+scene(s)+
 '<div class="details"><div class="identity" data-id="'+pick+'" draggable="'+usable(state,pick)+'">'+icon(pick)+'<div><b>'+s.name+'</b><small>Lv. '+n+' / '+s.max+'</small></div></div><p>'+description(s,n)+'</p>'+skillInfo(s,n)+links(skills,state,pick)+'<button id="learn" '+(reason?'disabled':'')+'>'+(reason||((n?'อัปเป็น Lv. '+(n+1):'เรียนสกิล')+'　·　ใช้ 1 แต้ม'))+'</button></div>';
 $('play').onclick=()=>{const el=document.querySelector('.scene');el.classList.remove('playing');void el.offsetWidth;el.classList.add('playing')};
 $('learn').onclick=()=>{
   const locked=Object.keys(skills).filter(id=>required(state,id));
   if(!learn(state,pick))return;
   render();$('learn').disabled?focusPick():$('learn').focus({preventScroll:true});
   const opened=locked.filter(id=>!required(state,id)).map(names);
   const bonus=milestones(pick,n).find(m=>m.next);tell(s.name+' Lv. '+state.ranks[pick]+(bonus?' · ได้โบนัส '+bonus.text:'')+(opened.length?'　·　ปลดล็อก '+opened.join(', '):''));
 };
}
function slots(edit){
 return state.slots.map((id,i)=>'<button data-slot="'+i+'" aria-label="'+keys[i]+' '+names(id)+'" title="'+keys[i]+' · '+names(id)+'" draggable="'+!!(edit&&id)+'" class="'+(id===pick?'bound':'')+'">'+icon(id)+'<kbd>'+keys[i]+'</kbd>'+(id==='hp'||id==='mp'?'<em>'+(id==='hp'?18:12)+'</em>':'')+'</button>').join('');
}
function bars(){
 $('bar').innerHTML=slots(true);$('fieldBar').innerHTML=slots(false);
 $('clear').disabled=!state.slots.includes(pick);
}
function render(){
 $('points').textContent='✦  แต้มสกิลคงเหลือ  '+state.points;
 $('tree').innerHTML=tree(skills,state,pick,required,usable,icon);
 const ids=Object.keys(skills),known=ids.filter(id=>state.ranks[id]>0).length;
 const ready=ids.filter(id=>!state.ranks[id]&&!required(state,id)).length;
 $('summary').textContent='เรียนแล้ว '+known+' / '+ids.length+'　·　เรียนได้ '+ready+'　·　ยังล็อก '+(ids.length-known-ready);
 detail();bars();
}
const focusPick=()=>panel.querySelector('.tile[data-id="'+pick+'"]').focus({preventScroll:true});
function select(id){
 pick=id;render();focusPick();if(innerWidth<=760)panel.scrollTop=0;
 tell(required(state,id)||(skills[id].kind==='passive'?'สกิลติดตัวไม่ใช้ช่องลัด':usable(state,id)?'ลาก'+names(id)+' หรือกดช่องที่ต้องการบนแถบลัด':'เรียนสกิลก่อนวางบนแถบลัด'));
}
function assign(id,i){
 if(!bind(state,id,i)){tell(skills[id]?.kind==='passive'?'สกิลติดตัวไม่ใช้ช่องลัด':usable(state,id)?'แถบเต็ม · เลือกแทนช่องสกิลหรือเอาสกิลออกก่อน':'ต้องเรียนสกิลก่อน');return}
 if(skills[id])pick=id;
 render();tell('วาง'+names(id)+' ที่ช่อง '+keys[i]+' แล้ว');$('bar').children[i].focus({preventScroll:true});
}
panel.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.path){route=b.dataset.path;career();return}
 if(b.dataset.id)select(b.dataset.id);
 if(b.dataset.slot!==undefined)assign(pick,+b.dataset.slot);
});
panel.addEventListener('dragstart',e=>{
 const b=e.target.closest('[draggable=true]');drag=b?.dataset.id||state.slots[b?.dataset.slot];
 if(!drag){e.preventDefault();return}
 e.dataTransfer.setData('text/plain',drag);e.dataTransfer.effectAllowed='move';$('bar').classList.add('ready');
});
function end(){drag=null;$('bar').classList.remove('ready');panel.querySelectorAll('.over').forEach(b=>b.classList.remove('over'))}
document.addEventListener('dragend',end);
$('bar').ondragover=e=>{const b=e.target.closest('button');if(drag&&b){e.preventDefault();e.dataTransfer.dropEffect='move';b.classList.add('over')}};
$('bar').ondragleave=e=>e.target.closest('button')?.classList.remove('over');
$('bar').ondrop=e=>{e.preventDefault();const b=e.target.closest('button');if(b&&drag)assign(drag,+b.dataset.slot);end()};
$('clear').onclick=()=>{state.slots=state.slots.map(id=>id===pick?null:id);bars();tell('นำ'+names(pick)+' ออกจากแถบแล้ว ยังใช้สกิลนี้ได้')};
function reset(){filterKind('all');state=fresh();pick='sweep';render();panel.scrollTop=0;tell('ลองอัปดาบกวาดเป็น Lv. 3 เพื่อปลดล็อกผ่าหนัก')}
function openPanel(){if(!panel.open)panel.showModal();if(showingCareer)togglePage();focusPick();panel.scrollTop=0}
$('reset').onclick=reset;$('open').onclick=$('menu').onclick=openPanel;$('close').onclick=()=>panel.close();
$('fieldBar').onclick=e=>{const id=state.slots[e.target.closest('button')?.dataset.slot];if(skills[id])select(id);openPanel()};
document.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key.toLowerCase()==='k')panel.open?panel.close():openPanel();
 else if(panel.open&&!showingCareer&&keys.includes(e.key.toUpperCase()))assign(pick,keys.indexOf(e.key.toUpperCase()));
});
$('jump').onclick=()=>{panel.scrollTop=$('chart').offsetTop-panel.querySelector('header').offsetHeight};
let route='paladin',showingCareer=false;
function career(){
 $('careerPage').innerHTML=classView(route);
 if(showingCareer)$('careerPage').querySelector('[aria-pressed=true]').focus({preventScroll:true});
}
function togglePage(){
 showingCareer=!showingCareer;
 panel.classList.toggle('careerOpen',showingCareer);
 $('advance').textContent=showingCareer?'‹ กลับหน้าสกิล':'เส้นทางอาชีพ ›';
 $('advance').setAttribute('aria-expanded',String(showingCareer));
 $('title').textContent=showingCareer?'เลื่อนอาชีพ':'ผังสกิลนักรบ';
 $('careerPage').hidden=!showingCareer;
 if(showingCareer)career();else focusPick();
 panel.scrollTop=0;
}
$('advance').onclick=togglePage;
function filterKind(kind){
 $('tree').dataset.filter=kind;
 for(const el of document.querySelectorAll('[data-filter-kind]'))el.setAttribute('aria-pressed',String(el.dataset.filterKind===kind));
}
for(const el of document.querySelectorAll('[data-filter-kind]'))el.onclick=()=>filterKind(el.dataset.filterKind);
$('book').innerHTML=art(13);reset();openPanel();await document.fonts.ready;document.body.dataset.ready='yes';
