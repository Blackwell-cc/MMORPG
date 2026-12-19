import {dress} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs'
import {evaluate} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs'
import {oak} from '../../packages/client/src/art/world/outfit03.mjs'
import {hood} from '../../packages/client/src/art/world/codex/mage/mage.mjs'
// Relative to the V8 portrait origin, (147,187) at the V99g neck.
// Offset, scale, trailing hair cut (drawn behind the torso), lower section used for tucked hair.
const settings={
 M01:[2,-28,.65,.597,172],
 M02:[-2,-44,.68,.62,170],
 M03:[10,-26,.67,.63,161],
 M04:[-8,-24,.68,.645,161],
 M05:[9,-28,.64,.60,171],
 M06:[15,-30,.64,.596,158],
 M07:[-24,-12,.714,.642,159,80],
 M08:[2,-3,.68,.636,158],
 M09:[-12,-16,.686,.644,155],
 F01:[-1,-15,.685,.612,170],
 F02:[16,-18,.681,.613,165],
 F03:[22,-16,.636,.576,158],
 F04:[-14,-6,.835,.635,166],
 F05:[-23,-8,.735,.685,157,83],
 F06:[8,-6,.727,.617,166],
 F07:[-3,1,.767,.676,162],
 F08:[-21,-14,.778,.68,167],
 F09:[-2,-10,.756,.628,165]
}
const styles=Object.keys(settings)
const names=['นักผจญภัย','แสกกลาง','ครอปสั้น','เสยเปิดหน้าผาก','ซอยฟู','วูล์ฟคัต','หางม้าสูง','ยาวประบ่า','มวยรวบตึง','พิกซี','บ๊อบหน้าม้า','ประบ่าปลายสะบัด','ยาวตรง','หางม้าลอนสูง','ลอนยาว','เปียข้าง','มวยสูง','แกละคู่']
const art={},parts={},$=s=>document.getElementById(s)
function canvas(w,h){const t=document.createElement('canvas');t.width=w;t.height=h;return t}
function path(c,d,col,edge,width=2.6){
 const p=new Path2D(d);c.fillStyle=col;c.fill(p)
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
}
function clip(c,d,fn){c.save();c.clip(new Path2D(d));fn();c.restore()}
function shade(c,y,h,colors){const g=c.createLinearGradient(0,y,0,h);colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g}
// Keep source RGBA values and assign each pixel to exactly one skinning layer.
// Front, sides and crown can be hidden independently without painting over the artwork.
function split(id){
 const [dx,dy,sx,sy,cut,tail]=settings[id],t=canvas(418,418),c=t.getContext('2d')
 c.drawImage(art[id],0,0)
 const raw=c.getImageData(0,0,418,418),out={}
 for(const k of ['back','side','front','crown'])out[k]=new ImageData(418,418)
 for(let n=0;n<418*418;n++){
  const i=n*4,x=dx+n%418*sx,y=dy+Math.floor(n/418)*sy
  // Sweep the split along the outside of the skull. Long styles include their
  // nape and the far-side fall, tied styles keep the high tie on the rear piece.
  const inside= Math.max(0,1-((y-107)/86)**2)
  const contour=157-89*Math.sqrt(inside)
  const tied=tail && x<contour+8 && x<120 && y<162
  const rear=tied || y>cut+Math.max(0,8-(Math.abs(x-165)/6))
    || (y>111&&x<contour-6) || (y>116&&x>235-0.23*(y-116))
    || (id==='F07'&&x<123&&y>166)
  const crown=y<57+.0022*(x-177)**2
  const part=rear?'back':crown?'crown':x<116+.15*(y-82)||x>223-.06*(y-85)?'side':'front'
  out[part].data.set(raw.data.subarray(i,i+4),i)
 }
 for(const [k,data] of Object.entries(out)){
  const layer=canvas(418,418);layer.getContext('2d').putImageData(data,0,0);out[k]=layer
 }
 return out
}
let features
function base(c,id){
 if(['M07','F04','F05','F06','F07','F03'].includes(id)){
  path(c,'M81 152 Q55 65 139 52 Q228 26 237 116 Q240 150 214 180 L100 161Z','#623021','#341a19',3)
 }
 const ink='#311918',skin=shade(c,80,179,['#df8f68','#ffd1b1','#ffdabd','#ffddc2'])
 path(c,'M94 151 Q74 92 110 63 Q155 30 199 72 Q225 93 222 142 L219 171 Q217 201 174 197 Q141 193 112 177Z',skin,ink,3)
 path(c,'M117 180 Q102 186 92 170 Q86 154 99 149 Q111 144 118 159 L119 172','#ffe1ca',ink,2.5)
 clip(c,'M93 161 Q95 149 109 153 L116 164 L120 175 L110 180 Q94 178 93 161',()=>c.drawImage(art.face,0,0))
 // Keep just the actual expressive features and avoid the original fringe.
 if(!features){
  features=canvas(270,211)
  const f=features.getContext('2d')
  f.filter='blur(2px)'
  const mask='M134 142 Q157 136 180 150 L182 176 L143 175Z M199 151 L217 141 L220 156 L217 175 L199 176Z M170 177 L196 175 L204 189 L173 193Z M196 164 L202 164 L202 175 L196 175Z'
  path(f,mask,'#111')
  f.filter='none';f.globalCompositeOperation='source-in';f.drawImage(art.face,0,0)
 }
 c.drawImage(features,0,0)
 path(c,'M142 129 Q164 130 179 148 Q156 133 142 129 M201 147 Q212 132 218 132Z',ink,ink,1.2)
}
function helmet(c){
 const ink='#372936',steel=shade(c,-195,-81,['#fff7e7','#c2bed2','#74748b','#4c4b62'])
 path(c,'M-99 -89 Q-98 -190 0 -190 Q100 -194 102 -95 Q-10 -112 -99 -72Z',steel,ink,3.4)
 path(c,'M-83 -80 L-82 -37 Q-81 -6 -44 -6 L-39 -23 Q-67 -24 -62 -83Z M84 -88 L86 -45 L77 -21 Q97 -21 98 -48 L97 -99Z',shade(c,-95,-10,["#594e60","#ccc5ce","#807781"]),ink,3)
 path(c,'M-20 -187 Q-3 -192 8 -190 Q41 -175 47 -102 L27 -102 Q25 -169 -20 -187Z',steel,ink,2)
 path(c,'M-101 -92 Q-41 -135 94 -116 L104 -98 Q-27 -112 -100 -69Z',shade(c,-126,-70,['#fff8ef','#9296b1','#5b556b']),ink,3)
 for(const [x,y] of [[-88,-88],[-34,-107],[36,-112],[86,-108]]){c.beginPath();c.arc(x,y,5,0,Math.PI*2);c.fillStyle='#fac058';c.fill();c.strokeStyle=ink;c.lineWidth=2;c.stroke()}
}
// Assemble adjoining PNG layers at native resolution before scaling, avoiding sampling seams.
const joined={}
function merge(id,keys){
 const key=id+keys.join('-')
 if(!joined[key]){
  const t=canvas(418,418),ctx=t.getContext('2d')
  for(const k of keys)ctx.drawImage(parts[id][k],0,0)
  joined[key]=t
 }
 return joined[key]
}
function hair(c,id,gear,behind){
 const [x,y,w,h,,tail]=settings[id],closed=gear>1
 const full=merge(id,behind || !closed ? ['back','side','front','crown'] : ['back','side','front'])
 const put=()=>c.drawImage(full,x,y,w*418,h*418)
 c.save();c.translate(-147,-187)
 if(behind){
  if(closed&&tail){
   c.translate(47,62);c.scale(.82,.76)
   clip(c,'M112 20 Q52 42 32 74 Q14 114 -44 145 L-60 370 H106Z',put)
  }else if(!tail || !closed){
   clip(c,closed?'M51 104 Q70 83 200 80 Q242 74 250 112 L315 210 V370 H-75 V208Z':'M-75 110 H318 V370 H-75Z',()=>c.drawImage(parts[id].back,x,y,w*418,h*418))
  }
 }else{
  base(c,id)
  const show=()=>{
   // Hair extends to the jaw and flows behind the shoulders. The braid falls on top.
   if(['F01','F02','F03','F04','F06','F07','F08','F09','M08'].includes(id)){
    clip(c,'M-65 -35 H320 V209 H220 Q222 175 222 156 Q223 146 221 132 L191 125 L165 130 L149 145 Q158 167 146 202 H-65Z',put)
   }
   else clip(c,'M-65 -35H320V205H216Q173 182 102 190L-65 191Z',put)
  }
  if(closed){
   const brim=gear===2?'M49 102 Q123 68 241 82':'M33 112 Q58 78 106 80 Q157 78 193 57 L260 71'
   const shape=tail?' L285 246 L87 234 Q63 162 78 118 L85 78Z': ' Q251 98 284 177 L313 236 H-56 L-40 146 Q32 144 43 110Z'
   clip(c,brim+shape,show)
  }else show()
 }
 c.restore()
 if(!behind){
  if(gear===1)oak(c,art.band)
  if(gear===2)helmet(c)
  if(gear===3)hood(c)
 }
}
function actor(c,id,gear,x,y,scale,side=1,walk=-1){
 const rig=evaluate(walk<0?'idle':'walk',Math.max(0,walk))
 c.save();c.translate(x,y);c.scale(scale*side,scale)
 const shadow=new Path2D();shadow.ellipse(0,-4,119,15,0,0,Math.PI*2);c.fillStyle='#92672d35';c.fill(shadow)
 dress(c,{parts:art.parts,back:ctx=>hair(ctx,id,gear,true),front:ctx=>hair(ctx,id,gear,false),braid:ctx=>{
  if(id!=='F07')return
  ctx.translate(-147,-187)
  const [x,y,w,h]=settings[id]
  clip(ctx,'M0 177 L120 177 L137 320 H0Z',()=>ctx.drawImage(parts[id].back,x,y,w*418,h*418))
 }},rig,0)
 c.restore()
}
const gears=['ถอดหมวก','ผ้าคาดใบโอ๊ก','หมวกเหล็ก','หมวกเวท']
function text(c,label,x,y,size,color='#193d37',align='center'){
 c.fillStyle=color;c.font=size+'px Prompt';c.textAlign=align;c.fillText(label,x,y)
}
function bg(c,w,h){
 c.fillStyle=shade(c,0,h,['#fffbeb','#f3e3c6']);c.fillRect(0,0,w,h)
}
function sheet(key){
 const hats=key==='hats',all=key==='allHats',show=key==='layers'
 const cols=hats?4:all?6:show?5:3,rows=all?6:3
 const w=all?215:hats?320:show?277:362,h=all?200:hats?301:show?270:444
 const t=canvas(cols*w,rows*h+76),c=t.getContext('2d')
 c.fillStyle='#153d36';c.fillRect(0,0,t.width,76)
 if(hats||show)(hats?gears:['ผมด้านหลัง','ปอยข้าง','หน้าม้า','ผมด้านบน','ประกอบ']).forEach((s,i)=>text(c,s,w*(i+.5),49,23,'#ffedc6'))
 else{
  text(c,all?'ตรวจหมวกเหล็กและหมวกเวท':key==='M'?'ทรงผมชาย  /  09':'ทรงผมหญิง  /  09',31,49,26,'#fff3d3','left')
  text(c,'UPCLASS ONLINE     /     G1.13',t.width-31,48,18,'#f7d386','right')
 }
 c.translate(0,76)
 for(let n=0;n<cols*rows;n++){
  const col=n%cols,row=Math.floor(n/cols)
  const id=hats||show?['M01','M08','F05'][row]:all?styles[Math.floor(n/2)]:styles[n+(key==='M'?0:9)]
  c.save();c.translate(col*w,row*h);bg(c,w,h);c.beginPath();c.rect(0,0,w,h);c.clip()
  if(hats||all||show){
   const g=hats?col:all?2+n%2:0,s=all?.78:hats?.93:.85
   if(show&&col<4){
    const [x,y,a,b]=settings[id]; c.drawImage(parts[id][['back','side','front','crown'][col]],w/2+(x-133)*.83,23+y*.83,a*418*.83,b*418*.83)
   }else actor(c,id,g,w/2, h*.53+355*s,s)
   if(col===0||all)text(c,id,12,26,16,'#90613a','left')
  }else{
   actor(c,id,0,w/2,372,.727)
   text(c,id+'   '+names[styles.indexOf(id)],w/2,417,22)
  }
  c.strokeStyle='#cfb990';c.strokeRect(0,0,w,h);c.restore()
 }
 return t.toDataURL()
}
let detail=0,id='M01',gear=0,walk=false,side=1
function buttons(el,labels,current,fn){
 const bar=$(el);bar.replaceChildren()
 labels.forEach((label,i)=>{
  const b=document.createElement('button');b.innerHTML=label;b.setAttribute('aria-pressed',String(i===current));b.onclick=()=>{fn(i);controls()};bar.append(b)
 })
}
function controls(){
 const index=styles.indexOf(id),offset=index<9?0:9
 buttons('sets',['ชาย','หญิง'],offset/9,i=>id=styles[i*9])
 buttons('grid',styles.slice(offset,offset+9).map(k=>'<img alt="" src="'+images[k]+'"><span>'+k+' '+names[styles.indexOf(k)]+'</span>'),index%9,i=>id=styles[offset+i])
 buttons('gear',gears,gear,i=>gear=i)
 buttons('motion',['ยืน','เดิน'],Number(walk),i=>walk=!!i)
 buttons('detail',['ขยาย','ขนาดในเกม','แยกชั้น'],detail,i=>detail=i)
 buttons('turn',['หันซ้าย','หันขวา'],side===1?1:0,i=>side=i?1:-1)
}
function frame(time){
 const c=$('view').getContext('2d');bg(c,960,1090)
 if(detail===2){
  const [x,y,a,b]=settings[id]
  ;['back','side','front','crown'].forEach((k,i)=>{
   const cx=i%2*480+240,cy=Math.floor(i/2)*469+40
   c.drawImage(parts[id][k],cx+(x-137)*1.35,cy+y*1.35,a*418*1.35,b*418*1.35)
   text(c,['ผมด้านหลัง','ปอยข้าง','หน้าม้า','ผมด้านบน'][i],cx,cy+408,30)
  })
 }else{
  const scale=detail===1?.228*960/$('view').getBoundingClientRect().width:1.75
  actor(c,id,gear,480,detail===1?495+scale*210:923,scale,side,walk?time:-1)
 }
 text(c,id+'   '+names[styles.indexOf(id)]+'   /   '+(detail===2?'ชิ้นผม':gears[gear]),480,1030,38)
 requestAnimationFrame(frame)
}
function validate(){
 const t=canvas(330,512);const c=t.getContext("2d",{willReadFrequently:true})
 let checks=0
 for(const k of styles){
  const a=canvas(418,418).getContext('2d',{willReadFrequently:true})
  a.drawImage(art[k],0,0)
  const raw=a.getImageData(0,0,418,418).data
  a.clearRect(0,0,418,418)
  for(const layer of Object.values(parts[k]))a.drawImage(layer,0,0)
  const merged=a.getImageData(0,0,418,418).data
  if(merged.some((v,i)=>i%4===3&&v!==raw[i]))throw Error('hair mask '+k)
 }
 for(const k of styles)for(const dir of [1,-1])for(const time of [-1,130,410,640]){
  let before
  for(const g of [0,1,2,3,0]){
   c.reset();c.fillStyle="#e9e0ce";c.fillRect(0,0,330,512);actor(c,k,g,165,474,1,dir,time)
   const pix=c.getImageData(0,0,330,292).data
   if(!pix.some((v,i)=>i%4===0&&v<100))throw Error('empty '+k)
   if(g!==0&&!pix.some((v,i)=>Math.abs(v-before[i])>45))throw Error('missing hat '+k)
   if(g===0&&before&&pix.some((v,i)=>Math.abs(v-before[i])>1))throw Error('Changed head on removal '+k+' '+dir+' '+time)
   if(g===0)before=pix
   checks++
  }
 }
 return {checks,alphaReassembled:styles.length}
}
async function start(){
 await document.fonts.load('22px Prompt')
 await Promise.all(Object.entries(images).map(async ([k,url])=>{const img=new Image();img.src=url;await img.decode();art[k]=img}))
 for(const k of styles)parts[k]=split(k)
 controls();frame(0)
 const hairInfo={joint:'neck',resolution:418,origin:'top-left relative to V99g neck before rotation',units:'art pixels',styles:{}}
 for(const id of styles){
  const [dx,dy,sx,sy]=settings[id]
  hairInfo.styles[id]={x:dx-147,y:dy-187,width:sx*418,height:sy*418,layers:Object.keys(parts[id]).map(k=>id+'-'+k+'.png')}
 }
 Object.assign(window,{sheet,validate,hairInfo,fitReady:true,exportHair:k=>Object.fromEntries(Object.entries(parts[k]).map(([k,t])=>[k,t.toDataURL()]))})
}
start()

