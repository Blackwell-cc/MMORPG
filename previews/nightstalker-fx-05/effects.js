// Deterministic effects sampled in rig space. No particles persist between shots.
const contact=292, cancelAt=150
function sample(t,swap,result){
  const cancel=result==='cancel'
  const clock=cancel&&t>=cancelAt?cancelAt*(1-ramp(t,cancelAt,360)):t
  const r=poseFor(clock,swap)
  if(result==='miss'&&t>contact){
    const velocity=(state.range-shaft+7-launch.x-stroke)/(contact-free)
    r.flight.x+=velocity*(t-contact)
    if(t>=446)r.flight=null
  }
  r.charge=ramp(t,73,fire)*(cancel?1-ramp(t,cancelAt,220):1-ramp(t,fire,free))
  r.flash=cancel?0:ramp(t,fire,free)*(1-ramp(t,free,302))
  r.hit=result==='hit'&&t>=contact&&t<540
  r.age=t
  return r
}
function flare(x,y,radius,col,alpha=1){
  if(alpha<=0||radius<=0)return
  const g=c.createRadialGradient(x,y,0,x,y,radius)
  g.addColorStop(0,col+'ff');g.addColorStop(.32,col+'8a');g.addColorStop(1,col+'00')
  c.save();c.globalAlpha*=alpha;c.fillStyle=g
  c.fillRect(x-radius,y-radius,radius*2,radius*2);c.restore()
}
function jewel(x,y,w,h,a,color){
  c.save();c.translate(x,y);c.rotate(a)
  c.beginPath();c.moveTo(w,0);c.lineTo(0,h);c.lineTo(-w,0);c.lineTo(0,-h)
  c.fillStyle=color;c.fill();c.restore()
}
function glitter(x,y,size,a){
  c.save();c.translate(x,y);c.rotate(a);c.scale(size,size)
  c.fillStyle='#fffff4'
  c.fill(new Path2D('M0 -1Q.045 -.06 .72 0Q.045 .06 0 1Q-.045 .06 -.72 0Q-.045 -.06 0 -1'))
  c.restore()
}
// A tapered arc with a dark violet back edge and a pearl cutting edge.
function crescent(x,y,angle,w,h,power){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);c.globalAlpha*=power
  c.fillStyle='#461777'
  c.fill(new Path2D('M-1 -1 C.44 -.7 .48 .63 -1 1 C.1 .62 .1 -.61 -1 -1'))
  c.fillStyle='#b28aff'
  c.fill(new Path2D('M-1 -1 C.43 -.68 .37 .65 -1 1 C.21 .5 .06 -.68 -1 -1'))
  c.fillStyle='#fffaff'
  c.fill(new Path2D('M-1 -1 C.27 -.68 .37 .57 -1 1 C.13 .48 .05 -.64 -1 -1'))
  c.restore()
}
function lightShot(r){
  const {age:t,flash,charge}=r
  if(charge>0){
    // Trace the moving limbs, meeting at the tip of the loaded dart.
    joint(c,r.right.hand,()=>{
      c.globalAlpha*=charge
      c.shadowColor='#b37bff';c.shadowBlur=12
      c.strokeStyle='#fceeff';c.lineWidth=2
      c.stroke(new Path2D('M117 -46 Q160 -48 178 -10 M120 49 Q165 51 182 5'))
      flare(179,-9,31,'#bc74ff')
      glitter(179,-9,12+charge*11,.12)
      for(const s of [-1,1]){
        const u=1-charge
        jewel(180-55*u,-10+s*u*41,4,2,.6*s,'#ffe9ff')
      }
    })
  }
  if(flash>0){
    // The muzzle pulse is detached from the wrist before the kick.
    const u=(t-fire)/(302-fire)
    c.save();c.translate(launch.x+shaft,launch.y)
    c.globalAlpha*=flash
    flare(8,0,96,'#6025b7',.88);flare(13,0,60,'#e386fe')
    c.shadowColor='#894cff';c.shadowBlur=10
    crescent(15+36*u,0,-.09,51+20*u,56+37*u,1)
    crescent(2+25*u,0,.08,34,40+35*u,.74)
    jewel(52,0,93,4,0,'#f5afff');jewel(51,0,78,2,0,'#fff')
    glitter(17,0,51,-.18)
    for(let j=0;j<14;j++){
      const a=j*2.4, v=(28+93*u)*(.64+(j%4)*.13)
      jewel(13+v*.68*Math.cos(a),v*Math.sin(a),j%3?5:11,1.6,a,j%3?'#eee0ff':'#ff5486')
    }
    c.restore()
  }
  if(r.flight)wake(r)
}
function wake(r){
  const t=r.age
  const tip=r.flight.x+shaft
  const end=state.result==='miss'?438:contact
  const fade=1-ramp(t,end,end+92)
  if(!fade)return
  const len=Math.min(tip-launch.x-shaft,264)*fade
  c.save();c.translate(tip,launch.y);c.globalAlpha*=fade
  c.scale(len/264,1)
  // Ink wake and the fine red thread of the scarf.
  const {p,g}=brush(c)
  p('M-267 -8 Q-203 8 -164 -6 Q-133 -18 -68 -10 L-3 0 Q-70 11 -138 9 Q-222 -4 -267 -8',g(-266,0,0,0,'#39145400','#311348','#6f33be','#fff8ff'),null)
  c.shadowColor='#ab59ff';c.shadowBlur=10
  p('M-252 11 C-153 26 -132 -25 -27 -4 C-135 -19 -158 31 -252 11','#cf87ff',null)
  p('M-232 -20 C-165 -22 -153 20 -51 7 C-163 26 -155 -22 -232 -20','#ef4276',null)
  p('M-264 0L-12 -3L-3 1L-102 3Z','#f2dcff',null)
  for(let i=0;i<14;i++){
    const f=(i*.618+(t-free)*.003)%1
    const y=Math.sin(i*37)*f*30
    jewel(-f*260,y,3+7*f,1.15,-y*.004,i%3?'#dec5ff':'#ff779e')
  }
  c.restore()
}
function lightTip(r){
  if(!r.flight)return
  const t=r.age
  if(t<contact||state.result==='miss'){
    c.save();c.translate(r.flight.x+shaft,launch.y)
    c.globalAlpha*=1-ramp(t,373,430)
    flare(-7,0,38,'#af62ff')
    jewel(-18,0,36,4,0,'#b399ff');jewel(-18,0,31,2,0,'#fff')
    glitter(-3,0,15,.12)
    c.restore()
  }
  if(!r.hit)return
  const dt=t-contact, u=dt/248
  const spread=1-(1-u)**3, fade=1-ramp(u,.32,1)
  c.save();c.translate(state.range,launch.y)
  c.globalAlpha*=fade
  flare(0,0,115,'#230b41',.96)
  flare(0,0,91,'#7923cb',.9)
  for(let i=0;i<24;i++){
    const a=i*2.4+.35
    const length=26+spread*(42+(i*19)%81)
    const x=Math.cos(a)*length,y=Math.sin(a)*length+33*u*u
    const w=3+(i%5)*3*(1-u)
    jewel(x,y,w,w*.22,a+u*.5,i%3===0?'#fa487b':i%2?'#311541':'#c284ff')
    jewel(x,y,w*.69,.85,a+u*.5,'#ffe8ff')
    if(i%5===0)glitter(x*.73,y*.73,7,.4)
  }
  c.shadowBlur=14;c.shadowColor='#b160ff'
  const size=40+spread*67
  crescent(size*.7,0,-.42-u*.7,size*.93,size,1)
  crescent(-size*.56,2,Math.PI-.46-u*.7,size*.77,size*.79,.85)
  c.rotate(-.52)
  const cut=1-ramp(dt,14,124)
  c.globalAlpha*=cut
  jewel(0,0,124,11,0,'#c03578')
  jewel(0,0,135,4,0,'#ffdaed')
  jewel(0,0,87,6,Math.PI/2,'#bb9cff')
  flare(0,0,42,'#fcdfff')
  glitter(0,0,49,.03)
  c.restore()
}
// A cached twilight range for checking the same colors against dark terrain.
let scenery
function drawNight(){
  if(!scenery){
    scenery=document.createElement('canvas')
    scenery.width=1920;scenery.height=723
    const b=scenery.getContext('2d')
    b.scale(1.5,1.5)
    const sky=b.createLinearGradient(0,0,0,482)
    for(const [v,col] of [[0,'#151831'],[.52,'#535182'],[.8,'#a27691'],[1,'#33294b']])sky.addColorStop(v,col)
    b.fillStyle=sky;b.fillRect(0,0,1280,482)
    for(let i=0;i<172;i++){
      b.fillStyle=i%4?'#b5d3ff70':'#fff6e2c0'
      b.fillRect((i*321.36)%1280,(i*i*11.23)%265,1+i%2,1+i%2)
    }
    const moon=b.createRadialGradient(640,100,20,640,100,184)
    moon.addColorStop(0,'#e8eaff62');moon.addColorStop(1,'#c6afff00')
    b.fillStyle=moon;b.fillRect(442,0,400,290)
    b.fillStyle='#fff5db'
    b.fill(new Path2D('M654 63 A38 38 0 1 0 677 106 A33 33 0 1 1 654 63'))
    for(let k=0;k<3;k++){
      b.fillStyle=['#494874','#31305a','#1a1b37'][k]
      b.beginPath()
      for(let i=0;i<=128;i++){
        const x=i*10
        const y=300+60*k+42*Math.cos(x*.008+k)+15*Math.sin(x*.026)+6*Math.cos(i*56)
        b.lineTo(x,y)
        if(k>0&&i%3===0){
          const h=42+((i*57)%87)+Math.abs(x-640)*.07
          for(const side of [-1,1]){
            for(let n=0;n<6;n++){
              const j=side<0?n:5-n
              const span=h*(.23-.029*j)
              const y0=y-h*j*.14
              if(side>0)b.lineTo(x+span*.45,y0-h*.17)
              b.lineTo(x+side*span,y0)
              if(side<0)b.lineTo(x-span*.45,y0-h*.17)
            }
            if(side<0)b.lineTo(x,y-h)
          }
          b.lineTo(x,y)
        }
      }
      b.lineTo(1280,482);b.lineTo(0,482);b.fill()
    }
    const fog=b.createLinearGradient(0,295,0,482)
    fog.addColorStop(0,'#8577ba00');fog.addColorStop(.8,'#77779c9d');fog.addColorStop(1,'#424266')
    b.fillStyle=fog;b.fillRect(0,295,1280,190)
    for(let i=0;i<84;i++){
      b.fillStyle=i%2?'#efe8ff16':'#090a2314'
      b.fillRect(i*101%1280,439+i*17%43,24+i*23%80,1)
    }
  }
  c.drawImage(scenery,0,66,1280,482)
  text('หน้าไม้จันทร์เสี้ยว',640,98,'17px P','#e5defe')
}
