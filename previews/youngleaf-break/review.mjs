import {dress} from '../warrior-rig-v99b/wardrobe.mjs';
import {evaluate} from '../warrior-rig-v99b/motion.mjs';
import {poseAt} from '../warrior-play-v99f/poses.mjs';
import {paintRibbon,paintEdge} from '../warrior-play-v99f/blade.mjs';
import {profile} from '../warrior-play-v99g/profile.mjs';
import {draw as glade} from '../meadow-motion-v2/glade.mjs';
import {draw as forest} from '../meadow-motion-v2/forest.mjs';
import {draw as shell} from '../meadow-motion-v2/shell.mjs';
import {drawStun} from './stun.mjs';
import {breakFX} from './break-fx.mjs';

const {images,monsters,moves,start}=window.DATA;
const $=s=>document.querySelector(s),canvas=$('canvas'),c=canvas.getContext('2d',{willReadFrequently:true});
const gold='#ffdb87',ice='#8cefef',mint='#89ecad',cream='#fff7dc';
const foot=552,H=264,heroX=548,X=856;
function panel(x,y,w,h,r,color,stroke){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=color;c.fill();
  if(stroke){c.lineWidth=2;c.strokeStyle=stroke;c.stroke()}
}
function text(s,x,y,size,fill=cream,align='center',edge=false){
  c.save();c.textAlign=align;c.textBaseline='middle';
  c.font='bold '+size+'px Tahoma, sans-serif';
  if(edge){c.lineWidth=6;c.lineJoin='round';c.strokeStyle='#18262b';c.strokeText(s,x,y)}
  c.fillStyle=fill;c.fillText(s,x,y);c.restore();
}
function plate(x,name,level,hp,max,tag,value,cap,hue){
  panel(x,32,423,136,20,'#0a1e23eb','#d3d196ae');
  text(name,x+23,64,27,cream,'left');text('Lv. '+level,x+398,64,22,gold,'right');
  for(const [i,k,v,limit,color] of [[0,'HP',hp,max,hue],[1,tag,value,cap,ice]]){
    const y=103+i*34;
    text(k,x+23,y,19,color,'left');
    panel(x+78,y-8,195,16,8,'#020f16');
    if(v)panel(x+78,y-8,195*v/limit,16,8,color);
    text(v+' / '+limit,x+399,y,19,cream,'right');
  }
}
function shadow(x,w,opacity=1){
  c.save();c.globalAlpha=.46*opacity;c.fillStyle='#06281b';c.beginPath();
  c.ellipse(x,foot,w,19,0,0,2*Math.PI);c.fill();c.restore();
}
function hero(t,swing,hit,calm){
  const ms=t-swing?.at,move=moves[swing?.n],active=move&&ms<move.durationMs;
  const action=active&&{kind:swing.n===3?'skill':'basic',combo:swing.n,move,startAt:0,visual:profile};
  const rig=active?poseAt(action,ms):evaluate('idle',t);
  const fx={action,bits:15,rig};
  const beat=move?.beats[0];
  const step=active&&!calm?(swing.n===3?67:42)*Math.sin(Math.PI/2*(ms<beat.atMs?ms/beat.atMs:
    1+(ms-beat.atMs)/(move.durationMs-beat.atMs))):0;
  shadow(heroX+step,87);
  c.save();c.translate(heroX+step-(calm?0:16*Math.sin(Math.PI*Math.min(1,(t-(hit?.at??-500))/186))),foot);
  c.scale(H/445,H/445);
  if(active)paintRibbon(c,ms/1000,fx,calm);
  dress(c,images,rig,15);
  if(active)paintEdge(c,ms/1000,fx,calm);
  c.restore();
}
function target(i,t,h,b,w,calm){
  const m=monsters[i],cfg=m.c.shield,age=b?t-b.at:-1;
  const [x,y,height]=[[262,423,349],[233,434,338],[256,440,229],[276,401,334],[257,442,359],[252,461,437]][i];
  const k=H*m.scale/height,draw=[glade,glade,forest,shell,shell,forest][i];
  const ratio=(h?.shield??cfg.max)/cfg.max,since=t-(h?.at??-1000);
  const dead=h?.hp===0,stun=b&&t<b.until&&!dead;
  let state='idle',u=t/2200%1,dx=0;
  if(dead){state='death';u=Math.min(since/710,1)}
  else if(!stun&&w&&t<w.contact+350){
    const dt=t-w.contact,wind=Math.min(134,(w.contact-w.at)*.45);
    if(dt<-wind){state='windup';u=(t-w.at)/(w.contact-w.at-wind)}
    else if(dt<100){
      state='attack';u=dt<0?.55*(1+dt/wind):.55+.45*dt/100;
      dx=-(calm?36:135)*Math.sin(Math.PI*(dt<0?.5*(1+dt/wind):.5+.5*dt/100));
    }else{state='recover';u=(dt-100)/250}
  }else if(!stun&&since<191){state='hurt';u=since/191}
  const cx=X+dx,cy=foot-(i===2?174:H*m.scale)/2;
  function fx(layer){
    if(dead)return;
    const z=Math.max(1.68,(foot-cy)*.021);
    c.save();c.translate(cx,cy);c.scale(z,z);
    breakFX(c,age/1000,cfg.stunMs/1000,ratio,layer,calm);
    c.restore();
  }
  shadow(cx,141*k,dead?1-u:1);fx('back');
  if(!dead||u<1){
    c.save();c.translate(cx,foot);c.scale(i>=3?-k:k,k);c.translate(-x,-y);
    if(stun)drawStun(c,m.img,m.key,age/cfg.stunMs,draw,calm);
    else draw(c,m.img,m.key,state,u);
    c.restore();
  }
  fx('front');
  if(!calm&&since<138&&!h.broke){
    const p=since/138;
    c.save();c.translate(X-65,cy);c.rotate(-.48);
    c.globalAlpha=1-p*p;
    for(let j=0;j<8;j++){
      c.rotate(Math.PI/4);
      const radius=(j%2?55:99)*(1+p*.4);
      c.fillStyle=j%2?'#fffff9':h.bonus?'#ffce55':'#92fff5';
      c.beginPath();c.moveTo(p*radius,0);c.lineTo(p*radius+5,7);
      c.lineTo(radius,0);c.lineTo(p*radius+5,-7);c.fill();
    }
    c.restore();
  }
}
function render(i,run,events,t){
  c.reset();
  const m=monsters[i],cfg=m.c.shield,calm=$('#calm').checked;
  const seen=events.filter(e=>e.at<=t),last=k=>seen.findLast(e=>e.kind===k);
  const h=last('hit'),s=last('swing'),counter=last('counter'),b=seen.find(e=>e.broke);
  const wind=last('windup'),w=wind&&!seen.some(e=>e.kind==='cancel'&&e.id===wind.id)?wind:null;
  const stun=h&&t<h.until,dead=h?.hp===0,loss=counter?.playerHp===0;
  const age=b?t-b.at:Infinity;
  c.save();
  if(!calm&&age<138)c.translate(7*(1-age/138)*Math.sin(age*.13),4*Math.cos(age*.23));
  c.drawImage(images.ground,-10,-10,1460,830);
  const shade=c.createLinearGradient(0,0,0,810);
  shade.addColorStop(0,'#041b21a8');shade.addColorStop(.3,'#041b2100');
  shade.addColorStop(.7,'#041b2100');shade.addColorStop(1,'#031317d9');
  c.fillStyle=shade;c.fillRect(-10,-10,1460,830);
  hero(t,s,counter,calm);target(i,t,h,b,w,calm);
  c.restore();
  plate(40,'Warrior',run.level,counter?.playerHp??run.hp,run.hp,'MP',s?.mp??start.mp,start.mp,mint);
  plate(977,m.name,m.level,h?.hp??m.c.maxHp,m.c.maxHp,'โล่',h?.shield??cfg.max,cfg.max,'#ff8975');
  text('U P C L A S S',720,61,25,gold,'center',true);
  text('ทุ่งใบอ่อน   /   0'+(i+1)+'  ·  06',720,102,21,cream,'center',true);
  const hits=seen.filter(e=>e.kind==='hit');
  for(const e of seen){
    const dt=t-e.at;
    if(dt>515||!['counter','hit'].includes(e.kind))continue;
    c.save();c.globalAlpha=Math.min(1,(515-dt)/145);
    const y=421-(calm?0:dt*.22);
    if(e.kind==='counter')text('−'+e.damage,351,y,43,'#ffab9a','center',true);
    else{
      const x=1080+hits.indexOf(e)%2*173;
      if(e.absorbed)text('โล่  −'+e.absorbed,x,y,32,ice,'center',true);
      if(e.dealt)text((e.critical?'✦ ':'')+'−'+e.dealt,x,y+(e.absorbed?52:0),e.bonus?58:44,e.bonus?gold:cream,'center',true);
    }
    c.restore();
  }
  const shield=h?.shield??cfg.max,remain=h?.until-t;
  const status=loss?'Warrior ล้ม':dead?'ชนะ  ·  '+seen.filter(e=>e.kind==='hit').length+' ฮิต':
    stun?'สตัน  '+(remain/1000).toFixed(2)+' วิ     ดาเมจ +'+cfg.bonusPct+'%':
    shield?'โล่คงเหลือ  '+shield+' / '+cfg.max:'ฟื้นจากสตัน  ·  ไม่มีโล่';
  panel(410,654,620,123,22,'#081c21eb',stun?gold:'#accdc386');
  text(status,720,693,32,stun?gold:shield&&!dead?ice:cream);
  if(stun)panel(453,720,534*remain/cfg.stunMs,6,3,gold);
  text('โล่ '+cfg.max+'     /     สตัน '+(cfg.stunMs/1000).toFixed(2)+' วิ     /     โบนัส +'+cfg.bonusPct+'%',720,748,21,'#c4deda');
}

async function init(){
  await Promise.all(Object.entries(images).map(async([k,src])=>{
    const img=new Image();img.src=src;await img.decode();images[k]=img;
  }));
  if(location.protocol==='http:')$('#mode').add(new Option('ลองตีเอง','manual'));
  const seek=$('#seek'),play=$('#play'),calm=$('#calm');
  calm.checked=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let index=0,t=0,run,events,end,running=!calm.checked,manual=false,token=0,id,stamp,busy=false;
  monsters.forEach((m,i)=>{
    m.img=document.createElement('canvas');m.img.width=m.img.height=512;
    m.img.getContext('2d').drawImage(images.atlas,i%3*512,Math.floor(i/3)*512,512,512,0,0,512,512);
    const btn=document.createElement('button');btn.textContent=m.name;btn.onclick=()=>choose(i);
    $('nav').append(btn);
  });
  async function post(path){
    const res=await fetch('/'+path,{method:'POST',headers:{'x-trial':'1'}});
    if(!res.ok)throw Error('session expired');
    return res.json();
  }
  function refresh(){
    render(index,run,events,t);
    seek.value=t;play.textContent=running?'หยุด':'เล่น';
    $('#count').textContent=(t/1000).toFixed(2)+' s';
  }
  let queue=null;
  function error(key){
    if(key!==token)return;
    id=null;$('#note').textContent='ขาดการเชื่อมต่อ · กดเริ่มใหม่';
  }
  async function sync(cmd){
    if(!manual||!id)return;
    if(busy){if(cmd!=='sync')queue=cmd;return}
    busy=true;const key=token;
    try{
      const result=await post(cmd+'/'+id);
      if(key!==token)return;
      events=result.events;t=result.at;
      $('#basic').disabled=!result.alive||t<result.ready;
      $('#skill').disabled=!result.alive||t<Math.max(result.ready,result.skillReady);
      refresh();
      if(!result.alive&&t>events.at(-1).at+900)id=null;
    }catch{error(key)}
    finally{
      if(key===token){
        busy=false;
        if(queue){const next=queue;queue=null;sync(next)}
      }
    }
  }
  async function choose(i){
    const key=++token,l=$('#level').selectedIndex,mode=$('#mode').selectedIndex;
    index=i;t=0;run=monsters[i].runs[l];manual=mode===3;
    id=null;busy=false;queue=null;
    events=manual?[]:run.events[mode];end=(events.at(-1)?.at??0)+970;
    seek.max=end;$('#replay').hidden=manual;$('#manual').hidden=!manual;
    $('#note').textContent=manual?'สนามในเครื่อง · เปิดคริติคอล':'รีเพลย์จากเซิร์ฟเวอร์ · ปิดคริติคอล';
    [...$('nav').children].forEach((btn,j)=>btn.classList.toggle('chosen',j===i));
    refresh();
    if(manual){
      try{
        const data=await post('start/'+i+'/'+l);
        if(key===token){id=data.id;sync('sync')}
      }catch{error(key)}
    }
  }
  for(const el of ['#reset','#mode','#level'])$(el).addEventListener(el==='#reset'?'click':'change',()=>choose(index));
  $('#basic').onclick=canvas.onclick=()=>sync('basic');$('#skill').onclick=()=>sync('skill');
  window.addEventListener('keydown',e=>{if(e.code==='KeyQ'&&!e.repeat)sync('skill')});
  play.onclick=()=>{running=!running;refresh()};
  seek.oninput=()=>{running=false;t=+seek.value;refresh()};
  calm.onchange=refresh;
  await choose(0);
  setInterval(()=>sync('sync'),33);
  function tick(now){
    if(running&&!manual){
      t+=Math.min(100,now-(stamp??now))*Number($('#rate').value);
      if(t>end)choose($('#cycle').checked?(index+1)%monsters.length:index);
      else refresh();
    }
    stamp=now;requestAnimationFrame(tick);
  }
  window.reviewFrame=(i,at,l=1,mode=0)=>{
    running=false;const r=monsters[i].runs[l];render(i,r,r.events[mode],at);
  };
  requestAnimationFrame(tick);
}
init();
