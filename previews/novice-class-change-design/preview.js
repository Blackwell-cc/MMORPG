const jobs={
 warrior:{name:'Warrior',thai:'นักรบ',range:'ประชิด',weapon:'ดาบและโล่',bonus:'STR +5 · VIT +3',style:'เข้าประชิดแล้วฟันกวาดจัดการมอนหลายตัว ใช้โล่ช่วยรับแรงปะทะระหว่างออกล่า',advice:'STR / VIT',next:'ฝึกฟันกวาดและรู้จังหวะใช้โล่',sign:'⚔'},
 mage:{name:'Mage',thai:'นักเวท',range:'เวทระยะไกล',weapon:'คทาและตำราเวท',bonus:'INT +5 · DEX +3',style:'ปล่อยเวทจากคทา คุมระยะและจัดการมอนเป็นกลุ่ม ใช้มานาเพื่อเร่งจังหวะฟาร์ม',advice:'INT / DEX',next:'ฝึกปล่อยเวทจากคทาและจัดการมานา',sign:'✦'},
 archer:{name:'Archer',thai:'นักธนู',range:'ระยะไกล',weapon:'ธนู',bonus:'DEX +5 · AGI +3',style:'เดินยิงและรักษาระยะ ยิงต่อเนื่องหรือยิงทะลุแนวมอน เหมาะกับการเคลื่อนที่ฟาร์ม',advice:'DEX / AGI',next:'ฝึกยิงต่อเนื่องและเดินรักษาระยะ',sign:'➶'}
};
let selected='mage',view='choose',ready=true,counts=[2,2];
const $=s=>document.querySelector(s),content=$('#content'),actions=$('#actions'),dialog=$('#confirm');
function button(text,kind,onClick){const b=document.createElement('button');b.className=kind;b.textContent=text;b.onclick=onClick;actions.append(b);return b}
function render(){
 const job=jobs[selected];document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
 $('.level').innerHTML=(view==='result'?job.name:'Novice')+' <b>Lv.10</b>';
 document.querySelectorAll('[data-step]').forEach(b=>{const rank=['quest','hunt','choose'].indexOf(b.dataset.step),current=['quest','hunt','choose','result'].indexOf(view);b.className=rank===Math.min(2,current)?'active':rank<current?'done':''});
 const complete=counts.every(n=>n===2);
 $('#beetle-count').textContent=counts[0]+'/2';$('#goblin-count').textContent=counts[1]+'/2';
 $('#beetle-check').textContent=counts[0]===2?'✓':'○';$('#goblin-check').textContent=counts[1]===2?'✓':'○';
 $('#quest-note').textContent=complete?'ผ่านการทดสอบแล้ว':view==='hunt'?'เหลือกอบลินอีก 1 ตัว':'รับเควสแล้วจึงเริ่มนับเป้าหมาย';
 $('#speech').textContent=view==='quest'?'“ก่อนเลือกเส้นทาง ลองออกไปใช้สิ่งที่เรียนมา แล้วกลับมาเล่าให้ครูฟัง”':view==='hunt'?'“ค่อย ๆ ดูจังหวะของมัน ใช้ยาได้ตามปกติ ไม่ต้องรีบร้อน”':'“ไม่มีเส้นทางไหนเหมือนกัน เลือกทางที่เจ้าสนุกกับการออกล่าที่สุดก็พอ”';
 $('#title').textContent=view==='quest'?'บททดสอบของนักผจญภัย':view==='hunt'?'เตรียมก้าวสู่อาชีพใหม่':view==='result'?'เส้นทางใหม่ของคุณ':'เลือกเส้นทางอาชีพ';
 actions.replaceChildren();
 if(view==='choose'){
  content.innerHTML='<div class="intro"><b>อยากออกล่าในแบบไหน?</b><span>โบนัสด้านล่างได้รับถาวรเมื่อเปลี่ยนอาชีพ</span></div><div class="class-grid" role="group" aria-label="เลือกอาชีพ">'+Object.entries(jobs).map(([id,j])=>`<button class="class-card ${id===selected?'selected':''}" data-job="${id}" aria-pressed="${id===selected}">${id===selected?'<span class="picked">✓</span>':''}<span class="portrait"><img src="assets/${id}.png" alt="ตัวอย่างอาชีพ ${j.name}"></span><strong>${j.name}</strong><span class="thai">${j.thai} · ${j.range}</span><span class="weapons">${j.weapon}</span><span class="bonus">${j.bonus}</span></button>`).join('')+'</div>'+`<div class="detail"><div><h3>${job.name} · แนวการออกล่า</h3><p>${job.style}</p></div><div class="stat-advice"><b>แนะนำสเตตัส ${job.advice}</b><small>เป็นแนวทาง คุณยังเลือกลงแต้มเองได้</small><p>ของถือมือ: ${job.weapon}</p></div></div>`;
  document.querySelectorAll('[data-job]').forEach(b=>b.onclick=()=>{selected=b.dataset.job;render();document.querySelector('[data-job='+selected+']').focus({preventScroll:true})});
  $('#footnote').textContent=ready?'เลือกดูได้ทุกอาชีพก่อนยืนยัน':'ยังขาดเป้าหมายเควส กลับมาคุยกับนาเดียเมื่อทำครบ';
  button('กลับไปดูเควส','secondary',()=>setView('quest'));
  button('เลือก '+job.name+'  ›','primary',openConfirm).disabled=!ready;
 }else if(view==='result'){
  content.innerHTML=`<div class="success"><div class="sun" aria-hidden="true">${job.sign}</div><p class="eyebrow">การเดินทางบทใหม่เริ่มแล้ว</p><h2>คุณคือ ${job.name}</h2><p>Base Lv.10 · Job Lv.1</p><div class="new-bonus">${job.bonus}</div><p>ได้รับโบนัสอาชีพถาวรแล้ว</p><div class="next">ก้าวต่อไปกับนาเดีย<br><b>${job.next}</b></div></div>`;
  $('#footnote').textContent='ชุดเดิมและสเตตัสที่ลงไว้ยังอยู่';button('ดูหน้าเลือกอีกครั้ง','secondary',()=>setView('choose'));button('เปิดผังสกิล','primary',()=>{location.href='#skill-next';$('#footnote').textContent='ขั้นถัดไป: เปิดหน้าสกิลเดิมของอาชีพที่เลือก'});
 }else{
  const hunting=view==='hunt';
  content.innerHTML=`<div class="quest-stage"><span class="chapter">ภารกิจเปลี่ยนอาชีพ · Novice Lv.10</span><h2>เลือกทางของตัวเอง</h2><p class="quote">${hunting?'ออกไปพิสูจน์ฝีมือในทุ่งใบอ่อน เมื่อจัดการเป้าหมายครบแล้ว กลับไปคุยกับนาเดียที่ลานฝึก':'เจ้าออกล่ามาจนรู้จักอาวุธในมือแล้ว คราวนี้ลองจัดการงานเล็ก ๆ อีกสักครั้ง แล้วกลับมาเลือกเส้นทางที่อยากฝึกต่อกับครู'}</p><div class="quest-goals"><h3>เป้าหมายในทุ่งใบอ่อน</h3><div class="row"><span>ด้วงลูกโอ๊ก <small>Lv.10</small></span><b>${hunting?'2':'0'} / 2 ตัว</b></div><div class="row"><span>กอบลินฝึกหัด <small>Lv.10</small></span><b>${hunting?'1':'0'} / 2 ตัว</b></div></div><div class="quest-reward"><span aria-hidden="true">✦</span><div><b>ปลดล็อกอาชีพคลาส 1</b><p>เลือก Warrior, Mage หรือ Archer ได้หนึ่งอาชีพ</p></div></div></div>`;
  $('#footnote').textContent=hunting?'คุยกับนาเดียอีกครั้งเมื่อทำครบทั้งสองเป้าหมาย':'ใช้ความสามารถ Novice ปัจจุบันทำภารกิจได้';
  button('ดูแนวทางอาชีพ','secondary',()=>{ready=false;view='choose';render()});
  button(hunting?'ดูเป้าหมายบนแผนที่':'รับการทดสอบ','primary',()=>{if(hunting){$('#footnote').textContent='ติดตามเป้าหมายในทุ่งใบอ่อนผ่านแผนที่และรายการเควสเดิม'}else setView('hunt')});
 }
}
function setView(next){view=next;counts=next==='quest'?[0,0]:next==='hunt'?[2,1]:[2,2];ready=counts.every(n=>n===2);render()}
function openConfirm(){if(!ready)return;const j=jobs[selected];$('#confirm-title').textContent='เลือกเส้นทาง '+j.name;$('#confirm-job').textContent=j.name;$('#confirm-button').textContent='ยืนยันเป็น '+j.name;$('#summary').innerHTML=`<dt>เลเวลตัวละคร</dt><dd>Base Lv.10 คงเดิม</dd><dt>เลเวลอาชีพใหม่</dt><dd>Job Lv.1</dd><dt>โบนัสถาวร</dt><dd>${j.bonus}</dd><dt>อาวุธประจำอาชีพ</dt><dd>${j.weapon}</dd>`;dialog.showModal();$('#confirm-button').focus()}
dialog.addEventListener('close',()=>{if(dialog.returnValue==='confirm')setView('result')});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
render();
