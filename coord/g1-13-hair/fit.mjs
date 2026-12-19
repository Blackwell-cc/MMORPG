import {dress} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/wardrobe.mjs'
import {evaluate} from '../../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs'
import {oak} from '../../packages/client/src/art/world/outfit03.mjs'
import {hood} from '../../packages/client/src/art/world/codex/mage/mage.mjs'
// Relative to the V8 portrait origin, (147,187) at the V99g neck.
// Offset, scale, trailing hair cut (drawn behind the torso), lower section used for tucked hair.
const settings={
 M01:[-5,-28,.658,.594,172],
 M02:[-10,-52,.708,.654,170],
 M03:[5,-33,.698,.67,161],
 M04:[-7,-25,.686,.66,161],
 M05:[3,-27,.676,.598,171],
 M06:[8,-35,.656,.62,158],
 M07:[-29,-15,.732,.644,159,80],
 M08:[1,-1,.687,.595,158],
 M09:[-9,-14,.676,.666,155],
 F01:[-2,-22,.698,.64,170],
 F02:[9,-28,.706,.65,165],
 F03:[14,-18,.642,.58,158],
 F04:[-17,-12,.84,.649,166],
 F05:[-30,-8,.762,.668,157,83],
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
// Shared, high-resolution facial geometry in the original head coordinate system.
// Fixed landmarks from the approved portrait: eyes (163,157) and (210,157);
// the ear goes between the nape and the front lock, not under the entire wig.
const line='#2b1410'
function oval(c,x,y,rx,ry,color){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=color;c.fill()
}
function eye(c,far){
 c.save()
 if(far){c.translate(209,157);c.transform(-.695,0,-.055,1,0,0);c.translate(-163,-157)}
 const white='M138 147 Q152 136 180 151 Q182 170 166 171 Q145 173 138 147Z'
 path(c,white,shade(c,141,167,['#b48d80','#fff7f2','#fff8f1']))
 clip(c,white,()=>{
  oval(c,163,156,10.6,15.6,'#2e1711')
  oval(c,163,156,9.1,14.4,shade(c,145,169,['#2f1411','#743116','#c56a26']))
  oval(c,163.4,153.7,5.2,9.9,'#27110e')
  oval(c,168,150,2.5,2.9,'#fffdf3')
  oval(c,160,166,2.6,1.2,'#f09e4c66')
 })
 path(c,'M133 143 Q152 132 181 150 Q165 143 151 145 L140 148 Q143 160 148 164 Q138 158 136 147Z',line)
 path(c,'M142 130 Q150 125 166 135 L182 145 Q161 133 142 130Z',line,line,1.25)
 c.restore()
}
function ear(c){
 path(c,'M128 174 C111 190 84 177 88 159 Q91 141 109 149 Q115 151 122 162',shade(c,149,181,['#ed9a72','#ffdfc5','#ffd6b5']),line,3)
 path(c,'M95 164 C95 152 109 151 114 165 Q104 162 112 173 Q101 175 95 164Z',shade(c,154,174,['#873821','#d57854','#fcb28c']))
 path(c,'M96 164 Q94 151 111 156 Q101 149 95 156Z','#ffe8c8')
}
function base(c,id){
 // Dark undercut fills the hollow where the back sprite passes behind the ear.
 const short=['M03','M04','M09','F08'].includes(id)
 const back=short?'M65 116 Q58 50 141 44 Q210 33 226 108 Q230 145 207 174 L110 179 Q75 172 65 116Z':
 'M63 119 Q58 46 139 44 Q229 24 235 116 Q237 168 209 180 Q157 184 103 183 Q58 176 63 119Z'
 path(c,back,shade(c,115,185,['#7e3e29','#552719','#361a19']),line,3.4)
 const jaw='M98 148 C87 75 124 58 159 58 C211 58 228 93 222 141 L219 167 C219 186 205 196 187 198 Q150 200 112 177Z'
 path(c,jaw,shade(c,94,193,['#df8058','#ffc9a7','#ffdbbf','#ffe1c8']),line,3.2)
 clip(c,jaw,()=>{
  path(c,'M98 103 Q115 144 147 182 L126 174 Q149 194 189 199 L89 202Z','#e1926f66')
  for(const x of [143,213]){
   const glow=c.createRadialGradient(x,172,0,x,172,13)
   glow.addColorStop(0,'#f68f7040');glow.addColorStop(1,'#f78a6600')
   oval(c,x,172,13,10,glow)
  }
 })
 eye(c,false);eye(c,true)
 path(c,'M196 164 Q202 168 197 172 Q199 168 196 164Z','#7c3c20')
 path(c,'M177 181 Q185 186 195 181 Q190 188 177 182Z',line,line,.85)
}
function helmet(c){
 // The cheek plates follow the ear and leave the temples inside the brow.
 const steel=shade(c,-180,-77,['#fffaf0','#d9d4df','#a6a2b9','#73718e','#cbc5cd'])
 const metal=shade(c,-111,-5,['#615673','#9991ad','#e4dce0','#817990'])
 path(c,'M-105 -74 C-107 -133 -68 -179 -9 -181 C65 -185 101 -129 102 -78 Q34 -106 -105 -74Z',steel,line,3.4)
 path(c,'M-91 -113 Q-67 -163 -21 -170 Q-59 -158 -72 -120Z M47 -161 Q76 -140 86 -110 L75 -112Z','#fff9eebb')
 path(c,'M-32 -178 Q-14 -183 3 -181 Q41 -169 49 -100 L21 -102 Q20 -155 -32 -178Z',shade(c,-180,-96,['#fff8ed','#b9b6c6','#8e8aa4']),line,2.4)
 path(c,'M-23 -178 Q7 -169 20 -115 L26 -117 Q12 -165 -15 -178Z','#fff9f0')
 path(c,'M-78 -81 Q-72 -29 -58 -17 Q-43 -5 -21 -3 L-20 -21 Q-48 -32 -48 -91Z M86 -85 Q89 -35 72 -19 L74 -4 Q99 -14 100 -77Z',metal,line,3)
 path(c,'M-74 -77 Q-71 -23 -28 -10 Q-65 -28 -66 -78Z M-43 -38 Q-38 -28 -23 -23 L-23 -18Z M94 -72 L97 -72 Q98 -33 83 -19Z','#fff8ef')
 path(c,'M-106 -74 C-101 -111 -8 -132 70 -114 Q107 -105 105 -73 L101 -67 Q77 -93 18 -92 Q-52 -91 -102 -56 Q-109 -59 -106 -74Z',shade(c,-118,-55,['#fff9f1','#c5c1d1','#918da6','#d1c3bd']),line,3)
 path(c,'M-98 -83 C-65 -118 57 -129 89 -99 C40 -121 -56 -110 -98 -83Z','#fffdf7')
 for(const [x,y] of [[-101,-72],[-58,-95],[1,-106],[56,-105],[98,-85]]){
  oval(c,x,y,6.3,6.5,line);oval(c,x,y,4.7,5,shade(c,y-4,y+4,['#ffec83','#ec972b','#9f4e1a']));oval(c,x-1,y-2,1.8,2,'#fffbe2')
 }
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
   c.translate(35,64);c.scale(.92,.78)
   clip(c,'M118 20 Q20 42 16 77 Q12 96 -10 109 L-44 139 V351 H112Z',put)
  }else if(!closed){
   clip(c,'M-72 82 H315 V350 H-72Z',put)
  }else{
   clip(c,'M48 115 Q135 66 239 97 Q243 145 280 157 L310 310 H-60 L15 158 Q43 147 48 115Z',put)
  }
 }else{
  base(c,id)
  const show=()=>{
   // Hair immediately above the ear sits over the skin, with the lower
   // lengths behind the jawline. Keep each tip's original painted contour.
   if(temple[id]){
    path(c,'M85 116 Q99 118 109 122 Q106 141 119 155 Q105 145 88 152Z',shade(c,118,152,['#783923','#441e16']))
    ear(c)
   }
   const [a,b,d,e]=temple[id]||[72,140,66,202]
   const earLine='L'+(d+11)+' '+(e+1)+' Q'+(a-4)+' '+(e-7)+' '+(a-6)+' '+b+' Q86 123 75 160 L54 164'
   const curtain=id==='F04'?'L135 168 L108 190 H36':
    'L148 182 Q125 200 65 196 H33'
   const left=temple[id]?earLine:curtain
   const right='V198 H228 Q218 168 220 134 L208 114'
   clip(c,'M-55 -38H315'+right+' L195 154 L180 152 L151 135 L136 147 '+left+' H-55Z',front)
   if(id==='F04'){
    c.strokeStyle=line;c.lineWidth=2.7;c.lineCap='round'
    c.stroke(new Path2D('M135 168 L117 183'))
   }
   // The face-framing curl travels in front of the collar.
   if(id==='F05')clip(c,'M224 134 L275 131 L274 235 H224Z',put)
   if(id==='F05'||id==='F08'){
    clip(c,'M107 125 L152 135 L147 226 L109 226 L113 178Z',put)
   }
  }
  if(closed){
   const brim=gear===2?'M56 104 Q125 62 237 85':'M36 113 Q60 78 103 82 Q150 76 190 57 L257 72'
   const shape=tail?' Q269 148 286 154 L287 244 H83 Q69 149 73 117 L65 87Z': ' Q248 118 280 160 L310 240 H-45 L23 143 Q48 127 52 101Z'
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
 const w=real?168:all?215:hats?512:show?277:362,h=real?157:all?200:hats?320:show?270:444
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
   }else actor(c,id,g,w/2, (hats?141:h*.53)+355*s,s)
   if(col===0||all)text(c,id,12,26,16,'#90613a','left')
  }else{
   actor(c,id,0,w/2,372,.727)
   text(c,id+'   '+names[styles.indexOf(id)],w/2,417,22)
  }
  c.strokeStyle='#cfb990';c.strokeRect(0,0,w,h);c.restore()
 }
 return t.toDataURL()
}
let detail=4,id='M01',gear=0,walk=false,side=1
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
