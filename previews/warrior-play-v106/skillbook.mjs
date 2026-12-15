// A training adapter for SkillWindow. The existing D2 frame, nodes, edges, drag
// handlers, game menu, layout math, and rank pips remain the real UI.
import {book,SKILL_BY_ID,value,total} from './training.mjs';
import {skills} from '../skills/rules.mjs';
import {atlasOrder} from '../skills/progression.mjs';
import {activeKeys} from '../warrior-play-v103/moves.mjs';
import './study.css';

const sheet=new Image();
sheet.src=new URL('../skills/design/outputs/warrior-skill-art-v44.png',import.meta.url).href;
let win,handlers,focused;
const index=id=>atlasOrder.indexOf(SKILL_BY_ID.get(id)?.codexId);
const q=(w,s)=>w.frame.querySelector(s);
export const view=g=>({...g,skillRanks:book.ranks,skillPoints:Infinity});
export function icon(id,host,size){
  const n=index(id),el=document.createElement('i');
  el.className='skw-node-ico v106-art';el.setAttribute('aria-hidden','true');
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
  if(win?.isOpen)win.close();else show();
}
export function visible(w,on){
  document.body.classList.toggle('v106-open',on);
  if(on){
    focused=document.activeElement;
    w.frame.tabIndex=-1;
    w.frame.focus({preventScroll:true});
    handlers?.hide();
  }else if(focused?.isConnected)focused.focus({preventScroll:true});
}
export function detach(w){if(win===w)win=null}
function add(host,html){
  host.insertAdjacentHTML('beforeend',html);
}
export function attach(w){
  win=w;
  const head=q(w,'.skw-head'),dt=q(w,'.skw-detail');
  q(w,'.skw-sub').textContent='Warrior · คลาส 1';
  add(head,'<div class="v106-tools"><b data-used aria-live="polite"></b>'+
    '<button data-preset="learn" title="เรียนทุกท่าที่ระดับเริ่มใช้ได้ พร้อมเงื่อนไข">เรียนครบ</button>'+
    '<button data-preset="max" title="อัปทุกท่าถึงระดับสูงสุด">เต็มทุกท่า</button>'+
    '<button data-preset="reset" title="กลับสู่ระดับเริ่มต้นของเกม">คืนแต้มทั้งหมด</button></div>');
  const legend=q(w,'.skw-legend');
  legend.querySelector('.soon').innerHTML='<i></i>ท่าเสริม';
  legend.querySelector('.skw-legend-note').textContent='Lv. บนเส้นคือขั้นที่ต้องมีก่อน';
  add(dt,'<div class="skw-info d2-abs v106-paid"><span class="skw-info-label">ลงเพิ่มในท่านี้</span><b class="skw-info-value"></b></div>'+
    '<div class="skw-info d2-abs v106-until"><span class="skw-info-label">ถึงขั้นสูงสุด</span><b class="skw-info-value"></b></div>'+
    '<div class="v106-comparison"><div><b data-stat></b><span data-from></span><strong data-to></strong></div>'+
    '<p data-hint></p></div><div class="v106-row"><button data-less>− 1 ระดับ</button>'+
    '<button data-full>อัปเต็ม</button><button data-try></button></div><div class="v106-note"></div>');
  q(w,'.skw-info-label').textContent='มานาตามตาราง';
  w.frame.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{
    book.preset(b.dataset.preset);refresh(w);
  });
  for(const n of w.nodes){
    const def=SKILL_BY_ID.get(n.id);
    n.btn.toggleAttribute('data-extra',!!def.extra);
    n.btn.dataset.kind=def.kind;
  }
  q(w,'[data-less]').onclick=()=>{if(book.lower(w.selected))refresh(w)};
  q(w,'[data-full]').onclick=()=>increase(w,true);
  q(w,'[data-try]').onclick=()=>{
    const s=SKILL_BY_ID.get(w.selected);
    if(!book.ranks[s.id])return;
    w.close();
    if(s.kind==='passive')handlers?.guide(s.codexId);
    else handlers?.castId(s.id);
  };
  w.frame.addEventListener('keydown',e=>{
    if(e.key!=='Tab')return;
    const nodes=[...w.frame.querySelectorAll('button:not(:disabled)')];
    const n=nodes.indexOf(document.activeElement),d=e.shiftKey?-1:1;
    e.preventDefault();nodes[(n<0?(d>0?0:nodes.length-1):(n+d+nodes.length)%nodes.length)]?.focus();
  });
}
function refresh(w){
  w.render();handlers?.changed();
}
export function increase(w,full=false){
  const id=w.selected,d=SKILL_BY_ID.get(id);
  if(book.ranks[id]>=d.maxRank)return;
  book.raise(id,full?d.maxRank:book.ranks[id]+1);refresh(w);
}
function chain(w,d){
  const list=[];
  while(d.needs){
    const n=d.needs;d=SKILL_BY_ID.get(n.skillId);
    const ok=book.ranks[d.id]>=n.rank;
    list.unshift('<button class="'+(ok?'met':'')+'" data-go="'+d.id+'">'+(ok?'✓ ':'')+d.name+' '+n.rank+'</button>');
  }
  if(list.length){
    w.dt.chain.innerHTML=list.join('<i>›</i>');
    for(const el of w.dt.chain.querySelectorAll('button'))el.onclick=()=>show(el.dataset.go);
  }else w.dt.chain.textContent='เรียนได้ตั้งแต่ต้น';
}
export function decorate(w){
  const {dt,selected:id}=w,d=SKILL_BY_ID.get(id),s=skills[d.codexId],r=book.ranks[id];
  const max=d.maxRank,full=r===max,next=full?0:book.plan(id,r+1).cost,all=book.plan(id,max).cost;
  q(w,'[data-used]').textContent='ใช้ไป '+book.spent()+' แต้ม';
  const missing=book.quote('learn'),top=total-book.spent();
  q(w,'[data-preset=learn]').textContent=missing?'เรียนครบ · '+missing:'เรียนครบแล้ว';
  q(w,'[data-preset=max]').textContent=top?'เต็มทุกท่า · '+top:'เต็มทุกท่าแล้ว';
  q(w,'[data-preset=learn]').disabled=!missing;
  q(w,'[data-preset=max]').disabled=!top;
  q(w,'[data-preset=reset]').disabled=!book.spent();
  w.points.textContent='แต้มสกิลไม่จำกัด  ∞';
  for(const n of w.nodes){
    const a=SKILL_BY_ID.get(n.id),rank=book.ranks[n.id];
    n.lv.textContent='Lv. '+rank+'/'+a.maxRank;
    n.btn.setAttribute('aria-pressed',String(id===n.id));
    n.btn.title=a.name+(a.extra?' · ท่าเสริม':'')+' · '+(rank===a.maxRank?'เต็มแล้ว':'ขั้นถัดไป '+book.plan(a.id,rank+1).cost+' แต้ม รวมเงื่อนไข');
  }
  dt.status.textContent=s.effect;
  dt.status.dataset.block='';
  dt.mana.textContent=d.mpCost?d.mpCost+' MP':'ไม่ใช้';
  q(w,'.v106-paid b').textContent=(r-d.startRank)+' แต้ม';
  q(w,'.v106-until b').textContent=all?all+' แต้ม':'เต็มแล้ว';
  q(w,'.skw-section').textContent='เงื่อนไขก่อนเรียน';
  chain(w,d);
  q(w,'[data-stat]').textContent=s.label;
  const amount=n=>value(d.codexId,n)+s.unit;
  q(w,'[data-from]').textContent=r?'Lv. '+r+'  ·  '+amount(r):'ยังไม่ได้เรียน';
  q(w,'[data-to]').textContent=full?'ระดับสูงสุด':'→  Lv. '+(r+1)+'  ·  '+amount(r+1);
  const tip=handlers?.tip(d.codexId)??s.role;
  q(w,'[data-hint]').textContent=tip;
  const less=q(w,'[data-less]'),boost=q(w,'[data-full]'),cast=q(w,'[data-try]');
  const base=d.startRank,floor=book.floor(id);
  less.disabled=r<=floor;boost.disabled=full;cast.disabled=!r;
  boost.textContent=full?'เต็มแล้ว':'อัปเต็ม · '+all+' แต้ม';
  cast.textContent=d.kind==='passive'?'ลองในสนาม':'ลองใช้'+(d.codexId==='sweep'?'':' · '+activeKeys[d.codexId]);
  const reason=next>1?'รวมเงื่อนไข '+(next-1)+' แต้ม และเรียนท่านี้ 1 แต้ม':
    floor>base&&r===floor?'ลดต่อไม่ได้ มีท่าอื่นใช้ระดับนี้เป็นเงื่อนไข':
    (base?'เริ่มที่ Lv. '+base+' ฟรี  ·  ':'')+(d.kind==='passive'?'ทำงานอัตโนมัติเมื่อเรียนแล้ว':'ลากท่าที่เรียนแล้วไปช่อง 1–8 ได้');
  q(w,'.v106-note').textContent=(d.extra?'ท่าเสริม  ·  ':'')+reason;
  dt.btnMain.textContent=full?'ถึงระดับสูงสุดแล้ว':next>1?'เรียนครบตามเงื่อนไข':'อัปเป็น Lv. '+(r+1);
  dt.btnCost.textContent=full?'':'ใช้ '+next+' แต้ม';
  dt.btn.disabled=full;
}
