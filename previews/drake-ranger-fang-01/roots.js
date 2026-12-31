// Ancient grove. Entity positions and pulse times are supplied by the field room.
const barkDark='#13261e',barkMid='#713b20',barkSun='#db903b',runeLight='#ecffb1'
function rootWood(c,p,w,glow){
  line(c,p,barkDark,w+5)
  line(c,p,barkMid,w)
  line(c,p.map((v,i)=>i%2?v-w*.21:v),barkSun,w*.42)
  line(c,p.map((v,i)=>i%2?v-w*.27:v),glow?sap:'#ffce70',w*.13)
  line(c,p.map((v,i)=>i%2?v+w*.18:v),'#321e18',w*.14)
}
// Each trunk grows over an arc and curls towards the centre, with hooked offshoots.
function graspingRoot(c,i,angle,grow,tight,finish){
  const side=Math.cos(angle)<0?-1:1
  const sx=Math.cos(angle)*(222+i%3*38),sy=Math.sin(angle)*149
  const ht=91+35*(i%3)+finish*55
  c.save();c.translate(sx,sy);c.scale(side,1)
  const p=[]
  for(let j=0;j<=25;j++){
    const q=grow*j/25
    p.push(42*Math.sin(q*3.45)+21*Math.sin(q*7+i)*q-q**4*(38+90*tight),-ht*q+46*q**5)
  }
  c.save();c.scale(1,.38)
  bloom(c,0,0,86,58,'#97de27',.8)
  c.restore()
  rootWood(c,p,21,finish>.1)
  // Branching roots taper into the soil rather than ending in a blunt cut.
  for(const s of [-1,1]){
    plate(c,[0,-21,s*15,-7,s*45,4,s*58,17,s*30,9,0,8],barkMid,barkDark,2)
    line(c,[0,-12,s*14,-1,s*42,6],gold,2)
    vineLeaf(c,s*10,0,s>0?-.7:-2.5,.78)
  }
  for(let j=8;j<=46;j+=6){
    const k=j%4?1:-1
    c.save();c.translate(p[j],p[j+1]);c.rotate(.4*k)
    plate(c,[0,-9,26*k,-28,14*k,1,0,10],barkSun,barkDark,2)
    line(c,[3,-5,21*k,-21],sap,2)
    if(j%4)vineLeaf(c,6,-4,-.8,.9)
    c.restore()
  }
  c.translate(p[50],p[51]);c.rotate(.6*grow-.15)
  plate(c,[10,13,-24,9,-63,-12,-85,6,-64,-24,-33,-27,4,-14],barkMid,barkDark,4)
  plate(c,[2,-13,-29,-24,-62,-22,-82,3,-49,-15,-33,-12],sap)
  plate(c,[-11,4,-32,-5,-37,12,-45,-9,-61,-13,-31,-17],gold)
  vineLeaf(c,-8,-13,-2.04,1.1)
  vineLeaf(c,-6,-10,-.96,.82,true)
  c.restore()
}
function rootSnare(c,x,y,t,pressure,calm){
  c.save();c.translate(x,y)
  const k=Math.min(1,t*5)
  c.scale(1,Math.max(.01,k))
  const r=42-11*pressure
  for(let j=0;j<2;j++){
    const path=[]
    for(let n=0;n<=30;n++){
      const a=n/30*tau*1.14+j*Math.PI+(calm?0:t*.8)
      path.push(r*Math.cos(a),Math.sin(a)*12-3-n*.94)
    }
    line(c,path,barkDark,10)
    line(c,path,barkMid,7)
    line(c,path.map((v,i)=>i%2?v-2:v),pressure>.38?runeLight:'#98e65c',3)
    vineLeaf(c,path[54],path[55],j?-.9:-2.2,.57)
  }
  if(pressure>.2){
    c.globalAlpha*=pressure
    for(let i=-1;i<=1;i++)diamond(c,i*32,-25-Math.abs(i)*14,5,24,.34*i,gold)
  }
  c.restore()
}
export function forestdraw(c,events,monsters,calm){
  const now=performance.now()
  for(const [id,f] of events){
    const t=(now-f.start)/1000
    if(t>3.2){events.delete(id);continue}
    const age=(now-f.pulse)/1000
    const beat=Math.max(0,1-age/.57)
    const squeeze=Math.sin(beat*Math.PI)
    const fin=f.wave===4?beat:0
    const open=Math.min(1,t*3.5)
    c.save();c.translate(f.x,f.y);c.lineJoin=c.lineCap='round'
    c.globalAlpha*=Math.min(1,open*2,Math.max(0,(2.88-t)*2.5))*(calm?.76:1)
    c.save();c.scale(1,.57)
    bloom(c,0,0,420,390,'#024032',.82)
    bloom(c,0,0,260+beat*73,260+beat*73,'#6aec28',calm?.22:.57)
    // Short broken crescents close on each confirmed hit, with no hard area outline.
    for(let i=0;i<10;i++){
      c.rotate(tau/10)
      const r=calm?210:122+beat*187
      circleF(c,r,0,.32,'#d2ff8690',3+fin*6)
      circleF(c,r+10,.06,.23,'#ffda79',2)
      line(c,[68,3,164,-8,192,5,279,-4],pine,9)
      line(c,[68,3,164,-8,192,5,279,-4],gold,2)
      diamond(c,r,1,12,5,0,pearl)
    }
    c.restore()
    for(let i=0;i<9;i++){
      const a=i*tau/9+.21
      const k=ramp(t,.025*(i%3),.38+i%3*.055)
      if(k>.01){
        c.save()
        c.globalAlpha*=k
        graspingRoot(c,i,a,k,calm?.15:squeeze,calm?0:fin)
        c.restore()
      }
    }
    for(const [key,v] of f.victims){
      const m=monsters.get(key)
      if(!m||!m.hp||!v.hold||t*1000>v.hold)continue
      rootSnare(c,m.wx-f.x,m.wy-f.y,t,calm?.2:squeeze,calm)
    }
    for(let i=0;i<(calm?12:45);i++){
      const q=(i*.618+t*.72)%1,a=i*2.4+t*.55
      const r=(108+164*q+fin*81)*open,x=r*Math.cos(a),y=r*Math.sin(a)*.55-149*q
      c.save();c.globalAlpha*=Math.sin(q*Math.PI)
      if(i%3===0)vineLeaf(c,x,y,a+t*4,.72,i%2===0)
      else{diamond(c,x,y,3,10+fin*20,.3,pearl);diamond(c,x,y,8,2,0,gold)}
      c.restore()
    }
    c.restore()
  }
}
// Crown of the forest wyrm. Forked antlers and cheek fronds grow from the same bark as the bindings.
function elderMask(c,glow){
  bloom(c,0,-16,172,115,'#83ff23',.55)
  for(const side of [-1,1]){
    c.save();c.scale(side,1)
    for(let i=0;i<4;i++){
      const x=39+i*9,y=21-i*15
      plate(c,[x-24,y-22,x+22,y-16,x+69,y-26,x+30,y+6,x-14,y+17],i%2?'#08755a':'#113b36',pine,4)
      line(c,[x-12,y+7,x+24,y-1,x+62,y-23],jade,3.5)
    }
    const antler=[38,-30,72,-50,92,-44,117,-61,146,-65]
    rootWood(c,antler,13,true)
    rootWood(c,[72,-50,74,-76,67,-90],7,false)
    rootWood(c,[116,-59,125,-85,143,-93],6,false)
    vineLeaf(c,81,-43,-1.1,.91)
    vineLeaf(c,110,-56,-.5,.99,true)
    plate(c,[0,-47,31,-60,69,-37,91,-40,61,-13,85,-4,46,21,32,43,0,50],'#073831',barkDark,4)
    plate(c,[1,-46,29,-53,64,-34,47,-31,23,-17,6,18],'#0aa579')
    plate(c,[6,-23,36,-45,77,-38,54,-28,19,-9,8,21],'#e8a644',barkDark,3)
    line(c,[10,-23,34,-41,67,-37],pearl,3)
    plate(c,[16,5,26,-11,52,-18,41,4,21,11],'#07201f')
    plate(c,[21,4,48,-13,37,2,26,6],sap)
    bloom(c,33,-2,23,13,'#baff38',.5+glow*.45)
    line(c,[26,2,40,-7],pearl,4)
    plate(c,[31,15,73,-2,63,17,47,22,38,51,34,30],gold,barkDark,3)
    line(c,[23,30,63,39,99,21,127,20],gold,3)
    plate(c,[0,7,27,25,23,42,0,52],'#207357')
    line(c,[5,21,17,29,12,32],pine,5)
    c.restore()
  }
  diamond(c,0,-34,17,35,0,gold)
  diamond(c,0,-34,10,24,0,'#00cd90')
  diamond(c,0,-36,5,13,0,pearl)
}
export function forestCrest(c,events,players,calm){
  const now=performance.now()
  for(const f of events.values()){
    const p=players.get(f.owner)
    const t=(now-f.start)/1000
    if(t>=2.91||t<0)continue
    const a=(now-f.pulse)/1000
    const pressure=Math.sin(Math.PI*Math.min(1,a/.6))
    const fin=f.wave===4
    c.save();c.lineJoin=c.lineCap='round'
    const grow=ramp(t,0,.46),fade=Math.min(1,(2.91-t)*2.4)
    const scale=(calm?.66:.76+pressure*.07+(fin?.18:0))*grow
    const side=p&&p.wx<f.x?1:-1
    c.globalAlpha*=Math.min(grow*2,fade)*(calm?.65:.96)
    c.translate(f.x+side*128,f.y-116-116*grow+(calm?0:pressure*(fin?44:9)))
    c.scale(scale,scale)
    c.save()
    c.globalAlpha*=.68
    for(const s of [-1,1]){
      const p=[]
      for(let j=0;j<21;j++){
        const q=j/20
        p.push(s*(61+55*Math.sin(q*5.2)+q*50),q*158-18)
      }
      rootWood(c,p,12,true)
      vineLeaf(c,p[14],p[15],s<0?-2.5:-.75,1.4,true)
    }
    c.restore()
    elderMask(c,pressure)
    c.restore()
  }
}
