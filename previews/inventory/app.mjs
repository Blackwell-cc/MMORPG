import {tiers,number,capacityFor,stackWeight,totalWeight,canDiscard,discard,ordered} from './rules.mjs';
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
function gear(id,wt,level,name,slot,look,pic,stat,amount,tier='common'){
 items[id]={id,wt,level,name,slot,look,pic,stat,amount,tier,cat:slot==='weapon'?1:2,qty:1};
}
gear('azure',90,12,'ดาบผลึกคราม','weapon','azure',['sword','#78e8ff','#3284d3'],0,24,'rare');
gear('hat',22,5,'หมวกพราน','hat',1,['hat'],1,5,'good');
gear('red',220,10,'เกราะแดง','shirt',1,['shirt','#df7154','#8e3841'],1,16,'good');
gear('pine',42,3,'กางเกงเขียวสน','pants',1,['pants','#69976d','#674431'],1,7);
gear('blue',120,11,'โล่คราม','shield',1,[22],1,13,'rare');
gear('ruby',3,7,'แหวนทับทิม','ring',0,['ring','#e65368','#ffbcaf'],0,4,'good');
gear('amber',2,4,'แหวนอำพัน','ring',0,['ring','#ffb330','#fff6a7'],5,1);
gear('iron',125,1,'ดาบเหล็ก','weapon','iron',['sword','#e1ebf1','#8297a8'],0,12);
gear('steel',265,4,'เกราะเหล็ก','shirt',0,['shirt','#b4c3d0','#566989'],1,10);
gear('sand',32,1,'กางเกงทราย','pants',0,['pants','#d7b686','#855335'],1,4);
gear('wood',80,2,'โล่ไม้กลม','shield',0,['shield'],1,6);
gear('jade',3,5,'แหวนหยก','ring',0,['ring','#49bd85','#caffc0'],2,10,'good');
const materials=[
 ['ยาฟื้น HP',3,18,8,[15],'ฟื้นพลังชีวิต'],['ยาฟื้น MP',3,12,8,[16],'ฟื้นพลังเวท'],['เห็ดแดง',3,6,4,['mushroom','#ed6343'],'อาหารสำหรับพักฟื้น'],
 ['หินตีบวก',4,8,9,['gem','#c28af8','#7648ac'],'ใช้เสริมระดับอุปกรณ์'],['แร่เหล็ก',4,24,18,['ore','#8296a4','#42505f'],'วัตถุดิบสำหรับช่างตีเหล็ก'],
 ['ผลึกวารี',4,3,6,['gem','#66e6ff','#397cca'],'ใช้เสริมอุปกรณ์ธาตุน้ำ'],['แร่ทอง',4,5,15,['ore','#ffcf52','#bd722e'],'ใช้ตีเครื่องประดับ'],
 ['วุ้นสไลม์',5,37,2,['jelly','#60dfde','#258795'],'ดรอปจากสไลม์ใบอ่อน'],['ใบอ่อน',5,16,1,['leaf','#79bc4d'],'ใบไม้จากยอดสไลม์'],['เขี้ยวหมาป่า',5,9,3,['fang'],'ดรอปจากหมาป่า'],
 ['ขนนกคราม',5,7,1,['feather','#78bce5'],'ขนนกจากป่าริมธาร'],['วุ้นมรกต',5,4,2,['jelly','#9cdd56','#458e51'],'ดรอปจากสไลม์สีเขียว'],
 ['เศษไม้',6,8,8,['wood'],'ขายให้ร้านค้าได้'],['กระดูกเก่า',6,11,6,['bone'],'ขายให้ร้านค้าได้'],['ผ้าขาด',6,5,3,['cloth','#c6af89','#877254'],'ขายให้ร้านค้าได้'],
 ['กุญแจหอคอย',7,1,5,['key'],'ใช้เปิดประตูหอคอย'],['จดหมายปิดผนึก',7,1,1,[6],'นำไปส่งให้หัวหน้าหมู่บ้าน'],['แผนที่ป่า',7,1,2,[3],'เบาะแสเส้นทางในป่า'],
 ['เห็ดม่วง',5,3,4,['mushroom','#aa75da'],'ดรอปจากเห็ดป่า'],['ผ้าไหมคราม',4,2,7,['cloth','#85b1de','#5269bb'],'ใช้เสริมเกราะผ้า']
];
materials.forEach(([name,cat,qty,wt,pic,desc],i)=>{
 const id='m'+i,tier=cat===4&&pic[0]==='gem'?'rare':cat===4?'good':'common';
 items[id]={id,name,cat,qty,wt,pic,desc,tier,protected:cat===7};
});
const initialQty=Object.fromEntries(Object.values(items).map(it=>[it.id,it.qty]));
const categoryArt=[[0],['sword','#e1ebf1','#8297a8'],['shirt','#b4c3d0','#566989'],[15],['gem','#c28af8','#7648ac'],['jelly','#60dfde','#258795'],['bone'],[2]];
const hints=['ดูไอเทมทุกประเภท','ดาบและอาวุธ','เกราะ โล่ และเครื่องประดับ','ยาและของใช้สิ้นเปลือง','วัสดุสำหรับเสริมอุปกรณ์','สิ่งที่ได้จากมอนสเตอร์','ของสำหรับขาย','ของสำหรับทำภารกิจ'];
const statArt=[[1],[22],[24],['magic'],['aim'],['crit'],['speed']];
function updateLoad(){
 const total=totalWeight(bag()),max=capacityFor(values[0]);
 const label=number(total)+' / '+number(max)+' WT';
 $('space').textContent=label;
 $('capacity').max=max;$('capacity').value=total;
 $('capacity').setAttribute('aria-valuetext',label);
 $('hudWeight').querySelector('span').textContent=label;
 $('hudWeight').setAttribute('aria-label','เปิดกระเป๋า น้ำหนัก '+label);
}
let worn,values,planned,points,category,selected,ringTarget;
const sum=a=>a.reduce((n,v)=>n+v,0);
const bag=()=>Object.values(items).filter(i=>i.qty>0&&!Object.values(worn).includes(i.id));
const fmt=(v,k)=>v+([5,6].includes(k)?'%':'');
const info=t=>$('status').textContent=t;
function reset(){
 for(const it of Object.values(items))it.qty=initialQty[it.id];
 $('tier').value='';$('order').value='original';closeCard();
 worn={hat:null,weapon:'iron',shirt:'steel',pants:'sand',shield:'wood',ring1:'jade',ring2:null};
 values=[18,11,14,3,9,5];planned=values.map(()=>0);points=5;category=0;selected=null;ringTarget='ring2';$('search').value='';
 info('ชี้เพื่อเทียบของ · คลิกเพื่อเลือกคำสั่ง · ลากของไปที่ถังเพื่อทิ้ง');render();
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
   return '<button class="gear '+(it?'':'empty')+'" style="left:'+x+'px;top:'+y+'px" data-slot="'+k+'" aria-label="'+n+' '+(it?.name||'ว่าง')+'" aria-pressed="'+Boolean(it&&selected===it.id)+'">'+(it?art(...it.pic):'+')+'<span>'+n+'</span></button>';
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
const popup=$('card'),confirmDrop=$('confirmDrop'),trash=$('trash');
let pinned=false,anchor=null,dragId=null,pendingId=null;
const currentSlot=it=>Object.keys(worn).find(k=>worn[k]===it.id);
const identify=b=>items[b.dataset.id||worn[b.dataset.slot]];
const itemButton=e=>e.target.closest('[data-id],[data-slot]');
const bonus=it=>statNames[it.stat]+' +'+fmt(it.amount,it.stat);
const itemTitle=it=>'<div class="itemTitle">'+art(...it.pic)+'<div><b>'+it.name+'</b><br>'+tiers[it.tier]+(it.level?' · Lv. '+it.level:' · '+cats[it.cat])+'</div></div>';
function closeCard(){
 anchor?.removeAttribute('aria-describedby');anchor=null;pinned=false;popup.hidden=true;
}
function positionCard(){
 if(!anchor)return;
 const r=anchor.getBoundingClientRect(),d=dialog.getBoundingClientRect(),z=d.width/dialog.offsetWidth;
 const w=popup.offsetWidth,h=popup.offsetHeight;
 const left=(r.left-d.left)/z,top=(r.top-d.top)/z;
 const x=left>w+14?left-w-9:left+r.width/z+9;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 popup.style.left=clamp(x,6,dialog.clientWidth-w-7)+'px';
 popup.style.top=dialog.scrollTop+clamp(top,7,dialog.clientHeight-h-8)+'px';
}
function showCard(b,lock=false){
 const it=identify(b);if(!it||dragId)return;
 closeCard();anchor=b;pinned=lock;
 const current=currentSlot(it),other=it.slot&&!current?items[worn[target(it)]]:null;
 let body=itemTitle(it)+'<div class="base">'+(it.slot?bonus(it):it.desc)+'</div>';
 if(current)body+='<div class="equipped">สวมอยู่ · '+slots[current]+'</div>';
 if(it.slot&&!current){
   body+='<div class="compare"><b>กำลังสวม · '+slots[target(it)]+'</b>';
   body+=other?'<div class="old">'+art(...other.pic)+'<span>'+other.name+' · Lv. '+other.level+'<br>'+bonus(other)+'</span></div>':'<div>ช่องว่าง</div>';
   const before=combat(false);
   for(const k of new Set([it.stat,...(other?[other.stat]:[])])){
     const diff=(it.stat===k?it.amount:0)-(other?.stat===k?other.amount:0);
     body+='<div class="diff">'+statNames[k]+' '+fmt(before[k],k)+' → '+fmt(before[k]+diff,k)+' <strong class="'+(diff<0?'loss':'gain')+'">('+(diff>0?'+':'')+fmt(diff,k)+')</strong></div>';
   }
   body+='</div>';
 }
 body+='<div class="mass"><i class="weightIcon"></i>'+number(it.wt)+' WT / ชิ้น'+(it.qty>1?' · '+it.qty+' ชิ้น รวม '+number(stackWeight(it))+' WT':'')+'</div>';
 if(it.protected)body+='<div>ของเควส · เก็บไว้ส่งภารกิจ</div>';
 if(lock){
   body+='<div class="commands">';
   if(canDiscard(it,worn))body+='<button class="danger" data-action="discard">ทิ้ง</button>';
   if(current)body+=it.slot==='weapon'?'เลือกดาบในกระเป๋าเพื่อสลับ':'<button data-action="remove">ถอด</button>';
   else if(it.slot){
     if(it.slot==='ring')body+='<button data-action="ring">สลับช่อง</button>';
     body+='<button class="primary" data-action="equip">'+(other?'เปลี่ยน':'สวมใส่')+'</button>';
   }
   body+='<button data-action="dismiss" aria-label="ปิดรายละเอียด">×</button></div>';
 }else body+='<div class="tipHint">คลิกเพื่อเลือกคำสั่ง</div>';
 popup.innerHTML=body;popup.hidden=false;popup.classList.toggle('pinned',lock);
 b.setAttribute('aria-describedby','card');positionCard();
}
function filtered(){
 const q=$('search').value.trim().toLowerCase(),tier=$('tier').value;
 return ordered(bag().filter(it=>(!category||it.cat===category)&&(!tier||it.tier===tier)&&it.name.toLowerCase().includes(q)),$('order').value);
}
function render(){
 closeCard();showHero();stats();updateLoad();
 $('filters').innerHTML=cats.map((n,i)=>'<button class="filter" title="'+hints[i]+'" data-cat="'+i+'" aria-pressed="'+(category===i)+'">'+art(...categoryArt[i])+'<span>'+n+'</span></button>').join('');
 const list=filtered();
 $('count').textContent=list.length+' รายการ';
 $('grid').innerHTML=list.length?list.map(it=>'<button class="cell '+it.tier+'" data-id="'+it.id+'" draggable="'+canDiscard(it,worn)+'" aria-label="'+it.name+'" aria-pressed="'+(it.id===selected)+'">'+art(...it.pic)+(it.qty>1?'<span class="qty">'+it.qty+'</span>':'')+(it.level?'<span class="lv">Lv.'+it.level+'</span>':'')+'</button>').join('')+'<div class="cell blank"></div>'.repeat(Math.max(0,Math.ceil(list.length/6)*6-list.length)):'<p style="grid-column:1/-1;text-align:center">ไม่พบไอเทม · ลองเปลี่ยนตัวกรอง</p>';
}
function refresh(){selected=null;$('grid').scrollTop=0;render()}
for(const [v,n] of Object.entries(tiers))$('tier').add(new Option(n,v));
$('search').oninput=refresh;$('tier').onchange=refresh;$('order').onchange=refresh;
$('sortAuto').onclick=()=>{$('order').value='auto';refresh();info('จัดตามหมวด → ความหายาก → เลเวล → ชื่อแล้ว')};
trash.innerHTML=art('junk')+'<span>ทิ้งของ<small>ลากมาที่นี่</small></span>';
function updateQuantity(){
 const it=items[pendingId],n=$('amount').valueAsNumber;
 const ok=canDiscard(it,worn)&&Number.isSafeInteger(n)&&n>0&&n<=it.qty;
 $('yesDrop').disabled=!ok;
 $('after').textContent=ok?'เบาลง '+number(it.wt*n)+' WT · เหลือ '+number(totalWeight(bag())-it.wt*n)+' / '+number(capacityFor(values[0]))+' WT':'ระบุจำนวนเต็มตั้งแต่ 1 ถึง '+it.qty;
}
function askDrop(it){
 closeCard();
 if(!canDiscard(it,worn)){info(it?.protected?'ของเควสชิ้นนี้ทิ้งไม่ได้':'เลือกของในกระเป๋าหรือลากมาที่ถังก่อน');return}
 pendingId=it.id;$('dropItem').innerHTML=itemTitle(it)+'มีอยู่ '+it.qty+' ชิ้น';
 $('amount').max=it.qty;$('amount').value=1;updateQuantity();confirmDrop.showModal();
}
trash.onclick=()=>askDrop(items[selected]);
$('amount').oninput=updateQuantity;
$('all').onclick=()=>{$('amount').value=items[pendingId].qty;updateQuantity()};
$('cancelDrop').onclick=()=>confirmDrop.close();
confirmDrop.onclose=()=>{pendingId=null};
$('yesDrop').onclick=()=>{
 const it=items[pendingId],n=$('amount').valueAsNumber;
 if(!discard(it,worn,n))return;
 confirmDrop.close();selected=null;render();info('ทิ้ง'+it.name+' ×'+n+' · เบาลง '+number(n*it.wt)+' WT');
};
dialog.addEventListener('dragstart',e=>{
 const b=itemButton(e),it=b&&identify(b);
 if(!canDiscard(it,worn)){e.preventDefault();return}
 closeCard();dragId=it.id;e.dataTransfer.setData('text/plain',dragId);e.dataTransfer.effectAllowed='move';trash.classList.add('ready');
});
function endDrag(){dragId=null;trash.classList.remove('ready','over')}
dialog.addEventListener('dragend',endDrag);
trash.ondragover=e=>{if(dragId){e.preventDefault();e.dataTransfer.dropEffect='move';trash.classList.add('over')}};
trash.ondragleave=()=>trash.classList.remove('over');
trash.ondrop=e=>{e.preventDefault();const it=items[dragId];endDrag();if(it)askDrop(it)};
dialog.addEventListener('pointerover',e=>{const b=itemButton(e);if(b&&!pinned&&e.pointerType!=='touch')showCard(b)});
dialog.addEventListener('pointerout',e=>{if(!pinned&&anchor?.contains(e.target)&&!anchor.contains(e.relatedTarget))closeCard()});
dialog.addEventListener('focusin',e=>{const b=itemButton(e);if(b&&!pinned&&b.matches(':focus-visible'))showCard(b)});
dialog.addEventListener('focusout',()=>{if(!pinned)closeCard()});
dialog.addEventListener('cancel',e=>{if(!popup.hidden){e.preventDefault();closeCard()}});
dialog.addEventListener('close',closeCard);
$('grid').addEventListener('scroll',closeCard);
dialog.addEventListener('scroll',closeCard);
addEventListener('resize',closeCard);
dialog.addEventListener('pointerdown',e=>{if(!popup.contains(e.target)&&!itemButton(e))closeCard()});
dialog.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const {cat,id,slot,delta,i,action}=b.dataset;
 if(cat!==undefined){category=+cat;info('หมวด'+cats[category]);refresh();dialog.querySelector('[data-cat="'+cat+'"]').focus({preventScroll:true});return}
 if(id||slot){
   if(slot?.startsWith('ring'))ringTarget=slot;
   const it=identify(b);
   if(!it){category=2;$('tier').value='';$('search').value='';refresh();info('เลือกของสำหรับ'+slots[slot]);return}
   selected=it.id;
   for(const el of dialog.querySelectorAll('[data-slot],[data-id]'))el.setAttribute('aria-pressed',String(el===b));
   if(pinned&&anchor===b){closeCard();return}
   showCard(b,true);if(e.detail===0)popup.querySelector('[data-action=dismiss]')?.focus();return;
 }
 if(delta){
   closeCard();planned[i]=Math.max(0,planned[i]+Number(delta));stats();
   info(planned[0]?'เมื่อยืนยัน STR จะรับน้ำหนักได้ '+number(capacityFor(values[0]+planned[0]))+' WT':'ค่าหลังลูกศรเป็นตัวอย่างก่อนยืนยัน');
   dialog.querySelector('[data-delta="'+delta+'"][data-i="'+i+'"]')?.focus({preventScroll:true});
 }
 if(!action)return;
 const it=items[selected];
 if(action==='dismiss'){const prev=anchor;closeCard();prev?.focus({preventScroll:true});closeCard();return}
 if(action==='discard'){askDrop(it);return}
 if(action==='ring'){ringTarget=ringTarget==='ring1'?'ring2':'ring1';showCard(anchor,true);return}
 if(action==='equip'){
   const key=target(it),old=worn[key];worn[key]=it.id;
   info('สวม'+it.name+(old?' · เก็บ'+items[old].name+' กลับกระเป๋า':''));render()
 }
 if(action==='remove'){
   const key=currentSlot(it);if(!key||key==='weapon')return;
   worn[key]=null;category=0;$('tier').value='';$('search').value='';info('เก็บ'+it.name+' กลับกระเป๋าแล้ว');render()
 }
});

$('undo').onclick=()=>{planned.fill(0);stats();info('คืนแต้มที่ยังไม่ยืนยันแล้ว')};
$('apply').onclick=()=>{points-=sum(planned);values=values.map((v,i)=>v+planned[i]);planned.fill(0);render();info('อัปค่าสเตตัสในตัวอย่างแล้ว')};
$('reset').onclick=reset;
function fit(){dialog.style.zoom=innerWidth<=740?1:Math.min(1,(innerWidth-32)/1440,(innerHeight-32)/820)}
function openBag(){if(!dialog.open)dialog.showModal();fit()}
$('hudWeight').onclick=openBag;$('open').onclick=openBag;$('close').onclick=()=>dialog.close();
addEventListener('resize',fit);addEventListener('keydown',e=>{if(!$('confirmDrop').open&&e.key.toLowerCase()==='b'&&e.target.tagName!=='INPUT'&&!e.repeat)dialog.open?dialog.close():openBag()});
$('bagArt').innerHTML=art(0);$('money').innerHTML=art(9)+'1,248';
reset();openBag();await document.fonts.ready;document.body.dataset.ready='yes';
