import {initial,ids,names,slots,defaults,prepare,actor,swap,screen} from './stage.mjs'
const el=id=>document.getElementById(id)
const img={},s=initial(),cards={},controls={}
const hidden=['head','back','shoulders','left-hand','right-hand','fashion']
let selected='mage',field=false,plain=false
function draw(){
 el('lineup').classList.toggle('field',field)
 for(const id of ids){
  const card=cards[id],cv=card.firstChild,side=s.side
  card.setAttribute('aria-pressed',selected===id)
  const width=card.getBoundingClientRect().width
  const scale=Math.max(1.5,window.devicePixelRatio||1)
  cv.width=Math.ceil(width*scale);cv.height=Math.ceil(cv.width*574/410)
  const c=cv.getContext('2d',{willReadFrequently:true}),kit={...s.kits[id]}
  if(plain)for(const key of hidden)kit[key]='none'
  const k=field?screen*Math.min(1,width/100)*scale:cv.width/410
  const center=(kit['right-hand']==='staff'?22:0)*side
  actor(c,img,id,kit,cv.width/2+center*k,field?cv.height*.52+230*k:cv.height-37*k,k,side)
 }
 el('turn').setAttribute('aria-pressed',s.side<0)
 el('turn').textContent=s.side>0?'หันซ้าย':'หันขวา'
 el('plain').setAttribute('aria-pressed',plain)
 el('plain').textContent=plain?'แสดงของถือและผ้าคลุม':'ดูเฉพาะชุด'
 el('field').setAttribute('aria-pressed',field)
 el('field').textContent=field?'ภาพขยาย':'กล้อง 100%'
 for(const [key,control] of Object.entries(controls))control.value=s.kits[selected][key]
 el('name').textContent=names[selected]
}
function refresh(message=''){draw();el('status').textContent=message}
async function setup(){
 await Promise.all(Object.entries(window.artSources).map(async ([k,src])=>{
  const item=new Image();item.src=src;await item.decode();img[k]=item
 }))
 img.tailor=prepare(img)
 for(const id of ids){
  const button=document.createElement('button'),label=document.createElement('b')
  button.className='hero';button.id=id;label.textContent=names[id]
  button.append(document.createElement('canvas'),label)
  button.onclick=()=>{selected=id;refresh()}
  cards[id]=button;el('lineup').append(button)
 }
 for(const [k,[name,opts]] of Object.entries(slots)){
  const label=document.createElement('label'),select=document.createElement('select')
  label.textContent=name;select.id='slot-'+k
  for(const [key,title] of Object.entries(opts))select.add(new Option(title,key))
  select.onchange=()=>{
   if(hidden.includes(k))plain=false
   s.kits[selected][k]=select.value;refresh()
  }
  controls[k]=select;label.append(select);el('slots').append(label)
 }
 for(const id of ['mage','warrior'])el('swap-'+id).onclick=()=>{
  swap(s.kits,'archer',id);plain=false;refresh('สลับชุด Archer กับ '+names[id]+' แล้ว')
 }
 el('restore').onclick=()=>{s.kits[selected]={...defaults[selected]};plain=false;refresh()}
 el('reset').onclick=()=>{Object.assign(s,initial());field=false;plain=false;refresh()}
 el('field').onclick=()=>{field=!field;refresh(field?'ขนาดจำลองที่กล้องเกม 100% บนภาพฉากตัวอย่าง':'')}
 el('turn').onclick=()=>{s.side*=-1;refresh()}
 el('plain').onclick=()=>{plain=!plain;refresh(plain?'ซ่อนหมวก ผ้าคลุม ของถือ เครื่องหลังและแฟชั่นชั่วคราว':'')}
 refresh()
 new ResizeObserver(draw).observe(el('lineup'))
}
setup().catch(e=>{el('status').textContent='โหลดภาพไม่สำเร็จ กรุณาเปิดไฟล์ฉบับเต็ม';console.error(e)})
