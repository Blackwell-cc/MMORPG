import {book,byKey,charges,SKILL_BY_ID,value,guardSecs,valorSecs} from './training.mjs';
import {cooldown} from './cards.mjs';

// Clocks follow this trial's simulation, including pauses. Recharge each use independently.
let state;
const queues=new Map();
const time=()=>state?.seconds()??0;
const pending=k=>(queues.get(k)||[]).filter(t=>t>time());
export const available=k=>Math.max(0,charges(k)-pending(k).length);
export const blocked=k=>!available(k);
export function remaining(k){
  const q=pending(k);
  return Math.max(0,(q[q.length-charges(k)]??0)-time());
}
export const tonicBonus=value('heart',1);
const tonicDuration=120,tonicCd=30;
let until=0;
export const tonicActive=now=>now<until;
export function spend(key,now){
  queues.set(key,[...pending(key),now+(key==='tonic'?tonicCd:cooldown(key))]);
}
export function practiceFace(id,face){
  const key=SKILL_BY_ID.get(id)?.codexId;
  return face(remaining(key)*1000,cooldown(key)*1000);
}
const short=n=>n>=60?Math.ceil(n/60)+'M':Math.ceil(n)+'S';
const specs={
  valor:()=>['เพิ่มพลังโจมตี '+value('valor')+'%',valorSecs(),state.party.get(state.me)],
  guard:()=>['ลดความเสียหายจากด้านหน้า '+value('guard')+'%',guardSecs(),state.guard?.until],
  riposte:()=>['โจมตีปกติครั้งถัดไปแรงขึ้น '+value('riposte')+'%',4,state.ready],
  tonic:()=>['เพิ่ม HP สูงสุด '+tonicBonus+'%',tonicDuration,until]
};
export function buffBar(icon){
  const bar=document.createElement('div');
  bar.className='v107-buffs';bar.setAttribute('aria-label','บัฟที่กำลังทำงาน');
  const nodes=new Map();
  for(const k of Object.keys(specs)){
    const b=document.createElement('button'),d=byKey[k],name=d?.name??'ยาบำรุง';
    b.dataset.buff=k;b.hidden=true;b.setAttribute('aria-label',name);
    if(d)icon(d.id,b,42);
    else b.innerHTML='<img src="/art/v93-extra/hp-s.png" alt="">';
    b.insertAdjacentHTML('beforeend',`<b></b><span class="v107-hover" role="tooltip">
      <strong>${name}<i>${k==='tonic'?'ไอเทมทดลอง':k==='riposte'?'ติดตัว':'บัฟ'}</i></strong>
      <span></span><small>เวลาเหลือ<em></em></small><small>คูลดาวน์<em></em></small></span>`);
    nodes.set(k,{b,short:b.querySelector('b'),effect:b.querySelector('span span'),stats:b.querySelectorAll('em')});
    bar.append(b);
  }
  for(const e of ['pointerdown','pointerup','mousedown','mouseup','contextmenu','click']){
    bar.addEventListener(e,ev=>{ev.stopPropagation();if(e==='contextmenu')ev.preventDefault()});
  }
  document.body.append(bar);
  let slot;
  function align(){
    slot=document.querySelector('.ahud-hit[data-key="4"]');
    const r=slot?.getBoundingClientRect();if(!r?.width)return;
    bar.style.left=r.left+'px';bar.style.bottom=innerHeight-r.top+15+'px';
    bar.style.setProperty('--chip',Math.max(32,Math.min(52,r.width*.71))+'px');
  }
  const observer=new ResizeObserver(align);
  observer.observe(document.body);
  window.addEventListener('resize',align);
  const put=(el,v)=>{if(el.textContent!==v)el.textContent=v};
  function update(s){
    state=s;
    if(!slot?.isConnected)align();
    const t=time();
    if(s.me.hp<=0)until=0;
    for(const [k,n] of nodes){
      const [effect,duration,end]=specs[k](),left=end-t;
      const off=!(left>0);
      if(n.b.hidden!==off){
        n.b.hidden=off;
        if(!off){align();n.duration=duration}
      }
      if(off)continue;
      put(n.short,short(left));
      put(n.effect,effect);
      put(n.stats[0],Math.ceil(left)+' / '+n.duration+' วินาที');
      const cd=remaining(k);
      put(n.stats[1],cd>0?cd.toFixed(1)+' วินาที':k==='riposte'?'ไม่มี':'พร้อมใช้');
    }
  }
  function drink(){
    if(!state||state.me.hp<=0)return 'รอฟื้นก่อนใช้ยา';
    if(blocked('tonic'))return 'ยาบำรุง · รออีก '+Math.ceil(remaining('tonic'))+' วินาที';
    until=time()+tonicDuration;spend('tonic',time());
    return 'ยาบำรุงทดลอง · HP สูงสุด +'+tonicBonus+'% นาน 2 นาที';
  }
  return {drink,update,guarding:()=>!!state?.guard};
}
