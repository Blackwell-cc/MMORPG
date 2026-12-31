import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {sub} from './patch.mjs'

// Reuse G5.135's standalone art, frame, skill data, node layout and detail rendering.
// Substitute field controls for the standalone localStorage points planner.
const path=f=>fileURLToPath(new URL(f,import.meta.url))
const read=f=>readFileSync(path(f),'utf8').replaceAll('\r\n','\n')
export function fieldBoard(){
  const dir='../../node_modules/.cache/drake-skills/'
  execFileSync(process.execPath,[path('../drake-ranger-board-01/build.cjs'),path(dir)])
  const html=read(dir+'index.html')
  const source=read('../drake-ranger-board-01/board.js')
  function part(start,end){
    const a=source.indexOf(start),b=source.indexOf(end,a+1)
    if(a<0||b<a)throw Error('Review board adapter '+start)
    return source.slice(a,b)
  }
  const script=[
    part('const W=SKILL_WINDOW','const open='),
    "const ui=createSkillFrame(stage,'ผังสกิลคลาส 2','Drake Ranger',leave)",
    part('ui.frame.classList.add','let pick=').replace("const fit=()=>{stage.style.transform","const fit=()=>{const top=barTop();stage.style.top=top/2+'px';stage.style.transform").replace('(innerHeight-20)','(top-16)'),
    "let pick=8,overview=false,arch=first.map(()=>0),plan=empty(),saved=empty()",
    part('const mode=','ui.summary.onclick='),
    part('function art(',' const used=sum(plan)'),
    "const playing=pick<9;overview=!playing;stage.dataset.mode='plan'",
    part(' heads.forEach',' const s=skills[pick]').replace("overview?'':plan","plan")
      .replaceAll('overview||','').replace("overview?'':String","String")
      .replace("overview?'เต็ม '+s.max:plan[i]?'Lv. '+plan[i]:ok?'เรียนได้':'ล็อก'","i>8?'ดูข้อมูล':(i===2&&plan[1]<5||i===5&&plan[4]<5||i===8&&plan[7]<5)?'ล็อก':plan[i]?'Lv. '+plan[i]:'ปิดอยู่'")
      .replace("plan[i]?'learned':ok?'ready':'locked'","i>8||i===2&&plan[1]<5||i===5&&plan[4]<5||i===8&&plan[7]<5?'locked':plan[i]?'learned':'ready'"),
    part(' const s=skills[pick]',' const ok=valid(arch,plan,pick)').replace('s.mana(to)','s.mana(shown)')
      .replace("'ใช้ 1 แต้มต่อระดับ'","playing?'ใช้ในสนาม':'ตัวอย่างสกิล'"),
    "controls();}",
    part('function modal(','function openBase('),
    read('./field-board.js')
  ].join('\n')
  new Function(script)
  return sub(html,source,script)
}
