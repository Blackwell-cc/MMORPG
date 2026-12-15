import {skills} from '../skills/rules.mjs';
import {activeKeys} from '../warrior-play-v103/moves.mjs';
import {book,draft,discard,learned,byKey,SKILL_BY_ID} from './training.mjs';
import {buffBar,blocked,remaining,available} from './buffs.mjs';
import {connect,show,toggle,opened,icon} from './skillbook.mjs';
import '../warrior-play-v103/panel.css';
import './study.css';

const tips={
  sweep:'ใช้กวาดมอนด้านหน้าเป็นกลุ่ม กด Q เพื่อใช้ท่าในช่อง 1',
  thrust:'กดทิศทางพร้อม R เพื่อพุ่งผ่านมอนที่เรียงกัน',
  bash:'กด H แล้วกด T ตอนวงเตือนขึ้น ขัดท่า ผลักมอนให้กระเด็นและติดสตัน',
  cleave:'กระโดดฟันลงพื้น โดนมอนทุกตัวในวงที่ไม่มีสิ่งกีดขวาง',
  guard:'ตั้งโล่รับด้านหน้า เดินเปลี่ยนทิศได้ กด B ซ้ำเพื่อปล่อย ลอง H แล้วกด B',
  rally:'คำรามเรียกมอนที่มีเครื่องหมายให้เข้าหา แล้วตามด้วย G',
  storm:'กด Z แล้วเดินด้วย WASD ระหว่างหมุนฟัน',
  quake:'กระแทกโล่ลงพื้น ทิ้งตราเกราะแตกบนมอนในวง',
  valor:'ชูดาบเรียกธงชัย เพิ่มพลังโจมตีให้ตัวเองและเพื่อนใกล้ตัวในโหมดล่ามอน',
  steadfast:'เมื่อโดนโจมตีจะตั้งหลักเร็วขึ้น กด H เพื่อเรียกมอนมาทุบ',
  riposte:'ขัดท่าทุบด้วย T แล้วตีปกติครั้งถัดไปขณะปลายดาบมีแสง',
  breather:'หลังเสียเลือดให้ถอยออกจากการต่อสู้ พักจนแสงสีเขียวฟื้น HP',
  pace:'กลับสู่ความเร็วเดิมหลังลดโล่ กด B แล้วเดิน กด B ซ้ำขณะเดิน',
  hunt:'กำจัดมอนเพื่อคืน MP หนึ่งครั้งต่อท่า ลองใช้ Q ก่อนปิดด้วย G',
  edge:'ฟันปกติต่อเนื่องให้ฟ้าผ่าข้ามไปยังมอนข้างเคียงหนึ่งตัว',
  heart:'เพิ่ม HP สูงสุดอัตโนมัติเมื่อเรียนแล้ว สังเกตหลอด HP มุมซ้าย'
};

export function panel(legacy,actions){
  legacy.hidden=true;book.restore(new URLSearchParams(location.search).get('build'));discard();
  draft.restore(new URLSearchParams(location.search).get('draft'));
  const buffs=buffBar(icon);
  const host=document.createElement('aside');
  host.id='warrior-school';host.className='v107-field';
  const practice=legacy.querySelector('[data-arena]').textContent==='ล่ามอน';
  host.innerHTML='<div class="tools frame"><div class="tools-head"><button data-book>K ผังสกิล</button>'+
    '<button data-drill>H ฝึกรับ</button><button data-drink>J ยา</button><button data-kit-open>ชุด</button>'+
    '<button data-map>'+(practice?'ล่ามอน':'สนามซ้อม')+'</button></div>'+
    '<div class="v107-strip"></div></div><div class="outfit frame" hidden></div><div class="tip" role="status" hidden></div>';
  const q=s=>host.querySelector(s),tip=q('.tip'),outfit=q('.outfit');
  let timer,scene,started=false;
  function hide(){clearTimeout(timer);tip.hidden=true;outfit.hidden=true}
  function hint(str,ms=1900){
    clearTimeout(timer);tip.textContent=str;tip.hidden=false;
    timer=setTimeout(()=>tip.hidden=true,ms);
  }
  const byCode=Object.fromEntries(Object.entries(activeKeys).map(([key,letter])=>['Key'+letter,key]));
  function gate(key){
    if(opened())return false;
    if(!learned(key)){
      hint('ยังไม่ได้เรียน'+skills[key].name+' · กด K เปิดผังสกิล');return false;
    }
    if(blocked(key)&&!(key==='guard'&&buffs.guarding())){
      hint(skills[key].name+' · รออีก '+remaining(key).toFixed(1)+' วินาที');return false;
    }
    return true;
  }
  function castId(id){
    const key=SKILL_BY_ID.get(id)?.codexId;
    if(!activeKeys[key]||!gate(key))return;
    hide();actions.unlock();
    if(key==='sweep')actions.sweep();
    else legacy.querySelector('[data-'+key+']')?.click();
  }
  // Digit keys still use the game's actual drag-and-drop bar. All nine actions also
  // remain reachable here, including the ninth when every slot is occupied.
  const tiles=[];
  for(const [key,letter] of Object.entries(activeKeys)){
    const d=byKey[key],b=document.createElement('button');
    b.dataset.id=key;b.setAttribute('aria-label',d.name);
    icon(d.id,b,32);
    const tag=document.createElement('b');tag.textContent=key==='sweep'?'':letter;b.append(tag);
    b.onclick=()=>learned(key)?castId(d.id):show(d.id);
    b.onmouseenter=()=>hint(d.name+' · Lv. '+book.rank(key)+(learned(key)?'':' · คลิกเพื่อเรียน'),4000);
    b.onmouseleave=()=>tip.hidden=true;
    q('.v107-strip').append(b);tiles.push(b);
  }
  let previous=new Set();
  function changed(){
    for(const b of tiles)b.classList.toggle('unlearned',!learned(b.dataset.id));
    if(!scene)return;
    const slots=scene.potions.slots;
    for(const k of Object.keys(activeKeys)){
      const d=byKey[k],n=slots.keyOfSkill(d.id);
      if(n&&!learned(k))slots.clear(n);
    }
    // Auto-fill empty slots on learning. Never displace a potion or a custom binding.
    for(const key of Object.keys(activeKeys)){
      const d=byKey[key];
      if(previous.has(key)||!learned(key)||slots.keyOfSkill(d.id))continue;
      const slot=['1','2','3','4','5','6','7','8'].find(i=>!slots.entry(i));
      if(slot)slots.placeSkill(slot,d.id,book.ranks);
    }
    previous=new Set(Object.keys(activeKeys).filter(learned));
    scene.hotbar.update();
  }
  connect({castId,changed,hide,tip:k=>tips[k],guide:k=>hint(tips[k],4200)});
  q('[data-book]').onclick=toggle;
  q('[data-drink]').onclick=()=>hint(buffs.drink());
  q('[data-drill]').onclick=()=>actions.drill();
  q('[data-map]').onclick=()=>{
    location.search=(practice?'?hunt=1':'?practice=1')+'&field=1&build='+book.pack()+'&draft='+draft.pack();
  };
  q('[data-kit-open]').onclick=()=>{outfit.hidden=!outfit.hidden;sync()};
  for(const source of legacy.querySelectorAll('[data-bit],[data-bits],[data-mode]')){
    const b=document.createElement('button');b.textContent=source.textContent;
    b.onclick=()=>{source.click();sync()};
    b.sync=()=>b.setAttribute('aria-pressed',source.getAttribute('aria-pressed')||'false');outfit.append(b);
  }
  function sync(){for(const b of outfit.children)b.sync()}
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest?.('input,textarea,[contenteditable=true]'))return;
    if(e.code==='KeyK'||opened()&&e.code==='Escape'){
      e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)toggle();return;
    }
    if(opened()&&!['Tab','Enter','Space','F7'].includes(e.code)){
      e.stopImmediatePropagation();return;
    }
    if(e.code==='Escape')hide();
    if(e.code==='KeyJ'&&!e.repeat){e.stopImmediatePropagation();q('[data-drink]').click();return}
    if(e.code==='KeyH'&&!e.repeat)actions.drill();
    const key=byCode[e.code];
    if(key&&key!=='sweep'&&!gate(key))e.stopImmediatePropagation();
  },true);
  host.addEventListener('pointerdown',()=>actions.unlock());
  for(const e of ['pointerdown','pointerup','mousedown','mouseup','contextmenu','wheel','click']){
    host.addEventListener(e,ev=>{ev.stopPropagation();if(e==='click')ev.target.closest('button')?.blur()});
  }
  document.body.append(host);
  function pulse(key){
    if(opened())return;
    if(key==='drill')hint('รอวงเตือน แล้วกด B รับแรง หรือ T ขัดท่า');
    if(skills[key]?.kind==='passive')hint(skills[key].name+'  ·  Lv. '+book.rank(key),1130);
  }
  function update(s,tr,g){
    scene=g;buffs.update(s);
    if(!started&&tr.ready){
      started=true;changed();
      if(new URLSearchParams(location.search).get('field')!=='1')show();
    }
    for(const b of tiles){
      const k=b.dataset.id;
      const wait=blocked(k)?String(Math.ceil(remaining(k))):k==='thrust'&&book.rank(k)===10?available(k)+'×':undefined;
      if(b.dataset.wait!==wait){
        if(wait)b.dataset.wait=wait;else delete b.dataset.wait;
      }
      const lit=k===tr.action||k==='sweep'&&tr.action==='skill'||k==='guard'&&!!s.guard||k==='valor'&&s.party.has(s.me);
      b.classList.toggle('lit',!!lit);
    }
  }
  return {pulse,update,castId};
}
