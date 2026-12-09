import {classes} from '../warrior-skill-planner/catalog.mjs';
export const additions=[
 ['edge','คมสายฟ้า','passive','เมื่อโจมตีปกติครบ 3 ครั้ง สายฟ้ากระโดดไปยังมอนใกล้เป้าหมายหนึ่งตัว', 'พลังสายฟ้า',30,5,'%',0,0,'sweep',2],
 ['storm','พายุคมดาบ','active','หมุนกวาดรอบตัว 3 ครั้งระหว่างเคลื่อนที่ เหมาะกับการฝ่าวงล้อม','พลังต่อครั้ง',65,8,'%',24,14,'cleave',3],
 ['quake','โล่สะเทือนปฐพี','active','กระแทกพื้นสร้างคลื่นรอบตัว ลดเกราะมอนที่โดน 10% นาน 4 วินาที','พลังโจมตี',145,14,'%',22,12,'rally',2],
 ['heart','หัวใจเหล็ก','passive','เพิ่มพลังชีวิตสูงสุดตลอดเวลา เหมาะกับการรับมือมอนหลายตัว','HP สูงสุด',3,1,'%',0,0,'steadfast',2],
 ['valor','ธงชัยนักรบ','buff','ปลุกกำลังตัวเองและสมาชิกปาร์ตี้ใกล้ตัว เพิ่มพลังโจมตีนาน 10 วินาที','เพิ่มพลังโจมตี',6,1,'%',20,30,'hunt',2]
].map(([id,name,kind,effect,label,base,step,unit,mp,cd,parent,level])=>({id,name,kind,effect,label,base,step,unit,mp,cd,need:[parent,level],start:0,max:10}));
export const bonuses={
 sweep:['กวาดกว้างขึ้นจาก 120° เป็น 160°','ทุกครั้งที่กวาดครบ 3 ครั้ง ปล่อยคลื่นเสริม 80%'],
 thrust:['พุ่งไกลขึ้น 20%','โดนอย่างน้อย 3 ตัว คืน MP 4 หน่วย'],
 cleave:['มอนข้างเป้าหมายรับแรงเพิ่มจาก 50% เป็น 70%','เป้าหมายที่ HP ต่ำกว่า 30% รับแรงเพิ่ม 25%'],
 edge:['สายฟ้ากระโดดเพิ่มอีก 1 เป้าหมาย','ลดจำนวนครั้งที่ต้องตีจาก 3 เป็น 2'],
 storm:['วงกวาดกว้างขึ้น 15%','เพิ่มการกวาดครั้งที่ 4'],
 bash:['ลดเกจเกราะเพิ่ม 25%','ขัดท่าสำเร็จ ฟื้น MP 5 หน่วย'],
 guard:['เพิ่มเวลาตั้งโล่จาก 4 เป็น 6 วินาที','ขณะตั้งโล่ เคลื่อนที่เร็วขึ้น 15%'],
 riposte:['เก็บโบนัสสวนกลับได้นานขึ้น 2 วินาที','โบนัสใช้ได้กับการโจมตี 2 ครั้งถัดไป'],
 rally:['มอนที่ถูกเรียกเคลื่อนที่เข้าหาเร็วขึ้น 20%','ได้โล่ชั่วคราว 5% ของ HP นาน 3 วินาที'],
 pace:['หลังลดโล่ วิ่งเร็วขึ้น 10% นาน 2 วินาที','เพิ่มระยะเวลาเร่งความเร็วเป็น 4 วินาที'],
 quake:['ลดเกราะนานขึ้นจาก 4 เป็น 6 วินาที','คลื่นกระแทกทำให้มอนทั่วไปชะงัก 1 วินาที'],
 steadfast:['หลังฟื้นจากเซ ลดความเสียหาย 5% นาน 2 วินาที','โบนัสลดความเสียหายเพิ่มเป็น 10%'],
 breather:['เริ่มฟื้นตัวหลังพ้นการต่อสู้เร็วขึ้น 2 วินาที','ฟื้น MP 1% พร้อมกับ HP'],
 heart:['เมื่อ HP ต่ำกว่า 30% ได้เกราะเพิ่ม 10%','โบนัสเกราะเริ่มทำงานที่ HP ต่ำกว่า 45%'],
 hunt:['เมื่อกำจัดพร้อมกัน 3 ตัว คืน MP เพิ่ม 2 หน่วย','ฟื้น HP 1% เมื่อได้โบนัสคืน MP'],
 valor:['เพิ่มรัศมีบัฟ 25%','เพิ่มระยะเวลาบัฟจาก 10 เป็น 15 วินาที']
};
export const milestones=(id,n)=>[5,10].map((lv,i)=>({lv,text:bonuses[id][i],active:n>=lv,next:n+1===lv}));
export const atlasOrder='thrust sweep cleave storm bash guard riposte rally pace steadfast breather hunt edge quake heart valor'.split(' ');
export function kindLabel(s){
 return s.kind==='passive'?'Passive':s.kind==='buff'?'Active · บัฟ':s.id==='rally'?'Active · ล่อ':'Active · ตี';
}
export function description(s,n){
 let text=s.effect;
 if(s.id==='guard')text+=' · นาน '+(n>=5?6:4)+' วินาที';
 if(s.id==='sweep')text+=' · มุมกวาด '+(n>=5?160:120)+'°';
 if(s.id==='quake'&&n>=5)text=text.replace('4 วินาที','6 วินาที');
 if(s.id==='valor'&&n>=10)text=text.replace('10 วินาที','15 วินาที');
 if(s.id==='storm'&&n>=10)text=text.replace('3 ครั้ง','4 ครั้ง');
 if(s.id==='edge'&&n>=5)text=text.replace('หนึ่งตัว','สองตัว').replace('3 ครั้ง',n>=10?'2 ครั้ง':'3 ครั้ง');
 return text;
}
export function skillInfo(s,n){
 const passive=s.kind==='passive',max=n===s.max;
 const val=k=>k?s.base+s.step*(k-1)+s.unit:'ยังไม่เรียน';
 const diff=s.unit==='%'?'+'+s.step+' จุดเปอร์เซ็นต์':'+'+s.step+s.unit;
 const costs=passive?'<div class="automatic">ติดตัว · ทำงานเองตามเงื่อนไข ไม่ใช้ช่องลัด</div>':
 '<div class="costs"><span>ใช้มานา<b>'+s.mp+' MP</b></span><span>คูลดาวน์<b>'+s.cd+' วินาที</b></span><span>จังหวะออกท่า<b>'+({sweep:0.2,thrust:0.15,bash:0.15,cleave:0.35,guard:0.1,rally:0.2,quake:0.3,storm:0.25,valor:0.2}[s.id])+' วินาที</b></span></div>';
 return costs+'<div class="compare"><b>'+s.label+'</b><div>ปัจจุบัน · Lv. '+n+'<strong>'+val(n)+'</strong></div>'+(max?'':'<div class="gain">ถัดไป · Lv. '+(n+1)+'<strong>'+val(n+1)+'</strong></div><small>'+(n?diff:'เริ่มใช้ผลของสกิล')+'</small>')+'</div><div class="perks"><b>โบนัสตามระดับ</b>'+milestones(s.id,n).map(m=>'<div class="'+(m.active?'earned':m.next?'soon':'')+'"><b>'+(m.active?'✓ ':m.next?'→ ':'◇ ')+'Lv. '+m.lv+'</b><span>'+m.text+(m.next?' · ปลดล็อกครั้งถัดไป':'')+'</span></div>').join('')+'</div>';
}
export const paths=classes.filter(c=>c.parent==='warrior');
export function classView(id){
 const next=paths.find(c=>c.id===id),high=classes.find(c=>c.parent===id);
 const image=c=>'<span class="model '+c+'"></span>';
 const card=(c,stage,req)=>'<div class="career"><small>'+stage+'</small>'+image(c.id)+'<h3>'+c.name+'</h3><small>'+c.english+'</small><p>'+req+'</p></div>';
 return '<article class="routes"><h2>เลือกดูเส้นทาง</h2>'+paths.map(c=>'<button data-path="'+c.id+'" aria-pressed="'+(id===c.id)+'">'+image(c.id)+'<span>'+c.name+'<small>'+c.role+'</small></span></button>').join('')+
 '<div class="requirements"><b>เงื่อนไขตัวอย่าง · คลาส 2</b>'+[['เลเวลตัวละคร',12],['เลเวลอาชีพ',4]].map(([label,v])=>'<p>'+label+' <b>'+v+' / 50</b></p><progress max="50" value="'+v+'"></progress><small>ขาดอีก '+(50-v)+' ระดับ</small>').join('')+'</div></article>'+
 '<article><h2>เส้นทางของ '+next.name+'<small>แนวคิดชุดและเงื่อนไขทดลอง</small></h2><div class="models">'+card(classes.find(c=>c.id==='warrior'),'ปัจจุบัน · คลาส 1','Aster · Lv. 12 · Job Lv. 4')+'<i>›</i>'+card(next,'คลาส 2','Lv. 50 · Job Lv. 50')+'<i>›</i>'+card(high,'คลาส 3','Lv. 80 · Job Lv. 50')+'</div><div class="specialties">'+[next,high].map(c=>'<div><b>'+c.name+'</b><p>'+c.line+'</p><small>ตัวอย่างสกิลประจำอาชีพ</small>'+c.skills.slice(0,3).map(s=>'<span>'+s.name+'</span>').join('')+'</div>').join('')+'</div></article>';
}
