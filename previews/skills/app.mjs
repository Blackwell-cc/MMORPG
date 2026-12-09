import {inventoryArt} from '../inventory/art.mjs';
import {skills,fresh,required,learn,usable,bind} from './rules.mjs';
const $=id=>document.getElementById(id),panel=document.querySelector('dialog');
const atlas=new Image();atlas.src='../field-hud/icons.png';await atlas.decode();
const art=inventoryArt(atlas),keys='Q1234567';
const fixed={dash:'พุ่งหลบ',basic:'โจมตีปกติ',hp:'ยา HP',mp:'ยา MP'};
const names=id=>skills[id]?.name||fixed[id]||'ช่องว่าง';
const icons={dash:17,basic:1,hp:15,mp:16,sweep:20,thrust:21,bash:22,cleave:'sword',guard:5,rally:'crit',steadfast:22,riposte:1,breather:24,pace:17,hunt:'speed'};
const hues={sweep:'#c44817',thrust:'#038fa5',bash:'#355fac',cleave:'#ab283d',guard:'#246b8c',rally:'#ce6826',steadfast:'#677fb0',riposte:'#a65985',breather:'#34965a',pace:'#2fa49a',hunt:'#8456b3'};
const marks={bash:'✦',guard:'✦',steadfast:'↑',riposte:'↗',breather:'+',pace:'»',hunt:'+',cleave:'✦'};
function icon(id){
 if(!id)return '<span class="empty">+</span>';
 return '<span class="icon '+id+'" style="--h:'+ (hues[id]||'#665341')+'">'+art(icons[id],'#ffe4b1','#fd7145')+(marks[id]?'<i>'+marks[id]+'</i>':'')+'</span>';
}
let state=fresh(),pick='sweep',drag=null;
const tell=s=>$('msg').textContent=s;
const typeName={active:'ใช้งาน',buff:'บัฟ',passive:'ติดตัว'};
const value=(s,n)=>n?(s.base+s.step*(n-1))+s.unit:'ยังไม่เรียน';
function tile(s){
 const id=s.id,n=state.ranks[id],lock=required(state,id);
 return '<button class="tile" data-id="'+id+'" aria-pressed="'+(pick===id)+'" draggable="'+usable(state,id)+'" title="'+(lock||s.effect)+'">'+icon(id)+'<span class="name">'+s.name+'<small class="'+(lock?'locked':n?'known':'new')+'">'+(lock||(n?typeName[s.kind]+'  ·  '+s.role:'เรียนได้'))+'</small></span><span class="rank">'+n+'<small> / '+s.max+'</small></span></button>';
}
function scene(s){
 const self=s.kind!=='active',ring=s.id==='rally',line=s.id==='thrust',color=self?'#8affd0':line?'#73f7ff':'#ffce47';
 const area=self||ring?'<ellipse cx="180" cy="113" rx="'+(ring?147:59)+'" ry="'+(ring?39:19)+'"/><ellipse cx="180" cy="113" rx="46" ry="14"/>':line?'<path d="M76 92H302L332 108 302 124H76Z"/>':'<path d="M90 111L245 48Q326 100 253 148Z"/>';
 const flash=self?'<path d="M155 112Q120 82 204 55Q171 75 155 112M213 103Q204 115 145 86Q181 96 213 103"/>':ring?'<ellipse cx="180" cy="110" rx="130" ry="35" fill="none" stroke="white" stroke-width="5"/>':line?'<path d="M75 83L324 71 273 64 348 71 274 89 311 78Z"/>':s.id==='cleave'?'<path d="M192 5Q239 42 239 97L222 82 228 110Q217 43 192 5"/>':'<path d="M102 85Q321 5 255 97Q249 105 210 120Q314 49 102 85M147 58Q225 28 264 43Q227 34 147 58"/>';
 return '<div class="scene '+s.id+'" aria-label="ภาพสาธิตพื้นที่สกิล"><svg viewBox="0 0 360 155" aria-hidden="true"><g fill="'+color+'" fill-opacity=".34" stroke="'+color+'" stroke-width="2">'+area+'</g>'+(!self?[ring?56:221,ring?286:285].map((x,i)=>'<ellipse cx="'+x+'" cy="'+(i?118:97)+'" rx="23" ry="6" fill="#253e2266"/><image href="../../art/final/warrior-preview/slime.png" x="'+(x-32)+'" y="'+(i?61:40)+'" width="64" height="64"/>').join(''):'')+'<g class="hero" transform="translate('+(self||ring?180:82)+' 0)"><ellipse cx="0" cy="114" rx="34" ry="8" fill="#34422666"/><image href="../../art/final/warrior-v8/idle.png" x="-42" y="13" width="84" height="116"/></g><g class="flash" style="color:'+color+'" fill="#fffbd8">'+flash+'<path d="M206 58l4 12 12 4-12 4-4 13-4-13-12-4 12-4z M249 38l2 6 7 2-7 2-2 7-2-7-7-2 7-2z"/></g></svg><button id="play">↻ ดูภาพสาธิต</button></div>';
}
function detail(){
 const s=skills[pick],n=state.ranks[pick],lock=required(state,pick),max=n===s.max;
 const reason=lock||(max?'เลเวลสูงสุดแล้ว':!state.points?'แต้มสกิลหมด':'');
 $('detail').innerHTML='<h2>รายละเอียดสกิล <small>'+typeName[s.kind]+'</small></h2>'+scene(s)+
 '<div class="details"><div class="identity" data-id="'+pick+'" draggable="'+usable(state,pick)+'">'+icon(pick)+'<div><b>'+s.name+'</b><small>Lv. '+n+' / '+s.max+'</small></div></div><p>'+s.effect+'</p><div class="cost">'+(s.mp?'MP '+s.mp+'　 ·　 คูลดาวน์ '+s.cd+' วินาที'+(s.extra?'　 ·　 '+s.extra:''):'มีผลอัตโนมัติเมื่อเข้าเงื่อนไข')+'</div><div class="compare"><b>'+s.label+'</b><div><span>ปัจจุบัน</span><strong>'+value(s,n)+'</strong></div>'+(!max?'<div class="gain"><span>ถัดไป · Lv. '+(n+1)+'</span><strong>'+value(s,n+1)+'</strong></div>':'')+'</div><button id="learn" '+(reason?'disabled':'')+'>'+(reason||((n?'อัปเป็น Lv. '+(n+1):'เรียนสกิล')+'　·　ใช้ 1 แต้ม'))+'</button></div>';
 $('play').onclick=()=>{const el=document.querySelector('.scene');el.classList.remove('playing');void el.offsetWidth;el.classList.add('playing')};
 $('learn').onclick=()=>{
   const locked=Object.keys(skills).filter(id=>required(state,id));
   if(!learn(state,pick))return;
   render();$('learn').disabled?focusPick():$('learn').focus({preventScroll:true});
   const opened=locked.filter(id=>!required(state,id)).map(names);
   tell(s.name+' Lv. '+state.ranks[pick]+(opened.length?'　·　ปลดล็อก '+opened.join(', '):''));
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
 for(const group of ['active','passive'])$(group).innerHTML=Object.values(skills).filter(s=>(s.kind==='passive')===(group==='passive')).map(tile).join('');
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
function reset(){state=fresh();pick='sweep';render();panel.scrollTop=0;tell('ลองอัปดาบกวาดเป็น Lv. 3 เพื่อปลดล็อกผ่าหนัก')}
function openPanel(){if(!panel.open)panel.showModal();focusPick();panel.scrollTop=0}
$('reset').onclick=reset;$('open').onclick=$('menu').onclick=openPanel;$('close').onclick=()=>panel.close();
$('fieldBar').onclick=e=>{const id=state.slots[e.target.closest('button')?.dataset.slot];if(skills[id])select(id);openPanel()};
document.addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key.toLowerCase()==='k')panel.open?panel.close():openPanel();
 else if(panel.open&&keys.includes(e.key.toUpperCase()))assign(pick,keys.indexOf(e.key.toUpperCase()));
});
$('book').innerHTML=art(13);reset();openPanel();await document.fonts.ready;document.body.dataset.ready='yes';
