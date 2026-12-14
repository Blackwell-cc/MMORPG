const $=selector=>document.querySelector(selector),canvas=$('canvas'),c=canvas.getContext('2d');
const load=async src=>{const img=new Image();img.src=src;await img.decode();return img};
const [atlas,meadow]=await Promise.all([load(data.atlas),load(data.field),document.fonts.ready]);
const frames=data.monsters.map((m,i)=>{
  const img=document.createElement('canvas');img.width=img.height=512;
  const ctx=img.getContext('2d');
  ctx.drawImage(atlas,i%3*512,Math.floor(i/3)*512,512,512,0,0,512,512);
  const [x,y,h]=[[262,423,349],[233,434,338],[256,440,229],[276,401,334],[257,442,359],[252,461,437]][i];
  return {...m,img,x,y,h,draw:[glade,glade,forest,shell,shell,forest][i]};
});
const states=['idle','move','windup','attack','recover','hurt','death'];
const labels=['พัก','เคลื่อนที่','ง้าง','โจมตี','พักหลังโจมตี','โดนตี','ตาย'];
// Timings in seconds are for this review. The slime's contact is at 330 ms after windup starts.
const timing=[
 [2.1,.56,.21,.12/.55,.77-.21-.12/.55,.38,.84],
 [2.6,.78,.54,.34,.57,.46,1.12],
 [2.05,.64,.38,.42,.45,.36,.96],
 [2.5,.84,.56,.3,.52,.4,.94],
 [2.15,.58,.64,.36,.46,.38,.9],
 [2.25,.68,.48,.32,.48,.42,1.02]
];
const seq=[2,3,4,2,3,4,5,6];
const duration=10;
let grid=true,chosen=-1,running=!matchMedia('(prefers-reduced-motion: reduce)').matches,clock=0;
function pose(i,sec){
  const times=timing[i];
  if(chosen>=0)return [chosen,sec/times[chosen]%1];
  if(sec<times[0])return [0,sec/times[0]];
  const movementEnd=duration-seq.reduce((sum,j)=>sum+times[j],0);
  if(sec<movementEnd){
    const span=movementEnd-times[0];
    return [1,((sec-times[0])/span*Math.round(span/times[1]))%1];
  }
  sec-=movementEnd;
  for(const j of seq){
    if(sec<times[j])return [j,sec/times[j]];
    sec-=times[j];
  }
  return [6,1];
}
function text(s,x,y,size,fill='white',weight='bold'){
  c.textAlign='center';c.font=weight+' '+size+'px Tahoma,sans-serif';
  c.shadowColor='#051417';c.shadowBlur=6;c.shadowOffsetY=2;c.fillStyle=fill;
  c.fillText(s,x,y);c.shadowBlur=0;c.shadowOffsetY=0;c.shadowColor='transparent';
}
const xy=[[-174,-36],[-296,114],[166,-74],[297,-18],[-76,142],[122,136]];
const backdrop=document.createElement('canvas');backdrop.width=1536;backdrop.height=864;
const bg=backdrop.getContext('2d');
bg.fillStyle='#0d2420';bg.fillRect(0,0,1536,864);
for(let i=0;i<6;i++){
  const x=i%3*512,y=Math.floor(i/3)*432;
  bg.save();bg.beginPath();bg.roundRect(x+3,y+3,506,426,14);bg.clip();
  // Empty patches of the actual meadow, avoiding the hero and his nameplate.
  const bx=[210,1640,580,1750,220,1830][i],by=[370,360,710,705,690,350][i];
  bg.drawImage(meadow,bx,by,528,445,x,y,512,432);
  const gr=bg.createLinearGradient(x,y,x,y+432);
  for(const [p,col] of [[0,'#051e21de'],[.33,'#062f306a'],[.66,'#13393166'],[1,'#041c21f0']])gr.addColorStop(p,col);
  bg.fillStyle=gr;bg.fillRect(x,y,512,432);bg.restore();
}
function draw(seconds){
  c.clearRect(0,0,1536,864);
  c.drawImage(grid?backdrop:meadow,0,0,1536,864);
  if(!grid){c.save();c.scale(1536/1366,864/768)}
  for(let i=0;i<frames.length;i++){
    const f=frames[i],[j,t]=pose(i,seconds),state=states[j];
    const cx=i%3*512,cy=Math.floor(i/3)*432;
    const xx=grid?cx+256:683+xy[i][0]*1.23*.805, yy=grid?cy+335:384+xy[i][1]*1.23*.805;
    const k=grid?[.58,.56,.48,.54,.49,.46][i]:125*.805*f.ratio/f.h;
    c.save();
    if(grid){
      c.beginPath();c.rect(cx+4,cy+4,504,424);c.clip();
      text(f.name,xx,cy+51,30,'#fff3ca');
      text(labels[j],xx,cy+394,23,'#ffe6a8');
    }
    // In the field, approach the review position along the facing direction.
    const end=duration-seq.reduce((sum,id)=>sum+timing[i][id],0);
    const progress=Math.max(0,Math.min(1,(seconds-timing[i][0])/(end-timing[i][0])));
    const offset=(grid||chosen>=0)?0:(i===3?26:51)*(1-progress)*(xy[i][0]<0?-1:1);
    c.translate(xx+offset,yy);
    if(!grid&&(i<2||i===3||i===5))c.scale(-1,1);
    c.scale(k,k);
    c.save();c.fillStyle='#031615';c.globalAlpha=.39*(state==='death'?1-t:1);
    c.beginPath();c.ellipse(0,0,141,26,0,0,Math.PI*2);c.fill();c.restore();
    c.translate(-f.x,-f.y);f.draw(c,f.img,f.key,state,t);
    c.restore();
  }
  if(!grid)c.restore();
}
const play=$('#play'),seek=$('#time');
function refresh(){
  play.textContent=running?'หยุด':'เล่น';
  $('#grid').setAttribute('aria-pressed',grid);
  $('#field').setAttribute('aria-pressed',!grid);
  [...$('nav').children].forEach((b,i)=>b.setAttribute('aria-pressed',chosen===i-1));
  seek.value=Math.round(clock/duration*10000);
  $('output').textContent=clock.toFixed(2)+' / '+duration+' s';
  draw(clock);
}
['เล่นครบชุด',...labels].forEach((label,i)=>{
  const b=document.createElement('button');b.textContent=label;
  b.onclick=()=>{chosen=i-1;clock=0;running=true;refresh()};$('nav').append(b);
});
$('#grid').onclick=()=>{grid=true;refresh()};
$('#field').onclick=()=>{grid=false;refresh()};
play.onclick=()=>{running=!running;refresh()};
seek.oninput=()=>{clock=+seek.value/10000*duration;running=false;refresh()};
let previous=performance.now();
function tick(now){
  const dt=Math.min(.08,(now-previous)/1000);previous=now;
  if(running){
    clock=(clock+dt*Number($('#speed').value))%duration;
    draw(clock);seek.value=Math.round(clock/duration*10000);
    $('output').textContent=clock.toFixed(2)+' / '+duration+' s';
  }
  requestAnimationFrame(tick);
}
window.reviewFrame=(sec,close=true,action=-1)=>{
  running=false;grid=close;chosen=action;clock=sec;refresh();
};
refresh();requestAnimationFrame(tick);
