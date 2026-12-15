import {enterHunt,rules,dropIcon,lootName} from './hunt.mjs'
import {jellyId} from './journey.mjs'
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
  return {bg,x0,zone,grid,people:(m.actors||[]).filter(p=>p.role==='talk')}
}
export const background=zone=>{
  if(!scenes.has(zone))scenes.set(zone,terrain(zone))
  return scenes.get(zone)
}
const guild=[4055,1206]
export const destinations={1:guild,3:[6520,1580],4:[6060,550],7:[6620,560],8:[5800,1710],9:guild}
export const starts=[null,[3775,1270],[3950,1270],[3950,1270],[6410,1600],[6620,795],[6520,1010],[6520,1010],[6060,785],[5880,1780],[3950,1260]]
const action={1:'guild',3:'trade',4:'depart',7:'return',8:'trade',9:'guild'}
// Proposed town names from data/Town/dialogue.md, paired with each NPC's current role.
const names={'guild-clerk':'มีนา · เจ้าหน้าที่กิลด์',merchant:'โทบี · ร้านรับซื้อ','potion-seller':'พริม · แม่ค้าน้ำยา'}
const gate=s=>s.stage===4||s.stage===7
const radius=s=>gate(s)?38:s.stage===5?120:105
const {DASH,PLAYER,PICKUP_RANGE}=rules
const pos=m=>[m.x,m.y]
const unit=(a,b)=>{const d=Math.hypot(a,b)||1;return [a/d,b/d]}
export async function makeWorld(canvas,act){
  const c=canvas.getContext('2d'),keys=new Set()
  const [slime,down,rise]=await Promise.all([
    'warrior-preview/slime.png','warrior-down-v63/down.png','warrior-rise-v63/rise.png'
  ].map(f=>image(art+f)))
  const icons={}
  await Promise.all(['jelly','leaf','amber','violet','cap'].map(async k=>icons[k]=await image(art+'items-v93/png/'+k+'.png')))
  c.imageSmoothingQuality='high';c.lineJoin='round'
  const shade=c.createRadialGradient(960,540,285,960,540,1160)
  shade.addColorStop(0,'#0f281600');shade.addColorStop(1,'#051b23a1')
  let x,y,bg,face,walking,route,step=0,fall,clock=0,view=1,glowUntil=0,camX=0,camY=0
  let room,snap,roll=-1,dashing,readyAt=0,locked,held=false,attackOnce=false
  let lastMove=[1,0],stuck=0
  const point=([a,b])=>[960+(a-camX)*view,540+(b-camY)*view]
  const distance=([a,b])=>Math.hypot(x-a,y-b)
  const nearest=list=>list.reduce((best,m)=>!best||distance(pos(m))<distance(pos(best))?m:best,null)
  const enemy=()=>snap?.mobs.find(m=>m.id===locked)||nearest(snap?.mobs||[])
  const jelly=()=>nearest(snap?.drops.filter(d=>d.itemTypeId===jellyId)||[])
  function goal(s){
    if(s.stage===5||s.stage===6){
      const m=(s.stage===6&&jelly())||enemy()
      return m&&pos(m)
    }
    return destinations[s.stage]
  }
  function stop(){
    keys.clear();walking=false;route=null;held=attackOnce=false
    room?.move(0,0)
  }
  function leave(){stop();room?.leave();room=snap=null;locked=null}
  async function set(s,scene){
    leave();bg=scene;glowUntil=0
    ;[x,y]=starts[s.stage];face=1;step=0;fall=dashing=null;roll=-1;readyAt=0;lastMove=[1,0]
    if(scene.zone==='field'){
      room=await enterHunt(s,act)
      snap=room.sample(0);x=snap.x;y=snap.y
    }
  }
  const input=()=>[Number(keys.has('d'))-Number(keys.has('a')),Number(keys.has('s'))-Number(keys.has('w'))]
  function dash(s){
    if(fall||dashing||snap?.ready>0||clock<readyAt)return
    const path=route?.path?.[0]||route?.p
    let [a,b]=input()
    if(!a&&!b)[a,b]=path?[path[0]-x,path[1]-y]:lastMove
    if(!a&&!b)return
    ;[a,b]=unit(a,b)
    if(Math.abs(a)>.05)face=Math.sign(a)
    if(room){
      if(route?.kind==='fight')stop()
      // Do not dash out of the portion of the field loaded in this preview.
      if(!bg.grid.safe(x+a*DASH.distance,y+b*DASH.distance))return act('blocked')
      if(s.stage!==7&&Math.hypot(x+a*DASH.distance-6620,y+b*DASH.distance-560)<154)return act('gateLocked')
      room.dash(a,b);return
    }
    readyAt=clock+DASH.cooldownMs
    dashing={a,b,start:clock,travel:0}
    roll=0
  }
  function arrive(s,p){
    stop()
    if(p){face=x<p[0]?1:-1;act(action[s.stage])}
  }
  function pursue(m,once){
    if(!m||!room)return
    stop();locked=m.id;attackOnce=once
    route={id:m.id,p:pos(m),kind:once?'fight':'guide'}
  }
  function collect(s,d){
    if(!room||fall)return
    d??=s.stage===6?jelly():(s.stage===5&&jelly())||nearest(snap.drops)
    if(!d)return act('noDrop')
    stop();route={p:pos(d),id:d.id,kind:'pickup'}
  }
  function target(s){
    if(fall||dashing)return
    if(s.stage===5||s.stage===6){
      if(s.stage===6&&jelly())return collect(s,jelly())
      const m=enemy()
      if(!m)return act('noTarget')
      return pursue(m,distance(pos(m))<=radius(s))
    }
    const p=goal(s)
    if(!p)return
    stop()
    if(!room&&distance(p)<=radius(s)+6)return arrive(s,p)
    const path=bg.grid.route([x,y],p,radius(s))
    if(!path)return act('blocked')
    route={path,p,kind:'gate'}
  }
  function pointer(s,xy,right){
    if(fall)return
    const p=[camX+(xy[0]-960)/view,camY+(xy[1]-540)/view]
    if(!right&&room){
      const pick=(list,h,r)=>list.map(m=>[m,Math.hypot(m.x-p[0],m.y-h-p[1])]).filter(t=>t[1]<r).sort((a,b)=>a[1]-b[1])[0]?.[0]
      const d=pick(snap.drops,23,24),m=pick(snap.mobs,37,56)
      if(d&&!m)return collect(s,d)
      if(m){pursue(m,true);held=true;return}
    }
    const q=goal(s)
    if(!right&&q&&s.stage!==5&&s.stage!==6&&Math.hypot(q[0]-p[0],q[1]-p[1]-(gate(s)?0:56))<100){target(s);return}
    stop()
    const path=bg.grid.safe(...p)&&bg.grid.route([x,y],p)
    if(path)route={path}
    else act('blocked')
  }
  function advance(a,b){
    const d=distance([a,b])
    step+=d
    if(Math.abs(a-x)>.1)face=Math.sign(a-x)
    if(d>.1)lastMove=unit(a-x,b-y)
    walking=walking||d>.05;x=a;y=b
  }
  function townMove(s,dt){
    const [vx,vy]=input()
    let v=dt*PLAYER.walkSpeed/1000
    if(dashing){
      const r=dashing
      roll=clamp((clock-r.start)/DASH.durationMs,0,1)
      // Follow the same navigation path when Shift is pressed during auto-walk.
      v=DASH.distance*roll-r.travel;r.travel+=v
      if(!route||vx||vy){
        while(v>0){
          const len=Math.min(v,4),a=x+r.a*len,b=y+r.b*len
          if(!bg.grid.safe(a,b))break
          advance(a,b);v-=len
        }
        v=0
      }
      if(roll>=1){dashing=null;roll=-1}
    }else if(vx||vy){
      route=null
      const k=v/Math.hypot(vx,vy)
      const a=bg.grid.safe(x+vx*k,y)?x+vx*k:x
      advance(a,bg.grid.safe(a,y+vy*k)?y+vy*k:y)
    }
    while(route?.path.length&&v>0){
      const [a,b]=route.path[0],d=distance([a,b])
      if(d<=v){advance(a,b);route.path.shift();v-=d}
      else {advance(x+(a-x)*v/d,y+(b-y)*v/d);v=0}
    }
    if(gate(s)&&distance(goal(s))<=53){arrive(s,goal(s));return}
    if(route&&!route.path.length){dashing=null;roll=-1;arrive(s,route.p)}
  }
  // The guided route unlocks the return gate after a jelly has been collected.
  function fieldInput(s,a,b){
    if(s.stage!==7&&b<0&&snap.p.y<690&&Math.abs(snap.p.x-6620)<140)b=0
    room.move(a,b)
  }
  function fieldMove(s,dt){
    snap=room.sample(dt)
    const {mobs,drops,now,p,cut}=snap
    const shift=distance([snap.x,snap.y])
    advance(snap.x,snap.y)
    roll=snap.dash
    if(!p.hp||p.upAt>now-PLAYER.getUpMs){
      if(!fall){stop();fall={start:clock};act('down')}
      return
    }
    if(fall){fall=null;act('alive')}
    const [dx,dy]=input()
    if(dx||dy){
      route=null;held=attackOnce=false
      const [a,b]=unit(dx,dy)
      fieldInput(s,bg.grid.safe(x+a*26,y)?a:0,bg.grid.safe(x,y+b*26)?b:0)
    }else{
      if(held&&!route&&locked)route={kind:'fight',id:locked}
      let dir=[0,0]
      if(route){
        const {id,kind}=route
        const obj=id&&(kind==='pickup'?drops:mobs).find(o=>o.id===id)
        if(id&&!obj){stop();locked=null}
        else {
          const gap=kind==='pickup'?PICKUP_RANGE*.8:kind==='gate'?50:120
          const g=obj?pos(obj):route.p
          if(kind==='gate'&&g){
            // FieldRoom freezes movement on entry and emits S2C.transfer.
            // Keep walking toward the gate until that event, including at the outer edge.
            while(route.path.length&&distance(route.path[0])<19)route.path.shift()
            const t=route.path[0]||g
            dir=unit(t[0]-x,t[1]-y)
          }else if(g&&distance(g)<gap){
            if(kind==='guide')stop()
            if(kind==='pickup'){stop();room.pickup(obj)}
            if(kind==='fight'){
              if(attackOnce||held){face=obj.x>x?1:-1;room.attack(obj);attackOnce=false}
              if(!held)route=null
            }
          }else{
            if(obj&&(!route.path?.length||Math.hypot(obj.x-route.p[0],obj.y-route.p[1])>42)){
              route.p=g;route.path=bg.grid.route([x,y],g,gap-24)||[g]
            }
            while(route.path?.length&&distance(route.path[0])<19)route.path.shift()
            const t=route.path?.[0]||g
            if(!t)stop()
            else {
              dir=unit(t[0]-x,t[1]-y)
              stuck=shift<.05?stuck+dt:0
              if(stuck>600){stop();stuck=0;dir=[0,0];act('blocked')}
            }
          }
        }
      }
      fieldInput(s,...dir)
    }
    const target=mobs.find(m=>m.id===cut?.target)
    if(target)face=target.x>x?1:-1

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
  function meter(a,b,w,h,ratio,color){
    c.beginPath();c.roundRect(a-w/2,b,w,h,h/2);c.fillStyle='#35231c';c.fill()
    if(ratio>0){
      c.beginPath();c.roundRect(a-w/2+2,b+2,(w-4)*Math.min(1,ratio),h-4,h/2);c.fillStyle=color;c.fill()
    }
  }
  function actor(s,t,calm){
    oval(x,y,43,11,'#1e251b66')
    c.save();c.translate(x,y);c.scale(face,1)
    if(fall){
      const elapsed=t-fall.start
      if(elapsed<3000)frame(down,Math.min(6,Math.floor(elapsed/88)))
      else frame(rise,Math.min(3,Math.floor((elapsed-3000)/100)))
    }else paintHero(c,s.equipped,walking,step,snap?.cut,snap?.now??t,calm,roll)
    c.restore()
    if(fall)return
    const p=snap?.vitals||s.vitals
    const avoid=bg.people.some(n=>Math.abs(x-n.x)<208&&Math.abs(y-n.y)<57)
    const base=y-(avoid?215:156)
    label('Lv. '+(p?.level||1)+'  '+s.name,x,base,20)
    meter(x,base+9,104,10,p?p.hp/p.maxHp:1,'#96f48c')
  }
  function monsters(calm,g){
    const {now,mobs,effects,drops}=snap
    for(const m of mobs){
      const a=m.action,area=a?.area
      if(area&&area.shape==='circle'&&now<a.resolvesAt){
        const f=clamp((now-a.startedAt)/(a.resolvesAt-a.startedAt),0,1)
        oval(area.x,area.y,area.radius,area.radius,'#a92a193f')
        c.lineWidth=3;c.strokeStyle='#ff8053';c.stroke()
        oval(area.x,area.y,area.radius*f,area.radius*f,'#ff5e393e')
      }
    }
    for(const d of drops){
      const a=d.x,b=d.y
      oval(a,b,20,7,'#241b1444')
      c.save();c.shadowColor='#ffda67';c.shadowBlur=9
      c.drawImage(icons[dropIcon(d.itemTypeId)],a-19,b-39,38,38);c.restore()
      if(distance([a,b])<135)label(lootName(d.itemTypeId)+' ×'+d.qty,a,b-46,16,'#fff0b7')
    }
    for(const m of mobs){
      const a=m.x,b=m.y
      const active=m.id===locked||g?.[0]===a
      const hit=effects.findLast(e=>e.targetId===m.id&&now-e.born<180)
      const swing=m.action&&clamp((now-m.action.startedAt)/(m.action.resolvesAt-m.action.startedAt),0,1)
      const bounce=calm?0:hit?-7*Math.sin((now-hit.born)/180*Math.PI):swing?Math.sin(swing*Math.PI*1.5)*11:Math.sin(now*.005+a*.02)*(m.mode==='chase'?7:2)
      oval(a,b,33,8,'#23301e4a')
      c.save();c.translate(a,b);if(Math.cos(m.facing)<0)c.scale(-1,1)
      if(hit)c.filter='brightness(1.45)'
      c.drawImage(slime,-42-bounce*.18,-75+bounce,84+bounce*.36,76-bounce);c.restore()
      const crowded=active&&Math.abs(a-x)<117&&b>y-64&&b<y+160
      const top=crowded?b+24:b-93
      meter(a,top,active?97:70,10,m.hp/m.maxHp,'#ff786a')
      if(m.shield>0)meter(a,top+10,active?97:70,7,m.shield/m.shieldMax,'#d1d9e5')
      if(active){
        label('สไลม์ใบไม้  Lv. 1',a,top-8,17,'#fff4cf')
        label(m.hp+' / '+m.maxHp,a,crowded?top+37:b+24,17)
      }
      if(m.stunUntil>now)label('BREAK',a,top-33,18,'#ffe181')
    }
  }
  function sparks(calm){
    for(const e of snap.effects){
      const f=(snap.now-e.born)/730
      const mine=e.targetKind==='player',color=e.dodged?'#b2ffed':mine?'#ff9f98':e.critical?'#ffdb56':'#fff7cd'
      c.save();c.globalAlpha=clamp(1.7-1.8*f,0,1)
      if(!calm&&f<.45&&!e.dodged){
        c.translate(e.x,e.y-(mine?70:42));c.strokeStyle='#fff5c2';c.lineWidth=3
        c.shadowColor='#ffc454';c.shadowBlur=7
        for(let i=0;i<10;i++){
          c.rotate(2.4);c.beginPath();c.moveTo(60*f,0);c.lineTo(60*f+21*(1-f*2)*(1+i%2),0);c.stroke()
        }
        c.setTransform(view,0,0,view,960-camX*view,540-camY*view)
      }
      label(e.dodged?'หลบ':(mine?'−':'')+(e.damage||e.absorbed||0)+(e.critical?'!':''),e.x+(mine?-77:(e.x>=x?1:-1)*(68+25*Math.sin(e.born))),e.y-(mine?189:92)-(calm?24:135*f),e.critical?41:32,color)
      c.restore()
    }
  }
  function draw(s,dt,calm){
    clock+=dt
    walking=false
    if(fall?.test){
      if(clock-fall.start>=3400){fall=null;act('alive')}
    }else if(room)fieldMove(s,dt)
    else townMove(s,dt)
    camX=clamp(Math.round(x),bg.x0+960,6720);camY=clamp(Math.round(y-95*clamp((4580-x)/440,0,1)),540,2340)
    c.save();c.translate(960,540);c.scale(view,view);c.translate(-camX,-camY)
    c.drawImage(bg.bg,camX-bg.x0-960,camY-540,1920,1080,camX-960,camY-540,1920,1080)
    const g=goal(s)
    if(g&&!fall)ring(...g,clock,gate(s)?71:53,calm)
    if(clock<glowUntil)ring(x,y,clock,67,calm)
    if(snap)monsters(calm,g)
    actor(s,clock,calm)
    for(const n of bg.people){
      if(names[n.sprite]&&Math.abs(n.x-camX)<1050&&Math.abs(n.y-camY)<790){
        label(names[n.sprite],n.x,n.y-142,21,'#ffe495')
      }
    }
    if(snap)sparks(calm)
    c.restore()
    c.fillStyle=shade;c.fillRect(0,0,1920,1080)
    const progress=g?Math.round(distance(g)):0
    return {focus:g&&point(g),map:[x/7680,y/4320],dest:g&&[g[0]/7680,g[1]/4320],progress,
      moving:!!route?.p&&route.kind!=='fight',left:fall?Math.max(0,3000-clock+fall.start):null,
      cooldown:snap?.ready??Math.max(0,readyAt-clock),vitals:snap?.vitals,loot:snap?.drops.length,
      findJelly:s.stage===6&&!jelly(),view,
      targetMob:snap&&enemy()?{...enemy(),at:point(pos(enemy()))}:null}
  }
  return {keys,draw,target,pointer,set,stop,leave,dash,collect,basic:()=>pursue(enemy(),true),release:()=>{held=false},
    guiding:()=>!!route?.p,near:s=>goal(s)&&distance(goal(s))<=radius(s)+6,zoom:n=>view=clamp(n,1,1.35),
    reward:()=>{glowUntil=clock+2650},faint:()=>{stop();fall={test:true,start:clock}}}
}
