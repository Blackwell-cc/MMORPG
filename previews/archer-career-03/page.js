'use strict';
// Coordinates are measured in the source PNGs. Center follows the stance, not the cape.
const jobs = {
  warrior: {
    name: 'Warrior', th: 'นักรบ', tier: 1, tone: 'base',
    art: {width: 500, height: 520, floor: 492, eye: 193, center: 252},
  },
  archer: {
    name: 'Archer', th: 'นักธนู', tier: 1, tone: 'base',
    art: {width: 500, height: 520, floor: 492, eye: 193, center: 252},
    desc: 'ผ้าคลุมสีเขียวมะกอก เข็มกลัดใบไม้และธนูไม้เป็นชุดประจำตัวของนักธนู',
    next: ['drake','nightstalker']
  },
  drake: {
    name: 'Drake Ranger', th: 'พรานเกล็ดมังกร', tier: 2, tone: 'blue',
    art: {width: 1254, height: 1254, floor: 1187, eye: 463, center: 628},
    desc: 'กะโหลกมังกรสีงาช้างประดับบนบ่า ผ้าคาดหัวสีน้ำเงินเข้ากับเกล็ดบนเกราะและธนูปลายเขา',
    next: ['dragonbane'], prev: 'archer'
  },
  dragonbane: {
    name: 'Dragonbane', th: 'จ้าวศรพิฆาตมังกร', tier: 3, tone: 'blue',
    art: {width: 1229, height: 1280, floor: 1185, eye: 455, center: 620},
    desc: 'หัวมังกรสีน้ำเงินแทนกะโหลกบนบ่า เขาทองล้อมอัญมณีบนหน้าผาก สายธนูเรืองแสงสีฟ้าจรดหัวมังกร',
    next: [], prev: 'drake'
  },
  nightstalker: {
    name: 'Nightstalker', th: 'พรานรัตติกาล', tier: 2, tone: 'red',
    art: {width: 1229, height: 1280, floor: 1180, eye: 454, center: 611},
    desc: 'ฮู้ดขลิบเงินเปิดให้เห็นสายตา ผ้าพันคอแดงเข้มพาดทับเกราะหนังสีดำ ธนูสีเงินฝังพลอยแดง',
    next: ['eclipse'], prev: 'archer'
  },
  eclipse: {
    name: 'Eclipse Hunter', th: 'จ้าวศรสุริยคราส', tier: 3, tone: 'red',
    art: {width: 1254, height: 1254, floor: 1190, eye: 461, center: 635},
    desc: 'ปอยผมสีเงินกับเครื่องประดับสุริยคราสแทนฮู้ดเดิม ขนนกสีดำล้อมเข็มกลัดทับทิม เข้าคู่กับธนูขอบทอง',
    next: [], prev: 'nightstalker'
  },
};
const $ = id => document.getElementById(id);
const camera = .228 * 1.23 * .805;  // ARCHER_SCALE × default field zoom
// Uniform scale from the eye line to the soles. Hair and hoods never set body size.
function sprite(id) {
  const {name,art:{width:w,height:h,floor,eye,center:mid}} = jobs[id];
  const ref = jobs.archer.art;
  const u = camera * (ref.floor - ref.eye) / (floor - eye);
  return '<span class="stage"><img draggable="false" alt="'+name+'" src="'+id+'.png" style="width:'+w*u+'em;left:calc(50% - '+mid*u+'em);bottom:'+(-(h-floor)*u)+'em"></span>';
}
function trigger(id,contents,style) {
  const btn = document.createElement('button');
  btn.className = style+' '+jobs[id].tone;
  btn.dataset.job = id;
  btn.innerHTML = contents;
  btn.setAttribute('aria-label','ดู '+jobs[id].name+' คลาส '+jobs[id].tier);
  btn.onclick = () => openJob(id);
  return btn;
}
const pathNames = { base:'อาชีพเริ่มต้น',blue:'สายมังกร',red:'สายรัตติกาล' };
const dialog = document.querySelector('dialog');
function openJob(id) {
  const {name,th,tier,tone,desc,next,prev} = jobs[id];
  $('heroName').textContent = 'คลาส '+tier+'　·　'+pathNames[tone];
  const detail = $('detail');
  detail.className = tone;
  detail.innerHTML = '<div class="portrait">'+sprite(id)+'</div><div class="bio"><h3>'+name+'</h3><b>'+th+'</b><p>'+desc+'</p><div id="steps"></div><a target="_blank" rel="noopener" href="'+id+'.png">เปิดภาพเต็มขนาด ↗</a></div>';
  if (prev) $('steps').append(trigger(prev,'‹　คลาส '+(tier-1)+'　'+jobs[prev].name,'step'));
  for (const n of next) $('steps').append(trigger(n,'คลาส '+(tier+1)+'　'+jobs[n].name+'　›','step'));
  if (!dialog.open) dialog.showModal();
  $('close').focus({preventScroll:true});
  dialog.scrollTop = 0;
}
$('close').onclick = () => dialog.close();
dialog.onclick = e => {
  if(e.target !== dialog) return;
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
};
for (const [id,{name,th,tier,tone}] of Object.entries(jobs)) {
  if (id !== 'warrior') {
    const info = '<span class="caption"><small>'+pathNames[tone]+'<i> · คลาส '+tier+'</i></small><strong>'+name+'</strong><span>'+th+'</span><em>ดูตัวละคร　›</em></span>';
    $('paths').append(trigger(id,'<span class="art">'+sprite(id)+'</span>'+info,'career'));
  }
  for(const area of ['lineup','field']) {
    const label = '<strong>'+name+'</strong><span>'+(id==='warrior'?'ร่างอ้างอิง':'คลาส '+tier)+'</span>';
    const box = id==='warrior'?document.createElement('div'):trigger(id,'','figure');
    box.classList.add('figure',tone);
    box.innerHTML = sprite(id)+label;
    $(area).append(box);
  }
}
for(const [name,y] of [['ตา',193],['คอ',226],['ไหล่',259],['เอว',328],['พื้น',492]]) {
  const rule=document.createElement('div');
  rule.className='rule';
  rule.style.bottom = 'calc(var(--labels) + '+((492-y)*camera)+'em)';
  rule.innerHTML='<span>'+name+'</span>';
  $('lineup').append(rule);
}
$('guides').onchange=()=> $('lineup').classList.toggle('plain',!$('guides').checked);
function view(compare) {
  $('tree').hidden = compare;
  $('scale').hidden = !compare;
  $('treeBtn').setAttribute('aria-pressed',String(!compare));
  $('scaleBtn').setAttribute('aria-pressed',String(compare));
  $('hint').textContent = compare ? 'เส้นอ้างอิงจาก Archer คลาส 1 · ภาพนิ่งก่อนทดสอบบนโครงจริง' : 'เลือกตัวละครเพื่อดูชุดและอาชีพที่ไปต่อได้';
}
$('treeBtn').onclick=()=>view(false);
$('scaleBtn').onclick=()=>view(true);
view(location.hash==='#compare');
