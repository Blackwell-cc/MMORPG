import {library,jobs,span} from './moves.mjs';
import {skills} from '../skills/rules.mjs';
import {atlasOrder} from '../skills/progression.mjs';
import '../warrior-play-v103/panel.css';
import '../warrior-play-v104/panel.css';
import './panel.css';

const order='gale pierce finish cross honed rhythm pursuit flow dawn command rampart verdict safeguard anchor guardlight protect maelstrom royalcut tempo doubleedge chain poise sunseal muster oath wall laststand return'.split(' ');
const keys={sweep:'Q',thrust:'R',bash:'T',cleave:'G'};
const core=Object.keys(keys);
const all={...skills,...library};
const tips={
  maelstrom:'ฟันสามคมเป็นพัดด้านหน้า ถ้าไอคอนติดดาวจะปล่อยแรงที่เก็บไว้ด้วย',
  royalcut:'ลงคมใส่ตัวใกล้สุด ลองกด 1 แล้ว 2 เพื่อจบเป้าและเก็บแรง',
  tempo:'เปิดช่วงเร่งคอมโบ ลองกด 1 แล้วต่อด้วย 2 ก่อนคืนท่า หรือคลิกซ้ายค้าง',
  doubleedge:'กด 4 ฟันเป้าเดิมให้โดนทั้งสองคม ดูสะเก็ดที่ตัวข้างเคียง',
  chain:'ปิดเป้าหลักด้วย 2 เพื่อเก็บแรงให้พายุพันคมครั้งถัดไป',
  poise:'กด 3 แล้วกด H รับแรงครั้งแรก สังเกตจังหวะตั้งหลักที่สั้นลง',
  sunseal:'ปล่อยแสงจากโล่รอบตัว กดหลัง 2 รวบฝูง หรือหลังบล็อกด้วย 4',
  muster:'รวบมอนที่ดึงได้เข้าวง ตามด้วย 1 มอนที่กำลังง้างจะไม่ถูกดึง',
  oath:'คุ้มกันตัวเองและเพื่อนใกล้ตัว ลองโหมดฝึกคู่เพื่อดูผลกับเพื่อน',
  wall:'กดฝึกคู่ แล้วกด H ตามด้วย 4 เมื่อรับแรงได้ ให้ดูตราบนเพื่อนที่ยืนด้านหลัง',
  laststand:'จำลองเลือดต่ำด้วย J สังเกตตราที่ไหล่และแถบเวลาพัก กด H เพื่อฝึกรับ',
  return:'กด H แล้วกด 4 รับแรง เมื่อโล่สว่าง ให้กด 1 เพื่อปล่อยแสงสวน',
  gale:'ฟันไขว้สองครั้งในพัดด้านหน้า ให้โดนเป้าเดิมทั้งสองคม',
  pierce:'หันหาฝูงที่เรียงกัน คมแสงจะทะลุไปตลอดแนว',
  finish:'ลงดาบใส่เป้าใกล้ที่สุดเมื่อเลือดเหลือน้อย',
  cross:'กดพร้อม WASD เพื่อก้าวสั้นแล้วฟันผ่านหน้าตัวละคร',
  honed:'หลังประกายวิ่งถึงปลายดาบ ให้คลิกซ้ายค้างเพื่อเร่งคอมโบ',
  dawn:'ฟันกวาดเป็นพัดด้วยปีกแสง',
  command:'ดึงมอนรอบตัวเข้ามาในวง มอนที่ง้างอยู่จะยืนที่เดิม',
  rampart:'กด H แล้วกด 4 ให้ทันวงเตือน เดินเปลี่ยนทิศได้ กด 4 ซ้ำเพื่อลดโล่',
  verdict:'ดันโล่ใส่เป้าหมายใกล้สุด แสงกระจายถึงตัวข้างเคียง',
  safeguard:'สร้างเกราะคุ้มกันตัวเองและเพื่อนใกล้ตัว'
};
function icon(id){
  const advanced=!!library[id],n=(advanced?order:atlasOrder).indexOf(id);
  return '<i aria-hidden="true" class="seal '+(advanced?'tier2':'')+'" style="background-position:'+
    ((n%(advanced?6:4))*100/(advanced?5:3))+'% '+Math.floor(n/(advanced?6:4))*100/(advanced?4:3)+'%"></i>';
}
export function panel(legacy,initial,api){
  legacy.hidden=true;
  const host=document.createElement('aside');
  host.id='warrior-school';host.className='order';
  const practice=legacy.querySelector('[data-arena]').textContent==='ล่ามอน';
  const duo=practice&&new URLSearchParams(location.search).get('party')==='1';
  host.innerHTML='<div class="frame tools"><div class="tools-head"><button data-collapse aria-label="ย่อหรือขยายแผง">V105</button>'+
    '<button data-book>สมุดสกิล</button><button data-drill>H ฝึกรับ</button><button data-kit-open>ชุด</button>'+
    '<button data-map>'+(practice?'ล่ามอน':'สนามซ้อม')+'</button></div>'+
    '<div class="schools"><button data-job="master">'+icon('maelstrom')+' Swordmaster</button>'+
    '<button data-job="royal">'+icon('sunseal')+' Royal Paladin</button></div><div class="actions"></div><div class="inherit"></div></div>'+
    '<div class="traits frame"><div class="trait-label"><b>สกิลติดตัว</b><span class="proc"></span></div><div class="autos"></div>'+
    '<div class="basics"></div><button data-danger>J จำลองเลือดต่ำ</button>'+
    '<button data-party>'+(duo?'กลับไปฝึกเดี่ยว':'ฝึกคู่กับเพื่อนจำลอง')+'</button></div><div class="outfit frame" hidden></div>'+
    '<div class="book frame" hidden></div><div class="tip" role="status" hidden></div>';
  const q=sel=>host.querySelector(sel),bind=(sel,fn)=>q(sel).addEventListener('click',fn);
  const book=q('.book'),outfit=q('.outfit'),tip=q('.tip'),proc=q('.proc');
  let job,selection,tiles=[],timer,procUntil=-1;
  const hide=()=>{tip.hidden=true;clearTimeout(timer)};
  function hint(str,ms=1800){
    hide();if(!book.hidden||!outfit.hidden)return;
    tip.textContent=str;tip.hidden=false;timer=setTimeout(hide,ms);
  }
  function describe(id){
    selection=id;
    book.querySelectorAll('[data-choice]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.choice===id)));
    const s=library[id];
    q('.detail').innerHTML=icon(id)+'<div><strong>'+s.name+'</strong><small>'+
      (s.key?'กด '+s.key:'ทำงานอัตโนมัติ')+' · '+s.role+'</small><p>'+tips[id]+'</p></div>';
  }
  function open(id){
    hide();outfit.hidden=true;book.hidden=false;describe(id);
  }
  function tile(id){
    const key=keys[id]??library[id].key;
    return '<button class="tile '+(key?'action':'auto')+'" data-id="'+id+'" aria-label="'+all[id].name+'">'+
      icon(id)+(key?'<kbd>'+key+'</kbd>':'')+'<span></span></button>';
  }
  function use(id){
    hide();book.hidden=outfit.hidden=true;api.unlock();
    if(id==='sweep')api.sweep();
    else legacy.querySelector('[data-'+id+']').click();
  }
  function select(next){
    job=next;
    host.dataset.path=job;hide();book.hidden=outfit.hidden=true;
    host.querySelectorAll('[data-job]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.job===job)));
    const ids=jobs[job].skills.map(s=>s.id),hands=ids.slice(0,8),traits=ids.slice(8);
    const list=arr=>arr.map(k=>'<button data-choice="'+k+'">'+icon(k)+library[k].name+'</button>').join('');
    q('.actions').innerHTML=hands.slice(0,3).map(tile).join('')+'<b class="route">'+(job==='master'?'จ้าวคมดาบ':'พาลาดินหลวง')+'<small>คลาส 3</small></b>';
    q('.inherit').innerHTML=hands.slice(3).map(tile).join('');
    q('.autos').innerHTML=traits.map(tile).join('');
    q('.basics').innerHTML=core.map(tile).join('');
    procUntil=-1;proc.textContent=jobs[job].english;
    book.innerHTML='<div class="heading"><b>'+jobs[job].name+' · คลาส 3</b><button data-close aria-label="ปิด">×</button></div>'+
      '<div class="pages"><div><em>กดใช้</em>'+list(hands)+'</div><div><em>ติดตัว</em>'+list(traits)+
      '<button data-reset>เริ่มสนามใหม่</button></div></div><div class="detail"></div>';
    bind('[data-close]',()=>book.hidden=true);bind('[data-reset]',()=>location.reload());
    book.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>describe(b.dataset.choice));
    describe(hands[0]);tiles=[...host.querySelectorAll('[data-id]')];
    for(const b of tiles){
      const id=b.dataset.id;
      b.onmouseenter=()=>hint(all[id].name+' · '+(tips[id]||all[id].effect),5000);
      b.onmouseleave=hide;
      b.onclick=()=>b.classList.contains('auto')?open(id):use(id);
    }
  }
  function switchJob(j){
    if(job===j)return;
    if(!api.change(j)){hint('รอท่าปัจจุบันจบแล้วสลับสายอีกครั้ง');return}
    select(j);
    const url=new URL(location.href);url.searchParams.set('job',j);history.replaceState(null,'',url);
    hint(jobs[j].name+' · '+jobs[j].line);
  }
  for(const b of host.querySelectorAll('[data-job]'))b.onclick=()=>switchJob(b.dataset.job);
  for(const source of legacy.querySelectorAll('[data-bit],[data-bits],[data-mode]')){
    const b=document.createElement('button');b.textContent=source.textContent;
    b.onclick=()=>{source.click();sync()};
    b.sync=()=>b.setAttribute('aria-pressed',source.getAttribute('aria-pressed')||'false');outfit.append(b);
  }
  function sync(){for(const b of outfit.children)b.sync()}
  bind('[data-collapse]',()=>{book.hidden=outfit.hidden=true;hide();host.classList.toggle('mini')});
  bind('[data-kit-open]',()=>{hide();sync();book.hidden=true;outfit.hidden=!outfit.hidden});
  bind('[data-book]',()=>book.hidden?open(selection):book.hidden=true);
  bind('[data-party]',()=>location.search='?job='+job+(duo?'':'&party=1'));
  bind('[data-danger]',()=>api.danger());
  bind('[data-drill]',()=>api.drill());
  bind('[data-map]',()=>location.search='?job='+job+(practice?'&hunt=1':''));
  document.addEventListener('keydown',e=>{
    if(e.code==='Escape'){book.hidden=outfit.hidden=true;hide()}
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,[contenteditable=true]'))return;
    if(e.code==='KeyJ'&&job==='royal')api.danger();
    if(e.code==='KeyH')api.drill();
    const n=/^(?:Digit|Numpad)([1-8])$/.exec(e.code);
    if(n){e.preventDefault();use(jobs[job].skills[Number(n[1])-1].id)}
  });
  host.addEventListener('pointerdown',()=>api.unlock());
  for(const e of ['pointerdown','pointerup','mousedown','mouseup','contextmenu','wheel','click']){
    host.addEventListener(e,ev=>{ev.stopPropagation();if(e==='click')ev.target.closest('button')?.blur()});
  }
  document.body.append(host);select(initial);
  function pulse(key,s){
    if(key==='drill')hint(job==='royal'?'รอวงเตือนแล้วกด 4 ตั้งกำแพงโล่':'ลองกด 3 เพื่อรับแรงครั้งแรก');
    const name=({absorb:'เกราะซับแรง',block:'ป้องกัน',release:'ปล่อยพลัง'})[key]||library[key]?.name;
    if(name){proc.textContent=name;procUntil=s.time+1.08}
  }
  function update(s,tr){
    const now=s.now(),timers={tempo:(s.tempo-now)/span.tempo,laststand:(s.rest-now)/span.rest,oath:s.wardKey!=='oath'?0:((s.wards.get(s.me)||0)-now)/span.safeguard,honed:s.tempo>now?0:(s.honed-now)/span.honed,rampart:((s.guard?.end||0)-now)/span.rampart,
      safeguard:s.wardKey!=='safeguard'?0:((s.wards.get(s.me)||0)-now)/span.safeguard,pursuit:(s.run-now)/span.pursuit};
    if(s.time>procUntil){
      const msg=job==='master'?(s.stored?'พายุพร้อม':s.steady?'พร้อมรับแรง':'ลอง 3 → 1 → 2'):
        s.mirror?'คืนแสงพร้อม':s.stand>now?'หลักที่มั่น':s.guard?'กำลังบล็อก':s.wards.size?'เกราะ × '+s.wards.size:'ลอง 2 → 1';
      if(proc.textContent!==msg)proc.textContent=msg;
    }
    for(const b of tiles){
      const id=b.dataset.id;
      const level=timers[id]||0;
      const lit=level>0||id===tr.action||id==='sweep'&&tr.action==='skill'||id==='poise'&&s.steady||
        id==='chain'&&s.stored||id==='return'&&s.mirror||s.time-s.flashes[id]<.49;
      b.classList.toggle('lit',id==='laststand'?s.stand>now:lit);
      b.classList.toggle('primed',id==='maelstrom'&&s.stored||id==='sunseal'&&s.mirror);
      if(level>0||b.hasAttribute('data-bar')){
        b.toggleAttribute('data-bar',level>0);
        b.lastElementChild.style.width=Math.min(100,Math.max(0,100*level))+'%';
      }
    }
  }
  return {update,pulse};
}
