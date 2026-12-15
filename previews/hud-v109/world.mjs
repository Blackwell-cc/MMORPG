import {paintHero} from './traveler.mjs'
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
// 20 px cells for the tutorial districts. Account for prop colliders and the
// foot radius, prefer the main roads and never allow diagonal corner cutting.
export function streets(zone,layout,defs){
  const town=zone==='town',cols=384,rows=130,weight=new Uint8Array(cols*rows)
  const [xMin,xMax,yMin,yMax]=town?[3060,6960,460,2240]:[5480,7130,500,1610]
  const at=(x,y)=>Math.floor(x/20)+Math.floor(y/20)*cols
  const center=i=>[i%cols*20+10,Math.floor(i/cols)*20+10]
  for(let i=0;i<weight.length;i++){
    const [x,y]=center(i)
    if(x<xMin||x>xMax||y<yMin||y>yMax)continue
    const road=town?Math.min(Math.abs(x-6060),Math.abs(y-1260+(x-4100)*.16),Math.abs(y-1730)):Math.abs(y-1000)
    weight[i]=10+Math.min(6,Math.floor(road/40))
  }
  for(const p of layout)for(const b of defs[p.id].colliders){
    const x=p.x+(p.flip?-b.dx:b.dx),y=p.y+b.dy,hw=b.r??b.w/2,hh=b.r??b.h/2
    for(let j=Math.max(0,Math.floor((y-hh-60)/20));j<=Math.min(rows-1,Math.floor((y+hh+60)/20));j++)
    for(let i=Math.max(0,Math.floor((x-hw-60)/20));i<=Math.min(cols-1,Math.floor((x+hw+60)/20));i++){
      const dx=Math.abs(i*20+10-x),dy=Math.abs(j*20+10-y),k=j*cols+i
      const d=b.shape==='circle'?Math.hypot(dx,dy)-b.r:Math.hypot(Math.max(0,dx-hw),Math.max(0,dy-hh))
      if(d<32)weight[k]=0
      else if(d<54&&weight[k])weight[k]+=9
    }
  }
  const safe=(x,y)=>!!weight[at(x,y)]
  function route(start,goal,gap=0){
    const root=at(...start),cost=new Int32Array(weight.length).fill(1e8)
    const back=new Int32Array(weight.length).fill(-1),todo=[[root]]
    cost[root]=0
    const dx=[1,1,0,-1,-1,-1,0,1],dy=[0,1,1,1,0,-1,-1,-1]
    const [gx,gy]=goal
    for(let d=0;d<todo.length;d++)for(const k of todo[d]||[]){
      if(cost[k]!==d)continue
      const [a,b]=center(k)
      if(Math.hypot(a-gx,b-gy)<=Math.max(16,gap)){
        const path=[]
        for(let i=k;i!==root;i=back[i])path.push(center(i))
        path.reverse()
        if(!gap&&safe(gx,gy))path.push(goal)
        // Keep the ends of straight runs. Smooth small deviations inside free cells.
        const result=[]
        for(let i=0;i<path.length;){
          const [x,y]=result.at(-1)||start
          let j=Math.min(path.length-1,i+8)
          for(;j>i;j--){
            const [tx,ty]=path[j],n=Math.ceil(Math.hypot(tx-x,ty-y)/4)
            let ok=true
            for(let t=1;t<n;t++)if(!safe(x+(tx-x)*t/n,y+(ty-y)*t/n)){ok=false;break}
            if(ok)break
          }
          result.push(path[j]);i=j+1
        }
        return result
      }
      for(let n=0;n<8;n++){
        const step=dx[n]+cols*dy[n],i=k+step
        if(!weight[i]||(n%2&&(!weight[k+dx[n]]||!weight[k+cols*dy[n]])))continue
        const sum=d+Math.round(weight[i]*(n%2?1.414:1))
        if(sum>=cost[i])continue
        cost[i]=sum;back[i]=k;(todo[sum]??=[]).push(i)
      }
    }
    return null
  }
  return {safe,route}
}
const scenes=new Map()
async function terrain(zone){
  const town=zone==='town',x0=town?1920:3840,y0=0,width=7680-x0,height=2880
  const dir=art+(town?'village-v69/':'meadow-v64/')
  const m=await json(dir+'manifest.json'),layout=await json(dir+m.placement)
  const parts=[],grid=streets(zone,layout,await json(dir+m.definitions))
  function add(file,x,y,w,h,z,flip=false){
    x-=x0;y-=y0
    if(x+w>0&&y+h>0&&x<width&&y<height)parts.push({file,x,y,w,h,z,flip})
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
  const bg=document.createElement('canvas');bg.width=width;bg.height=height
  const ctx=bg.getContext('2d');ctx.imageSmoothingQuality='high'
  await Promise.all(parts.map(async p=>p.im=await image(dir+p.file)))
  for(const p of parts.sort((a,b)=>a.z-b.z)){
    ctx.save();ctx.translate(p.x+(p.flip?p.w:0),p.y);if(p.flip)ctx.scale(-1,1)
    ctx.drawImage(p.im,0,0,p.w,p.h);ctx.restore()
    images.delete(dir+p.file)
  }
  return {bg,x0,zone,grid}
}
export const background=zone=>{
  if(!scenes.has(zone))scenes.set(zone,terrain(zone))
  return scenes.get(zone)
}
export const spawns=[[6800,965],[6410,981],[6620,1070],[6140,874],[5920,1010],[6950,1130],[6250,1120]]
const guild=[4055,1206]
export const destinations={1:guild,3:[6520,1580],4:[6060,550],7:[6620,560],8:[5800,1710],9:guild}
export const starts=[null,[3775,1270],[3950,1270],[3950,1270],[6410,1600],[6620,795],[6520,1010],[6520,1010],[6060,785],[5880,1780],[3950,1260]]
const action={1:'guild',3:'trade',4:'depart',5:'strike',6:'take',7:'return',8:'trade',9:'guild'}
const gate=s=>s.stage===4||s.stage===7
const radius=s=>gate(s)?38:s.stage===5?111:105
export async function makeWorld(canvas,act){
  const c=canvas.getContext('2d'),keys=new Set()
  const [slime,jelly,down,rise]=await Promise.all([
    'warrior-preview/slime.png','items-v93/png/jelly.png','warrior-down-v63/down.png','warrior-rise-v63/rise.png'
  ].map(f=>image(art+f)))
  c.imageSmoothingQuality='medium';c.lineJoin='round'
  const shade=c.createRadialGradient(960,540,285,960,540,1160)
  shade.addColorStop(0,'#0f281600');shade.addColorStop(1,'#051b23a1')
  let x,y,zone,bg,mobs,loot,face,walking,route,cut,step=0,effect,fall,clock=0,view=1,glowUntil=0
  let camX=0,camY=0
  const point=([a,b])=>[960+(a-camX)*view,540+(b-camY)*view]
  const goal=s=>s.stage===5?mobs[0]:s.stage===6?loot:destinations[s.stage]
  const stop=()=>{keys.clear();walking=false;route=null}
  function set(s,scene){
    zone=scene.zone;bg=scene;glowUntil=0
    ;[x,y]=starts[s.stage];face=1;stop();step=0
    mobs=spawns.slice(s.kills);loot=[6620,1070];cut=effect=fall=null
  }
  const distance=([a,b])=>Math.hypot(x-a,y-b)
  function arrive(s,p,walkOnly){
    stop()
    if(!p)return
    face=x<p[0]?1:-1
    if(walkOnly&&s.stage===5){act('ready');return}
    if(s.stage===5)cut={m:p,style:s.kills,start:clock,hit:false}
    else act(action[s.stage])
  }
  function target(s,p=goal(s),walkOnly=false){
    if(!p||fall||(cut&&!cut.hit))return
    if(cut&&s.stage===5)return
    stop()
    if(distance(p)<=radius(s)+6)return arrive(s,p,walkOnly)
    const path=bg.grid.route([x,y],p,radius(s))
    if(!path)return act('blocked')
    route={path,p,walkOnly}
  }
  function pointer(s,pos,right){
    if(fall||(cut&&!cut.hit))return
    const p=[camX+(pos[0]-960)/view,camY+(pos[1]-540)/view]
    if(!right&&s.stage===5){
      const m=mobs.find(([a,b])=>Math.hypot(a-p[0],b-36-p[1])<65)
      if(m){target(s,m);return true}
    }
    const q=goal(s)
    if(!right&&q&&Math.hypot(q[0]-p[0],q[1]-p[1]-(gate(s)?0:46))<106){target(s);return}
    stop()
    const path=bg.grid.safe(...p)&&bg.grid.route([x,y],p)
    if(path)route={path}
    else act('blocked')
  }
  function move(s,dt){
    walking=false
    if(cut||fall)return
    const vx=Number(keys.has('d'))-Number(keys.has('a')),vy=Number(keys.has('s'))-Number(keys.has('w'))
    let v=dt*.22
    const advance=(a,b)=>{
      step+=Math.hypot(a-x,b-y)
      if(Math.abs(a-x)>.1)face=Math.sign(a-x)
      walking=walking||x!==a||y!==b;x=a;y=b
    }
    if(vx||vy){
      route=null
      const k=v/Math.hypot(vx,vy)
      const a=bg.grid.safe(x+vx*k,y)?x+vx*k:x
      advance(a,bg.grid.safe(a,y+vy*k)?y+vy*k:y)
    }
    while(route&&route.path.length&&v>0){
      const [a,b]=route.path[0],d=distance([a,b])
      if(d<=v){advance(a,b);route.path.shift();v-=d}
      else {advance(x+(a-x)*v/d,y+(b-y)*v/d);v=0}
    }
    if(gate(s)&&distance(goal(s))<=53){arrive(s,goal(s));return}
    if(route&&!route.path.length)arrive(s,route.p,route.walkOnly)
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
    }else paintHero(c,s.equipped,walking,step,cut,t,calm)
    c.restore()
    if(fall)return
    label('Lv. 1  '+s.name,x,y-157,20)
    c.beginPath();c.roundRect(x-52,y-148,104,10,5);c.fillStyle='#382c25';c.fill()
    c.beginPath();c.roundRect(x-50,y-146,100-6*s.kills,6,4);c.fillStyle='#96f48c';c.fill()
  }
  function draw(s,dt,calm){
    clock+=dt;const t=clock
    if(fall&&t-fall.start>=3400){fall=null;[x,y]=starts[5];act('alive')}
    if(cut&&!cut.hit&&t-cut.start>=163){
      cut.hit=true;const [a,b]=cut.m;loot=[a,b];effect={a,b,t}
      mobs=mobs.filter(p=>p!==cut.m);act('hit')
    }
    if(cut&&t-cut.start>=455)cut=null
    move(s,dt)
    camX=clamp(Math.round(x),bg.x0+960,6720);camY=clamp(Math.round(y-95*clamp((4580-x)/440,0,1)),540,2340)
    c.save();c.translate(960,540);c.scale(view,view);c.translate(-camX,-camY)
    c.drawImage(bg.bg,camX-bg.x0-960,camY-540,1920,1080,camX-960,camY-540,1920,1080)
    const g=goal(s)
    if(g&&!fall)ring(...g,t,gate(s)?71:53,calm)
    if(t<glowUntil)ring(x,y,t,67,calm)
    if(zone==='field')for(const [i,[a,b]] of mobs.entries()){
      const bounce=calm?0:Math.sin(t*.004+i*2.4)*3
      oval(a,b,33,8,'#23301e4a')
      c.save();c.translate(a,b);if(a>x)c.scale(-1,1);c.drawImage(slime,-42,-75+bounce,84,76-bounce);c.restore()
      if(i===0&&s.stage===5)label('สไลม์ใบไม้',a,b-92,18,'#ffedb2')
      c.fillStyle='#391e17';c.fillRect(a-28,b-85,56,7);c.fillStyle='#ee7360';c.fillRect(a-26,b-83,52,3)
    }
    if(s.stage===6)c.drawImage(jelly,loot[0]-29,loot[1]-60,58,58)
    actor(s,t,calm)
    if(effect&&t-effect.t<540){
      const p=(t-effect.t)/540;c.globalAlpha=1-p
      for(let i=0;i<10;i++)oval(effect.a+Math.cos(i*2.4)*64*p,effect.b-40+Math.sin(i*2.4)*70*p,4,4,'#eeffff')
      c.globalAlpha=1
    }
    c.restore()
    c.fillStyle=shade;c.fillRect(0,0,1920,1080)
    const progress=g?Math.round(distance(g)):0
    return {focus:g&&point(g),map:[x/7680,y/4320],dest:g&&[g[0]/7680,g[1]/4320],progress,moving:!!route?.p,left:fall?Math.max(0,3000-t+fall.start):null}
  }
  return {keys,draw,target,pointer,set,stop,guiding:()=>!!route?.p,near:s=>goal(s)&&distance(goal(s))<=radius(s)+6,enRoute:()=>!!route||!!cut,zoom:n=>view=clamp(n,1,1.35),
    reward:()=>{glowUntil=clock+2650},faint:()=>{stop();cut=effect=null;fall={start:clock}}}
}
