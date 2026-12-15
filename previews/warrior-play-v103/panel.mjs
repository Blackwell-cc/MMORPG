import {skills} from '../skills/rules.mjs';
import {atlasOrder} from '../skills/progression.mjs';
import {SKILLS} from '@upclass/shared/data/growth.ts';
import {activeKeys} from './moves.mjs';
import './panel.css';

const shared=new Set(SKILLS.map(s=>s.codexId));
export const hands=Object.keys(activeKeys),passives=Object.keys(skills).filter(k=>skills[k].kind==='passive');
const tips={
  sweep:'ฟันกวาดด้านหน้าเป็นวงพัด กด Q ใกล้กลุ่มมอน',
  thrust:'กดทิศทางพร้อม R เพื่อพุ่งผ่านมอนที่เรียงกัน',
  bash:'กด H แล้วกด T ตอนวงเตือนขึ้น ขัดท่า ผลักมอนให้กระเด็นและติดสตัน',
  cleave:'กระโดดฟันลงพื้น โดนมอนทุกตัวในวงที่ไม่มีสิ่งกีดขวาง',
  guard:'ตั้งโล่รับด้านหน้า เดินเปลี่ยนทิศได้ กด B ซ้ำเพื่อปล่อย ลอง H แล้วกด B',
  rally:'คำรามเรียกมอนที่มีเครื่องหมายให้เข้าหา แล้วตามด้วย G',
  storm:'กด Z แล้วเดินด้วย WASD ระหว่างหมุนฟันสามรอบ',
  quake:'กระแทกโล่ลงพื้น ทิ้งตราเกราะแตกบนมอนในวง',
  valor:'ชูดาบเรียกธงชัย เพิ่มพลังโจมตีให้ตัวเองและเพื่อนใกล้ตัวในโหมดล่ามอน',
  steadfast:'เมื่อโดนโจมตีจะตั้งหลักเร็วขึ้น กด H เพื่อเรียกมอนมาทุบ',
  riposte:'ขัดท่าทุบด้วย T แล้วตีปกติครั้งถัดไปขณะปลายดาบมีแสง',
  breather:'หลังเสียเลือดให้ถอยออกจากการต่อสู้ พักจนแสงสีเขียวฟื้น HP',
  pace:'กลับสู่ความเร็วเดิมหลังลดโล่ กด B แล้วเดิน กด B ซ้ำขณะเดิน',
  hunt:'กำจัดมอนเพื่อคืน MP หนึ่งครั้งต่อท่า ลองใช้ Q ก่อนปิดด้วย G',
  edge:'ตีปกติโดนสามครั้ง ฟ้าผ่าข้ามไปยังมอนข้างเคียงหนึ่งตัว',
  heart:'เพิ่ม HP สูงสุดอัตโนมัติตั้งแต่เข้าสนาม สังเกตหลอด HP มุมซ้าย'
};
const icon=id=>{
  const i=atlasOrder.indexOf(id);
  return '<i class="seal" style="background-position:'+((i%4)*100/3)+'% '+(Math.floor(i/4)*100/3)+'%"></i>';
};
const title=id=>skills[id].name;
function tile(id){
  const key=activeKeys[id];
  return '<button type="button" class="tile '+(key?'action':'auto')+(shared.has(id)?'':' study')+
    '" data-id="'+id+'" aria-label="'+title(id)+'" title="'+title(id)+' · '+tips[id]+'">'+icon(id)+
    (key?'<kbd>'+key+'</kbd>':'')+'</button>';
}
export function panel(legacy,actions){
  legacy.hidden=true;
  const host=document.createElement('aside');
  host.id='warrior-school';
  const practice=legacy.querySelector('[data-arena]').textContent==='ล่ามอน';
  host.innerHTML='<div class="tools frame"><div class="tools-head"><button data-collapse aria-label="ย่อหรือขยายแผง">V103</button>'+
    '<button data-book>สมุดสกิล</button><button data-drill><b>H</b> ฝึกรับ</button><button data-kit-open>ชุด</button>'+
    '<button data-map>'+(practice?'ล่ามอน':'สนามซ้อม')+'</button></div><div class="actions">'+hands.map(tile).join('')+'</div></div>'+
    '<div class="traits frame"><div class="trait-label"><b>สกิลติดตัว</b><span class="proc">หัวใจเหล็ก</span></div>'+
    '<div class="autos">'+passives.map(tile).join('')+'</div></div>'+
    '<div class="outfit frame" hidden></div><div class="book frame" hidden></div>'+
    '<div class="tip" role="status" hidden></div>';
  const q=sel=>host.querySelector(sel),bind=(sel,fn)=>q(sel).addEventListener('click',fn);
  const book=q('.book'),outfit=q('.outfit'),tip=q('.tip'),proc=q('.proc');
  let selection='guard',hintTimer,procUntil=0;
  function describe(id){
    selection=id;
    book.querySelectorAll('[data-choice]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.choice===id)));
    q('.detail').innerHTML=icon(id)+'<div><strong>'+title(id)+'</strong><small>'+
      (activeKeys[id]?'กด '+activeKeys[id]:'ทำงานอัตโนมัติ')+' · '+(shared.has(id)?'ตารางหลัก':'ข้อเสนอ V53')+'</small><p>'+tips[id]+'</p></div>';
  }
  function list(ids){return ids.map(id=>'<button data-choice="'+id+'">'+icon(id)+title(id)+'</button>').join('')}
  book.innerHTML='<div class="heading"><b>ทักษะนักรบ</b><button aria-label="ปิด" data-close>×</button></div>'+
    '<div class="pages"><div><em>กดใช้</em>'+list(hands)+'</div><div><em>ติดตัว</em>'+list(passives)+
    '<button data-reset>เริ่มสนามใหม่</button></div></div><div class="detail"></div>';
  const hideTip=()=>{tip.hidden=true;clearTimeout(hintTimer)};
  function hint(str,ms=1850){
    hideTip();if(!book.hidden||!outfit.hidden)return;
    tip.textContent=str;tip.hidden=false;hintTimer=setTimeout(hideTip,ms);
  }
  function openBook(id){
    hideTip();outfit.hidden=true;book.hidden=false;describe(id);
  }
  for(const node of book.querySelectorAll('[data-choice]'))node.onclick=()=>describe(node.dataset.choice);
  for(const source of legacy.querySelectorAll('[data-bit],[data-bits],[data-mode]')){
    const b=document.createElement('button');b.textContent=source.textContent;
    b.addEventListener('click',()=>{source.click();sync()});
    b.sync=()=>b.setAttribute('aria-pressed',source.getAttribute('aria-pressed')||'false');outfit.append(b);
  }
  function sync(){for(const b of outfit.children)b.sync()}
  const tiles=[...host.querySelectorAll('[data-id]')];
  for(const tile of tiles){
    const id=tile.dataset.id;
    tile.onmouseenter=()=>{hint(title(id)+' · '+tips[id],5000)};
    tile.onmouseleave=()=>{hideTip()};
    tile.onclick=()=>{
      if(!activeKeys[id]){openBook(id);return}
      hideTip();book.hidden=outfit.hidden=true;
      if(id==='sweep')actions.sweep();
      else legacy.querySelector('[data-'+id+']').click();
    };
  }
  bind('[data-close]',()=>book.hidden=true);
  bind('[data-reset]',()=>location.reload());
  bind('[data-collapse]',()=>{
    book.hidden=outfit.hidden=true;hideTip();host.classList.toggle('mini');
  });
  bind('[data-kit-open]',()=>{hideTip();sync();book.hidden=true;outfit.hidden=!outfit.hidden});
  bind('[data-book]',()=>book.hidden?openBook(selection):book.hidden=true);
  bind('[data-drill]',()=>actions.drill());
  bind('[data-map]',()=>legacy.querySelector('[data-arena]').click());
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){book.hidden=outfit.hidden=true;hideTip()}
    if(e.code==='KeyH'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest?.('input,textarea,[contenteditable=true]'))actions.drill();
  });
  host.addEventListener('pointerdown',()=>actions.unlock());
  for(const e of ['pointerdown','pointerup','mousedown','mouseup','contextmenu','wheel','click']){
    host.addEventListener(e,ev=>{ev.stopPropagation();if(e==='click')ev.target.closest('button')?.blur()});
  }
  document.body.append(host);
  const caption={block:'ป้องกัน',counter:'สวนกลับ',drill:'เตรียมรับแรง'};
  function pulse(key,s){
    if(key==='drill')hint('รอวงเตือน แล้วกด B รับแรง หรือ T ขัดท่า');
    const label=caption[key]||skills[key]?.name;
    if(label&&!activeKeys[key]){proc.textContent=label;procUntil=s.time+1.16}
  }
  function update(s,tr){
    const now=s.seconds();
    const states={guard:!!s.guard,valor:s.party.has(s.me),heart:true,riposte:s.ready>now};
    if(s.time>procUntil){
      const msg=s.ready>now?'พร้อมสวน':s.guard?'กำลังตั้งโล่':s.party.has(s.me)?'ธงชัย':s.combo?'คมสายฟ้า '+s.combo+' / 3':'หัวใจเหล็ก';
      if(proc.textContent!==msg)proc.textContent=msg;
    }
    const current=tr.action==='skill'?'sweep':tr.action;
    for(const b of tiles){
      const k=b.dataset.id;
      b.classList.toggle('lit',!!states[k]||k===current||s.time-s.flashes[k]<.74);
    }
  }
  return {update,pulse};
}
