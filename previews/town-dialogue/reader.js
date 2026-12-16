const byId = id => document.getElementById(id)
const person = new Map(book.people.map(p => [p.name, p]))
const parts = [
  ['เควสแรก', 'Q', 'ก้าวแรกของนักผจญภัย', 'อ่านตามทางที่ผู้เล่นเดิน ตั้งแต่สมัครกิลด์จนกลับมาส่งงาน แถบสีเขียวคือคำบนหน้าจอ'],
  ['ย้อนมาถาม', 'R', 'ถ้ายังไปต่อไม่ได้', 'เลือกคำตอบตามจุดที่ค้างอยู่จริง บทสุดท้ายเป็นทางเลือกสำหรับเกมรุ่นที่ยังมีแค่ภารกิจลงชื่อ'],
  ['ร้านค้าและคลัง', 'PBSCE', 'ร้านค้าและคลัง', 'คำประจำร้านอยู่ข้างรูปคนขาย ผู้เล่นเลือกของได้ทันที คลังอยู่นอกเส้นทางสอนเล่น'],
  ['เดินรอบเมือง', 'TIHFG', 'เมื่อมีเวลาเดินเล่น', 'บทสำรองของคนในฉากตัวอย่างและยาม ยังไม่มีจุดคุยเหล่านี้ในระบบเกม'],
  ['ลองอ่านเป็นคู่', 'X', 'ลองสวมบทฮันเตอร์', 'อ่านสลับกันคนละบรรทัด คำของผู้เล่นเป็นตัวอย่างสำหรับซ้อมบท ไม่มีขั้นบังคับตอบ'],
  ['เควสรองในเมือง', 'KLM', 'เรื่องเล่าหลังเควสแรก', 'ร่างสามเรื่องแยกกัน · รูปที่ลืมวาดตา / ลูกค้าคนแรก / รอยที่ขอบเป้า · เลือกอ่านได้โดยไม่ต้องทำครบทุกเรื่อง'],
  ['รายชื่อและบุคลิก', '', 'คนในหมู่บ้าน', 'เลือกคนที่อยากฟัง เพื่ออ่านทุกบทของคนนั้น รายชื่อในเมืองยืนยันแล้ว']
]
const select = byId('cast'), search = byId('search'), list = byId('scenes')
const make = (tag, cls, text) => {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  if (text) el.textContent = text
  return el
}
function portrait(p) {
  const holder = make('div', 'photo')
  const img = make('img')
  img.src = '../../art/final/npc-lite-v81/portraits/' + p.sprite + '.webp'
  img.alt = ''
  img.classList.toggle('flip', p.flip)
  holder.append(img)
  return holder
}
function item({id, name, when, channel, pages}) {
  const p = person.get(name)
  const row = make('article', p ? 'dialogue' : name === 'ผู้เล่น' ? 'player' : 'guide')
  row.id = id
  const text = make('div','text')
  if (p) row.append(portrait(p))
  const head = make('div','heading')
  if (p) {
    const who = make('button', 'speaker', name)
    who.title = 'อ่านบททั้งหมดของ' + name
    who.onclick = () => navigate(0, name)
    head.append(who, make('span', 'role', p.role))
  } else head.append(make('b', '', name === 'ระบบ' ? channel : name))
  head.append(make('span', 'when', when))
  text.append(head)
  for (const page of pages) text.append(make('p', '', page))
  row.append(text, make('small', 'cue', id))
  return row
}
function card(p) {
  const row = make('button', 'bio')
  row.onclick = () => navigate(0, p.name)
  const text = make('div')
  text.append(make('b', '', p.name + ' · ' + p.role), make('p', '', p.voice), make('small', '', p.place + '　/　' + p.status))
  row.append(portrait(p), text, make('span', '', '›'))
  return row
}
let section = 0
function render() {
  const p = person.get(select.value)
  const q = search.value.trim().toLowerCase()
  const [, keys, title, description] = parts[section]
  const directory = !p && !q && !keys
  const rows = book.lines.filter(l => {
    if (p) return l.name === p.name
    if (!q) return keys.includes(l.id[0])
    return [l.id, l.name, person.get(l.name)?.role, l.when, l.channel, ...l.pages].join(' ').toLowerCase().includes(q)
  })
  Array.from(byId('chapters').children).forEach((b, i) => b.setAttribute('aria-pressed', String(!p && !q && i === section)))
  byId('current').textContent = p ? p.name + ' · ' + p.role : q ? 'ผลการค้นหา' : title
  byId('intro').textContent = p ? [p.place, p.status, p.voice].join(' · ') : q ? 'ค้นจากชื่อตัวละคร เหตุการณ์ และบทพูดทุกตอน' : description
  byId('total').textContent = directory ? book.people.length + ' คน' : rows.length + ' คิว'
  list.replaceChildren(...(directory ? book.people.map(card) : rows.map(item)))
  if (!list.children.length) list.append(make('p', '', 'ไม่พบคำนี้ ลองค้นด้วยชื่อคนหรือชื่อร้าน'))
  const next = p ? parts.length - 1 : q || directory ? 0 : section + 1
  byId('more').textContent = parts[next][0] + '　→'
  byId('more').onclick = () => navigate(next)
}
function navigate(index, name = '') {
  section = index
  search.value = ''
  select.value = name
  render()
  const current = byId('current')
  current.tabIndex = -1
  current.focus({preventScroll:true})
  byId('script').scrollIntoView({block:'start'})
}
parts.forEach(([label], i) => {
  const button = make('button')
  button.append(make('small','', String(i+1).padStart(2,'0')), document.createTextNode(label))
  button.onclick = () => navigate(i)
  byId('chapters').append(button)
})
for (const p of book.people) select.add(new Option(p.name + ' · ' + p.role, p.name))
select.onchange = () => navigate(section, select.value)
search.oninput = () => { select.value = ''; render() }
byId('reset').onclick = () => navigate(0)
if (location.hash === '#side-stories') navigate(parts.findIndex(([,keys]) => keys === 'KLM'))
else render()
