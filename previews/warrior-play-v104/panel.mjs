import {library,jobs,span} from './moves.mjs';
import {skills} from '../skills/rules.mjs';
import {atlasOrder} from '../skills/progression.mjs';
import '../warrior-play-v103/panel.css';
import './panel.css';

const order='gale pierce finish cross honed rhythm pursuit flow dawn command rampart verdict safeguard anchor guardlight protect'.split(' ');
const keys={sweep:'Q',thrust:'R',bash:'T',cleave:'G'};
const core=Object.keys(keys);
const all={...skills,...library};
const tips={
  gale:'ฟันไขว้สองครั้งในพัดด้านหน้า ตามด้วย 2 หรือคลิกซ้าย',
  pierce:'หันหาฝูงที่เรียงกัน คมแสงจะทะลุไปตลอดแนว',
  finish:'ใช้กับตัวที่ใกล้ที่สุดเมื่อเลือดเหลือน้อยแล้วดูแสงที่เท้า',
  cross:'กดพร้อม WASD เพื่อก้าวสั้นแล้วฟันผ่านหน้าตัวละคร',
  honed:'หลังประกายวิ่งถึงปลายดาบ ให้คลิกซ้ายค้างเพื่อเร่งคอมโบ',
  rhythm:'ตีปกติโดนสามครั้งเพื่อชาร์จคมดาบ แล้วกด 1–4',
  pursuit:'ปิดเป้าหมายหลักด้วย 3 แล้ววิ่งเข้าหาฝูงต่อไป',
  flow:'เมื่อฟันโดน ลองกด 1 แล้วกด 2 ก่อนท่าแรกจบ',
  dawn:'ฟันกวาดด้วยปีกแสง กดหลังรับแรงด้วยกำแพงโล่',
  command:'รวบมอนรอบตัวเข้ามาในวง มอนที่ง้างอยู่จะยืนที่เดิม',
  rampart:'กด H แล้วกด 3 ให้ทันวงเตือน เดินเปลี่ยนทิศได้ กด 3 ซ้ำเพื่อลดโล่',
  verdict:'ดันโล่ใส่เป้าหมายใกล้สุด แสงกระจายถึงตัวข้างเคียง',
  safeguard:'กด 5 ก่อนรับแรง ลองโหมดล่ามอนเพื่อคุ้มกันเพื่อนใกล้ตัว',
  anchor:'เมื่อโดนโจมตีให้สังเกตตราที่ไหล่และจังหวะตั้งหลัก',
  guardlight:'บล็อกด้วย 3 สำเร็จแล้วกด 1 ดูแสงสะท้อนตามคมดาบ',
  protect:'เมื่อใช้ 5 สังเกตเกราะที่ตัวเราและเพื่อนในวง'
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
  host.innerHTML='<div class="frame tools"><div class="tools-head"><button data-collapse aria-label="ย่อหรือขยายแผง">V104</button>'+
    '<button data-book>สมุดสกิล</button><button data-drill>H ฝึกรับ</button><button data-kit-open>ชุด</button>'+
    '<button data-map>'+(practice?'ล่ามอน':'สนามซ้อม')+'</button></div>'+
    '<div class="schools"><button data-job="blade">'+icon('gale')+' Blade Knight</button>'+
    '<button data-job="paladin">'+icon('dawn')+' Paladin</button></div><div class="actions"></div></div>'+
    '<div class="traits frame"><div class="trait-label"><b>สกิลติดตัว</b><span class="proc"></span></div><div class="autos"></div>'+
    '<div class="basics"></div></div><div class="outfit frame" hidden></div>'+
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
    const ids=jobs[job].skills.map(s=>s.id),hands=ids.slice(0,5),traits=ids.slice(5);
    const list=arr=>arr.map(k=>'<button data-choice="'+k+'">'+icon(k)+library[k].name+'</button>').join('');
    q('.actions').innerHTML=hands.map(tile).join('');
    q('.autos').innerHTML=traits.map(tile).join('');
    q('.basics').innerHTML=core.map(tile).join('');
    procUntil=-1;proc.textContent=jobs[job].english;
    book.innerHTML='<div class="heading"><b>'+jobs[job].name+' · คลาส 2</b><button data-close aria-label="ปิด">×</button></div>'+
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
  bind('[data-drill]',()=>api.drill());
  bind('[data-map]',()=>location.search='?job='+job+(practice?'&hunt=1':''));
  document.addEventListener('keydown',e=>{
    if(e.code==='Escape'){book.hidden=outfit.hidden=true;hide()}
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,[contenteditable=true]'))return;
    if(e.code==='KeyH')api.drill();
    const n=/^(?:Digit|Numpad)([1-5])$/.exec(e.code);
    if(n){e.preventDefault();use(jobs[job].skills[Number(n[1])-1].id)}
  });
  host.addEventListener('pointerdown',()=>api.unlock());
  for(const e of ['pointerdown','pointerup','mousedown','mouseup','contextmenu','wheel','click']){
    host.addEventListener(e,ev=>{ev.stopPropagation();if(e==='click')ev.target.closest('button')?.blur()});
  }
  document.body.append(host);select(initial);
  function pulse(key,s){
    if(key==='drill')hint(job==='paladin'?'รอวงเตือนแล้วกด 3 ตั้งกำแพงโล่':'รอวงเตือนแล้วกด T ขัดท่า');
    const name=({absorb:'เกราะซับแรง',block:'ป้องกัน',release:'ปล่อยพลัง'})[key]||library[key]?.name;
    if(name){proc.textContent=name;procUntil=s.time+1.08}
  }
  function update(s,tr){
    const now=s.now(),timers={honed:(s.honed-now)/span.honed,rampart:((s.guard?.end||0)-now)/span.rampart,
      safeguard:((s.wards.get(s.me)||0)-now)/span.safeguard,pursuit:(s.run-now)/span.pursuit};
    if(s.time>procUntil){
      const msg=job==='blade'?(s.charge===3?'คมดาบพร้อม':'จังหวะดาบ '+s.charge+' / 3'):
        s.reflect?'แรงสะท้อนพร้อม':s.guard?'กำลังคุ้มกัน':s.wards.size?'เกราะแสง × '+s.wards.size:'หลักแนวหน้า';
      if(proc.textContent!==msg)proc.textContent=msg;
    }
    for(const b of tiles){
      const id=b.dataset.id;
      const level=timers[id]||0;
      const lit=level>0||id===tr.action||id==='sweep'&&tr.action==='skill'||id==='rhythm'&&s.charge===3||
        id==='guardlight'&&s.reflect||s.time-s.flashes[id]<.49;
      b.classList.toggle('lit',lit);
      if(level>0||b.hasAttribute('data-bar')){
        b.toggleAttribute('data-bar',level>0);
        b.lastElementChild.style.width=Math.max(0,100*level)+'%';
      }
    }
  }
  return {update,pulse};
}
