// A training adapter for SkillWindow. The existing D2 frame, nodes, edges, drag
// handlers, game menu, layout math, and rank pips remain the real UI.
import {book,draft,changes,discard,commit,SKILL_BY_ID,total} from './training.mjs';
import {skills} from '../skills/rules.mjs';
import {atlasOrder} from '../skills/progression.mjs';
import {activeKeys} from '../warrior-play-v103/moves.mjs';
import './study.css';
import {milestones,amount,cooldown,summary} from './cards.mjs';

const sheet=new Image();
sheet.src=new URL('../skills/design/outputs/warrior-skill-art-v44.png',import.meta.url).href;
let win,handlers,focused;
const index=id=>atlasOrder.indexOf(SKILL_BY_ID.get(id)?.codexId);
const q=(w,s)=>w.frame.querySelector(s);
export const committed=id=>!!book.ranks[id];
export const view=g=>({...g,skillRanks:draft.ranks,skillPoints:Infinity});
export function icon(id,host,size){
  const n=index(id),el=document.createElement('i');
  el.className='skw-node-ico v107-art';el.setAttribute('aria-hidden','true');
  el.style.cssText='width:'+size+'px;height:'+size+'px;background-image:url('+sheet.src+');background-position:'+
    ((n%4)*100/3)+'% '+(Math.floor(n/4)*100/3)+'%';
  host.append(el);
}
export function drawIcon(c,id,x,y,size,loaded){
  if(!sheet.naturalWidth){if(loaded)sheet.addEventListener('load',loaded,{once:true});return}
  const i=index(id),w=sheet.naturalWidth/4,h=sheet.naturalHeight/4;
  if(i<0)return;
  c.save();c.beginPath();c.roundRect(x,y,size,size,8);c.clip();
  c.drawImage(sheet,i%4*w,Math.floor(i/4)*h,w,h,x,y,size,size);c.restore();
}
export function slot(node,face){
  let down;
  node.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});
  node.addEventListener('click',e=>{
    if(e.detail&&(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6))return;
    const item=face();if(!item)return;
    if(win?.isOpen){win.selected=item.skillId;win.render()}
    else handlers?.castId(item.skillId);
  });
}
export function connect(api){handlers=api}
export const opened=()=>!!win?.isOpen;
export function show(id){
  if(!win)return;
  if(id&&SKILL_BY_ID.has(id))win.selected=id;
  if(win.isOpen)win.render();else win.open();
}
export function toggle(){
  if(win?.isOpen&&win.review&&!win.review.hidden)closeReview(win);
  else if(win?.isOpen)win.close();else show();
}
export function visible(w,on){
  document.body.classList.toggle('v107-open',on);
  if(on){
    focused=document.activeElement;
    w.frame.tabIndex=-1;
    w.frame.focus({preventScroll:true});w.frame.style.outline='none';
    handlers?.hide();
  }else{closeReview(w);if(focused?.isConnected)focused.focus({preventScroll:true})}
}
export function detach(w){if(win===w)win=null}
function add(host,html){
  host.insertAdjacentHTML('beforeend',html);
}
const sign=n=>n>0?'+'+n:String(n);
const delta=()=>draft.spent()-book.spent();
const cost=n=>n<0?'คืน '+(-n):'ใช้ '+n;
const svg=path=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
const drop=svg('<path fill="#5fcdfd" d="M12 1Q4 12 4 15a8 8 0 1 0 16 0Q20 12 12 1"/><path fill="none" stroke="white" stroke-width="1.6" d="M7 15Q7 18 10 19"/>');
const clock=svg('<g fill="none" stroke="#c199ff" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 5v7l5 3"/></g>');
const flash=svg('<path fill="#ffc459" d="M14 0 3 14h8l-1 10 11-14h-8z"/>');
function refresh(w){w.render()}
function closeReview(w){
  if(!w.review||w.review.hidden)return;
  w.review.hidden=true;
  for(const n of w.frame.children)if(n!==w.review)n.inert=false;
  q(w,'[data-review]').focus({preventScroll:true});
}
function review(w){
  const list=changes();if(!list.length)return;
  const sheet=q(w,'.v107-list');sheet.replaceChildren();
  for(const d of list){
    const line=document.createElement('div');icon(d.id,line,30);
    add(line,`<b>${d.name}</b><span>Lv. ${d.from} → ${d.to}</span><strong>${sign(d.delta)}</strong>`);
    sheet.append(line);
  }
  q(w,'.v107-bill').textContent=`${list.length} ท่า  ·  ${cost(delta())} แต้มสุทธิ  ·  ยอดใหม่ ${draft.spent()} แต้ม`;
  w.review.hidden=false;sheet.scrollTop=0;
  for(const n of w.frame.children)if(n!==w.review)n.inert=true;
  q(w,'[data-back]').focus({preventScroll:true});
}
export function attach(w){
  win=w;w.selected='warrior.thrust';
  const head=q(w,'.skw-head'),dt=q(w,'.skw-detail');
  q(w,'.skw-sub').textContent='Warrior · คลาส 1';
  add(head,`<div class="v107-tools"><b data-used aria-live="polite"></b>
    <button data-preset="learn">ร่างเรียนครบ</button><button data-preset="max">ร่างเต็มทุกท่า</button>
    <button data-preset="reset">ร่างคืนแต้ม</button></div>`);
  const legend=q(w,'.skw-legend');
  legend.querySelector('.soon').innerHTML='<i></i>ท่าเสริม';
  legend.querySelector('.skw-legend-note').innerHTML='<b>±</b> ระดับที่ยังไม่ยืนยัน';
  dt.classList.add('v107-detail');
  for(const el of [...dt.children]){
    if(![w.dt.ico,w.dt.name,w.dt.kind,w.dt.lv,w.dt.line,w.dt.pips].includes(el))el.remove();
  }
  add(dt,`<div class="explain"></div>
    <div class="resource"><div>${drop}<span>มานา<b data-mp></b></span></div>
      <div>${clock}<span>คูลดาวน์<b data-cd></b></span></div>
      <div>${flash}<span><span data-aux-label></span><b data-aux></b></span></div></div>
    <div class="req section-title">เงื่อนไขก่อนเรียน</div><div class="v107-chain"></div>
    <div class="bonus section-title"></div><div class="v107-bonus"></div>
    <div class="v107-plan"><div><small data-label></small><b data-preview></b></div>
      <button data-less aria-label="ลดหนึ่งระดับ">−</button><strong data-level></strong>
      <button class="gold" data-more aria-label="เพิ่มหนึ่งระดับ">+</button><button data-full>เต็ม</button></div>
    <div class="v107-note" aria-live="polite"></div>
    <div class="v107-row"><button data-try></button><button data-undraft>ทิ้งร่าง</button><button class="gold" data-review>ยืนยันแผน</button></div>`);
  add(w.frame,`<div class="v107-review" role="dialog" aria-modal="true" aria-label="ตรวจแผนสกิล" hidden>
    <section><h3>ตรวจแผนสกิล</h3><div class="v107-bill"></div><div class="v107-list" tabindex="0"></div>
    <footer><button data-back>กลับไปแก้</button><button class="gold" data-confirm>ยืนยันการเปลี่ยนแปลง</button></footer></section></div>`);
  w.review=q(w,'.v107-review');
  w.frame.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{draft.preset(b.dataset.preset);refresh(w)});
  for(const n of w.nodes){
    const def=SKILL_BY_ID.get(n.id);
    add(n.btn,'<span class="v107-badge"></span>');
    n.btn.toggleAttribute('data-extra',!!def.extra);n.btn.dataset.kind=def.kind;
  }
  q(w,'[data-less]').onclick=()=>{draft.lower(w.selected);refresh(w)};
  q(w,'[data-more]').onclick=()=>increase(w);
  q(w,'[data-full]').onclick=()=>increase(w,true);
  q(w,'[data-undraft]').onclick=()=>{discard();refresh(w)};
  q(w,'[data-review]').onclick=()=>review(w);
  q(w,'[data-back]').onclick=()=>closeReview(w);
  q(w,'[data-confirm]').onclick=()=>{
    if(!commit())return;
    closeReview(w);refresh(w);handlers?.changed();
  };
  q(w,'[data-try]').onclick=()=>{
    const d=SKILL_BY_ID.get(w.selected);
    if(!book.ranks[d.id])return;
    w.close();
    if(d.kind==='passive')handlers?.guide(d.codexId);
    else handlers?.castId(d.id);
  };
  w.frame.addEventListener('keydown',e=>{
    if(e.key!=='Tab')return;
    const nodes=[...(w.review.hidden?w.frame:w.review).querySelectorAll('button:not(:disabled),[tabindex="0"]')].filter(b=>b.getClientRects().length);
    const n=nodes.indexOf(document.activeElement),d=e.shiftKey?-1:1;
    e.preventDefault();nodes[(n<0?(d>0?0:nodes.length-1):(n+d+nodes.length)%nodes.length)]?.focus();
  });
}
export function increase(w,full=false){
  const id=w.selected,d=SKILL_BY_ID.get(id);
  if(draft.ranks[id]>=d.maxRank)return;
  draft.raise(id,full?d.maxRank:draft.ranks[id]+1);refresh(w);
}
function chain(w,d){
  const el=q(w,'.v107-chain'),path=[];
  el.replaceChildren();
  while(d.needs){
    const need=d.needs;d=SKILL_BY_ID.get(need.skillId);
    path.unshift([d,need.rank]);
  }
  if(!path.length){
    add(el,'<span class="independent">เรียนได้ตั้งแต่ต้น ไม่ต้องเรียนท่าอื่นก่อน</span>');return;
  }
  for(const [d,n] of path){
    const planned=draft.ranks[d.id]>=n,ok=planned&&book.ranks[d.id]>=n;
    const b=document.createElement('button');
    b.dataset.go=d.id;b.className=ok?'met':planned?'in-plan':'needed';
    icon(d.id,b,32);add(b,`<span><small>${ok?'✓ ผ่านแล้ว':planned?'ในร่าง':'ต้องมี'}</small>${d.name} Lv.${n}</span>`);
    b.onclick=()=>show(d.id);el.append(b);
  }
}
function bonus(w,k,r){
  const marks=milestones[k],el=q(w,'.v107-bonus');
  q(w,'.bonus').textContent=marks?'โบนัสตามระดับ':'วิธีใช้ในสนาม';
  el.replaceChildren();
  for(const [lv,note] of marks||[]){
    const state=r<lv?'locked':book.rank(k)>=lv?'got':'planned';
    add(el,`<div class="${state}"><b>Lv. ${lv}</b><span>${note}</span><em>${state==='got'?'✓ ได้แล้ว':state==='planned'?'ในร่าง':'ยังล็อก'}</em></div>`);
  }
  if(!marks)add(el,`<p>${handlers?.tip(k)??''}</p>`);
}
export function decorate(w){
  const {dt,selected:id}=w,d=SKILL_BY_ID.get(id),k=d.codexId,s=skills[k],r=draft.rank(k),actual=book.rank(k);
  const max=d.maxRank,full=r===max,next=full?0:draft.plan(id,r+1).cost,all=draft.plan(id,max).cost;
  const changed=changes(),pending=changed.length;
  const put=(sel,str)=>q(w,sel).textContent=str;
  put('[data-used]',`ใช้แล้ว ${book.spent()} แต้ม`+(pending?'  ·  ร่าง '+sign(delta()):''));
  for(const [mode,label] of [['learn','เรียนครบ'],['max','เต็มทุกท่า'],['reset','คืนแต้ม']]){
    const n=mode==='reset'?-draft.spent():mode==='max'?total-draft.spent():draft.quote('learn');
    const btn=q(w,'[data-preset='+mode+']');btn.textContent=label+(n?' '+sign(n):'');btn.disabled=!n;
    btn.title='เพิ่มลงในร่าง ต้องกดยืนยันจึงจะมีผล';
  }
  w.points.textContent='แต้มสกิลไม่จำกัด  ∞';
  for(const n of w.nodes){
    const a=SKILL_BY_ID.get(n.id),rank=draft.ranks[n.id],diff=rank-book.ranks[n.id];
    n.lv.textContent=`Lv. ${rank}/${a.maxRank}`;n.btn.setAttribute('aria-pressed',String(id===n.id));
    if(diff)n.btn.dataset.delta=sign(diff);else delete n.btn.dataset.delta;
    n.btn.querySelector('.v107-badge').textContent=diff?sign(diff):'';
    n.btn.title=a.name+(a.extra?' · ท่าเสริม':'')+(diff?' · ร่าง '+sign(diff):'');
  }
  dt.lv.textContent=(actual===r?'Lv. ':'ร่าง Lv. ')+r+' / '+max;
  [...dt.pips.children].forEach((el,i)=>el.classList.toggle('new',i>=actual&&i<r));
  q(w,'.explain').innerHTML=(r?'':'<b>Lv. 1</b> ')+summary(k,r);
  put('[data-mp]',d.mpCost?d.mpCost+' MP':'ไม่ใช้');
  put('[data-cd]',cooldown(k)?cooldown(k)+' วินาที':'ไม่มี');
  const sec=({valor:r>=5?15:10,guard:r>=5?6:4,riposte:4,rally:4,quake:4})[k];
  put('[data-aux-label]',sec?'ระยะเวลา':k==='thrust'?'ชาร์จสูงสุด':k==='storm'?'จำนวนรอบ':activeKeys[k]?'ปุ่มลัด':'การทำงาน');
  put('[data-aux]',sec?sec+' วินาที':k==='thrust'?(r>=10?2:1)+' ครั้ง':k==='storm'?(r>=10?4:3)+' รอบ':
    k==='sweep'?'ช่อง 1 · Q':activeKeys[k]??'อัตโนมัติ');
  chain(w,d);bonus(w,k,r);
  const less=q(w,'[data-less]'),more=q(w,'[data-more]'),cast=q(w,'[data-try]'),top=q(w,'[data-full]');
  const min=draft.floor(id);
  less.disabled=r<=min;more.disabled=top.disabled=full;
  more.title=full?'ระดับสูงสุด':'เพิ่มในร่าง '+next+' แต้ม รวมเงื่อนไข';
  top.title='ร่างระดับสูงสุด รวม '+all+' แต้ม';
  put('[data-label]',s.label);
  put('[data-preview]',actual!==r?(actual?amount(k,actual):'ยังไม่เรียน')+' → '+(r?amount(k,r):'ไม่เรียน'):
    full?amount(k,r)+' · เต็มแล้ว':(r?amount(k,r):'ยังไม่เรียน')+' → '+amount(k,r+1));
  put('[data-level]',r+' / '+max);
  cast.disabled=!actual;cast.textContent=actual!==r&&actual?'ลอง Lv. '+actual:d.kind==='passive'?'วิธีลอง':'ลองใช้';
  q(w,'[data-review]').disabled=q(w,'[data-undraft]').disabled=!pending;
  put('[data-review]',pending?'ยืนยันแผน · '+pending+' ท่า':'ยืนยันแผน');
  put('.v107-note',next>1?'กด + ใช้ '+next+' แต้ม รวมท่าที่ต้องเรียนก่อน '+(next-1)+' แต้ม':
    r===min&&min>d.startRank?'ลดต่อไม่ได้ มีท่าอื่นใช้ระดับนี้เป็นเงื่อนไข':
    pending?'ร่าง '+pending+' ท่า  ·  '+cost(delta())+' แต้มสุทธิ  ·  ยังไม่มีผลในสนาม':
    full?'ถึงระดับสูงสุดแล้ว':'กด + เพื่อร่างทีละระดับ ใช้ 1 แต้มต่อระดับ');
}
