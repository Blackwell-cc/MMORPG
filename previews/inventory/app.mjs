import {inventoryArt} from './art.mjs';
import {makeWardrobeRenderer} from '../warrior-wide-sweep/wardrobe.mjs';
import {drawWeaponBlade} from '../warrior-wide-sweep/equipment.mjs';
const $=id=>document.getElementById(id),dialog=document.querySelector('dialog');
const loadImage=async src=>{const im=new Image();im.src=src;await im.decode();return im};
const [atlas,idle]=await Promise.all([loadImage('../field-hud/icons.png'),loadImage('../../art/final/warrior-v8/idle.png')]);
const art=inventoryArt(atlas),mount=[88,324,165,379,13];
const paint=makeWardrobeRenderer({idle},[],[],mount,null,false);
const cats=['ทั้งหมด','อาวุธ','อุปกรณ์','ยา/ของใช้','วัสดุตีบวก','ของดรอป','ขยะ','ของเควส'];
const slots={hat:'หมวก',weapon:'มือขวา',ring1:'ประดับ 1',shirt:'เสื้อ',shield:'มือซ้าย',pants:'กางเกง',ring2:'ประดับ 2'};
const coords={hat:[16,15],weapon:[16,105],ring1:[16,285],shirt:[275,15],shield:[275,105],pants:[275,195],ring2:[275,285]};
const statNames=['พลังโจมตี','พลังป้องกัน','HP สูงสุด','พลังเวท','ความแม่นยำ','คริติคอล','ความเร็วโจมตี'];
const attrs=[['STR','พลัง',0,2],['AGI','ว่องไว',6,1],['VIT','ความอึด',2,10],['INT','ปัญญา',3,2],['DEX','แม่นยำ',4,1],['LUK','โชค',5,.5]];
const items={};
function gear(id,name,slot,look,pic,stat,amount,tier=''){
 items[id]={id,name,slot,look,pic,stat,amount,tier,cat:slot==='weapon'?1:2,qty:1};
}
gear('azure','ดาบผลึกคราม','weapon','azure',['sword','#78e8ff','#3284d3'],0,24,'rare');
gear('hat','หมวกพราน','hat',1,['hat'],1,5,'good');
gear('red','เกราะแดง','shirt',1,['shirt','#df7154','#8e3841'],1,16,'good');
gear('pine','กางเกงเขียวสน','pants',1,['pants','#69976d','#674431'],1,7);
gear('blue','โล่คราม','shield',1,[22],1,13,'rare');
gear('ruby','แหวนทับทิม','ring',0,['ring','#e65368','#ffbcaf'],0,4,'good');
gear('amber','แหวนอำพัน','ring',0,['ring','#ffb330','#fff6a7'],5,1);
gear('iron','ดาบเหล็ก','weapon','iron',['sword','#e1ebf1','#8297a8'],0,12);
gear('steel','เกราะเหล็ก','shirt',0,['shirt','#b4c3d0','#566989'],1,10);
gear('sand','กางเกงทราย','pants',0,['pants','#d7b686','#855335'],1,4);
gear('wood','โล่ไม้กลม','shield',0,['shield'],1,6);
gear('jade','แหวนหยก','ring',0,['ring','#49bd85','#caffc0'],2,10,'good');
const materials=[
 ['ยาฟื้น HP',3,18,[15],'ฟื้นพลังชีวิต'],['ยาฟื้น MP',3,12,[16],'ฟื้นพลังเวท'],['เห็ดแดง',3,6,['mushroom','#ed6343'],'อาหารสำหรับพักฟื้น'],
 ['หินตีบวก',4,8,['gem','#c28af8','#7648ac'],'ใช้เสริมระดับอุปกรณ์'],['แร่เหล็ก',4,24,['ore','#8296a4','#42505f'],'วัตถุดิบสำหรับช่างตีเหล็ก'],
 ['ผลึกวารี',4,3,['gem','#66e6ff','#397cca'],'ใช้เสริมอุปกรณ์ธาตุน้ำ'],['แร่ทอง',4,5,['ore','#ffcf52','#bd722e'],'ใช้ตีเครื่องประดับ'],
 ['วุ้นสไลม์',5,37,['jelly','#60dfde','#258795'],'ดรอปจากสไลม์ใบอ่อน'],['ใบอ่อน',5,16,['leaf','#79bc4d'],'ใบไม้จากยอดสไลม์'],['เขี้ยวหมาป่า',5,9,['fang'],'ดรอปจากหมาป่า'],
 ['ขนนกคราม',5,7,['feather','#78bce5'],'ขนนกจากป่าริมธาร'],['วุ้นมรกต',5,4,['jelly','#9cdd56','#458e51'],'ดรอปจากสไลม์สีเขียว'],
 ['เศษไม้',6,8,['wood'],'ขายให้ร้านค้าได้'],['กระดูกเก่า',6,11,['bone'],'ขายให้ร้านค้าได้'],['ผ้าขาด',6,5,['cloth','#c6af89','#877254'],'ขายให้ร้านค้าได้'],
 ['กุญแจหอคอย',7,1,['key'],'ใช้เปิดประตูหอคอย'],['จดหมายปิดผนึก',7,1,[6],'นำไปส่งให้หัวหน้าหมู่บ้าน'],['แผนที่ป่า',7,1,[3],'เบาะแสเส้นทางในป่า'],
 ['เห็ดม่วง',5,3,['mushroom','#aa75da'],'ดรอปจากเห็ดป่า'],['ผ้าไหมคราม',4,2,['cloth','#85b1de','#5269bb'],'ใช้เสริมเกราะผ้า']
];
materials.forEach(([name,cat,qty,pic,desc],i)=>{const id='m'+i;items[id]={id,name,cat,qty,pic,desc}});
// Integer grams keep stack totals exact. Fixture weights are independent of filters.
const grams={azure:1800,hat:450,red:4400,pine:850,blue:2400,ruby:50,amber:40,iron:2500,steel:5300,sand:650,wood:1600,jade:50};
const materialGrams=[150,150,80,180,350,120,300,50,10,60,10,50,150,120,60,90,10,40,80,130];
for(const item of Object.values(items)){
 item.grams=grams[item.id]??materialGrams[Number(item.id.slice(1))];
 if(!Number.isInteger(item.grams))throw Error('Missing weight '+item.id);
}
const kg=g=>(g/1000).toLocaleString('en-US',{maximumFractionDigits:3});
const categoryArt=[[0],['sword','#e1ebf1','#8297a8'],['shirt','#b4c3d0','#566989'],[15],['gem','#c28af8','#7648ac'],['jelly','#60dfde','#258795'],['junk'],[2]];
const hints=['ดูไอเทมทุกประเภท','ดาบและอาวุธ','เกราะ โล่ และเครื่องประดับ','ยาและของใช้สิ้นเปลือง','วัสดุสำหรับเสริมอุปกรณ์','สิ่งที่ได้จากมอนสเตอร์','ของสำหรับขาย','ของสำหรับทำภารกิจ'];
const statArt=[[1],[22],[24],['magic'],['aim'],['crit'],['speed']];
function updateLoad(){
 const total=bag().reduce((g,it)=>g+it.grams*it.qty,0),max=(42+values[0])*1000;
 const label=kg(total)+' / '+kg(max)+' กก.';
 $('space').textContent=label;
 $('capacity').max=max;$('capacity').value=total;
 $('capacity').setAttribute('aria-valuetext',label);
 $('hudWeight').querySelector('span').textContent=label;
 $('hudWeight').setAttribute('aria-label','เปิดกระเป๋า น้ำหนัก '+label);
}
let worn,values,planned,points,category,selected,ringTarget;
const sum=a=>a.reduce((n,v)=>n+v,0);
const bag=()=>Object.values(items).filter(i=>!Object.values(worn).includes(i.id));
const fmt=(v,k)=>v+([5,6].includes(k)?'%':'');
const info=t=>$('status').textContent=t;
function reset(){
 worn={hat:null,weapon:'iron',shirt:'steel',pants:'sand',shield:'wood',ring1:'jade',ring2:null};
 values=[18,11,14,3,9,5];planned=values.map(()=>0);points=5;category=0;selected='azure';ringTarget='ring2';$('search').value='';
 info('เลือกไอเทมเพื่อดูรายละเอียด หรือลองสวมใส่บนตัวละคร');render();
}
function combat(preview){
 const totals=[10,8,150,4,80,2,100];
 attrs.forEach(([,n,k,m],i)=>totals[k]+=(values[i]+(preview?planned[i]:0))*m);
 for(const id of Object.values(worn))if(id){const it=items[id];totals[it.stat]+=it.amount}
 return totals;
}
function showHero(){
 const ctx=$('hero').getContext('2d');ctx.clearRect(0,0,352,512);
 const look=(slot,empty)=>items[worn[slot]]?.look??empty;
 paint(ctx,{type:'idle'},{hat:look('hat',0),shirt:look('shirt',2),pants:look('pants',2),shield:look('shield',2)},false);
 drawWeaponBlade(ctx,worn.weapon,mount);
 const hp=combat(false)[2],meter=document.querySelector('.meter');
 meter.innerHTML='<i style="width:'+246/hp*100+'%"></i>246 / '+hp;
 $('worn').textContent=Object.values(worn).filter(Boolean).length+' / 7 ช่อง';
 $('gear').innerHTML=Object.entries(slots).map(([k,n])=>{
   const it=items[worn[k]],[x,y]=coords[k];
   return '<button class="gear '+(it?'':'empty')+'" style="left:'+x+'px;top:'+y+'px" data-slot="'+k+'" aria-label="'+n+' '+(it?.name||'ว่าง')+'" aria-pressed="'+Boolean(it&&selected===it.id)+'" title="'+(it?.name||'เลือกของสำหรับ'+n)+'">'+(it?art(...it.pic):'+')+'<span>'+n+'</span></button>';
 }).join('');
}
function stats(){
 const left=points-sum(planned);$('points').textContent='เหลือ '+left+' แต้ม';
 $('rows').innerHTML=attrs.map(([key,name],i)=>'<div class="row"><b>'+key+'</b><em>'+name+'</em><strong>'+values[i]+(planned[i]?'<span class="gain"> +'+planned[i]+'</span>':'')+'</strong><button data-delta="-1" data-i="'+i+'" aria-label="ลด '+key+'" '+(!planned[i]?'disabled':'')+'>−</button><button data-delta="1" data-i="'+i+'" aria-label="เพิ่ม '+key+'" '+(!left?'disabled':'')+'>+</button></div>').join('');
 $('apply').disabled=$('undo').disabled=!sum(planned);
 const base=combat(false),next=combat(true);
 $('combat').innerHTML=[0,1,3,4,5,6,2].map(k=>'<div>'+art(...statArt[k])+'<span>'+statNames[k]+'</span>'+'<b>'+fmt(base[k],k)+(next[k]!==base[k]?'<span class="gain"> → '+fmt(next[k],k)+'</span>':'')+'</b></div>').join('');
}
const target=it=>it.slot==='ring'?ringTarget:it.slot;
function detail(){
 const it=items[selected],area=$('detail');
 if(!it){area.textContent='เลือกไอเทมเพื่อดูรายละเอียด';return}
 const current=Object.keys(worn).find(k=>worn[k]===it.id);
 let desc=it.desc,action='';
 if(it.slot){
   const old=items[worn[target(it)]],delta=it.amount-(old?.stat===it.stat?old.amount:0);
   desc=statNames[it.stat]+' +'+fmt(it.amount,it.stat);
   if(current){
     desc+=' · สวมอยู่';
     if(it.slot!=='weapon')action='<button data-action="remove">ถอด</button>';
     else desc+=' · เลือกดาบในกระเป๋าเพื่อสลับ';
   }else{
     if(delta)desc+='<div class="compare">เมื่อสวม '+fmt(combat(false)[it.stat],it.stat)+' → '+fmt(combat(false)[it.stat]+delta,it.stat)+'<strong class="'+(delta>0?'gain':'loss')+'">('+(delta>0?'+':'')+fmt(delta,it.stat)+')</strong></div>';
     if(old&&old.stat!==it.stat)desc+=' · '+statNames[old.stat]+' −'+fmt(old.amount,old.stat);
     if(it.slot==='ring')action='<button data-action="ring">ช่อง '+ringTarget.at(-1)+' ⇄</button>';
     action+='<button class="primary" data-action="equip">'+(old?'เปลี่ยน':'สวมใส่')+'</button>';
   }
 }
 const rarity=it.tier==='rare'?'หายาก':it.tier==='good'?'ดี':'';
 const mass=kg(it.grams)+' กก.'+(it.qty>1?' ต่อชิ้น · รวม '+kg(it.grams*it.qty)+' กก.':' ต่อชิ้น')+(current?' · ไม่รวมน้ำหนักขณะสวม':'');
 area.innerHTML=art(...it.pic)+'<div><b>'+it.name+'</b> '+(rarity?' · '+rarity:'')+'<br>'+desc+'<div class="mass"><i class="weightIcon"></i>'+mass+'</div></div>'+action;
}
function filtered(){
 const q=$('search').value.trim().toLowerCase();
 return bag().filter(it=>(!category||it.cat===category)&&it.name.toLowerCase().includes(q));
}
function render(){
 showHero();stats();
 $('filters').innerHTML=cats.map((n,i)=>'<button class="filter" title="'+hints[i]+'" data-cat="'+i+'" aria-pressed="'+(category===i)+'">'+art(...categoryArt[i])+'<span>'+n+'</span></button>').join('');
 const list=filtered();updateLoad();
 $('search').placeholder=category?'ค้นหา · '+hints[category]:'ค้นหาชื่อไอเทม…';
 $('count').title=hints[category];$('count').textContent=list.length+' รายการ';
 $('grid').innerHTML=list.length?list.map(it=>'<button class="cell '+(it.tier||'')+'" data-id="'+it.id+'" title="'+it.name+'" aria-label="'+it.name+'" aria-pressed="'+(it.id===selected)+'">'+art(...it.pic)+(it.qty>1?'<span class="qty">'+it.qty+'</span>':'')+'</button>').join('')+'<div class="cell blank"></div>'.repeat(Math.max(0,Math.ceil(list.length/6)*6-list.length)):'<p style="grid-column:1/-1;text-align:center">ไม่พบไอเทมในหมวดนี้</p>';
 detail();
}
function chooseFirst(){selected=filtered()[0]?.id;$('grid').scrollTop=0;render()}
$('search').oninput=chooseFirst;
dialog.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 const {cat,id,slot,delta,i,action}=button.dataset;
 if(cat!==undefined){category=+cat;info('หมวด'+cats[category]);$('search').value='';chooseFirst()}
 if(id){selected=id;info('เลือก '+items[id].name);render()}
 if(slot){
   if(slot.startsWith('ring'))ringTarget=slot;
   selected=worn[slot];
   if(!selected){category=2;$('search').value='';selected=bag().find(it=>target(it)===slot)?.id;info('เลือกของสำหรับ'+slots[slot])}
   render();
 }
 if(delta){planned[i]=Math.max(0,planned[i]+Number(delta));stats();info(planned[0]?'เมื่อยืนยัน STR จะรับน้ำหนักได้ '+(42+values[0]+planned[0])+' กก.':'ค่าหลังลูกศรเป็นตัวอย่างก่อนยืนยัน')}
 if(action==='ring'){ringTarget=ringTarget==='ring1'?'ring2':'ring1';detail()}
 if(action==='equip'){
   const it=items[selected],key=target(it),old=worn[key];worn[key]=it.id;
   info('สวม'+it.name+(old?' · เก็บ'+items[old].name+' กลับกระเป๋า':''));render()
 }
 if(action==='remove'){
   const key=Object.keys(worn).find(k=>worn[k]===selected);
   if(!key||key==='weapon')return;
   worn[key]=null;category=0;$('search').value='';info('เก็บ'+items[selected].name+' กลับกระเป๋าแล้ว');render()
 }
 const selector=['cat','id','slot','delta','action'].find(k=>button.dataset[k]!==undefined);
 if(selector&&!button.isConnected)dialog.querySelector('[data-'+selector+'="'+button.dataset[selector]+'"]'+(i!==undefined?'[data-i="'+i+'"]':''))?.focus({preventScroll:true});
});
$('undo').onclick=()=>{planned.fill(0);stats();info('คืนแต้มที่ยังไม่ยืนยันแล้ว')};
$('apply').onclick=()=>{points-=sum(planned);values=values.map((v,i)=>v+planned[i]);planned.fill(0);render();info('อัปค่าสเตตัสในตัวอย่างแล้ว')};
$('reset').onclick=reset;
function fit(){dialog.style.zoom=innerWidth<=740?1:Math.min(1,(innerWidth-32)/1440,(innerHeight-32)/820)}
function openBag(){if(!dialog.open)dialog.showModal();fit()}
$('hudWeight').onclick=openBag;$('open').onclick=openBag;$('close').onclick=()=>dialog.close();
addEventListener('resize',fit);addEventListener('keydown',e=>{if(e.key.toLowerCase()==='b'&&e.target.tagName!=='INPUT'&&!e.repeat)dialog.open?dialog.close():openBag()});
$('bagArt').innerHTML=art(0);$('money').innerHTML=art(9)+'1,248';
reset();openBag();await document.fonts.ready;document.body.dataset.ready='yes';
