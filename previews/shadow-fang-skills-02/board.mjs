import {createSkillFrame,createSkillNode} from '../../packages/client/src/ui/skill-frame.ts'
import {skills,first,firstPreset,kinds,baseOK,validFirst,valid,any,empty,sum,key,preset} from './skills.mjs'
import {live,submit} from './client.mjs'
import icons from '../shadow-fang-board-01/icons.png?url'
import oldIcons from '../assassin-skill-board/icons-v2.png?url'
import './board.css'
const elementNames={wind:"ธาตุลม",poison:"ธาตุพิษ",dark:"ธาตุความมืด",shared:"ทุกธาตุ"};
const marks={
 wind:'<path d="M3 9h11a3 3 0 1 0-3-3M2 13h16a3 3 0 1 1-3 3M5 17h4a2 2 0 1 1-2 2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
 poison:'<path fill="currentColor" d="M12 1C9 6 4 11 4 16a8 8 0 0 0 16 0c0-5-5-10-8-15Z"/><path d="m9 13 6 6m0-6-6 6" stroke="#285b32" stroke-width="2" stroke-linecap="round"/>',
 dark:'<path fill="currentColor" d="M19 2a10 10 0 1 0 3 15A9 9 0 0 1 19 2Z"/><path fill="currentColor" d="m18 5 2 4 4 2-4 1-2 4-1-4-4-1 4-2Z"/>',
 shared:'<path fill="currentColor" fill-rule="evenodd" d="m12 0 4 8 7 4-7 4-4 8-4-8-7-4 7-4Zm0 7-4 5 4 5 4-5Z"/>'
};
function el(tag,cls,parent,text){const n=document.createElement(tag);n.className=cls;parent.append(n);if(text!==undefined)n.textContent=text;return n}
function place(n,x,y,w,h){Object.assign(n.style,{left:x+'px',top:y+'px',width:w?w+'px':'',height:h?h+'px':''})}
function img(url,cls,p){const i=el('img',cls,p);i.alt='';if(url)i.src=url;return i}

export function createFangBoard(stage,close,host){
stage.classList.add('fang-page')
stage.style.setProperty('--atlas','url("'+icons+'")')
stage.style.setProperty('--classic','url("'+oldIcons+'")')
const ui=createSkillFrame(stage,'ผังสกิลนักฆ่า','Shadow Fang · คลาส 2',close)
ui.head.querySelector('.d2-title')?.style.setProperty('font-size','23px')
ui.frame.classList.add('as-frame','assassin-board')
const {board,head,dt,links,levels}=ui
let pick=0,overview=false,baseRanks=firstPreset.slice(),plan=empty(),saved=empty()
const mode=el('button','skw-nav d2-abs',head)
place(mode,519,12,126,40)
ui.summary.style.fontSize='14px';ui.summary.onclick=()=>openBase();ui.summary.textContent='Assassin คลาส 1 ›';place(ui.summary,654,12,143,40)
ui.career.dataset.control='scars';mode.dataset.control='plan';ui.summary.dataset.control='base';ui.career.textContent='รอยเขี้ยว ›';ui.career.onclick=scars
function setMode(){overview=!overview;render()}
mode.onclick=setMode
function art(p,i,cls='mini'){const icon=el('span','fang '+cls,p);icon.style.backgroundPosition=(i%4*100/3)+'% '+(i<4?0:100)+'%';return icon}
function old(p,i){const n=el('span','as-art',p);const cell=first[i][0];n.style.backgroundImage='var(--classic)';n.style.backgroundSize='500% 300%';n.style.backgroundPosition=cell%5*25+'% '+Math.floor(cell/5)*50+'%';return n}
function badge(p,s){
 for(const k of s.types){
  const m=el('span','as-element',p)
  m.dataset.element=k;m.title=elementNames[k]
  m.innerHTML='<svg viewBox="0 0 24 24">'+marks[k]+'</svg>'
 }
}
const pos=[[101,104],[101,263],[338,179],[101,440],[338,47],[338,325],[615,440],[615,230]]
const hero=img('/art/assassin-career/shadow-fang.webp','hero d2-abs',board);place(hero,522,12,188,164)
for(const [y,headline] of [[15,'พิษและเงา'],[366,'เสริมพิษ']]){
 const title=el('b','heading d2-abs',board,headline);place(title,y===15?21:52,y,171,33)
}
const nodes=skills.map((s,i)=>{
 const [x,y]=pos[i],n=createSkillNode(board,'fang-'+i,s.name,s.kind,x,y)
 art(n.btn,i,'skw-node-ico');badge(n.btn,s)
 n.btn.dataset.fang=String(i)
 n.btn.onpointerdown=e=>{if(skills[i].kind!=='passive'&&saved[i])host.drag(key(i),e)}
 n.btn.onclick=()=>select(i)
 n.label.onclick=n.btn.onclick;n.label.style.cursor='pointer'
 n.btn.onkeydown=e=>{
   const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return
   e.preventDefault()
   const choices=pos.map(([u,v],j)=>[(u-x)*d[0]+(v-y)*d[1]>0?Math.hypot(u-x,v-y)+Math.abs((u-x)*d[1]-(v-y)*d[0]):Infinity,j]).sort((a,b)=>a[0]-b[0])
   if(Number.isFinite(choices[0][0])){select(choices[0][1]);nodes[pick].btn.focus()}
 }
 return {...n,x,y,elementName:s.types.map(k=>elementNames[k].replace('ธาตุ','')).join(' + ')}
})
const gate=el('button','gate d2-abs',board)
place(gate,527,302,177,27);gate.onclick=()=>select(7)
function connect(i,j,lv){
 const a=nodes[i],b=nodes[j]
 const [x,y,end,tag]={
 '0-3':[21,440,21,3], '0-4':[210,47,240,229], '0-2':[210,151,267,221],
 '1-2':[210,207,267,221], '1-5':[210,325,240,228],
 '3-6':[210,440,450,367], '2-7':[455,179,522,464],
 '3-7':[465,264,522,470]
 }[i+'-'+j]
 const tone=i===0?'#43802a':i===1?'#744298':'#915e24'
 const met=overview||plan[i]>=lv
 function line(l,t,w,h,on=met){
  if(!w||!h)return
  const n=el('i','skw-link'+(on?' met':''),links);n.style.setProperty('--tone',tone);place(n,l,t,w,h)
 }
 const v=(x,y1,y2)=>line(x-1,Math.min(y1,y2),2,Math.abs(y2-y1))
 if(i===0&&j===3){
  line(x,a.y-1,a.x-25-x,2);v(x,a.y,b.y)
 }else{
 line(a.x+25,a.y-1,x-a.x-25,2);v(x,a.y,y);line(x,y-1,end-x,2);v(end,y,b.y)
 }
 if(skills[j].needs[0][0]===i){
   line(end,b.y-1,b.x-25-end,2,overview||valid(baseRanks,plan,j))
   const arrow=el('i','skw-arrow d2-abs',links);arrow.style.color=tone;place(arrow,b.x-38,b.y-5)
 }
 const label=el('span','skw-link-lv'+(met?' met':''),links,'Lv. '+lv)
 label.dataset.link=i+'-'+j;place(label,tag,i===0&&j===3?196:y-11,44,22)
 label.title=skills[i].name+' Lv.'+lv+' → '+skills[j].name
 label.style.zIndex='1';if(met)label.style.background=label.style.borderColor=tone
}
function select(i){pick=i;render()}
function render(){
 const used=sum(plan)
 ui.points.textContent=overview?'แต้มคลาส 2  ·  30 แต้ม':'แต้มสกิลคงเหลือ '+(30-used)
 mode.textContent=overview?'ลองจัดแต้ม':'ดูทุกสกิล'
 ui.sub.textContent='Shadow Fang · คลาส 2'
 stage.dataset.mode=overview?'all':'plan'
 ui.legend.querySelector('.skw-legend-note').textContent='เลือกสกิลเพื่อดูเงื่อนไขการเรียน'
 gate.textContent=overview?'ท่าอื่นรวม 15 แต้ม':sum(plan.slice(0,7))>=15?'✓ ท่าอื่นครบ 15 แต้ม':'ท่าอื่น '+sum(plan.slice(0,7))+' / 15 แต้ม'
 gate.classList.toggle('ready',!overview&&sum(plan.slice(0,7))>=15)
 links.replaceChildren()
 skills.forEach((s,i)=>{
  const n=nodes[i],ok=valid(baseRanks,plan,i)
  n.btn.dataset.state=overview||plan[i]?'learned':ok?'ready':'locked'
  n.btn.classList.toggle('selected',pick===i)
  n.btn.classList.toggle('planned',!overview&&plan[i]>saved[i])
  n.btn.setAttribute('aria-pressed',String(i===pick))
  n.lv.textContent=overview?'เต็ม '+s.max:plan[i]?'Lv. '+plan[i]:ok?'เรียนได้':'ล็อก'
  n.btn.title=s.name+' · '+n.elementName+' · '+kinds[s.kind]+' · '+n.lv.textContent
  n.btn.setAttribute('aria-label',n.btn.title)
  for(const [from,rank] of s.needs)connect(from,i,rank)
 })
 const s=skills[pick],r=overview?1:plan[pick],to=overview?s.max:Math.min(r+1,s.max),shown=r||1
 dt.ico.replaceChildren();dt.ico.dataset.state='learned';art(dt.ico,pick,'skw-node-ico')
 badge(dt.ico,s)
 dt.line.textContent=nodes[pick].elementName;dt.name.textContent=s.name
 dt.kind.className='skw-tag d2-abs '+s.kind;dt.kind.textContent=kinds[s.kind]
 dt.name.style.fontSize='24px';while(dt.name.scrollWidth>dt.name.clientWidth&&parseFloat(dt.name.style.fontSize)>15)dt.name.style.fontSize=parseFloat(dt.name.style.fontSize)-.5+'px'
 dt.lv.textContent=overview?'เต็ม '+s.max+' ระดับ':'Lv. '+r+' / '+s.max
 dt.pips.replaceChildren();for(let i=0;i<s.max;i++)el('i',i<(overview?s.max:r)?'on':'',dt.pips)
 dt.effect.textContent=s.desc;if(s.note)el('b','markEffect',dt.effect,s.note);dt.facts.hidden=true
 dt.mana.textContent=overview&&s.mp&&s.mp[0]!==s.mp[1]?s.mp.join('–')+' MP':s.mana(r||1)
 dt.cooldown.previousElementSibling.textContent=s.kind==='passive'&&s.cd?'เว้นระยะ':'คูลดาวน์'
 dt.cooldown.textContent=s.cd?s.cd+' วิ':'ไม่มี'
 dt.cast.previousElementSibling.textContent='การใช้'
 dt.cast.textContent=['active','ultimate'].includes(s.kind)?'มีดคู่':s.kind==='buff'?'ตัวเอง':'อัตโนมัติ'
 levels.replaceChildren()
 const h=el('div','skw-level-head',levels,'ผลตามระดับ')
 el('small','',h,s.kind==='passive'?'ติดตัวเมื่อเรียน':'ใช้ 1 แต้มต่อระดับ')
 const vals=el('div','skw-values',levels)
 function val(cls,title,str){const v=el('div','skw-value '+cls,vals);el('span','',v,title);for(const line of str.split('|'))el('b','',v,line)}
 val('',overview?'เริ่มต้น · Lv. 1':r?'ปัจจุบัน · Lv. '+r:'ยังไม่ได้เรียน',r?s.value(r):'—')
 val('next',overview||r===s.max?'สูงสุด · Lv. '+s.max:'ถัดไป · Lv. '+to,s.value(to))
 el('div','skw-level-head',levels,'ระดับสำคัญ')
 const bonus=el('div','skw-bonus-list',levels)
 for(const lv of [s.max===10?5:3,s.max]){
  const b=el('div','skw-bonus',bonus);b.dataset.state=!overview&&r>=lv?'active':'next'
  el('i','',b,!overview&&r>=lv?'✓':'✦');el('b','',b,'Lv. '+lv);el('span','',b,s.value(lv).replace('|',' · '));el('small','',b,lv===s.max?'สูงสุด':s.mp?s.mana(lv):'ติดตัว')
 }
 dt.chain.replaceChildren()
 const met=baseOK(baseRanks,pick)
 const from=el('button','skw-chain-item '+(!overview&&met?'done':''),dt.chain)
 old(from,s.base[0])
 const name=el('span','',from)
 el('b','',name,s.base.length>1?(pick===7?'ท่าใหญ่ 1 สาย':'ต้องมีทั้งคู่'):first[s.base[0]][1])
 el('span','',name,'Assassin Lv.'+(pick===7?1:5))
 if(!overview)el('i','',from,met?'✓':'–')
 from.onclick=()=>openBase(s)
 from.title=s.base.map(j=>first[j][1]).join(pick===7?' หรือ ':' และ ')
 for(const [i,lv] of s.needs){
   const yes=plan[i]>=lv
   const btn=el('button','skw-chain-item '+(!overview&&yes?'done':''),dt.chain)
   art(btn,i);const col=el('span','',btn);el('b','',col,skills[i].name);el('span','',col,'คลาส 2 Lv.'+lv)
   if(!overview)el('i','',btn,yes?'✓':'–')
   btn.onclick=()=>select(i)
 }
 const ok=valid(baseRanks,plan,pick)
 dt.status.textContent=pick===7?'ต้องใช้ 15 แต้มในท่าอื่น · วงกตพิษ หรือ ราตรีไร้เสียง Lv.1':pick===2?'ต้องมี ละอองพิษ และ คมเงาไขว้ Lv.5':overview?'กดที่เงื่อนไขเพื่อดูสกิลต้นทาง':!ok?'ยังไม่ครบเงื่อนไขด้านบน':r===s.max?'อัปถึงระดับสูงสุดแล้ว':used===30?'ใช้แต้มครบแล้ว':'ใช้ไป '+used+' จาก 30 แต้ม · แผนทดลองในเครื่อง'
 dt.btn.disabled=!overview&&(!ok||r===s.max||used>=30)
 dt.btnMain.textContent=overview?'ทดลองจัดแต้ม':r===s.max?'ระดับสูงสุดแล้ว':'เพิ่มเป็น Lv. '+to
 dt.btnCost.textContent=overview?'30 แต้ม':r===s.max?'':'+1 ระดับ · 1 แต้ม'
 ui.minus.disabled=overview||!r
 ui.reset.textContent=overview?'ดูรอยเขี้ยว':'ล้างแผน'
 ui.confirm.textContent=overview?'ตรวจเงื่อนไข Assassin':'ยืนยันอัปสกิล'
 ui.confirm.disabled=false
 if(!overview&&saved[pick]===r&&r)dt.status.textContent=s.kind==='passive'?'ทำงานอัตโนมัติเมื่อครบเงื่อนไข':'ลากไอคอนลงแถบ 1–0'+(pick===0?' · กด Q เพื่อใช้ทันที':'')
}
function prune(a,b){
 for(let i=0;i<a.length;i++)if(!validFirst(a,i))a[i]=0
 for(let i=0;i<b.length;i++)if(!valid(a,b,i))b[i]=0
}
function change(a,b){
 const old=sum(b);prune(a,b)
 if(old>sum(b)&&!confirm('เมื่อเปลี่ยนแผน สกิลที่ขาดเงื่อนไขจะคืน '+(old-sum(b))+' แต้ม ดำเนินการต่อหรือไม่'))return
 baseRanks=a;plan=b;render()
}
dt.btn.onclick=()=>{if(overview)return setMode();plan[pick]++;render()}
ui.minus.onclick=()=>{const b=plan.slice();b[pick]--;change(baseRanks.slice(),b)}
ui.reset.onclick=()=>{if(overview)return scars();plan=empty();render()}
function modal(title,cls=''){
 const source=document.activeElement
 const shade=el('div','shade as-frame',stage),box=el('section','popup '+cls,shade)
 ui.frame.inert=true;box.setAttribute('role','dialog');box.setAttribute('aria-label',title)
 box.setAttribute('aria-modal','true');const bar=el('div','bar',box);el('b','',bar,title)
 const close=el('button','skw-nav',bar,'ปิด ×')
 function done(){shade.remove();ui.frame.inert=false;(source?.isConnected&&source!==document.body?source:nodes[pick].btn).focus()}
 close.onclick=done;close.focus()
 shade.onclick=e=>{if(e.target===shade)done()};shade.onkeydown=e=>{
  if(e.key==='Escape'){e.stopPropagation();done()}
  if(e.key==='Tab'){
   const buttons=[...box.querySelectorAll('button:not(:disabled)')]
   if(document.activeElement===(e.shiftKey?buttons[0]:buttons.at(-1))){
    e.preventDefault();(e.shiftKey?buttons.at(-1):buttons[0]).focus()
   }
  }
 }
 return {box,done}
}
function openBase(focus){
 const {box,done}=modal('Assassin · คลาส 1','base')
 let a=baseRanks.slice()
 const note=el('p','',box),grid=el('div','bases',box),items=[]
 for(const [i,[id,name,cap]] of first.entries()){
  const r=el('div','baseRow'+(focus?.base.includes(i)?' chosen':''),grid);old(r,i)
  const info=el('div','',r);el('b','',info,name);const lim=el('small','',info)
  const dec=el('button','',r,'−'),v=el('span','',r),inc=el('button','',r,'+')
  for(const [btn,incBy] of [[dec,-1],[inc,1]]){
   btn.setAttribute('aria-label',(incBy===1?'เพิ่ม':'ลด')+name)
   btn.onclick=()=>{
    const c=a.slice();c[i]+=incBy
    if(c.some((x,j)=>x&&!validFirst(c,j))){note.textContent='ลดสกิลที่ใช้เงื่อนไขนี้ก่อน';return}
    a=c;refresh()
   }
  }
  items.push(()=>{v.textContent=a[i];inc.disabled=a[i]===cap||sum(a)>=58||!validFirst(a,i);dec.disabled=!a[i]
   lim.textContent=validFirst(a,i)?'Lv. '+a[i]+' / '+cap:
    (i===14?'ท่าหมู่และเสริม Lv.5':i===12?'ท่าเริ่ม 1 สาย Lv.5':first[i].slice(3).map(n=>Array.isArray(n)?'ท่าหลัก':first[n][1]).join(' + ')+' Lv.5')
  })
 }
 const controls=el('div','controls',box)
 el('button','skw-reset',controls,'ล้างแต้ม').onclick=()=>{a=a.map(()=>0);refresh()}
 el('button','skw-reset',controls,'พิษ + มืด').onclick=()=>{a=firstPreset.slice();refresh()}
 const apply=el('button','skw-confirm',controls,'ใช้กับแผนคลาส 2')
 apply.onclick=()=>{done();overview=false;change(a,plan.slice())}
 function refresh(){items.forEach(f=>f());note.textContent='แต้มทดลองคงเหลือ '+(58-sum(a))+' / 58   ·   '+(focus?focus.base.map(j=>first[j][1]).join(focus.id===7?' หรือ ':' และ ')+' Lv.'+(focus.id===7?1:5):'ปรับระดับสกิลต้นทาง')}refresh()
}
// Silhouettes stay readable without colour or motion.
function fangs(parent,n){
 const box=el('span','seal',parent)
 const tooth='<path d="M18 18Q29 5 51 19Q20 27 47 63Q16 54 18 18Z" fill="#c4fa53" stroke="#efffaa" stroke-width="2"/><path d="M18 18L30 22Q25 39 47 63Q16 54 18 18Z" fill="#7742ad"/>'
 const eye='<path d="M34 30Q60 3 86 30Q60 58 34 30Z" fill="#a4ff40" stroke="#f9ffd1" stroke-width="2"/><path d="M60 14Q49 31 60 47Q71 31 60 14" fill="#291236"/><circle cx="54" cy="24" r="3" fill="white"/>'
 box.innerHTML='<svg viewBox="0 0 120 72" aria-hidden="true">'+tooth+(n>1?'<g transform="translate(120 0) scale(-1 1)">'+tooth+'</g>':'')+(n===3?eye:'')+'</svg>'
}
function scars(){
 const {box,done}=modal('รอยเขี้ยว · Shadow Fang','small markInfo')
 const row=el('div','scars',box);art(row,0,'large')
 el('p','',row,'เรียนเขี้ยวแฝดอสรพิษแล้ว ฟันปกติจังหวะที่ 3 โดนจะเพิ่ม 1 รอย สะสมแยกต่อเป้าหมาย สูงสุด 3 รอย นาน 6 วิ ได้รอยใหม่จะเริ่มนับเวลาใหม่')
 const phases=el('div','tiers',box)
 for(let n=1;n<=3;n++){
  const phase=el('div','phase',phases);fangs(phase,n)
  el('b','',phase,n+' รอย · '+['เขี้ยวซ้าย','เขี้ยวคู่','เนตรอสรพิษ'][n-1])
 }
 el('p','combo',box,'ดาเมจเมื่อใช้รอยที่ระดับสกิลสูงสุด (% ATK ก่อนหักเกราะและคิดธาตุ)')
 const table=el('table','damage',box)
 const head=table.insertRow()
 for(const t of ['ท่าปิดฉาก','0 รอย','1 รอย','2 รอย','3 รอย'])el('th','',head,t)
 for(const [i,base,add] of [[1,190,50],[7,640,120]]){
  const r=table.insertRow(),btn=el('button','jump',r.insertCell())
  art(btn,i);el('span','',btn,skills[i].name)
  btn.onclick=()=>{done();select(i);nodes[i].btn.focus()}
  for(let n=0;n<=3;n++)r.insertCell().textContent=(base+n*add).toLocaleString('en-US')+'%'
 }
 el('p','hint',box,'เงาขบจันทร์และอสรพิษกลืนตะวันใช้รอยของเราเท่านั้น พิษต่อเนื่องจากคลาสแรกยังคงอยู่')
}
function sync(_growth,show){
 if(!show)return
 baseRanks=live.base.slice()
 plan=live.ranks.slice()
 saved=plan.slice()
 ui.frame.hidden=false
 render()
}
function dismissPanel(){
 const shade=stage.querySelector('.shade')
 if(shade){shade.click();return true}
 return false
}
dt.ico.onpointerdown=e=>{if(saved[pick]&&skills[pick].kind!=='passive')host.drag(key(pick),e)}
ui.confirm.onclick=()=>{
 if(overview)return openBase()
 submit(baseRanks,plan)
}
live.refresh=()=>{
 saved=live.ranks.slice()
 plan=saved.slice();baseRanks=live.base.slice()
 render()
 dt.status.textContent='อัปสกิลแล้ว · ลากไอคอนลงช่อง 1–0'
}
return {frame:ui.frame,sync,dismissPanel,askReset:()=>openBase(),outcome(){},resetOutcome(){}}
}
