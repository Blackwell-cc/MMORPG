const W=SKILL_WINDOW,stage=document.querySelector('main')
const TH={skills:{close:'ปิดผัง',mana:'มานา',needsTitle:'เงื่อนไขการเรียน',kinds,legendLearned:'เรียนแล้ว',legendReady:'เรียนได้',legendLocked:'ยังไม่ครบเงื่อนไข',legendNote:'ระดับที่ต้องเรียนก่อน'}}
function el(tag,cls,parent,text){const n=document.createElement(tag);n.className=cls;parent.append(n);if(text!==undefined)n.textContent=text;return n}
function place(n,x,y,w,h){Object.assign(n.style,{left:x+'px',top:y+'px',width:w?w+'px':'',height:h?h+'px':''})}
function img(url,cls,p){const i=el('img',cls,p);i.alt='';if(url)i.src=url;return i}
const dial=gfx.dial,D2_CREST=gfx.crest,D2_CLOSE=gfx.close,v109Art=k=>gfx[k],windowPicture=(src,i)=>i.src=src
const D2_BOARD_IMAGE=()=>'none',keepInside=()=>{},setD2ConfirmArt=()=>{}
const open=el('button','reopen',stage,'เปิดผังสกิลนักรบ')
const ui=createSkillFrame(stage,'ผังสกิลนักรบ','',()=>{ui.frame.hidden=true;open.hidden=false;open.focus()})
open.hidden=true;open.onclick=()=>{open.hidden=true;ui.frame.hidden=false;nodes[pick].btn.focus()}
ui.frame.classList.add('as-frame');ui.frame.style.left=ui.frame.style.top='0'
const {board,head,dt,links,levels}=ui
ui.sub.hidden=true
const state=paths.map(job=>{
 const a=template(job.skills),b=blank()
 try{
  const x=JSON.parse(localStorage.getItem('w2-v1-'+job.key))
  const valid=(v,table,cap)=>Array.isArray(v)&&v.length===table.length&&sum(v)<=cap&&v.every((r,i)=>Number.isInteger(r)&&r>=0&&r<=table[i].max)
  if(x&&valid(x.a,first,58)&&valid(x.b,job.skills,30)&&x.a.every((r,i)=>!r||validFirst(x.a,i))){
    Object.assign(a,x.a);Object.assign(b,refund(job,a,x.b))
  }
 }catch{}
 return {a,b,saved:b.slice(),pick:7}
})
let side,job,skills,nodes,pick,overview=true
const tabs=paths.map((p,i)=>{
 const b=el('button','skw-nav d2-abs tab',head,p.name)
 place(b,237+i*145,12,138,40);b.onclick=()=>{location.hash=p.key};return b
})
const mode=el('button','skw-nav d2-abs',head)
place(mode,537,12,118,40)
ui.summary.onclick=()=>openBase();ui.summary.classList.add('base-toggle');ui.summary.textContent='คลาส 1 ›';place(ui.summary,664,12,130,40)
ui.career.classList.add('mechanic');ui.career.onclick=power
function setMode(){overview=!overview;render()}
mode.onclick=setMode
const atlas=new Image()
atlas.src=gfx.sheet
function art(p,i,cls='mini'){
 const ico=el('canvas','glyph '+cls,p),k=i+side*8
 ico.width=ico.height=96
 // Downsample inside the cell so neighbouring artwork never bleeds into a border.
 function paint(){
  const c=ico.getContext('2d'),w=atlas.naturalWidth/4,h=atlas.naturalHeight/4
  c.imageSmoothingQuality='high'
  c.drawImage(atlas,(k%4)*w+2,Math.floor(k/4)*h+2,w-4,h-4,0,0,96,96)
 }
 if(atlas.complete&&atlas.naturalWidth)paint()
 else atlas.addEventListener('load',paint,{once:true})
 return ico
}
function old(p,i){return img(first[i].src,'as-art',p)}
function badge(p,s){
 const med=el('span','as-element',p)
 med.dataset.element=s.element;med.innerHTML='<svg viewBox="0 0 24 24">'+element[s.element].path+'</svg>'
}
const topLine=el('div','line-title d2-abs',board),bottomLine=el('div','line-title d2-abs',board)
const hero=img('','hero d2-abs',board)
const layout=[
 [[94,143],[94,410],[296,228],[296,410],[296,75],[492,75],[508,410],[642,269]],
 [[94,123],[94,273],[296,240],[94,431],[296,74],[341,431],[625,431],[626,212]]
]
function mount(){
 side=Number(location.hash==='#lion-knight');job=paths[side];skills=job.skills;pick=state[side].pick
 tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===side)))
 ui.career.textContent=job.system+' ›'
 stage.dataset.job=job.key
 hero.src=gfx.heroes[side];place(hero,side?528:563,7,side?195:166,side?151:163)
 topLine.textContent=side?'คมราชสีห์':'เขี้ยวหมาป่า';place(topLine,22,14,175,34)
 bottomLine.textContent=side?'โล่พิทักษ์':'ไล่ล่า';place(bottomLine,22,side?370:320,168,34)
 if(nodes)for(const n of nodes)for(const k of ['btn','label','row','gate'])n[k].remove()
 nodes=skills.map((s,i)=>{
  const [x,y]=layout[side][i],n=createSkillNode(board,job.key+'-'+i,s.name,s.kind,x,y)
  art(n.btn,i,'skw-node-ico');badge(n.btn,s)
  n.btn.onclick=()=>select(i,true);n.label.onclick=n.btn.onclick
  n.btn.onkeydown=e=>{
    const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
    if(!dir)return
    e.preventDefault()
    const cost=([xx,yy])=>{const dx=xx-x,dy=yy-y;return dx*dir[0]+dy*dir[1]>0?Math.hypot(dx,dy)+Math.abs(dx*dir[1]-dy*dir[0]):Infinity}
    const target=layout[side].map((p,j)=>[cost(p),j]).sort((a,b)=>a[0]-b[0])[0]
    if(isFinite(target[0])){select(target[1]);nodes[pick].btn.focus()}
  }
  const gate=el('button','gate d2-abs',board)
  place(gate,x-87,y+68,174,28);old(gate,s.base);el('span','',gate,first[s.base].name+' Lv.5')
  gate.onclick=()=>openBase(s.base);gate.title='ตรวจเงื่อนไข Warrior คลาส 1'
  return {...n,x,y,gate}
 })
 render()
}
function select(i,follow=false){
 pick=state[side].pick=i;render()
 if(follow&&mobile())dt.ico.parentElement.scrollIntoView({block:'nearest'})
}
// Use the Warrior line and badge styles. Route joins around prerequisite captions.
function connect(i,j,lv,met){
 const a=nodes[i],b=nodes[j],t=job.tone
 const route=side?{
  '0-4':[185,74,185,198],'0-7':[185,184,510,436],'1-2':[185,240,185,198],
  '2-7':[510,240,510,436],'3-5':[202,431,202,237],'3-6':[202,354,503,401]
 }:{
  '0-4':[185,75,185,198],'0-2':[185,228,185,198],'2-5':[388,75,388,400],
  '2-7':[548,228,548,480],'1-3':[185,410,185,198],'3-6':[386,410,386,409],
  '3-7':[386,332,548,480]
 }
 const [x,y,end,tag]=route[i+'-'+j]
 const line=(l,h,w,k)=>{if(!w||!k)return;const n=el('i','skw-link'+(met?' met':''),links);n.style.setProperty('--tone',t);place(n,l,h,w,k)}
 const v=(xx,y1,y2)=>line(xx-1,Math.min(y1,y2),2,Math.abs(y2-y1))
 line(a.x+25,a.y-1,x-a.x-25,2);v(x,a.y,y);line(x,y-1,end-x,2);v(end,y,b.y)
 const active=j!==7||overview||eligible(job,state[side].a,state[side].b,7)
 const arrow=el('i','skw-arrow d2-abs',links);arrow.style.color=t;place(arrow,b.x-38,b.y-5)
 const last=el('i','skw-link'+(met&&active?' met':''),links);last.style.setProperty('--tone',t);place(last,end,b.y-1,b.x-25-end,2)
 const label=el('span','skw-link-lv'+(met?' met':''),links,'Lv. '+lv)
 label.dataset.link=i+'-'+j;place(label,tag,y-11,44,22)
 if(met)label.style.background=label.style.borderColor=t
}
function render(){
 const {a,b,saved}=state[side],used=sum(b)
 ui.points.textContent=overview?'คลาส 2  ·  30 แต้ม':'แต้มคงเหลือ '+(30-used)+' / 30'
 mode.textContent=overview?'ลองจัดแต้ม':'ดูทุกสกิล'
 stage.dataset.mode=overview?'all':'plan'
 ui.legend.querySelector('.skw-legend-note').textContent='ป้ายใต้สกิล · เงื่อนไข Warrior คลาส 1'
 links.replaceChildren()
 skills.forEach((s,i)=>{
  const n=nodes[i],ok=eligible(job,a,b,i)
  n.btn.dataset.state=overview||b[i]?'learned':ok?'ready':'locked'
  n.btn.classList.toggle('selected',pick===i)
  n.btn.classList.toggle('planned',!overview&&b[i]>saved[i])
  n.btn.setAttribute('aria-pressed',String(i===pick))
  n.lv.textContent=overview?'เต็ม '+s.max:b[i]?'Lv. '+b[i]:ok?'เรียนได้':'ล็อก'
  n.btn.title=[s.name,element[s.element].label,kinds[s.kind],n.lv.textContent].join(' · ')
  n.btn.setAttribute('aria-label',n.btn.title)
  n.gate.dataset.ok=overview?'':String(a[s.base]>=5)
  for(const [k,r] of s.needs)connect(k,i,r,overview||b[k]>=r)
 })
 const s=skills[pick],r=overview?1:b[pick],to=overview?s.max:Math.min(r+1,s.max)
 dt.ico.replaceChildren();dt.ico.dataset.state='learned';art(dt.ico,pick,'skw-node-ico');badge(dt.ico,s)
 dt.line.textContent=element[s.element].label;dt.name.textContent=s.name
 dt.kind.className='skw-tag d2-abs '+s.kind;dt.kind.textContent=kinds[s.kind]
 dt.lv.textContent=overview?'เต็ม '+s.max+' ระดับ':'Lv. '+r+' / '+s.max
 dt.pips.replaceChildren();for(let i=0;i<s.max;i++)el('i',i<(overview?s.max:r)?'on':'',dt.pips)
 dt.effect.textContent=s.desc;dt.facts.hidden=true
 dt.mana.textContent=s.mp?s.mp+' MP':'ไม่ใช้'
 dt.cooldown.textContent=s.cd?s.cd+' วิ':'ไม่มี'
 dt.cast.previousElementSibling.textContent='การใช้'
 dt.cast.textContent=s.kind==='passive'?'อัตโนมัติ':s.kind==='buff'?'ตัวเอง':job.weapon
 levels.replaceChildren()
 const h=el('div','skw-level-head',levels,'ผลตามระดับ')
 el('small','',h,'ค่าทดลอง · 1 แต้มต่อระดับ')
 const vals=el('div','skw-values',levels)
 function val(cls,title,str){const v=el('div','skw-value '+cls,vals);el('span','',v,title);for(const line of str.split('|'))el('b','',v,line)}
 val('',overview?'เริ่มต้น · Lv. 1':r?'ปัจจุบัน · Lv. '+r:'ยังไม่ได้เรียน',r?s.value(r):'—')
 val('next',overview||r===s.max?'สูงสุด · Lv. '+s.max:'ถัดไป · Lv. '+to,s.value(to))
 el('div','skw-level-head',levels,'ระดับสำคัญ')
 const bonus=el('div','skw-bonus-list',levels)
 for(const lv of [s.max===10?5:3,s.max]){
  const v=el('div','skw-bonus',bonus);v.dataset.state=!overview&&r>=lv?'active':'next'
  el('i','',v,!overview&&r>=lv?'✓':'✦');el('b','',v,'Lv. '+lv)
  el('span','',v,lv===5&&pick===7?(side?'เต็ม 5 ขั้น · 1,100% ATK':'คลั่งเต็ม · 1,000% ATK'):s.value(lv).replace('|',' · '))
  el('small','',v,lv===s.max?'สูงสุด':s.mp?s.mp+' MP':'ติดตัว')
 }
 dt.chain.replaceChildren()
 function req(base,n,lv){
  const met=(base?a:b)[n]>=lv
  const btn=el('button','skw-chain-item '+(!overview&&met?'done':''),dt.chain)
  if(base)old(btn,n);else art(btn,n)
  const col=el('span','',btn);el('b','',col,base?first[n].name:skills[n].name)
  el('span','',col,(base?'Warrior':'คลาส 2')+' Lv.'+lv)
  if(!overview)el('i','',btn,met?'✓':'–')
  btn.onclick=()=>base?openBase(n):select(n)
 }
 req(true,s.base,5);s.needs.forEach(([n,lv])=>req(false,n,lv))
 const ok=eligible(job,a,b,pick),other=sum(b.slice(0,7))
 ui.titleNeeds.textContent='เงื่อนไขการเรียน'+(pick===7?'  ·  ลงท่าอื่นคลาส 2 อย่างน้อย 15 แต้ม':'')
 dt.status.textContent=overview?'กดไอคอนเงื่อนไขเพื่อดูท่าที่ต้องเรียนก่อน':!ok?'ยังไม่ครบเงื่อนไข'+(pick===7?' · ลงท่าอื่นแล้ว '+other+' / 15 แต้ม':''):r===s.max?'อัปถึงระดับสูงสุดแล้ว':used===30?'ใช้แต้มครบแล้ว':'ใช้ไป '+used+' จาก 30 แต้ม · แผนทดลองในเครื่อง'
 dt.btn.disabled=!overview&&(!ok||r===s.max||used>=30)
 dt.btnMain.textContent=overview?'ทดลองจัดแต้ม':r===s.max?'เต็มระดับ':!ok?'ยังไม่ปลดล็อก':'เพิ่มเป็น Lv. '+to
 dt.btnCost.textContent=overview?'30 แต้ม':r===s.max?'':'+1 ระดับ · 1 แต้ม'
 ui.minus.disabled=overview||!r
 ui.reset.textContent=overview?'ดูพลังประจำตัว':'ล้างแผน'
 ui.confirm.textContent=overview?'ตรวจเงื่อนไข Warrior':'บันทึกแผนในเครื่อง'
 ui.confirm.disabled=false
}

function change(a,b){
 const old=sum(b)
 refund(job,a,b)
 if(old>sum(b)&&!confirm('ลดระดับแล้วสกิลต่อเนื่องจะถูกคืน '+(old-sum(b))+' แต้ม ยืนยันหรือไม่'))return false
 Object.assign(state[side],{a,b});render();return true
}
dt.btn.onclick=()=>{if(overview)return setMode();if(!dt.btn.disabled)state[side].b[pick]++;render()}
ui.minus.onclick=()=>{const {a,b}=state[side];const copy=b.slice();copy[pick]--;change(a,copy)}
ui.reset.onclick=()=>{if(overview)return power();state[side].b=blank();render()}
function modal(title,cls=''){
 const shade=el('div','shade as-frame',stage),box=el('section','popup '+cls,shade)
 ui.frame.inert=true;shade.style.top=(mobile()?Math.max(0,(scrollY-4)/zoom):0)+'px';if(mobile()){shade.style.height=(innerHeight/zoom)+'px';document.body.classList.add('dialog-open')};box.setAttribute('role','dialog');box.setAttribute('aria-label',title)
 const bar=el('div','bar',box);el('b','',bar,title)
 const close=el('button','skw-nav',bar,'ปิด ×')
 function done(){document.body.classList.remove('dialog-open');shade.remove();ui.frame.inert=false;nodes[pick].btn.focus()}
 close.onclick=done;close.focus({preventScroll:true})
 shade.onclick=e=>{if(e.target===shade)done()};shade.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();done()}else if(e.key==='Tab'){const bs=[...shade.querySelectorAll('button:enabled')];if(e.shiftKey&&e.target===bs[0]){e.preventDefault();bs.at(-1).focus()}else if(!e.shiftKey&&e.target===bs.at(-1)){e.preventDefault();bs[0].focus()}}}
 return {box,done}
}

function power(){
 const {box}=modal(job.system+' · พลังประจำอาชีพ','small')
 const row=el('div','fracture',box);art(row,side?6:3,'large')
 el('p','',row,'ได้รับฟรีเมื่อเปลี่ยนอาชีพเป็น '+job.name+' · '+job.gain)
 const g=el('div','tiers',box)
 for(const t of job.tiers)el('div','',g,t)
 el('p','',box,job.use)
}
function openBase(focus){
 const {box,done}=modal('Warrior · คลาส 1','base')
 let a=state[side].a.slice()
 const note=el('p','',box),grid=el('div','bases',box),items=[]
 for(const [i,f] of first.entries()){
  const r=el('div','baseRow'+(i===focus?' chosen':''),grid);old(r,i)
  const info=el('div','',r);el('b','',info,f.name);const lim=el('small','',info)
  const dec=el('button','',r,'−'),v=el('span','',r),inc=el('button','',r,'+')
  for(const [btn,by] of [[dec,-1],[inc,1]]){
   btn.setAttribute('aria-label',(by===1?'เพิ่ม':'ลด')+f.name)
   btn.onclick=()=>{
    const c=a.slice();c[i]+=by
    const failed=c.findIndex((x,j)=>x&&!validFirst(c,j))
    if(failed>=0){note.textContent='ต้องลด '+first[failed].name+' ก่อนจึงจะลด '+f.name+' ได้';return}
    a=c;refresh()
   }
  }
  items.push(()=>{v.textContent=a[i];inc.disabled=a[i]===f.max||sum(a)>=58||!validFirst(a,i);dec.disabled=!a[i]
   lim.textContent=f.requires?first.find(q=>q.id===f.requires).name+' Lv.5':'เรียนได้ทันที'
   lim.style.color=validFirst(a,i)?'#326745':'#a23922'
  })
 }
 const controls=el('div','controls',box)
 el('button','skw-reset',controls,'ล้างแต้ม').onclick=()=>{a=a.map(()=>0);refresh()}
 el('button','skw-reset',controls,'ชุดขั้นต่ำ 40 แต้ม').onclick=()=>{a=template(skills);refresh()}
 const apply=el('button','skw-confirm',controls,'ใช้กับแผนคลาส 2')
 apply.onclick=()=>{if(change(a,state[side].b.slice())){done();overview=false;render()}}
 function refresh(){items.forEach(f=>f());note.textContent=job.name+' · Warrior เหลือ '+(58-sum(a))+' / 58 แต้ม  ·  '+(focus!==undefined?'ท่าที่เลือกต้องใช้ '+first[focus].name+' Lv.5':'ชุดขั้นต่ำเปิดเงื่อนไขคลาส 1 ครบทุกท่า')}refresh()
}
ui.confirm.onclick=()=>{
 if(overview)return openBase()
 const {a,b}=state[side]
 try{localStorage.setItem('w2-v1-'+job.key,JSON.stringify({a,b}));state[side].saved=b.slice();render();dt.status.textContent='บันทึกแผน '+job.name+' ในเครื่องแล้ว'}catch{dt.status.textContent='เบราว์เซอร์ปิดการบันทึก แผนใช้ได้ระหว่างเปิดหน้านี้'}
}
document.onkeydown=e=>{if(e.key==='Escape'&&!ui.frame.inert)(ui.frame.hidden?open:ui.head.querySelector('.d2-close')).click()}
let zoom
function mobile(){return innerWidth<840&&innerHeight>innerWidth}
function fit(){
 const m=mobile()
 document.body.classList.toggle('stack',m)
 zoom=m?(innerWidth-8)/780:Math.min((innerWidth-16)/1264,(innerHeight-16)/680,1.65)
 stage.style.transform=(m?'':'translate(-50%,-50%) ')+'scale('+zoom+')'
 document.body.style.height=m?(zoom*1690+8)+'px':'100vh'
}
window.onresize=fit
window.onhashchange=()=>{document.body.classList.remove('dialog-open');document.querySelector('.shade')?.remove();ui.frame.inert=false;mount()}
fit();mount();document.fonts.ready.then(render)
