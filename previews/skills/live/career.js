// Stable IDs keep artwork attached when filtering or reordering the catalog.
const advancedTiles='gale pierce finish cross honed rhythm pursuit flow dawn command rampart verdict safeguard anchor guardlight protect maelstrom royalcut tempo doubleedge chain poise seal muster oath wall laststand return'.split(' ')
function skillPicture(job,id){
 if(!job.i)return icon(id,56)
 const n=advancedTiles.indexOf(id)
 if(n<0)throw Error('Missing skill art '+id)
 return '<i aria-hidden="true" class="icon advanced" data-art="'+id+'" style="background-position:'+((n%6)*20)+'% '+(Math.floor(n/6)*25)+'%"></i>'
}
const jobs=[
 ['warrior','Warrior','ดาบและโล่','กวาดดาบใส่ศัตรูเป็นกลุ่ม สลับใช้โล่ขัดจังหวะและเปิดทางให้ตัวเอง'],
 ['blade','Blade Knight','โจมตีต่อเนื่อง','พุ่งตัดแนวศัตรูแล้วหมุนดาบกวาดฝูง ต่อคอมโบได้ขณะเคลื่อนที่'],
 ['master','Swordmaster','ปิดฉากรวดเร็ว','ใช้คมคู่ฟันรัวทั่วแนวหน้า แล้วปิดฉากศัตรูเลือดหนาด้วยการโจมตีหนัก'],
 ['paladin','Paladin','แนวหน้าป้องกัน','ดึงศัตรูเข้าหาตัว ยกโล่รับแรงปะทะ แล้วกวาดทั้งฝูงด้วยคมแสง'],
 ['royal','Royal Paladin','พิทักษ์ปาร์ตี้','คุ้มกันเพื่อนในแนวหน้า รวบศัตรูไว้ในวงแล้วปล่อยแสงกวาดล้าง']
].map(([id,en,role,desc],i)=>({...catalog.find(c=>c.id===id),en,role,desc,i,tier:[1,2,3,2,3][i],list:i?catalog.find(c=>c.id===id).skills:Object.values(skills)}))
const requirements=['','อาชีพปัจจุบัน','ตัวละคร Lv. 50 · อาชีพ Lv. 50','ตัวละคร Lv. 80 · อาชีพ Lv. 50']
const kinds={all:'ทั้งหมด',active:'กดใช้',buff:'บัฟ',passive:'ติดตัว'}
let viewing=-1
const bio=j=>`<div class="face f${j.i}"></div><div><small>${j.en.toUpperCase()}</small><h2>${j.name}</h2><label>${j.role}</label><p>${j.desc}</p>`
function careerMap(){
 return '<div class="map">'+[1,2,3].map(t=>'<div class="tierName">คลาส '+t+'<small>'+requirements[t]+'</small></div>').join('')+
 '<svg viewBox="0 0 1496 720" aria-hidden="true"><path fill="none" stroke="#966832" stroke-width="3" d="M324 400H347V252H360M347 400V548H360M894 252H929M894 548H929"/><path fill="#966832" d="M355 246l10 6-10 6M355 542l10 6-10 6M924 246l10 6-10 6M924 542l10 6-10 6"/></svg>'+
 jobs.map(j=>`<div class="entry j${j.i}"><div class="mobileTier">คลาส ${j.tier} · ${requirements[j.tier]}</div>${bio(j)}<button data-job="${j.i}" aria-label="ดูสกิลทั้งหมดของ${j.name}">ดูสกิลทั้งหมด　›</button></div></div>`).join('')+'</div>'
}
function directory(j,filter){
 const parent=jobs.find(c=>c.id===j.parent)
 return `<div class="directory"><div class="profile j${j.i}">${bio(j)}</div><hr>คลาส ${j.tier} · ${parent?'ต่อจาก'+parent.name:'อาชีพปัจจุบัน'}<p>${parent?requirements[j.tier]:'ดูระดับที่ยืนยันแล้วในรายการสกิล'}</p></div>
 <div class="book"><div class="filters">${Object.entries(kinds).map(([k,v])=>`<button data-filter="${k}" aria-pressed="${filter===k}">${v}　${j.list.filter(s=>k==='all'||s.kind===k).length}</button>`).join('')}</div>
 <div class="entries" tabindex="0" aria-label="รายการสกิล">${j.list.filter(s=>filter==='all'||filter===s.kind).map(s=>`<div class="ability">${skillPicture(j,s.id)}<div><b>${s.name}</b> <span class="pill ${s.kind}">${kinds[s.kind]}</span><p>${s.effect}</p></div>${j.i?'':'<button data-study="'+s.id+'">'+(saved.ranks[s.id]?'Lv. '+saved.ranks[s.id]:'ดูในผัง')+' ›</button>'}</div>`).join('')||'<p>อาชีพนี้ยังไม่มีสกิลประเภทนี้ในแบบร่าง</p>'}</div></div></div>`
}
function sizeBook(){
 if($('.atlas'))$('.atlas').style.zoom=innerWidth<900?1:Math.min(1,(innerWidth-36)/1500,(innerHeight-36)/878)
}
window.addEventListener('resize',sizeBook)
function showJobs(i=-1,filter='all',focus=''){
 const j=jobs[i];viewing=i
 dialog.innerHTML=`<div class="atlas"><div class="top"><b>${j?'สกิล'+j.name:'เส้นทางอาชีพนักรบ'}</b><span>Aster　·　ตัวละคร Lv. ${level}　·　อาชีพ Lv. 4</span><button id="back" aria-label="ปิดเส้นทางอาชีพ">×</button></div>
 ${j?directory(j,filter):careerMap()}
 <div class="bottom"><span>${j?(i?'ตัวอย่างสกิลประจำอาชีพ · ยังอยู่ระหว่างออกแบบ':'เลือกสกิลเพื่อกลับไปดูรายละเอียดในผังนักรบ'):'เลือกดูสกิลของแต่ละอาชีพได้จากปุ่มใต้คำอธิบาย · ระดับที่ใช้เลื่อนคลาสเป็นตัวอย่าง'}</span><button id="${j?'returnMap':'returnSkills'}">${j?'กลับสู่เส้นทางอาชีพ':'กลับสู่ผังสกิล'}</button></div></div>`
 sizeBook()
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
 dialog.querySelector(focus||(j?'[data-filter="all"]':'[data-job="0"]')).focus({preventScroll:true})
}
function returnMap(){showJobs(-1,'all','[data-job="'+viewing+'"]');document.activeElement.scrollIntoView({block:'nearest'})}
dialog.addEventListener('cancel',e=>{if($('.atlas')&&viewing>=0){e.preventDefault();returnMap()}})
dialog.addEventListener('click',e=>{
 const t=e.target.closest('button')
 if(!t||!$('.atlas'))return
 if(t.dataset.job!=null)showJobs(+t.dataset.job)
 if(t.dataset.filter)showJobs(viewing,t.dataset.filter,'[data-filter="'+t.dataset.filter+'"]')
 if(t.id==='returnMap')returnMap()
 if(t.id==='returnSkills')dialog.close()
 if(t.dataset.study){dialog.close();select(t.dataset.study)}
})
