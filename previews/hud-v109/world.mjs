// Project the existing map tiles, actors and sprite anchors into a bounded review scene.
const art='../../art/final/'
const images=new Map()
const image=src=>{
  if(!images.has(src)){
    const im=new Image();im.src=src
    images.set(src,im.decode().then(()=>im))
  }
  return images.get(src)
}
const json=src=>fetch(src).then(r=>{if(!r.ok)throw Error(src);return r.json()})
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const centers=[[6590,1320],[6530,795],[6150,1700],[6425,1592]]
const scenes=new Map()
async function terrain(zone){
  if(!zone)return image('../youngleaf-field/ground-B.png')
  const [cx,cy]=centers[zone],x0=cx-960,y0=cy-540
  const dir=art+(zone===1?'meadow-v64/':'village-v69/')
  const m=await json(dir+'manifest.json'),layout=await json(dir+m.placement)
  const parts=[]
  function add(file,x,y,w,h,z,flip=false){
    x-=x0;y-=y0
    if(x+w>0&&y+h>0&&x<1920&&y<1080)parts.push({file,x,y,w,h,z,flip})
  }
  for(const t of m.tiles)add(t.file,t.x,t.y,t.worldWidth,t.worldHeight,-2)
  for(const p of [...layout,...(m.actors||[])]){
    const sprite=p.sprite?m.cast[p.sprite]:m.sprites[p.id]
    const w=sprite.worldWidth,h=sprite.worldHeight,k=h/sprite.cell[1]
    const z=p.sprite||sprite.layer==='depth'?p.y:sprite.layer==='water'?-1:0
    if(sprite.shadow||p.sprite){
      const [a,b]=sprite.shadow||[48,12]
      add(m.shadow.file,p.x-a,p.y-b,2*a,2*b,z-.1)
    }
    add(sprite.file,p.x-(p.flip?w-sprite.anchor[0]*k:sprite.anchor[0]*k),p.y-sprite.anchor[1]*k,w,h,z,p.flip)
  }
  const bg=document.createElement('canvas');bg.width=1920;bg.height=1080
  const ctx=bg.getContext('2d');ctx.imageSmoothingQuality='high'
  await Promise.all(parts.map(async p=>p.im=await image(dir+p.file)))
  for(const p of parts.sort((a,b)=>a.z-b.z)){
    ctx.save();ctx.translate(p.x+(p.flip?p.w:0),p.y);if(p.flip)ctx.scale(-1,1)
    ctx.drawImage(p.im,0,0,p.w,p.h);ctx.restore()
    images.delete(dir+p.file)
  }
  return bg
}
export const background=zone=>{
  if(!scenes.has(zone))scenes.set(zone,terrain(zone))
  return scenes.get(zone)
}
// Original crop/anchor coordinates from previews/warrior-wide-sweep/app.mjs.
const poses=[
  [12,9,366,381,191,386],[440,10,399,379,588,379],[862,10,328,377,998,376],
  [73,449,284,366,184,804],[450,420,369,393,579,802],[900,391,282,420,1031,804],
  [22,837,354,406,214,1233],[420,860,402,381,559,1222],[915,817,253,424,1040,1233],
  [70,10,350,499,247,498,.208],[550,10,405,500,729,494,.208],
  [32,547,473,464,218,998,.208],[581,513,345,490,738,991,.208],
  [27,1030,480,491,204,1505,.208],[540,1040,393,475,736,1503,.208]
]
const cuts=[[0,10,1,2,8],[3,11,4,12,8],[6,13,7,14,8]]
const spawns=[[1160,569],[745,612],[1352,453],[515,535],[1415,640],[760,420],[595,753],[1372,785]]
const defaults=[[955,563],[1050,540],[810,596],[960,540]]
const destinations=[null,null,[1090,549],[1050,305],[610,550],[1330,420]]
export async function makeWorld(canvas,act){
  const c=canvas.getContext('2d'),keys=new Set()
  const [idle,run,slime,jelly,down,rise,combo,between]=await Promise.all([
    'warrior-v8/idle.png','warrior-v8/run.png','warrior-preview/slime.png','items-v93/png/jelly.png',
    'warrior-down-v63/down.png','warrior-rise-v63/rise.png','field-lite-v77/warrior/combo.webp','field-lite-v77/warrior/between.webp'
  ].map(f=>image(art+f)))
  c.imageSmoothingQuality='medium';c.lineJoin='round'
  const shade=c.createRadialGradient(960,540,285,960,540,1160)
  shade.addColorStop(0,'#0f281600');shade.addColorStop(1,'#051b23a1')
  let x,y,zone,bg,mobs,loot,face,walking,route,cut,step=0,effect,fall,clock=0,view=1,glowUntil=0
  const point=(p)=>[960+(p[0]-960)*view,540+(p[1]-540)*view]
  const goal=s=>s.stage===1?mobs[0]:s.stage===2?loot:destinations[s.stage]
  const stop=()=>{keys.clear();walking=false;route=null}
  function set(s,scene,full=false){
    const z=s.stage<3?0:s.stage===3?1:s.stage<6?2:3
    if(full||zone!==z){
      zone=z;bg=scene;glowUntil=0;[x,y]=defaults[z];face=z===2?-1:1;stop()
      if(full&&s.stage===5){x=1155;y=539;face=1}
      mobs=spawns.slice(s.kills);loot=destinations[2];cut=effect=fall=null
    }
    if(zone===3)face=1
  }
  function target(s,p=goal(s)){
    if(!p||fall||(cut&&!cut.hit))return
    if(cut&&s.stage===2)cut=null
    stop()
    const st=s.stage
    const gap=st===1?108:st===3?0:95
    const side=p[0]>x?1:-1
    route={end:[p[0]-side*gap,p[1]+(st===3?0:12)],action:st,subject:p}
  }
  const distance=([a,b])=>Math.hypot(x-a,y-b)
  function activate(s,p){
    const dest=goal(s)
    if(!dest||fall||(cut&&!(cut.hit&&s.stage===2)))return
    if(s.stage===1){
      const m=p||dest
      if(distance(m)>153)return target(s,m)
      face=x<m[0]?1:-1
      cut={m,style:s.kills,start:clock,hit:false}
    }else if(distance(dest)>(s.stage===3?55:155))target(s)
    else {stop();act(['','','take','enter','trade','trade'][s.stage])}
  }
  function pointer(s,pos,right){
    if(fall||(cut&&!(cut.hit&&s.stage===2)))return
    const p=[960+(pos[0]-960)/view,540+(pos[1]-540)/view]
    if(!right && s.stage===1){
      const m=mobs.find(([a,b])=>Math.hypot(a-p[0],b-36-p[1])<65)
      if(m){target(s,m);return true}
    }
    const q=goal(s)
    if(!right&&q&&Math.hypot(q[0]-p[0],q[1]-p[1]-45)<104){target(s);return}
    stop();route={end:[clamp(p[0],365,1550),clamp(p[1],285,814)]}
  }
  function move(s,dt){
    walking=false
    if(cut||fall)return
    let dx=Number(keys.has('d'))-Number(keys.has('a')),dy=Number(keys.has('s'))-Number(keys.has('w'))
    if(dx||dy)route=null
    if(route){dx=route.end[0]-x;dy=route.end[1]-y}
    const d=Math.hypot(dx,dy),v=dt*.22
    if(d>0){
      const k=route?Math.min(1,v/d):v/d
      const nx=clamp(x+dx*k,365,1550),ny=clamp(y+dy*k,285,814)
      step+=Math.hypot(nx-x,ny-y);walking=nx!==x||ny!==y
      x=nx;y=ny;if(Math.abs(dx)>.01)face=Math.sign(dx)
    }
    if(s.stage===3&&distance(goal(s))<49){stop();act('enter');return}
    if(route&&d<=v+.01){
      const r=route;stop()
      if(r.action===s.stage)activate(s,r.subject)
    }
  }
  function oval(a,b,w,h,color){
    c.beginPath();c.ellipse(a,b,w,h,0,0,Math.PI*2);c.fillStyle=color;c.fill()
  }
  function label(text,a,b,n=19,col='#fff8d7'){
    c.font=`600 ${n}px Prompt`;c.textAlign='center';c.lineWidth=5;c.strokeStyle='#332119';c.fillStyle=col
    c.strokeText(text,a,b);c.fillText(text,a,b)
  }
  function ring(a,b,t,r,calm){
    c.save();c.translate(a,b);c.scale(1,.32)
    const glow=c.createRadialGradient(0,0,0,0,0,r*1.5)
    glow.addColorStop(0,'#fff38570');glow.addColorStop(.65,'#ffd13b5a');glow.addColorStop(1,'#ffea7d00')
    oval(0,0,r*1.5,r*1.5,glow)
    c.shadowBlur=12;c.shadowColor='#ffc331'
    for(let i=0;i<2;i++){
      c.beginPath();c.arc(0,0,r-i*6,0,Math.PI*2);c.lineWidth=i?2:4;c.strokeStyle=i?'#ffa523':'#fff6ad';c.stroke()
    }
    c.restore()
    if(!calm)for(let i=0;i<10;i++){
      const p=(t/1200+i*.273)%1
      c.globalAlpha=Math.sin(p*Math.PI);oval(a+Math.sin(5*i)*r,b-p*r*1.23,2,3,'#fff8b7')
    }
    c.globalAlpha=1
  }
  function frame(im,i,w=424){c.drawImage(im,i%(im.width/w)*w,Math.floor(i/(im.width/w))*512,w,512,-w*.14,-128.8,w*.28,143.36)}
  function actor(s,t,calm){
    oval(x,y,43,11,'#1e251b66')
    c.save();c.translate(x,y);c.scale(face,1)
    if(fall){
      const elapsed=t-fall.start
      if(elapsed<3000)frame(down,Math.min(6,Math.floor(elapsed/88)))
      else frame(rise,Math.min(3,Math.floor((elapsed-3000)/100)))
    }else if(cut){
      const d=t-cut.start,i=cuts[cut.style][d<100?0:d<163?1:d<232?2:d<360?3:4]
      const [sx,sy,w,h,px,py,k=.25]=poses[i],scale=k*1.39
      c.drawImage(i<9?combo:between,sx,sy,w,h,(sx-px)*scale,(sy-py)*scale,w*scale,h*scale)
      if(d>=132&&d<=335){
        c.globalAlpha=Math.sin(Math.PI*(d-132)/203)
        c.beginPath();c.moveTo(2,-140);c.quadraticCurveTo(224,-57,85,2);c.quadraticCurveTo(185,-55,2,-140)
        c.fillStyle='#d1ffff';c.shadowColor='#5fc9ff';c.shadowBlur=13;c.fill()
      }
    }else if(walking)frame(run,Math.floor(step/18.5)%8)
    else c.drawImage(idle,-49.5,-129+(calm?0:Math.sin(t*.003)*1.2),99,144)
    c.restore()
    if(fall)return
    label('Lv. 1  '+s.name,x,y-157,20)
    c.beginPath();c.roundRect(x-52,y-148,104,10,5);c.fillStyle='#382c25';c.fill()
    c.beginPath();c.roundRect(x-50,y-146,100-6*s.kills,6,4);c.fillStyle='#96f48c';c.fill()
  }
  function draw(s,dt,calm){
    clock+=dt;const t=clock
    if(fall&&t-fall.start>=3400){fall=null;[x,y]=defaults[zone];act('alive')}
    if(cut&&!cut.hit&&t-cut.start>=163){
      cut.hit=true;const [a,b]=cut.m;loot=[a,b];effect={a,b,t}
      mobs=mobs.filter(p=>p!==cut.m);act('hit')
    }
    if(cut&&t-cut.start>=455)cut=null
    move(s,dt)
    c.save();c.translate(960,540);c.scale(view,view);c.translate(-960,-540)
    c.drawImage(bg,0,0,1920,1080);c.fillStyle=shade;c.fillRect(0,0,1920,1080)
    const g=goal(s)
    if(g&&!fall)ring(...g,t,s.stage===3?71:53,calm)
    if(t<glowUntil)ring(x,y,t,67,calm)
    if(zone===0)for(const [i,[a,b]] of mobs.entries()){
      const bounce=calm?0:Math.sin(t*.004+i*2.4)*3
      oval(a,b,33,8,'#23301e4a')
      c.save();c.translate(a,b);if(a>x)c.scale(-1,1);c.drawImage(slime,-42,-75+bounce,84,76-bounce);c.restore()
      if(i===0&&s.stage===1)label('สไลม์ใบไม้',a,b-92,18,'#ffedb2')
      c.fillStyle='#391e17';c.fillRect(a-28,b-85,56,7);c.fillStyle='#ee7360';c.fillRect(a-26,b-83,52,3)
    }
    if(s.stage===2)c.drawImage(jelly,loot[0]-29,loot[1]-60,58,58)
    actor(s,t,calm)
    if(effect&&t-effect.t<540){
      const p=(t-effect.t)/540;c.globalAlpha=1-p
      for(let i=0;i<10;i++)oval(effect.a+Math.cos(i*2.4)*64*p,effect.b-40+Math.sin(i*2.4)*70*p,4,4,'#eeffff')
      c.globalAlpha=1
    }
    c.restore()
    const [cx,cy]=centers[zone]
    return {focus:g&&point(g),avatar:point([x,y]),map:[(cx+x-960)/7680,(cy+y-540)/4320],left:fall?Math.max(0,3000-t+fall.start):null}
  }
  return {keys,draw,target,activate,pointer,set,stop,enRoute:()=>!!route||!!cut,zoom:n=>view=clamp(n,1,1.35),
    reward:()=>{glowUntil=clock+2650},faint:()=>{stop();cut=effect=null;fall={start:clock}}}
}
