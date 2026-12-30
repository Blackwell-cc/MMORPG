
// Real-time snapshots only. No animation board playback clock or auto-combat.
let state,ws,camera,ready=false,mouse=false,keys=new Set(),lastFrame=0;
const show=(id,visible)=>$(id).hidden=!visible;
const txt=(id,value)=>{if($(id).textContent!==value)$(id).textContent=value};
const fmt=n=>Math.round(n).toLocaleString('en-US');
const send=(key,msg={})=>{if(ws?.readyState===1)ws.send(JSON.stringify({key,...msg}))};
const live=()=>state?.status==='playing'&&!state.paused;
const controls=()=>send('move',{x:+keys.has('KeyD')-keys.has('KeyA'),y:+keys.has('KeyS')-keys.has('KeyW'),fire:mouse||keys.has('Space')});
const clearInput=()=>{keys.clear();mouse=false;controls()};
function pause(value){if(state?.status==='playing'){clearInput();send('pause',{value})}}
function start(){clearInput();send('start',{phase:+$('phase').value,power:+$('power').value,size:+$('size').value})}
$('start').onclick=start;
$('resume').onclick=()=>pause(false);
$('reset').onclick=()=>pause(true);
$('pause').onclick=()=>pause(!state?.paused);
addEventListener('blur',()=>{if(live())pause(true)});
addEventListener('keydown',e=>{
 if(e.code==='Escape'){pause(!state?.paused);return}
 if(!live()||e.repeat)return;
 if(['KeyW','KeyA','KeyS','KeyD','Space'].includes(e.code)){
  e.preventDefault();if(e.code==='Space')send('hit');keys.add(e.code);controls();
 }
 if(e.code==='KeyQ')send('q');
 if(e.code.startsWith('Shift'))send('dash');
 if(e.code==='KeyE')send('heal');
});
addEventListener('keyup',e=>{if(keys.delete(e.code))controls()});
cv.oncontextmenu=e=>e.preventDefault();
cv.onpointerdown=e=>{
 if(!live())return;
 e.preventDefault();
 if(e.button===0){mouse=true;send('hit');controls()}
 if(e.button===2)send('go',{x:(e.clientX-camera.x)/camera.z,y:(e.clientY-camera.y)/camera.z});
};
addEventListener('pointerup',e=>{if(e.button===0&&mouse){mouse=false;controls()}});
const bar=(id,labelId,current,total,pre='')=>{
 $(id).style.width=100*current/total+'%';txt(labelId,pre+fmt(current)+' / '+fmt(total));
};
function ui(){
 const {b,p,phase,status,t,paused,scene,cast,timer,power,breaks}=state;
 const lobby=status==='ready',won=status==='victory',finished=won?t>=scene.end:status==='lost'?t>=state.endFx:status==='timeout';
 const menu=lobby||paused||finished;
 show('brand',lobby);show('top',live());show('hud',!lobby);show('hero',!lobby);
 $('shade').className=menu?'':'live';
 show('panel',menu);show('picker',menu);show('start',menu);show('resume',paused);
 if(menu){
  txt('title',lobby?kit.name:paused?'พักการต่อสู้':won?'โค่นราชินีสำเร็จ':status==='timeout'?'หมดเวลา':'Warrior ล้มลง');
  txt('tag',lobby?'ราชินี V3　 /　 บอส Lv.22':'ลานนาฬิกาแดด　 /　 เฟส '+phase);
  txt('start',lobby?'เข้าสู้':'เริ่มรอบใหม่');
  txt('hint',lobby?'Warrior Lv.22 · เริ่มจับเวลาเมื่อตีโดนครั้งแรก ระวังท่าไม้ตายถึงตาย หลบเข้าวงสีฟ้าหรือออกด้านข้าง':
   'บอสเหลือ '+fmt(b.hp)+' HP　·　โล่แตก '+breaks+' ครั้ง　·　ใช้เวลา '+Math.floor((480000-timer)/1000)+' วิ');
 }
 const sec=Math.ceil(timer/1000);
 txt('time',Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0'));
 txt('name',kit.name+'　·　เฟส '+phase+' / 3');
 txt('mode','V3　·　ทีม '+(1+state.team.filter(q=>q.hp>0).length)+'/'+state.size+'　·　โจมตี ×'+power);
 bar('life','hp',p.hp,p.max);bar('red','health',b.hp,state.maxHp);
 bar('shell','shield',b.shield,state.maxShield,'โล่ ');
 for(const id of ['q','e','dash'])txt(id,p[id]>t?((p[id]-t)/1000).toFixed(1):'');
 let message='';
 if(scene&&scene.i!==9)message=scene.i===8?'BREAK　×1.4　'+((scene.end-t)/1000).toFixed(1)+' วิ':names[scene.i];
 else if(cast&&cast.at>t)message=names[cast.i]+'　'+((cast.at-t)/1000).toFixed(1)+' วิ';
 else if(!state.engaged&&!lobby)message='คลิกซ้ายหรือกด Space เพื่อเริ่มโจมตี';
 else if(live()&&Math.hypot(b.x-p.x,b.y-p.y)>233)message='เข้าใกล้เพื่อฟัน　·　Q ดาบกวาด';
 if(cast&&cast.id===4&&cast.at>t)message='☀ '+message+'　·　เข้าวงฟ้าหรือหลบข้าง';
 if(cast?.id===2&&t<cast.at){
  const progress=clamp((t-cast.start)/(cast.at-cast.start));
  message='โฉบตัดเงา　·　ชาร์จ '+Math.floor(progress*100)+'%　·　'+cast.length+' หน่วย';
 }
 txt('call',message);
}
function fighter(p,now){
 const swing=p.swing,rolling=p.roll>now;
 const row=swing?swing.row:p.walk||rolling?1:0;
 const frame=swing?min(15,Math.floor(16*(now-swing.start)/(swing.end-swing.start))):Math.floor(now/(row?45:110))%16;
 if(p.goal)circle(p.goal.x,p.goal.y,14,'#ffe79f',3,7);
 shadow(p.x,p.y,52,13);
 circle(p.x,p.y,45,p.id?'#99dab7':rolling?'#fff':'#83fedd',3,13);
 scope(()=>{
  c.translate(p.x,p.y);recoil(p,now);c.scale(p.face,1);
  if(rolling){
   const u=1-(p.roll-now)/180;
   c.translate(0,-55-sin(u*PI)*24);c.rotate(u*T);c.translate(0,55);
  }
  c.drawImage(art.warrior,384*frame,420*row,384,420,-96,-165,192,210);
 });
 if(p.e-now>9400)ring(p.x,p.y,(now+10000-p.e)/1000,70,'#91ffbb');
 if(swing&&!p.id)alpha(1-s(now-swing.at,5,170),()=>{
  const a=Math.atan2(state.b.y-p.y,state.b.x-p.x);
  if(now>swing.at-40)arc(p.x,p.y-48,row===5?245:117,a-1.2,a+1.2,row===5?16:9);
 });
}
function drawFight(now){
 if(!state||!ready)return;
 const {t,b,p,scene,cast,status}=state;
 const lobby=status==='ready';
 const i=cast?.i??scene?.i??1;
 const age=(t-(cast?.start??scene?.start??0))/1000;
 const d=cast?(t-cast.at)/1000:scene?age-(i===8?0:peaks[i]):4;
 const local=cast?d+peaks[i]:scene?age:lobby?now/1000:t/1000;
 clock=t/1000;
 const w=innerWidth,h=innerHeight;
 const dpi=min(devicePixelRatio,1.5);
 if(cv.width!==Math.round(w*dpi)||cv.height!==Math.round(h*dpi)){
  cv.width=Math.round(w*dpi);cv.height=Math.round(h*dpi);
 }
 const z=lobby?min(w/1100,h/670):min(w/max(1210,abs(b.x-p.x)+725),h/max(995,abs(b.y-p.y)+785));
 const zoom=max(z,w/2400,h/1600);
 const cx=lobby?b.x-w*.17/zoom:(b.x+p.x)/2,cy=lobby?b.y-105:(max(p.y,b.y)+min(b.y-380,p.y-140))/2+130;
 const delta=lastFrame?min(1,(now-lastFrame)/126):1;
 lastFrame=now;
 let x=max(w-2400*zoom,min(0,w*.5-cx*zoom)),y=max(h-3492*zoom,min(-1892*zoom,h*.5-cy*zoom));
 if(camera&&camera.z===zoom){x=camera.x+(x-camera.x)*delta;y=camera.y+(y-camera.y)*delta}
 camera={x,y,z:zoom};
 c.setTransform(dpi,0,0,dpi,0,0);
 c.translate(x,y);c.scale(zoom,zoom);c.drawImage(art.field,0,1892);
 const light=[0,6,7,9].includes(i)?s(local,.01,peaks[i])*(1-s(d,.23,1.35)):0;
 c.fillStyle='rgba(4,18,23,'+(.09+light*.44)+')';c.fillRect(0,1892,2400,1600);
 if(!calm)for(let j=0;j<28;j++){
  const u=(lobby?now:t)*.00043+rnd(j)*30;
  alpha(.72,()=>maple(b.x+(j*179+u*74)%1400-700,b.y+(j*311+u*96)%940-600,3+6*rnd(j),u*2,palette[j%5]))
 }
 const atBoss=fn=>scope(()=>{c.translate(b.x,b.y);fn()});
 const targeted=fn=>{
  if(i===5){
   for(const mark of cast.marks)scope(()=>{c.translate(mark.x+230,mark.y-60);fn()});
  }else scope(()=>{
   if(!cast)c.translate(b.x,b.y);
   else{
    c.translate(cast.x,cast.y);c.rotate(cast.a-PI);
   }
   fn()
  });
 };
 alpha(i===9?1-s(d,.08,1):1,()=>shadow(b.x,b.y,182,39));
 if(i!==3)atBoss(()=>behind(i,local,d,0));
 if(cast)targeted(()=>traceV3(i,age,d,cast));
 if(i===3)chargeAura(cast,b,age,d);
 const gait=stridePose(b,t);
 atBoss(()=>{
  const mirror=cast&&cos(cast.a)>0?-1:1;
  c.scale(mirror,1);
  const kick=queenRecoil(t);
  const pull=i===3&&d<0?s(age,0,1.15)*(1-s(d,-.15,0)):0;
  const drawX=kick.x-(pull?cos(cast.a)*20*pull:0);
  const drawY=kick.y+(pull?12-20*sin(cast.a):0)*pull;
  queen(i,local,d,drawX*mirror,drawY,gait);
 });
 if(cast||scene)targeted(()=>impactV3(i,local,d));

 for(const ally of state.team){
  if(!ally.hp)continue;
  alpha(.78,()=>fighter(ally,t));
  box(ally.x-36,ally.y-144,72,9,4,'#183030');
  box(ally.x-35,ally.y-143,70*ally.hp/ally.max,7,3,'#82d6a8');
  label('AI '+ally.id,ally.x,ally.y-152,15,'#cdffdd','center');
 }
 if(!lobby)alpha(status==='lost'?1-s(t,state.endFx-590,state.endFx):1,()=>fighter(p,t));
 drawHits(t);
 for(const [j,e] of state.events.entries()){
  if(!e.text||e.kind==='hurt')continue;
  const u=(t-e.t)/850;
  const color={crit:'#ffdd64',hit:'#fff5cc',hurt:'#ff9184',heal:'#95ffad',miss:'#c3f7ff'}[e.kind];
  alpha(1-s(u,.52,1),()=>{
   const hero=['miss','hurt','heal'].includes(e.kind);
   const px=e.x+(hero?0:105)+sin((j+1)*2.5)*63,py=e.y-(hero?135:172)-u*105;
   c.font='bold '+(e.kind==='crit'?39:28)+'px Tahoma';c.textAlign='center';c.lineWidth=6;c.strokeStyle='#271510';c.strokeText(e.text,px,py);c.fillStyle=color;c.fillText(e.text,px,py);
  });
 }
}
function loop(now){drawFight(now);requestAnimationFrame(loop)}
function fail(message){
 ready=false;show('top',false);show('panel',true);for(const id of ['start','picker','resume'])show(id,false);
 txt('title','ห้องส่วนตัว');txt('hint',message);
}
(async()=>{
 painters=await import('./painters.js');
 await Promise.all(['field','warrior','queen','hit-spark','blunt-hit'].map(async id=>{
  const img=art[id]=new Image();img.src=id+(id==='field'?'.jpg':'.png');await img.decode();
 }));
 rig();ready=true;
 ws=new WebSocket('ws://'+location.host+location.pathname+'fight');
 ws.onmessage=e=>{const initial=!state;state=JSON.parse(e.data);if(initial){$('phase').value=state.startPhase;$('power').value=state.power;$('size').value=state.size}ui()};
 ws.onclose=e=>fail(e.code===4001?'ห้องนี้เปิดอยู่แล้ว กรุณากลับไปแท็บเดิม':'ขาดการเชื่อมต่อ รีเฟรชเพื่อกลับเข้าห้อง');
 requestAnimationFrame(loop);
})().catch(e=>{console.error(e);fail('โหลดภาพไม่สำเร็จ ลองรีเฟรชอีกครั้ง')});
