import {state,panel,field,length,latch,sets,swap,choices,slots} from './stage.mjs'
async function start(){
 const $=id=>document.getElementById(id),img={}
 await Promise.all(Object.entries(embedded).map(async ([name,src])=>{
   const im=new Image();im.src=src;await im.decode();img[name]=im
 }))
 await document.fonts.load('600 20px Prompt')
 const view=$('view'),c=view.getContext('2d'),r=$('row').getContext('2d')
 const s=state(),selectors=[]
 s.calm=matchMedia('(prefers-reduced-motion: reduce)').matches
 let playing=!s.calm,native=false,slow=false,last=performance.now(),hold=0
 const names=['หมวก','เสื้อ','กางเกง','มือขวา','มือซ้าย','แฟชั่น']
 function paint(){
   if(native)field(r,img,s,560)
   else panel(c,img,s)
   $('counter').textContent=(s.ms/1000).toFixed(3)+' s'
   $('time').max=length[s.mode];$('time').value=s.ms
   view.dataset.review=[s.mode,Math.round(s.ms),s.side,+playing,+slow,s.pair.mage['right-hand'],s.pair.mage['left-hand'],s.emitted].join('/')
 }
 function sync(){
   for(const [el,id,slot] of selectors)el.value=s.pair[id][slot]
   for(const [key,value] of Object.entries({idle:s.mode==='idle',walk:s.mode==='walk',cast:s.mode==='cast',slow,fx:s.fx,guide:s.guide,scale:native,turn:s.side<0})){
     $(key).setAttribute('aria-pressed',value)
   }
   $('play').textContent=playing?'หยุดภาพ':'เล่น'
   $('hint').textContent=s.mode==='cast'?(s.pair.mage['right-hand']==='staff'?'ท่าโจมตีของ Mage · เลื่อนแถบเวลาเพื่อตรวจมือและตำรา':'ลองชุดบนท่าเดิม · สวมคทาในมือขวาเพื่อปล่อยเวท'):'เปลี่ยนทีละช่อง หรือกด ⇄ เพื่อแลกชิ้นเดียวกันระหว่างสองอาชีพ'
   paint()
 }
 for(const [i,slot] of slots.entries()){
   const label=document.createElement('label')
   label.htmlFor='mage-'+slot;label.textContent=names[i];$('gear').append(label)
   for(const id of ['mage','warrior']){
     const sel=document.createElement('select')
     sel.id=id+'-'+slot;sel.setAttribute('aria-label',names[i]+' '+id)
     for(const [value,text] of Object.entries(choices[slot]))sel.add(new Option(text,value))
     sel.onchange=()=>{s.pair[id][slot]=sel.value;sync()}
     $('gear').append(sel);selectors.push([sel,id,slot])
   }
   const button=document.createElement('button')
   button.id='swap-'+slot;button.title='สลับ'+names[i];button.setAttribute('aria-label',button.title)
   button.textContent='⇄';button.onclick=()=>{swap(s.pair,[slot]);sync()};$('gear').append(button)
 }
 $('swap').onclick=()=>{swap(s.pair);sync()}
 $('reset').onclick=()=>{s.pair=sets();sync()}
 $('clear').onclick=()=>{for(const key of slots)for(const item of Object.values(s.pair))item[key]='none';sync()}
 $('scale').onclick=()=>{
   native=!native;document.querySelector('.stage').classList.toggle('native',native);sync()
   if(native)$('native').scrollLeft=Math.max(0,(560-$('native').clientWidth)/2)
 }
 $('turn').onclick=()=>{s.side*=-1;sync()}
 for(const key of ['guide','fx'])$(key).onclick=()=>{s[key]=!s[key];sync()}
 function step(ms){
   const previous=s.ms;s.ms=Math.max(0,Math.min(length[s.mode],ms));latch(s,previous);hold=0
 }
 function select(mode,t=0,run=true){
   s.mode=mode;s.ms=0;s.emitted=null;step(t);playing=run;last=performance.now();sync()
 }
 for(const key of Object.keys(length))$(key).onclick=()=>select(key)
 $('release').onclick=()=>select('cast',500,false)
 $('play').onclick=()=>{if(!playing&&s.ms>=length[s.mode])step(0);playing=!playing;last=performance.now();sync()}
 $('slow').onclick=()=>{slow=!slow;sync()}
 $('time').oninput=e=>{playing=false;step(+e.target.value);sync()}
 document.onkeydown=e=>{
   if(e.target.matches('select,input')||e.altKey||e.ctrlKey||e.metaKey)return
   if(['ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault();playing=false;step((Math.round(s.ms*.06)+(e.key==='ArrowLeft'?-1:1))/.06);sync()
   }else if(e.key==='r')$('release').click()
 }
 function tick(now){
   const delta=Math.max(0,Math.min(80,now-last));last=now
   if(playing){
    if(s.ms>=length[s.mode]){
     hold+=delta
     if(s.mode!=='cast'||hold>=380)step(0)
    }else step(s.ms+delta*(slow?.25:1))
    paint()
   }
   requestAnimationFrame(tick)
 }
 sync();requestAnimationFrame(tick)
}
start()