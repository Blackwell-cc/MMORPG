const W=SKILL_WINDOW,stage=document.querySelector('main')
const TH={skills:{close:'ปิดผัง',mana:'มานา',needsTitle:'เงื่อนไขการเรียน',kinds,legendLearned:'เรียนแล้ว',legendReady:'เรียนได้',legendLocked:'ยังไม่ครบเงื่อนไข',legendNote:'เส้นเชื่อมระบุระดับที่ต้องมี'}}
function el(tag,cls,parent,text){const n=document.createElement(tag);n.className=cls;parent.append(n);if(text!==undefined)n.textContent=text;return n}
function place(n,x,y,w,h){Object.assign(n.style,{left:x+'px',top:y+'px',width:w?w+'px':'',height:h?h+'px':''})}
function img(url,cls,p){const i=el('img',cls,p);i.alt='';if(url)i.src=url;return i}
const dial=gfx.dial,D2_CREST=gfx.crest,D2_CLOSE=gfx.close,v109Art=k=>gfx[k],windowPicture=(src,i)=>i.src=src
const D2_BOARD_IMAGE=()=>'none',keepInside=()=>{},setD2ConfirmArt=()=>{}
const open=el('button','reopen',stage,'เปิดผังสกิล Gale Dancer')
const ui=createSkillFrame(stage,'ผังสกิลนักฆ่า','Gale Dancer · คลาส 2',()=>{ui.frame.hidden=true;open.hidden=false;open.focus()})
open.hidden=true;open.onclick=()=>{open.hidden=true;ui.frame.hidden=false;nodes[pick].btn.focus()}
ui.frame.classList.add('as-frame','assassin-board');ui.frame.style.left=ui.frame.style.top='0'
const {board,head,dt,links,levels}=ui
const fit=()=>{stage.style.transform='translate(-50%,-50%) scale('+Math.min((innerWidth-16)/stage.offsetWidth,(innerHeight-16)/stage.offsetHeight,1.6)+')'}
fit();window.onresize=fit
let pick=2,overview=true,baseRanks=firstPreset.slice(),plan=empty(),saved=empty()
const mode=el('button','skw-nav d2-abs',head)
place(mode,519,12,126,40)
ui.summary.style.fontSize='14px';ui.summary.onclick=()=>openBase();ui.summary.textContent='Assassin คลาส 1 ›';place(ui.summary,654,12,143,40)
ui.career.dataset.control='wings';mode.dataset.control='plan';ui.summary.dataset.control='base';ui.career.textContent='ปีกวายุ ›';ui.career.onclick=wings
function setMode(){overview=!overview;render()}
mode.onclick=setMode
function art(p,i,cls='mini'){const icon=el('span','gale '+cls,p);icon.style.backgroundPosition=(i%4*100/3)+'% '+(i<4?0:100)+'%';return icon}
function old(p,i){const n=el('span','as-art',p);const cell=first[i][0];n.style.backgroundSize='500% 300%';n.style.backgroundPosition=cell%5*25+'% '+Math.floor(cell/5)*50+'%';return n}
function badge(p,s){
 for(const k of s.types){
  const m=el('span','as-element',p)
  m.dataset.element=k;m.title=elementNames[k]
  m.innerHTML='<svg viewBox="0 0 24 24">'+marks[k]+'</svg>'
 }
}
const pos=[[101,104],[101,263],[338,179],[101,440],[338,47],[338,325],[615,440],[615,230]]
const hero=img(gfx.hero,'hero d2-abs',board);place(hero,522,12,188,164)
for(const [y,headline] of [[15,'วายุและเงา'],[366,'เร่งจังหวะ']]){
 const title=el('b','heading d2-abs',board,headline);place(title,21,y,171,33)
}
const nodes=skills.map((s,i)=>{
 const [x,y]=pos[i],n=createSkillNode(board,'gale-'+i,s.name,s.kind,x,y)
 art(n.btn,i,'skw-node-ico');badge(n.btn,s)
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
 '0-4':[210,47,240,229], '0-2':[210,151,267,221],
 '1-2':[210,207,267,221], '1-5':[210,325,240,228],
 '3-6':[210,440,450,367], '2-7':[455,179,522,464],
 '3-7':[465,264,522,470]
 }[i+'-'+j]
 const tone=i===0?'#087989':i===1?'#744298':'#915e24'
 const met=overview||plan[i]>=lv
 function line(l,t,w,h,on=met){
  if(!w||!h)return
  const n=el('i','skw-link'+(on?' met':''),links);n.style.setProperty('--tone',tone);place(n,l,t,w,h)
 }
 const v=(x,y1,y2)=>line(x-1,Math.min(y1,y2),2,Math.abs(y2-y1))
 line(a.x+25,a.y-1,x-a.x-25,2);v(x,a.y,y);line(x,y-1,end-x,2);v(end,y,b.y)
 if(skills[j].needs[0][0]===i){
   line(end,b.y-1,b.x-25-end,2,overview||valid(baseRanks,plan,j))
   const arrow=el('i','skw-arrow d2-abs',links);arrow.style.color=tone;place(arrow,b.x-38,b.y-5)
 }
 const label=el('span','skw-link-lv'+(met?' met':''),links,'Lv. '+lv)
 label.dataset.link=i+'-'+j;place(label,tag,y-11,44,22)
 label.style.zIndex='1';if(met)label.style.background=label.style.borderColor=tone
}
function select(i){pick=i;render()}
function render(){
 const used=sum(plan)
 ui.points.textContent=overview?'แต้มคลาส 2  ·  30 แต้ม':'แต้มสกิลคงเหลือ '+(30-used)
 mode.textContent=overview?'ลองจัดแต้ม':'ดูทุกสกิล'
 ui.sub.textContent='Gale Dancer · คลาส 2'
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
 dt.effect.textContent=s.desc;if(s.wing)el('b','wingEffect',dt.effect,'ปีกผลิบาน · '+s.wing);dt.facts.hidden=true
 dt.mana.textContent=overview&&s.mp&&s.mp[0]!==s.mp[1]?s.mp.join('–')+' MP':s.mana(to)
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
 el('b','',name,s.base.length>1?(pick===7?'ท่าใหญ่ 1 สาย':'ท่าหมู่ทั้งคู่'):first[s.base[0]][1])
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
 dt.status.textContent=pick===7?'ต้องใช้ 15 แต้มในท่าอื่น · พายุมีด หรือ ราตรีไร้เสียง Lv.1':pick===2?'ต้องมี คมวายุวน และ คมเงาไขว้ Lv.5':overview?'เลือกเงื่อนไขเพื่อดูท่าที่ต้องเรียนก่อน':!ok?'ยังไม่ครบเงื่อนไขด้านบน':r===s.max?'อัปถึงระดับสูงสุดแล้ว':used===30?'ใช้แต้มครบแล้ว':'ใช้ไป '+used+' จาก 30 แต้ม · แผนทดลองในเครื่อง'
 dt.btn.disabled=!overview&&(!ok||r===s.max||used>=30)
 dt.btnMain.textContent=overview?'ทดลองจัดแต้ม':r===s.max?'ระดับสูงสุดแล้ว':'เพิ่มเป็น Lv. '+to
 dt.btnCost.textContent=overview?'30 แต้ม':r===s.max?'':'+1 ระดับ · 1 แต้ม'
 ui.minus.disabled=overview||!r
 ui.reset.textContent=overview?'ดูคอมโบ':'ล้างแผน'
 ui.confirm.textContent=overview?'ตรวจเงื่อนไข Assassin':'บันทึกแผนในเครื่อง'
 ui.confirm.disabled=false
}
function prune(a,b){
 for(let i=0;i<a.length;i++)if(!validFirst(a,i))a[i]=0
 for(let i=0;i<b.length;i++)if(!valid(a,b,i))b[i]=0
}
function change(a,b){
 const old=sum(b);prune(a,b)
 if(old>sum(b)&&!confirm('ลดระดับนี้แล้วสกิลต่อเนื่องจะถูกคืน '+(old-sum(b))+' แต้ม ดำเนินการต่อหรือไม่'))return
 baseRanks=a;plan=b;render()
}
dt.btn.onclick=()=>{if(overview)return setMode();plan[pick]++;render()}
ui.minus.onclick=()=>{const b=plan.slice();b[pick]--;change(baseRanks.slice(),b)}
ui.reset.onclick=()=>{if(overview)return motion();plan=empty();render()}
function modal(title,cls=''){
 const shade=el('div','shade as-frame',stage),box=el('section','popup '+cls,shade)
 ui.frame.inert=true;box.setAttribute('role','dialog');box.setAttribute('aria-label',title)
 box.setAttribute('aria-modal','true');const bar=el('div','bar',box);el('b','',bar,title)
 const close=el('button','skw-nav',bar,'ปิด ×')
 function done(){shade.remove();ui.frame.inert=false;nodes[pick].btn.focus()}
 close.onclick=done;close.focus()
 shade.onclick=e=>{if(e.target===shade)done()};shade.onkeydown=e=>{if(e.key==='Escape'){e.stopPropagation();done()}}
 return {box,done}
}
function wings(){
 const {box,done}=modal('ปีกวายุ · Gale Wings','small wingInfo')
 const row=el('div','wings',box);art(row,6,'large')
 el('p','',row,'ฟันปกติครบชุดหรือโจมตีด้วยสกิลคลาส 1 หรือ 2 ได้ขนนก 1 ใบต่อชุดที่โดน ไม่คิดแยกตามจำนวนเป้าหมาย')
 const phases=el('div','tiers',box)
 for(let i=0;i<3;i++){
  const step=el('div','phase',phases)
  const plume=el('span','plume',step)
  for(let j=0;j<=i;j++)el('i','',plume)
  el('b','',step,['ขนนก 1 ใบ','ขนนก 2 ใบ','ปีกผลิบาน'][i])
 }
 el('p','',box,'ครบ 3 ใบ ท่าหลักหรือท่าใหญ่คลาส 2 ครั้งถัดไปใช้ขนนกทั้งหมดเพื่อเสริมพลัง เลือกท่าเพื่อดูรายละเอียด')
 el('p','combo',box,'ฉีกตัวทิ้งเงา → ขึงด้าย → โฉบตัดฝูง → บีบกรงปิดฉาก')
 const options=el('div','options',box)
 for(const s of skills.filter(s=>s.wing)){
   const b=el('button','option',options)
   art(b,s.id);const col=el('span','',b);el('b','',col,s.name);el('small','',col,s.wing)
   b.onclick=()=>{done();select(s.id);nodes[s.id].btn.focus()}
 }
 el('p','hint',box,'ขนนกอยู่กับตัวแม้เปลี่ยนเป้า ท่าที่ใช้ขนนกจะไม่สะสมซ้ำ หยุดตี 10 วิ จะสลายทีละใบทุก 3 วิ')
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
 el('button','skw-reset',controls,'ลม + มืด').onclick=()=>{a=firstPreset.slice();refresh()}
 const apply=el('button','skw-confirm',controls,'ใช้กับแผนคลาส 2')
 apply.onclick=()=>{done();overview=false;change(a,plan.slice())}
 function refresh(){items.forEach(f=>f());note.textContent='แต้มทดลองคงเหลือ '+(58-sum(a))+' / 58   ·   '+(focus?focus.base.map(j=>first[j][1]).join(focus.id===7?' หรือ ':' และ ')+' Lv.'+(focus.id===7?1:5):'ปรับระดับสกิลต้นทาง')}refresh()
}
document.onkeydown=e=>{if(e.key==='Escape'&&!ui.frame.inert)(ui.frame.hidden?open:ui.head.querySelector('.d2-close')).click()}
const key='upclass-gale-plan-02'
try{
 const p=JSON.parse(localStorage.getItem(key))
 if(p&&[p.a,p.b].every((v,j)=>Array.isArray(v)&&v.length===(j?8:15)&&sum(v)<=(j?30:58)&&v.every((x,i)=>Number.isInteger(x)&&x>=0&&x<=(j?skills[i].max:first[i][2])))){
  prune(p.a,p.b);baseRanks=p.a;plan=p.b;saved=plan.slice()
 }
}catch{}
render();document.fonts.ready.then(render);nodes[pick].btn.focus({preventScroll:true,focusVisible:false})
ui.confirm.onclick=()=>{
 if(overview)return openBase()
 try{localStorage.setItem(key,JSON.stringify({a:baseRanks,b:plan}));saved=plan.slice();render();dt.status.textContent='บันทึกแผนทดลองในเครื่องแล้ว'}catch{dt.status.textContent='เบราว์เซอร์ปิดการบันทึก แผนใช้ได้ระหว่างเปิดหน้านี้'}
}
