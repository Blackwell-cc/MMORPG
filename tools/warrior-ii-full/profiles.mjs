// Two local game servers, never two class registries in the same process.
export const paths={
 berserker:{title:'Berserker',name:'นักรบคลั่ง',other:'lionKnight',port:2800,web:5530,slot:'wolfFull',art:'berserker'},
 lionKnight:{title:'Lion Knight',name:'อัศวินราชสีห์',other:'berserker',port:2801,web:5531,slot:'lionFull',art:'lion-knight'}
}
export function address(key){
 const p=paths[key]
 return 'http://127.0.0.1:'+p.web+'/?play=warrior&port='+p.port+'&slot='+p.slot
}
export async function profile(key){
 if(!Object.hasOwn(paths,key))throw Error('Expected berserker or lionKnight')
 const wolf=key==='berserker'
 if(wolf){
  process.env.UPCLASS_WOLF_LEAP='1'
  for(const k of ['WHEEL','HOWL','BOLT','BLOOD','INSTINCT','WRATH'])process.env['UPCLASS_BERSERKER_'+k]='1'
 }
 const api=wolf?await import('../../previews/berserker-fang-01/patch.mjs'):await import('../../previews/lion-knight-02/adapter.mjs')
 const web=wolf?(await import('../../previews/berserker-fang-01/client.mjs')).fangTrial():
  (await import('../../previews/lion-knight-02/client.mjs')).lionTrial()
 const replace=wolf?api.sub:api.change
 const def=paths[key]
 // Only the eight approved Class II slots may be learned in each database.
 function growth(src){
  const out=api.growth(src)
  if(!wolf)return out
  const active=new Set(['skill1','thrust','storm','valor','edge','hunt','breather','cleave'])
  const table=out.match(/export const SKILLS:[^\n]+\n[\s\S]+?\n\];/)[0]
  const list=table.split('\n').filter(row=>{
   const id=row.match(/id: "warrior\.(\w+)"/)?.[1]
   return !id||active.has(id)
  }).join('\n')
  if((list.match(/id: "warrior\./g)??[]).length!==8)throw Error('Check wolf ranks')
  return replace(out,table,list)
 }
 // Keep combat, strip the demo pack, auto reset, primed rage, regen pause,
 // MP refill and reduced damage. All maps use their own server configuration.
 function room(src){
  let out=api.room(src)
  function cut(re,after=''){
   const part=out.match(re)?.[0]
   if(!part)throw Error('Check trial override '+re)
   out=replace(out,part,after)
  }
  cut(/i<\d+\s*\?\s*\{\.\.\.SLIME_LEAF,[^\n]+?\}:?\s*:?\s*SLIME_LEAF, home, this, giveUp, stream/,'SLIME_LEAF, home, this, giveUp, stream')
  cut(/if\(!this\.runtimes\.size\)for\(let i=1;i<=\d+;i\+\+\)\{[^]*?\n \}\s*/)
  if(wolf){
   cut(/Fang\.primeFury\(rt\);/)
   cut(/ bloodWaiting: !progress.vitals,/)
   cut(/if \(rt\.bloodWaiting\) \{[^]*?rt\.bloodWaiting = false\s*\}\s*/)
  }else{
   cut(/rt\.growth\.mp=rt\.growth\.maxMp=240;rt\.growth\.markDirty\(\);/)
   cut(/if\(by\?\.def\.maxHp===1830&&damage>0\)damage=Math.max\(1,Math.round\(damage\*\.4\)\)/)
  }
  return out
 }
 const client={...web,name:'warrior-ii-full-'+key,
  configureServer(server){
   web.configureServer(server)
   server.middlewares.use((req,res,next)=>{
    const loc=new URL(req.url??'/',address(key))
    if(loc.pathname==='/'&&(loc.searchParams.get('port')!==String(def.port)||loc.searchParams.get('slot')!==def.slot)){
     res.writeHead(302,{Location:address(key)});res.end();return
    }
    next()
   })
  },
  load(id){
   const code=web.load(id)
   return id==='\0virtual:fang'?replace(code,'receipt={n:initialFury,at:Infinity}','receipt={n:0,at:performance.now()}'):code
  },
  transform(raw,id){
   const src=raw.replaceAll('\r\n','\n')
   if(id.endsWith('/shared/src/data/growth.ts'))return growth(src)
   let s=web.transform(raw,id)??src

   if(id.endsWith('/ui/skill-window.ts'))s=s.replace('ทดลองคลาส 2','คลาส 2')
   if(id.endsWith('/ui/warrior-career.ts')){
    const edit=(a,b)=>s=replace(s,a,b)
    // The class book opens the same tree the player is using. Transition is
    // navigation between local saves, never a conversion of the current one.
    edit('protected map(focus: ClassId = "warrior")','protected map(focus: ClassId = '+JSON.stringify(key)+')')
    edit('ยกโล่ราชสีห์รับแรงปะทะ กระแทกเปิดช่องแล้วกวาดดาบใหญ่ใส่ศัตรูตรงหน้า','กระโดดปักโล่เปิดเกราะ รวบศัตรูด้วยเสียงคำราม แล้วปักดาบระเบิดพื้น')
    edit('const view = button(body, "ดูสกิลทั้งหมด   ›", () => this.book(job));',`if(job.tier===2){
      const here=job.id===${JSON.stringify(key)}
      const go=button(body,here?"ดูสกิลของฉัน   ›":"เล่นอีกสาย   ›",()=>{
        if(here)this.book(job)
        else location.assign(${JSON.stringify(address(def.other))})
      })
      go.dataset.path=job.id
      continue
    }
    if(job.tier===1){el("span","wc-role",body).textContent="พื้นฐานทั้งสองสาย";continue}
    const view = button(body, "ดูสกิลทั้งหมด   ›", () => this.book(job));`)
    edit('this.current?.id !== "warrior"','this.current?.id !== '+JSON.stringify(key))
    edit('job.id === "warrior" ? SKILLS.filter','job.id === '+JSON.stringify(key)+' ? SKILLS.filter')
    edit('lockSign(scene, job.tier);','if(job.tier===3)lockSign(scene, job.tier);')
    edit('lockSign(head, tier);','if(tier===3)lockSign(head, tier);')
    edit('lockSign(tag, job.tier);','if(job.tier===3)lockSign(tag, job.tier);')
    edit('lockSign(side, job.tier, "line");','if(job.tier===3)lockSign(side, job.tier, "line");')
    edit('return tier === 1 ? firstClassNote(this.deps.growth()?.jobId, "warrior") : levels[tier]!;', 'return tier===1?"อาชีพต้นทาง":tier===2?"ตัวละครปัจจุบัน":levels[tier]!;')
    edit('"เลือกตัวละครเพื่อดูสกิล · " + NOT_OPEN_MAP','"คลาส 2 แยกเซฟแต่ละสาย · กดเล่นอีกสายเพื่อสลับตัวละครในเครื่อง"')
    edit('this.foot(job.from ?', 'this.foot(job.tier===2?"เลือกสกิลเพื่อดูระดับและเงื่อนไขในผัง":job.from ?')
   }
   return s===src?undefined:s
  }
 }
 return {room,growth,skills:api.skills,client}
}
