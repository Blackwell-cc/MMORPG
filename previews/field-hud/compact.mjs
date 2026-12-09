import {drawHud} from './hud32.mjs';

// Review-only values. Menu presses show feedback without changing any game state.
const effects=[
 [22,'เกราะเหล็ก','เพิ่มพลังป้องกัน', '04:18'],
 [17,'เร่งฝีเท้า','เพิ่มความเร็วในการเคลื่อนที่','01:42'],
 [1,'พลังโจมตี','เพิ่มความเสียหายจากการโจมตี','00:09']
];
const menus=[[0,'กระเป๋า',3],[1,'สกิล',1],[2,'ภารกิจ'],[3,'แผนที่'],[4,'ปาร์ตี้'],[5,'กิลด์'],[14,'คลัง'],[8,'ตั้งค่า']];
export function mount(api){
 const {c,icon,txt,num,box,grad,badge,ink,oval}=api;
 const el=id=>document.getElementById(id);
 const size=el('size'),targets=el('targets'),tip=el('tip'),notice=el('notice');
 const field=document.createElement('canvas');field.width=1920;field.height=1080;
 field.getContext('2d').drawImage(c.canvas,0,0);
 const url=new URL(location.href),forest=url.searchParams.get('map')==='forest';
 if(forest)el('map').textContent='ดูฉากทุ่งหญ้า';
 url.searchParams.set('map',forest?'meadow':'forest');
 const saved=Number(url.searchParams.get('size'));
 if(saved>=75&&saved<=110)size.value=String(saved);
 const hide=()=>{tip.hidden=true;targets.querySelectorAll('[aria-describedby]').forEach(b=>b.removeAttribute('aria-describedby'))};
 function hit(x,y,w,h,name){
   const a=c.getTransform(),p=a.transformPoint({x,y});
   const b=document.createElement('button');b.setAttribute('aria-label',name);
   Object.assign(b.style,{left:p.x/19.2+'%',top:p.y/10.8+'%',width:w*a.a/19.2+'%',height:h*a.d/10.8+'%'});
   targets.append(b);return b;
 }
 function wallet(){
   box(29,205,158,37,12,'#132f32f2','#6e8274',1.4);
   icon(9,50,223,24);
   txt('เงิน',70,223,16,'#cde0d6','left');
   num('1,248',171,223,20,'#fff5d8','right');
   // Static V37 fixture. The inventory preview supplies its live item total separately.
   box(196,205,178,37,12,'#132f32f2','#6e8274',1.4);
   iconWeight(216,223);
   num('1,671 / 3,000 WT',358,223,17,'#fff5d8','right');
 }
 function iconWeight(x,y){
   c.save();c.translate(x,y);
   oval(0,-5,3,3,null,'#edc480',2);
   c.fillStyle='#ffdfa0';c.strokeStyle='#392925';c.lineWidth=1.4;
   const weight=new Path2D('M-5 -2H5L9 9H-9Z');
   c.fill(weight);c.stroke(weight);c.fillStyle='#775130';
   c.fill(new Path2D('M0 0L3 3 0 6 -3 3Z'));c.restore();
 }
 function menu(){
   menus.forEach(([id,n,count],i)=>{
     const x=1896-4*81-3*9+(i%4)*90,y=1056-2*79-10+Math.floor(i/4)*89;
     box(x,y+4,81,79,13,'#102321a8');
     box(x,y,81,79,13,'#153237','#132426',2);
     box(x+3,y+3,75,73,10,grad(y,79,'#fff7db','#ebce94'),'#e8b45c',1.5);
     icon(id,x+40.5,y+28,42);txt(n,x+40.5,y+60,17,ink);
     if(count)badge(x+74,y+6,count);
     const b=hit(x,y,81,79,n);b.setAttribute('aria-pressed','false');
     b.onclick=()=>{
       hide();targets.querySelectorAll('[aria-pressed]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
       notice.textContent='เลือก “'+n+'” · ทดลองตำแหน่งปุ่มเท่านั้น';
     };
   });
 }
 function buffs(){
   effects.forEach(([id,n,desc,time],i)=>{
     const x=878-77+i*54,y=894;
     box(x,y,46,46,11,'#132f32','#152523',2);
     box(x+2,y+2,42,42,9,grad(y,42,'#427267','#142c32'),'#f1cc81',1.8);
     icon(id,x+23,y+23,34);
     const b=hit(x-2,y-2,50,50,n);
     const show=()=>{
       hide();tip.replaceChildren();
       const title=document.createElement('strong'),left=document.createElement('span');
       title.textContent=n;left.textContent='เหลือ '+Number(time.slice(0,2))+' นาที '+Number(time.slice(3))+' วินาที';
       tip.append(title,document.createElement('br'),desc,left);
       tip.style.left=(parseFloat(b.style.left)+parseFloat(b.style.width)/2)+'%';
       tip.style.top='calc('+b.style.top+' - 10px)';tip.hidden=false;b.setAttribute('aria-describedby','tip');
     };
     b.onpointerenter=e=>{if(e.pointerType!=='touch')show()};
     b.onpointerleave=e=>{if(e.pointerType!=='touch')hide()};
     b.onfocus=show;b.onblur=hide;b.onclick=show;
   });
 }
 function render(){
   hide();targets.replaceChildren();c.drawImage(field,0,0);
   drawHud(api,{scale:Number(size.value)/100,mapScale:1.2,wallet,menu,buffs});
   document.querySelector('output').textContent=size.value+'%';
   url.searchParams.set('size',size.value);el('map').href=url.href;
 }
 document.addEventListener('pointerdown',e=>{if(!e.target.closest('#targets button'))hide()});
 document.addEventListener('keydown',e=>{if(e.key==='Escape')hide()});
 size.oninput=render;el('reset').onclick=()=>{size.value='85';render()};render();
}
