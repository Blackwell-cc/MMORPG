import {draw,presets,order} from './fit.mjs'
const items=window.fittings, img={}
async function start(){
 const paths={face:'../../art/final/warrior-v8/idle.png',parts:'../../art/raw/warrior-v2/rig.png',shadow:'../../art/final/warrior-v8/shadow.png',...Object.fromEntries(items.map(a=>[a.id,a.icon]))}
 await Promise.all(Object.entries(paths).map(async([id,src])=>{const im=new Image();im.src=src;await im.decode();img[id]=im}))
const $=q=>document.querySelector(q)
const names=['ศีรษะ','ลำตัว','ขา','มือขวา','มือซ้าย']
const cnvs=[...document.querySelectorAll('canvas')]
const get=id=>items[id-1]
const first=items.find(a=>a.catalogKey===new URL(location.href).searchParams.get('item'))
let kit=first?[...presets[0]]:[...presets[4]],side=1,selected=first?.id??16
if(first)kit[order.indexOf(first.slot)]=selected
const button=(label,fn)=>{const b=document.createElement('button');b.innerHTML=label;b.onclick=fn;return b}
const badge=(a,size)=>GearUI.badge(a,a.pool==='mapRare'&&$('#grade').value==='common'?'uncommon':$('#grade').value,size)
function render(){
 const total={}
 for(const [i,canvas] of cnvs.entries()){
   const ctx=canvas.getContext('2d')
   ctx.clearRect(0,0,canvas.width,canvas.height)
   draw(ctx,img,i?'mage':'warrior',kit,side)
 }
 const active=document.activeElement?.dataset.key
 $('#slots').replaceChildren()
 kit.forEach((id,i)=>{
   const a=get(id)
   if(a)for(const [stat,n] of Object.entries(a.stats))total[stat]=(total[stat]||0)+n
   const b=button((id?badge(a,52):'<em>−</em>')+'<small>'+names[i]+'</small>',()=>{kit[i]=0;selected=id;render()})
   b.disabled=!id;b.dataset.key='slot-'+i;b.title=id?'ถอด '+a.name:'ช่องว่าง'
   $('#slots').append(b)
 })
 $('#count').textContent=kit.filter(Boolean).length+' / 5'
 $('#stats').innerHTML=Object.entries(total).filter(([,v])=>v).map(([s,n])=>'<span>'+s.toUpperCase()+' +'+n+'</span>').join('')||'<small>ยังไม่มีค่าพื้นฐานของชิ้นที่เลือก</small>'
 $('#options').replaceChildren()
 for(const a of [...items].sort((a,b)=>a.minLevel-b.minLevel||a.id-b.id)){
   const on=kit.includes(a.id)
   const b=button(badge(a,53)+'<span class="name">'+a.name+'<small>'+(on?'✓ ':'')+a.source+'</small></span>',()=>{
     kit[order.indexOf(a.slot)]=a.id;selected=a.id;render()
   })
   b.dataset.key='item-'+a.id;b.className=(on?'on ':'')+(a.id===selected?'selected':'')
   b.setAttribute('aria-pressed',on);$('#options').append(b)
 }
 const a=get(selected)
 $('#detail').innerHTML=a?'<div class="row"><strong>'+a.name+' · Lv.'+a.minLevel+'</strong><small>'+names[order.indexOf(a.slot)]+' · '+a.source+'</small></div><p>'+a.description+'</p><div class="gold">'+(Object.entries(a.stats).filter(([,v])=>v).map(([s,n])=>s.toUpperCase()+' +'+n).join('　')||'ยังไม่ระบุโบนัสพื้นฐาน')+'</div>':'เลือกไอคอนเพื่อดูที่มาและภาพเมื่อสวม'
 document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',presets[Number(b.dataset.preset)].join()===kit.join()))
 if(active)$('[data-key="'+active+'"]')?.focus({preventScroll:true})
}
for(const [title,i] of [['นักเดินทาง',4],['ริมธาร',1],['ดงเมเปิล',2],['โคมปากโพรง',3],['คืนชุดฐาน',0]]){
 const b=button(title,()=>{kit=[...presets[i]];selected=kit[3];render()})
 b.dataset.preset=i;$('nav').append(b)
}
$('#grade').onchange=render;$('#flip').onclick=()=>{side=-side;render()};render()
document.body.dataset.ready='true'
}
start()
