import {cuts,hairTile,features,ear,steel} from './portrait.mjs'
import {dress} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs'
import {evaluate} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs'
import {oak} from '../../packages/client/src/art/world/outfit03.mjs'
import {hood} from '../../packages/client/src/art/world/codex/mage/mage.mjs'
// Relative to the V8 portrait origin, (147,187) at the V99g neck.
// Offset, scale, trailing hair cut (drawn behind the torso), lower section used for tucked hair.
const settings={
 M01:[6,3,.8,.8,172],
 M02:[-10,-52,.708,.654,170],
 M03:[5,-33,.698,.67,161],
 M04:[-7,-25,.686,.66,161],
 M05:[3,-27,.676,.598,171],
 M06:[8,-35,.656,.62,158],
 M07:[-29,-15,.732,.644,159,80],
 M08:[4.6,1,.8,.852,158],
 M09:[-9,-14,.676,.666,155],
 F01:[-2,-22,.698,.64,170],
 F02:[9,-28,.706,.65,165],
 F03:[14,-18,.642,.58,158],
 F04:[-17,-12,.84,.649,166],
 F05:[-45.8,-10.2,.8,.8,157,83],
 F06:[5,-8,.741,.628,166],
 F07:[-5,-2,.764,.682,162],
 F08:[-18,-17,.766,.698,167],
 F09:[-6,-14,.758,.642,165]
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
const line='#2b1410'
function base(c,id){
 // Dark undercut fills the hollow where the back sprite passes behind the ear.
 const short=['M03','M04','M09','F08'].includes(id)
 const back=short?'M65 116 Q58 50 141 44 Q210 33 226 108 Q230 145 207 174 L110 179 Q75 172 65 116Z':
 'M63 119 Q58 46 139 44 Q229 24 235 116 Q237 168 209 180 Q157 184 103 183 Q58 176 63 119Z'
 path(c,back,shade(c,115,185,['#7e3e29','#552719','#361a19']),line,3.4)
 const jaw='M99 151 C93 77 124 57 157 57 C206 55 231 93 221 148 L218 176 C216 192 196 204 169 202 Q138 201 111 182Z'
 path(c,jaw,shade(c,90,205,['#ffdec5','#ffe1c9','#ffdac1']),line,3.3)
 clip(c,jaw,()=>{
  path(c,'M95 140 Q114 181 158 200 Q112 196 95 176Z','#f4ac86')
  for(const x of [141,211]){
   const blush=c.createRadialGradient(x,173,0,x,173,14)
   blush.addColorStop(0,'#fea08366');blush.addColorStop(1,'#ff997700')
   c.fillStyle=blush;c.fillRect(x-14,159,28,28)
  }
  features(c,art.atlas,id[0]==='F')
 })
 c.strokeStyle=line;c.lineWidth=3.3;c.stroke(new Path2D(jaw))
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
// The front edge follows the ear opening of each cut. Everything below the nape
// continues behind the collar, except F07's over-shoulder braid.
const temple={
 M01:[109,136,124,165],M02:[106,132,121,165],M03:[111,133,116,159],
 M04:[104,129,114,158],M05:[108,134,124,166],M06:[104,135,119,166],
 M07:[103,134,120,168],M08:[106,132,131,172],M09:[107,130,112,155],
 F01:[107,137,121,167],F03:[112,135,127,175],F05:[111,131,131,174],
 F06:[108,136,128,165],F07:[106,134,120,165],F08:[107,132,118,161],F09:[109,135,123,168]
}
function hair(c,id,gear,behind){
 const [x,y,w,h,,tail]=settings[id],closed=gear>1
 const full=merge(id,['back','side','front','crown'])
 const put=()=>c.drawImage(full,x,y,w*418,h*418)
 const front=()=>c.drawImage(closed?merge(id,['front','side','back']):full,x,y,w*418,h*418)
 c.save();c.translate(-147,-187)
 if(behind){
  if(closed&&tail){
   c.translate(35,id==='F05'?79:64);c.scale(.92,id==='F05' ? .69 : .78)
   clip(c,'M118 20 Q23 42 19 77 Q17 96 -10 109 L-44 139 V351 H112Z',put)
  }else if(!closed){
   clip(c,'M-72 82 H315 V350 H-72Z',put)
  }else{
   clip(c,'M48 115 Q135 66 239 97 Q249 156 281 182 L310 310 H-60 L15 158 Q43 147 48 115Z',put)
  }
 }else{
  if(gear===2){
   // The right cheek plate passes behind long locks, with the tip in front.
   path(c,'M218 92 L244 99 Q242 157 222 187 L210 181Z',shade(c,98,187,['#58465a','#aea6b7','#f2eff7']),line,3)
  }
  base(c,id)
  const show=()=>{
   // Hair immediately above the ear sits over the skin, with the lower
   // lengths behind the jawline. Keep each tip's original painted contour.
   if(temple[id]){
    path(c,'M85 116 Q99 118 109 122 Q106 141 119 155 Q105 145 88 152Z',shade(c,118,152,['#783923','#441e16']))
    ear(c,art.atlas)
   }
   if(cuts[id]){
    // The three portrait hairstyles already have the ear and face openings.
    // Keep the dropped hair behind the collar, bring only the curls forward.
    clip(c,'M-55 -38 H315 V168 H227 L218 174 H126 L112 157 Q100 144 91 150 Q80 161 91 177 L54 180 H-55Z',front)
    if(id==='F05'){
     clip(c,'M103 125 H148 V239 L112 239 L110 182Z M224 126 H279 V244 H224Z',put)
    }
    return
   }
   const [a,b,d,e]=temple[id]||[72,140,66,202]
   const earLine='L'+(d+11)+' '+(e+1)+' Q'+(a-4)+' '+(e-7)+' '+(a-6)+' '+b+' Q86 123 75 160 L54 164'
   const curtain=id==='F04'?'L135 168 L108 190 H36':
    'L148 182 Q125 200 65 196 H33'
   const left=temple[id]?earLine:curtain
   const right='V198 H228 Q218 168 220 134 L208 114'
   clip(c,'M-55 -38H315'+right+' L194 152 L180 152 L151 135 L136 147 '+left+' H-55Z',front)
   if(id==='F04'){
    c.strokeStyle=line;c.lineWidth=2.7;c.lineCap='round'
    c.stroke(new Path2D('M135 168 L117 183'))
   }
   // The face-framing curl travels in front of the collar.
   if(id==='F08'){
    clip(c,'M107 125 L152 135 L147 245 L106 245 L111 182Z',put)
   }
  }
  if(closed){
   const brim=gear===2?'M57 105 Q125 62 237 85':'M36 113 Q60 78 103 82 Q150 76 190 57 L257 72'
   const shape=id==='M08'?' Q265 103 283 159 L310 240 H-45 L26 148 L54 124 L58 104Z':tail?' Q269 148 286 154 L287 244 H83 Q69 149 73 117 L65 87Z': ' Q262 137 283 178 L310 240 H-45 L23 143 Q48 127 52 101Z'
   clip(c,brim+shape,show)
  }else show()
 }
 c.restore()
 if(!behind){
  if(gear===1)oak(c,art.band)
  if(gear===2)steel(c,art.atlas)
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
  clip(ctx,'M0 150 H80 Q85 185 122 184 L137 320 H0Z',()=>ctx.drawImage(parts[id].back,x,y,w*418,h*418))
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
 const real=key==='actual'
 const cols=all||real?6:show?5:3,rows=all?6:3
 const w=real?168:all?215:hats?512:show?277:362,h=real?157:all?200:hats?340:show?270:444
 const t=canvas(cols*w,rows*h+76),c=t.getContext('2d')
 c.fillStyle='#153d36';c.fillRect(0,0,t.width,76)
 if(hats||show)(hats?gears.slice(0,3):['ผมด้านหลัง','ปอยข้าง','หน้าม้า','ผมด้านบน','ประกอบ']).forEach((s,i)=>text(c,s,w*(i+.5),49,23,'#ffedc6'))
 else{
  text(c,real?'ขนาดในเกม  /  Warrior × '+RIG_SCALE:all?'ตรวจหมวกเหล็กและหมวกเวท':key==='M'?'ทรงผมชาย  /  09':'ทรงผมหญิง  /  09',31,49,26,'#fff3d3','left')
  text(c,'UPCLASS ONLINE     /     G1.13',t.width-31,48,18,'#f7d386','right')
 }
 c.translate(0,76)
 for(let n=0;n<cols*rows;n++){
  const col=n%cols,row=Math.floor(n/cols)
  const id=hats||show?['M01','M08','F05'][row]:all?styles[Math.floor(n/2)]:real?styles[n]:styles[n+(key==='M'?0:9)]
  c.save();c.translate(col*w,row*h);bg(c,w,h);c.beginPath();c.rect(0,0,w,h);c.clip()
  if(real){
   actor(c,id,0,w/2,117,RIG_SCALE)
   text(c,id,w/2,143,16)
  }else if(hats||all||show){
   const g=hats?col:all?2+n%2:0,s=all?.78:hats?1.24:.85
   if(show&&col<4){
    const [x,y,a,b]=settings[id]; c.drawImage(parts[id][['back','side','front','crown'][col]],w/2+(x-133)*.83,23+y*.83,a*418*.83,b*418*.83)
   }else actor(c,id,g,w/2, (hats?143:h*.53)+355*s,s)
   if(col===0||all)text(c,id,12,26,16,'#90613a','left')
  }else{
   actor(c,id,0,w/2,372,.727)
   text(c,id+'   '+names[styles.indexOf(id)],w/2,417,22)
  }
  c.strokeStyle='#cfb990';c.strokeRect(0,0,w,h);c.restore()
 }
 return t.toDataURL()
}
let detail=4,id='M08',gear=0,walk=false,side=1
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
 buttons('gear',gears,detail===4||detail===2?-1:gear,i=>{gear=i;if(detail===4||detail===2)detail=3})
 buttons('motion',['ยืน','เดิน'],Number(walk),i=>walk=!!i)
 buttons('detail',['เต็มตัว','ขนาดในเกม','แยกชั้น','ดูใบหน้า','เทียบหมวก'],detail,i=>detail=i)
 buttons('turn',['หันซ้าย','หันขวา'],side===1?1:0,i=>side=i?1:-1)
}
function frame(time){
 const view=$('view'),rect=view.getBoundingClientRect()
 const displayW=Math.max(1,Math.min(rect.width,rect.height*960/1090))
 const width=detail===1?Math.round(displayW*devicePixelRatio):960,height=Math.round(width*1090/960)
 if(view.width!==width||view.height!==height){view.width=width;view.height=height}
 const c=view.getContext('2d')
 c.setTransform(width/960,0,0,height/1090,0,0)
 bg(c,960,1090)
 const t=walk?time:-1
 if(detail===2){
  const [x,y,a,b]=settings[id]
  ;['back','side','front','crown'].forEach((k,i)=>{
   const cx=i%2*480+240,cy=Math.floor(i/2)*469+40
   c.drawImage(parts[id][k],cx+(x-137)*1.35,cy+y*1.35,a*418*1.35,b*418*1.35)
   text(c,['ผมด้านหลัง','ปอยข้าง','หน้าม้า','ผมด้านบน'][i],cx,cy+408,30)
  })
 }else if(detail===4){
  for(let g=0;g<4;g++){
   c.save();c.translate(g%2*480,Math.floor(g/2)*545)
   c.beginPath();c.rect(0,0,480,545);c.clip();bg(c,480,545)
   c.save();c.beginPath();c.rect(0,0,480,476);c.clip()
   actor(c,id,g,240,251+355*1.32,1.32,side,t);c.restore()
   c.fillStyle='#153d36';c.fillRect(0,476,480,69)
   text(c,id+'   '+gears[g],240,522,31,'#fff3d3')
   c.strokeStyle='#bd9e60';c.lineWidth=2;c.strokeRect(0,0,480,545);c.restore()
  }
 }else if(detail===3){
  actor(c,id,gear,480,510+355*2.68,2.68,side,t)
 }else{
  const scale=detail===1?RIG_SCALE*960/displayW:1.75
  actor(c,id,gear,480,detail===1?495+scale*210:923,scale,side,t)
 }
 if(detail!==4){
  c.fillStyle='#153d36';c.fillRect(0,975,960,115)
  text(c,id+'   '+names[styles.indexOf(id)]+'   /   '+(detail===2?'ชิ้นผม':gears[gear]),480,1047,38,'#fff3d3')
 }
 requestAnimationFrame(frame)
}
function validate(){
 const t=canvas(330,512);const c=t.getContext("2d",{willReadFrequently:true})
 let checks=0,skinChecks=0
 for(const k of styles){
  const a=canvas(418,418).getContext('2d',{willReadFrequently:true})
  a.drawImage(art[k],0,0)
  const raw=a.getImageData(0,0,418,418).data
  a.clearRect(0,0,418,418)
  for(const layer of Object.values(parts[k]))a.drawImage(layer,0,0)
  const merged=a.getImageData(0,0,418,418).data
  if(merged.some((v,i)=>i%4===3&&v!==raw[i]))throw Error('hair mask '+k)
 }
 // Probe the exposed parting under each cut without letting the hair
 // or a hat hide regressions in the shared skin material.
 for(const k of styles){
  c.reset();base(c,k)
  for(const y of [94,103,112,121]){
   const [r,g,b,a]=c.getImageData(183,y,1,1).data
   if(a!==255||r<248||g<215||b<186)throw Error('forehead tint '+k+' '+y)
   skinChecks++
  }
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
 return {checks,skinChecks,alphaReassembled:styles.length}
}
async function start(){
 await document.fonts.load('22px Prompt')
 await Promise.all(Object.entries(images).map(async ([k,url])=>{const img=new Image();img.src=url;await img.decode();art[k]=img}))
 for(const k of styles){
  if(cuts[k]){art[k]=hairTile(art.atlas,k);images[k]=art[k].toDataURL()}
  parts[k]=split(k)
 }
 controls();frame(0)
 const hairInfo={atlas:'source/portraits.png',joint:'neck',resolution:418,origin:'top-left relative to V99g neck before rotation',units:'art pixels',styles:{}}
 for(const id of styles){
  const [dx,dy,sx,sy]=settings[id]
  hairInfo.styles[id]={source:cuts[id]?'portraits.png':id+'.png',x:dx-147,y:dy-187,width:sx*418,height:sy*418,layers:Object.keys(parts[id]).map(k=>id+'-'+k+'.png')}
 }
 Object.assign(window,{sheet,validate,hairInfo,fitReady:true,exportHair:k=>Object.fromEntries(Object.entries(parts[k]).map(([k,t])=>[k,t.toDataURL()]))})
}
start()
