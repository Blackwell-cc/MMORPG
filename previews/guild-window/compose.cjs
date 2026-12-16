// G11.30 · Static design review only. All labels, dates and limits are examples.
const {icon,face,close,guild,crest}=require('./render.cjs')
const {svg,pin,clock,seen,place,button,render}=require('./bulletin.cjs')
const down=svg('<path d="m6 9 6 6 6-6"/>')
const check=svg('<path d="m5 12 4 4L19 6" stroke-width="3"/>')
const send=svg('<path d="M21 3 3 10l7 3 3 8zM10 13 21 3"/>')
const plus=svg('<path d="M12 5v14M5 12h14"/>')
const minus=svg('<path d="M5 12h14"/>')
const title='คืนนี้เจอกันที่สะพานตะวันออก'
const copy='ใครยังเก็บเควสสไลม์ไม่ครบ มารวมทีมกันได้เลย\nมือใหม่มาด้วยกันได้ เดี๋ยวพาเดินจากหมู่บ้าน'
const outing='ออกล่าที่ทุ่งใบอ่อน'
const plan='มาช่วยกันเคลียร์เควสสไลม์ ใครเพิ่งเริ่มเล่นก็มาได้\nถ้ายังไม่รู้ทาง รอที่หน้ากิลด์ตอน 19:15 น.\nแล้วเดินไปพร้อมกัน'
const amount=(text,n)=>'<small>'+Array.from(text).length+' / '+n+'</small>'
const field=(label,body,extra='')=>'<div class="field"><div class="label">'+label+extra+'</div>'+body+'</div>'
const input=(value,trailing='',prefix='')=>'<div class="input">'+prefix+value+'<span>'+trailing+'</span></div>'
const textarea=text=>'<div class="input multi">'+text+'</div>'
const option=(label,on=true)=>'<div class="option"><i class="'+(on?'ticked':'')+'">'+(on?check:'')+'</i>'+label+'</div>'
const attach='<div class="attach">'+icon('date')+'<div><strong>'+outing+'</strong><small>วันนี้ 19:30 น.　·　ทุ่งใบอ่อน</small></div>'+down+'</div>'
const message='<div class="fields">'+field('หัวข้อประกาศ',input(title),amount(title,60))+
 field('ข้อความ',textarea(copy),amount(copy,500))+field('แนบกิจกรรม',attach,'<small>ไม่บังคับ</small>')+
 '<div class="options-row">'+option('ปักหมุดประกาศ')+option('แจ้งเตือนในแชตกิลด์')+'</div></div>'
const example='<div class="example"><div class="banner">'+seen+'ตัวอย่างที่สมาชิกเห็น</div><div class="letter">'+
 '<span class="tag">'+pin+'ปักหมุด</span><h3>'+title+'</h3><div class="writer">'+face(0)+'<b>Aster</b> · หัวหน้ากิลด์<time>วันนี้ 16:30</time></div>'+
 '<p>'+copy.replace('\n','<br>')+'</p><h4>กิจกรรมที่เกี่ยวข้อง</h4><div class="outing"><div class="day">วันนี้<b>19:30</b></div><div><strong>'+outing+'</strong><small>ทุ่งใบอ่อน　·　เซิร์ฟ 1　·　CH 1</small></div><b class="arrow">›</b></div></div></div>'
const times='<div class="times">'+field('วันที่',input('16 ธ.ค. 2569',down,icon('date')))+field('เริ่ม',input('19:30',clock))+field('สิ้นสุด',input('20:30',clock))+'</div>'
const size='<div class="capacity"><div>'+minus+'</div><b>12 คน</b><div>'+plus+'</div></div>'
const eventForm='<div class="fields">'+field('ชื่อกิจกรรม',input(outing),amount(outing,60))+times+
 '<div class="times slots">'+field('จำนวนที่รับ',size)+field('เซิร์ฟเวอร์',input('เซิร์ฟ 1',down))+field('ช่อง',input('CH 1',down))+'</div>'+
 field('รายละเอียด',textarea(plan),amount(plan,500))+'</div>'
const marker='<svg width="43" height="55" viewBox="0 0 44 56"><path fill="#e7542d" stroke="#482318" stroke-width="2.6" d="M22 53C19 48 3 33 3 21a19 19 0 0 1 38 0c0 12-16 27-19 32Z"/><circle cx="22" cy="21" r="10" fill="#fff1ba" stroke="#992e16" stroke-width="3"/><path d="M9 16Q12 9 19 8" stroke="#ffd17d" stroke-width="3" stroke-linecap="round" fill="none"/></svg>'
const meet='<div class="rendezvous"><div class="mapbox"><div class="terrain"><span class="region">'+icon('map-icon')+'ทุ่งใบอ่อน</span><div class="marker">'+marker+'</div></div>'+
 '<div class="spot">'+place+'<div><small>จุดนัดพบ</small><strong>สะพานตะวันออก</strong></div>'+button('เปลี่ยนจุดนัด')+'</div></div>'+
 '<div class="announce">'+option('เขียนประกาศต่อหลังสร้างกิจกรรม')+'<small>แนบกิจกรรมนี้ให้ในหน้าเขียนประกาศ</small></div></div>'
function compose(event){
 const who=event?'Rin':'Aster'
 return '<section class="window bulletin compose '+(event?'organize':'publish')+'"><header>'+icon(event?'date':'scroll')+(event?'สร้างกิจกรรมกิลด์':'เขียนประกาศกิลด์')+'<i class="pipe"></i>'+crest+'<span>'+guild+'</span><div class="grow"></div>'+close+'</header><main>'+
 (event?eventForm+meet:message+example)+'</main><footer>'+face(event?1:0)+'<span>'+(event?'ผู้จัดกิจกรรม':'ผู้ประกาศ')+'　<b>'+who+'</b></span><div class="grow"></div>'+
 button('ยกเลิก')+button(event?plus+'สร้างกิจกรรม':send+'เผยแพร่ประกาศ','gold')+'</footer></section>'
}
module.exports={compose}
if(require.main===module)render(compose,['write-notice','create-event'],'compose.css').catch(e=>{console.error(e);process.exitCode=1})
