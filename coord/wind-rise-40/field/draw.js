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
  if(k&&(len>22000||len>570&&p[Q[len>>1]*4]>246&&p[Q[len>>1]*4+1]>228)||!k&&len<430)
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
function poly(c,pts,fill,stroke,line){c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);if(fill)c.closePath();paint(c,fill,stroke,line)}
function shine(c,col,r=10){c.shadowColor=col;c.shadowBlur=r}
function fighter(c,s,hero,still=false){
 const b=hero?s.hero:s.mob,lift=hero?0:[0,0,0,20,0,15][s.i],u=s.cast?s.cast.t-s.cast.w:-2
 c.save();c.translate(b.x,b.y)
 if(hero){
  c.scale(b.face,1)
  const n=b.slash?13+Math.min(7,Math.floor((.32-b.slash)*25)):b.run&&!b.stun?1+Math.floor(s.t*15)%12:0
  if(b.dash)shine(c,'#55feff',22)
  c.drawImage(actors[n],-100,-atlas.feet,240,220)
 }else{
  const img=art[s.i],h=atlas.height*s.m.size/100,w=h*img.width/img.height
  c.scale(-b.face,1)
  c.translate(0,-lift-(still||!lift?0:Math.sin(s.t*4)*3))
  if(b.break)c.globalAlpha=.75
  if(s.i===4&&u>-.55&&u<.39){c.translate(0,-h*.32);c.rotate(u<0?-.14*Math.sin(-u*5.71):.23*Math.sin(u*8));c.translate(0,h*.32)}
  if(s.i===0&&u>=0&&u<.77)c.translate(0,-Math.abs(Math.sin(u*24))*6)
  c.drawImage(img,-w/2,-h,w,h)
 }
 c.restore()
}
function ground(c,s){
 const a=s.cast,i=s.i;if(!a)return
 const u=a.t-a.w,r=a.range,col=styles[i][3],warn=u<0
 c.save()
 const fill=warn?'#fa70174d':col+'52',line=warn?'#ffdb76':col
 c.lineJoin='round';c.lineCap='round'
 if(i===4){
  for(const p of a.path)if(u<p.at+.14)oval(c,p.x,p.y,37,37,'#ff812518',line+'aa',1.3)
  for(let j=0;j<2;j++)poly(c,a.path.filter((p,k)=>k%2===j||k===16).map(p=>[p.x,p.y]),null,'#512416',6)
  for(const p of a.path)oval(c,p.x,p.y,3,3,'#ffc857')
 }else{
  c.translate(a.x,a.y);c.rotate(Math.atan2(a.v.y,a.v.x))
  if(i===1){
   c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-.55,.55);c.closePath();paint(c,fill,line)
   if(!warn){
    shine(c,col);for(let j=-5;j<=5;j++){
     c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.57,r*j*.032+15*Math.sin(j),r*Math.cos(j*.108),r*Math.sin(j*.108));paint(c,null,'#fffac8',2.7)
    }
    for(let j=1;j<=5;j++){c.beginPath();c.arc(0,0,r*j/5,-.54,.54);paint(c,null,col,2)}
   }
  }else{
   const half=[52,0,85,82,0,54][i],len=i===0?a.d+24:r
   if(!warn&&i!==5)c.globalAlpha=.52
   c.beginPath();c.rect(0,-half,len,2*half);paint(c,fill,line)
   if(i===2){box(c,0,-40,r,80,'#dc161c80',0);poly(c,[[0,-40],[r,-40],[r,40],[0,40]],null,'#ff5840',3)}
   if(i===5){
    shine(c,'#ff391a',7)
    const max=warn?0:Math.min(u/.42,1)*r
    const pts=Array.from({length:48},(_,j)=>[max*j/47,Math.sin(j*.35+u*8)*7])
    if(max>0){poly(c,pts,null,'#ffd161',12);poly(c,pts,null,'#d52823',8)}
   }
   for(let x=50;x<len-20;x+=54)poly(c,[[x-10,-10],[x,0],[x-10,10]],null,'#fff5bf',3)
  }
 }
 c.restore()
}
function fx(c,s){
 const a=s.cast,{i,hero:h,mob:b}=s,col=styles[i][3]
 c.save();c.lineCap='round';c.lineJoin='round'
 if(a&&a.t>=a.w){
  const u=a.t-a.w,r=a.range
  c.save();shine(c,col,12)
  if(i===4){
   for(const p of a.path){
    const z=u-p.at;if(z<0||z>.38)continue
    const x=p.x,y=p.y,v=Math.sin(Math.sqrt(z/.38)*Math.PI)
    oval(c,x,y,37,13,'#ffa11b96','#ffffaa',3)
    poly(c,[[x-21,y],[x-15,y-42*v],[x+10,y-77*v],[x+21,y-12*v],[x+12,y+6]],'#73482e','#ffcc61',3)
    poly(c,[[x-21,y],[x+10,y-77*v],[x-1,y-8]],'#ffb139','#fff087')
    for(let k=-1;k<=1;k+=2)oval(c,x+k*29*v,y-50*v,4,6,'#ffec92')
   }
  }else{
   c.translate(a.x,a.y);c.rotate(Math.atan2(a.v.y,a.v.x))
   if(i===0){
    for(let j=0;j<11;j++){
     const x=(a.progress||0)-32-((j*43+u*255)%118),y=(j-5)*9
     poly(c,[[x,y],[x+48,y],[x,y+3]],j%2?'#fff2a4':'#fbc748')
    }
   }
   if(i===2){
    c.globalAlpha=1-clamp((u-.19)/.37,0,1)
    for(const j of [-1,1]){
     const y=j*85*(1-clamp(u/.085,0,1))
     c.beginPath();c.moveTo(8,y);c.quadraticCurveTo(r*.57,y+j*90,r+8,y);c.quadraticCurveTo(r*.57,y+j*46,8,y)
     paint(c,'#ef4126','#fff0b6',4)
    }
    if(u>.06)poly(c,[[r*.38,0],[r+15,0]],null,'#fff7bd',7)
   }
   if(i===3||i===5){
    const whale=i===3
    for(let n=0;n<2;n++){
     const f=u-n*(whale?.55:.65),x=whale?f*670:f*r/.42
     if(f<0||x>r)continue
     c.save();c.translate(x,0)
     if(whale){
      for(let k=0;k<3;k++)oval(c,-k*16,0,22-k*4,82-k*11,'#46d7ff38',k?'#67e8ff':'#eaffff',k?2:5)
      for(let j=0;j<12;j++)oval(c,Math.sin(j*2.4+f*8)*18-26,Math.cos(j*2.4+f*8)*76,2.8,2.8,'#ffffff')
     }else if(n){
      c.beginPath();c.moveTo(-38,-62);c.quadraticCurveTo(68,0,-38,62);c.quadraticCurveTo(-3,0,-38,-62)
      paint(c,'#40ecc9','#edfffd',5)
      for(let j=0;j<8;j++)poly(c,[[-94+9*j,5+j*6],[-6,5+j*6]],null,'#acffeb',2)
     }
     c.restore()
    }
   }
  }
  c.restore()
 }
 if(a&&a.t<a.w&&(i===1||i===3)){
  const t=a.t/a.w
  c.save();shine(c,col,17)
  const x=b.x+(i===1?-34*b.face:0),y=b.y-(i===1?84:40)
  oval(c,x,y,6+8*t,6+8*t,'#fff6a8ae','#fffcde',2)
  for(let j=0;j<7;j++){
   const th=j*tau/7+t*4,r=35-18*t
   oval(c,x+Math.cos(th)*r,y+Math.sin(th)*r,3,3,'#fff6b2')
  }
  c.restore()
 }
 if(a&&i===2&&a.t<a.w){
  c.save();c.translate(b.x,b.y-94);c.rotate(Math.atan2(a.v.y,a.v.x)+5.2*(1-a.t/a.w));shine(c,'#f83222')
  poly(c,[[-43,0],[0,-7],[32,0],[0,7]],'#ed3521','#ffed96',2);oval(c,0,0,6,6,'#ffcf43');c.restore()
 }
 if(h.stun||b.break){
  const who=h.stun?h:b
  for(let k=0;k<3;k++){
   const t=s.t*10+k*tau/3;label(c,'★',who.x+Math.sin(t)*34,who.y-135+Math.cos(t)*8,21,'#ffe052','center',3)
  }
 }
 if(h.slow)for(let k=0;k<4;k++)oval(c,h.x,h.y-7-k*8,39-k*3,11,null,'#eaff98',3)
 for(const hit of s.hits){
  const t=s.t-hit.t
  if(t<.24)for(let j=0;j<11;j++){
   const v=tau*j/11,r=t*280
   poly(c,[[hit.x+r*Math.cos(v),hit.y-62+r*Math.sin(v)],[hit.x+(r+21)*Math.cos(v),hit.y-62+(r+21)*Math.sin(v)]],null,'#fff5b1',4)
  }
  label(c,'−'+hit.damage,hit.x+25,hit.y-125-68*t,30,'#ff9676','center',5)
 }
 for(const z of s.signals)label(c,z.text,z.x,z.y-133-(s.t-z.t)*51,23,z.color,'center',4)
 c.restore()
}
