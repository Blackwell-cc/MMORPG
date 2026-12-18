import {wardrobe} from './wardrobe.mjs'
async function start(){
 const kit=await wardrobe()
 window.kit=kit
 const states=[{body:kit.options.body},{legs:kit.options.legs},kit.options]
 const titles=['เฉพาะเสื้อ','เฉพาะกางเกง','เสื้อและกางเกง']
 const names=['Warrior','Mage']
 await document.fonts.load('24px Prompt')
 function draw(cv,id,items,band,zoom){
   const c=cv.getContext('2d',{willReadFrequently:true})
   c.reset()
   c.save()
   c.translate(cv.width/2,cv.height*(zoom?1.46:.925))
   const k=cv.height*(zoom?.00425:.0019)
   c.scale(k,k)
   kit.draw(c,id,items,band);c.restore()
 }
 const el=s=>document.querySelector(s)
 const comparison=el('#compare')
 for(const [i,title] of titles.entries()){
   const col=document.createElement('section')
   col.innerHTML='<h2>'+title+'</h2>'
   for(const id of names){
     const frame=document.createElement('figure')
     frame.innerHTML='<canvas width="848" height="1016"></canvas><figcaption>'+id+'</figcaption>'
     draw(frame.querySelector('canvas'),id,states[i],true,false)
     col.append(frame)
   }
   comparison.append(col)
 }
 const buttons=[...document.querySelectorAll('[data-slot]')]
 let band=true,zoom=false
 const current={...kit.options}
 const controls=document.querySelectorAll('#pair canvas')
 const update=()=>{
   controls.forEach((cv,id)=>draw(cv,names[id],current,band,zoom))
   buttons.forEach(btn=>{
     const on=!!current[btn.dataset.slot]
     btn.setAttribute('aria-pressed',on)
     btn.querySelector('b').textContent=on?'สวมอยู่':'ถอดแล้ว'
   })
   el('#band').setAttribute('aria-pressed',band)
   el('#zoom').setAttribute('aria-pressed',zoom)
   el('#status').textContent=(current.body?'เสื้อ 03 พร้อมเข็มขัด':'เสื้อกล้ามฐาน')+'  +  '+(current.legs?'กางเกง 03':'กางเกงสีทราย')
 }
 buttons.forEach(btn=>btn.onclick=()=>{
    const k=btn.dataset.slot
    if(current[k])delete current[k]
    else current[k]=kit.options[k]
    update()
 })
 el('#reset').onclick=()=>{for(const k of ['body','legs'])delete current[k];update()}
 el('#both').onclick=()=>{Object.assign(current,kit.options);update()}
 el('#zoom').onclick=()=>{zoom=!zoom;update()}
 el('#band').onclick=()=>{band=!band;update()}
 update()
 window.ready=true
}
start().catch(e=>window.failed=e.stack)
