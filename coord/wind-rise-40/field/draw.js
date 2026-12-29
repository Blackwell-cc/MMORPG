const pic=async src=>{const p=new Image();p.src=src;await p.decode();return p}
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
const tau=2*Math.PI
let maps,actors,art
// Derive sprite islands from the approved concept sheet at load time.
function sprites(img){
 const w=img.width,h=img.height,c=canvas(w,h),ctx=c.getContext('2d')
 ctx.drawImage(img,0,0)
 const raw=ctx.getImageData(0,0,w,h),p=raw.data,Q=new Int32Array(w*h),mask=new Uint8Array(w*h)
 for(let i=0;i<w*h;i++){
  const r=p[i*4],g=p[i*4+1],b=p[i*4+2]
  mask[i]=+(r>220&&g>201&&b>170||r>164&&r-g>17&&r-g<49&&g-b>7&&g-b<37&&b>107)
 }
 let parts=[]
 for(let i=0;i<w*h;i++){
  if(mask[i]===2)continue
  let k=mask[i],len=1,x1=w,y1=h,x2=0,y2=0
  Q[0]=i;mask[i]=2
  for(let j=0;j<len;j++){
   const a=Q[j],x=a%w,y=a/w|0
   x1=Math.min(x,x1);x2=Math.max(x,x2);y1=Math.min(y,y1);y2=Math.max(y,y2)
   for(let b of [a+1,a-1,a+w,a-w])if(mask[b]===k){mask[b]=2;Q[len++]=b}
  }
  if(!k&&len>27000)parts.push({x1,x2,y1,y2,len})
  // Keep cream highlights on horns, scales and cloth inside the dark outlines.
  if(k&&len>22000)
    for(let j=0;j<len;j++)p[Q[j]*4+3]=0
 }

 const items=parts.sort((a,b)=>a.y1>435===b.y1>435?a.x1-b.x1:a.y1-b.y1)

 if(items.length!==6)throw Error('Sprite islands '+items.length)
 return items.map(({x1,x2,y1,y2})=>{
   let v=canvas(x2-x1+1,y2-y1+1)
   // Some bounding boxes intersect adjacent poses. Keep only the connected body.
   const vc=v.getContext('2d'),pixels=vc.createImageData(v.width,v.height)
   const cx=Math.floor((x1+x2)/2),cy=Math.floor((y1+y2)/2)
   let first=cy*w+cx
   while(!p[first*4+3])first-=w
   const seen=new Uint8Array(w*h);seen[first]=1;Q[0]=first
   for(let j=0,len=1;j<len;j++){
    const a=Q[j],x=a%w-x1,y=Math.floor(a/w)-y1
    if(x<0||x>=v.width||y<0||y>=v.height)continue
    for(let k=0;k<4;k++)pixels.data[4*(y*v.width+x)+k]=p[a*4+k]
    for(let b of [a+1,a-1,a+w,a-w])if(!seen[b]&&p[b*4+3]){Q[len++]=b;seen[b]=1}
   }
   vc.putImageData(pixels,0,0);return v
 })
}
const font=(px)=>px+'px Prompt, Tahoma, sans-serif'
function label(c,t,x,y,size,col='#fff8da',align='center',outline=0){
 c.font=font(size);c.textAlign=align;c.textBaseline='middle';c.lineJoin='round'
 if(outline){c.strokeStyle='#19231ff0';c.lineWidth=outline;c.strokeText(t,x,y)}
 c.fillStyle=col;c.fillText(t,x,y)
}
function box(c,x,y,w,h,col,r=8){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=col;c.fill()}
function paint(c,fill,stroke,line=2){
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
}
function oval(c,x,y,w,h,fill,stroke,line){c.beginPath();c.ellipse(x,y,w,h,0,0,tau);paint(c,fill,stroke,line)}
// Local articulated sprite parts. Each moves around its own joint in source pixels.
// Everything else stays on the original sprite; no second outline or coloured ghost.
const joints=[
 // Seed • alternating feet
 [[181,337, [0,347,85,347,104,351,175,330,194,349,173,400,0,405]],
  [307,306, [303,324,309,280,343,280,470,323,470,405,300,405]]],
 // Silk larva • left and right mandibles
 [[34,292, [0,264,35,272,45,304,49,325,42,388,0,388]],
  [97,305, [50,367,72,339,70,299,90,284,111,287,122,308,118,330,93,376,50,376]]],
 // Compass crab • front pincer
 [[137,261, [0,233,67,217,122,237,155,257,176,281,177,382,72,382,56,314,0,308]]],
 // Wind whale • three hanging bells
 [[150,302,[125,299,174,302,174,436,122,436]],
  [202,310,[177,306,226,305,226,486,177,486]],
  [256,301,[232,302,280,292,284,431,231,431]]],
 [],
 // Dragon • silk streamer
 [[338,447,[18,430,199,430,293,452,332,437,357,461,340,556,20,556]]]
]
const rigs=[]
function rig(i,img){
 if(rigs[i])return rigs[i]
 const body=canvas(img.width,img.height),g=body.getContext('2d')
 g.drawImage(img,0,0)
 const parts=joints[i].map(([x,y,coords])=>{
  const part=canvas(img.width,img.height),ctx=part.getContext('2d'),p=new Path2D()
  for(let j=0;j<coords.length;j+=2)p.lineTo(coords[j],coords[j+1])
  p.closePath();ctx.clip(p);ctx.drawImage(img,0,0)
  g.globalCompositeOperation='destination-out';g.fill(p)
  return {part,x,y}
 })
 return rigs[i]={body,parts}
}
function pose(c,s,img){
 const {i,t,mob:b,cast:a}=s,{body,parts}=rig(i,img)
 const u=a?a.t-a.w:-20
 const wind=a&&u<0?Math.sin((a.t/a.w)*Math.PI/2):0
 const snap=u>=0&&u<.32?Math.cos(u/.32*Math.PI/2)**2:0
 const running=i===0&&a&&!a.hit.size
 const stride=running?Math.sin(t*32):0
 const step=b.walk?Math.sin(t*17):0
 const swing=i===3&&a?Math.sin(u*Math.PI/.55)*Math.min(1,a.t*5,(1.33-u)*6):0
 const dart=i===5&&a&&u>=0?Math.min(1,Math.abs(u-a.turn)*6):0
 const tilt=[-.013*Math.abs(stride),.085*wind-.055*snap,.046*wind-.036*snap,.038*swing,-.09*wind+.14*snap,.06*wind-.12*dart][i]
 const reach=[0,24,23,0,31,0][i]
 c.translate((wind*.38-snap)*reach, -Math.abs(stride)*16-Math.abs(step)*6)
 const pivot=i===4?(tilt>0?.97:.27):.5
 if(i===4)c.translate(0,20*snap)
 c.translate(img.width*pivot,img.height*.68);c.rotate(tilt);c.translate(-img.width*pivot,-img.height*.68)
 if(i===5)c.translate(0,-Math.sin(t*5)*8)
 // Tuck the roots under the shell so the joints stay covered as they pivot.
 for(const [j,{part,x,y}] of parts.entries()){
  const side=j?1:-1
  const angle=[.17*stride,side*(.16*wind-.15*snap),.22*wind-.14*snap,
    swing*(.17+j*.04)+.04*Math.sin(t*4+j),0,.095*Math.sin(t*8)+dart*.11][i]
  c.save();c.translate(x,y);c.rotate(angle);c.translate(-x,-y)
  if(i===0)c.translate(-Math.cos(t*32)*side*(running?10:0),0)
  c.drawImage(part,0,0);c.restore()
 }
 c.drawImage(body,0,0)
}
function fighter(c,s,hero,still=false){
 const b=hero?s.hero:s.mob,lift=hero?0:[0,0,0,20,0,15][s.i]
 c.save();c.translate(b.x,b.y)
 if(hero){
  const n=b.slash?13+Math.min(7,Math.floor((.32-b.slash)*25)):b.run&&!b.stun?1+Math.floor(s.t*(b.slow?12.75:15))%12:0
  const hit=s.hits.at(-1),age=hit?s.t-hit.t:1
  if(age<.21)c.rotate(Math.sign(b.x-s.mob.x)*.08*Math.sin(age/.21*Math.PI))
  if(b.stun)c.rotate(-b.face*.05)
  c.scale(b.face,1)
  c.drawImage(actors[n],-100,-atlas.feet,240,220)
 }else{
  const img=art[s.i],h=atlas.height*s.m.size/100,w=h*img.width/img.height
  c.scale(-b.face,1)
  c.translate(0,-lift-(still||!lift?0:Math.sin(s.t*4)*3))
  if(still)c.drawImage(img,-w/2,-h,w,h)
  else{
   c.translate(-w/2,-h);c.scale(h/img.height,h/img.height)
   pose(c,s,img)
  }
 }
 c.restore()
}
// Air refraction at the two sound fronts only. No projected floor marks.
function sound(c,s){
 const a=s.cast
 if(!a||s.i!==3)return
 for(let n=0;n<2;n++){
  const f=a.t-a.w-n*.55
  if(f<0||f>=495/670)continue
  const p=point(a,a.v,f*670)
  c.save();c.translate(p.x,p.y-41);c.rotate(Math.atan2(a.v.y,a.v.x))
  c.globalAlpha=Math.min(.45,f*4,(495/670-f)*5)
  c.beginPath();c.moveTo(-15,-69);c.quadraticCurveTo(15,0,-15,69)
  paint(c,null,'#fff6de',2);c.restore()
 }
}
function feedback(c,s){
 for(const z of s.signals)label(c,z.text,z.x,z.y-133-(s.t-z.t)*41,19,'#fff6df','center',3)
 for(const hit of s.hits){
  const t=s.t-hit.t
  if(t<.6)label(c,'−'+hit.damage,hit.x,hit.y-139-39*t,22,'#fff6df','center',3)
 }
}
