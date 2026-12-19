(() => {
  const {skills,stats,need,ready,spent,reason,presets,build}=globalThis.ArcherPlan
  const $=s=>document.getElementById(s)
  let v=build(3),selected=14,example=3,budget=12
  function art(i){
    if(i>=12)return '<i class="art" aria-hidden="true"><svg viewBox="0 0 80 80"><use href="#art'+i+'"/></svg></i>'
    // The original 03 concept is a single texture. Each window displays only its icon.
    const crest=i<0,row=crest?-1-i:Math.floor(i/4)
    const x=crest?65:[191.5,311.5,431.5,547.5][i%4],y=crest?[155,297,436][row]:[141,281,421][row]
    const size=crest?39:60
    return '<i class="art crop" aria-hidden="true" style="--x:'+(50-x*100/size)+'%;--y:'+(50-y*100/size)+'%;--w:'+96000/size+'%;--h:'+54000/size+'%"></i>'
  }
  function node(i){
    return '<button type="button" class="skill" data-id="'+i+'">'+art(i)+'<span><b>'+skills[i].name+'</b><small></small></span></button>'
  }
  $('examples').innerHTML='<b>ลองจัดแต้ม</b>'+presets.map(([name],k)=>'<button data-set="'+k+'">'+name+'</button>').join('')
  $('shared').innerHTML=[12,13,14].map(node).join('')
  $('elements').innerHTML='<div class="row cols"><span>ธาตุ</span><span>ยิงหลัก</span><span>ยิงหมู่</span><span>พาสซีฟ</span><span>บัฟ / กัน</span></div>'+
    ['ลม','ไฟ','พืช'].map((label,row)=>'<div class="row"><b class="crest">'+art(-row-1)+label+'</b>'+[0,1,2,3].map(c=>node(row*4+c)).join('')+'</div>').join('')
  function rule(x){
    const paths=x.any||[x]
    const hints=paths.map(path=>{
      const targets=path.ok?path.best:path.ids
      const reqs=targets.map(i=>'<button data-to="'+i+'" title="ดูสกิลต้นทาง">'+skills[i].name+' '+'Lv.'+v[i]+
        (v[i]>=path.rank?' ✓':' (ขาด '+(path.rank-v[i])+')')+'</button>').join('')
      return '<p>'+(x.any?'<b>'+path.title+' </b>':'')+reqs+'</p>'
    })
    return '<div class="rule '+(x.ok?'ok':'')+'"><b>'+(x.ok?'✓ ':'○ ')+x.title+'</b>'+hints.join('')+'</div>'
  }
  function render(){
    const i=selected,s=skills[i],r=v[i],rows=need(i,v)
    const chosen=new Set(rows.flatMap(x=>(x.any||[x]).filter(t=>t.ok||!x.ok).flatMap(t=>t.ok?t.best:t.ids)))
    $('left').innerText=budget-spent(v)
    $('budget').value=String(budget)
    for(const opt of $('budget').options)opt.disabled=Number(opt.value)<spent(v)
    for(const el of document.querySelectorAll('[data-set]'))el.setAttribute('aria-pressed',String(Number(el.dataset.set)===example))
    for(const el of document.querySelectorAll('[data-id]')){
      const j=Number(el.dataset.id)
      el.className='skill '+(v[j]?'learned':ready(j,v)?'ready':'locked')
      el.setAttribute('aria-pressed',String(i===j))
      el.dataset.key=String(chosen.has(j))
      el.querySelector('small').textContent=v[j]?'Lv. '+v[j]+' / '+skills[j].max:ready(j,v)?'เรียนได้':'ยังล็อก'
    }
    const inc=reason(v,i,1,budget),dec=reason(v,i,-1,budget)
    const here=r?'<div>ปัจจุบัน <b>'+stats[i](r)+'</b></div>':''
    const next=r<s.max?'<div>Lv.'+(r+1)+' &nbsp; <b>'+stats[i](r+1)+'</b></div>':''
    const note=dec&&r>s.min?dec:!r&&inc?inc:example>0&&i===presets[example][2]?presets[example][3]+' · ใช้รวม '+(spent(v)+1)+' แต้มเมื่อเรียน Lv.1':i===12?'DEX ยังไม่มีผลในสูตรต่อสู้ปัจจุบัน ระยะยิงเป็นโบนัสที่เสนอแยกไว้':i===14?'นับจำนวนตัวที่โดน ฝนศรไฟโดนซ้ำตัวเดิมยังนับเป็นตัวเดียว':i===13?'ใช้ข้ามธาตุได้ ศรสามสาย 3 ดอกนับเป็น 1 ชุด':'กรอบเส้นประแสดงสกิลต้นทาง'
    $('detail').innerHTML='<div class="hero">'+art(i)+'<div><small>'+s.kind+' &nbsp;·&nbsp; Lv. '+r+'/'+s.max+'</small><h3>'+s.name+'</h3><span>'+s.time+'</span></div></div>'+
      '<p class="effect">'+s.desc+'</p><div class="stats">'+here+next+'</div>'+
      '<div class="req"><b>'+(rows.length>1?'ต้องครบทั้งสองเงื่อนไข':'เงื่อนไขการเรียน')+'</b>'+(rows.length?rows.map(rule).join(''):'<div class="rule ok">✓ เริ่มที่ Lv.1 ฟรีทุกธาตุ</div>')+'</div>'+
      '<p class="note">'+note+'</p><div class="actions"><button id="down" '+(dec?'disabled':'')+'>− คืน 1 แต้ม</button><button id="up" '+(inc?'disabled':'')+'>'+(r===s.max?'เต็มแล้ว':!ready(i,v)?'ยังล็อกอยู่':inc?'แต้มไม่พอ':r?'+ อัป 1 แต้ม':'+ เรียน 1 แต้ม')+'</button></div>'
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b||b.disabled)return
    const mobile=matchMedia('(max-width:950px)').matches
    if(b.dataset.set!=null){
      example=Number(b.dataset.set)
      v=build(example)
      selected=presets[example][2]
      render()
    }else if(b.dataset.id!=null||b.dataset.to!=null){
      selected=Number(b.dataset.id??b.dataset.to)
      render()
      if(mobile)$('detail').scrollIntoView({block:'nearest'})
    }else if(b.id==='up'||b.id==='down'){
      const d=b.id==='up'?1:-1
      if(reason(v,selected,d,budget))return
      example=-1
      v[selected]+=d
      render()
      const next=$(b.id).disabled?$(d===1?'down':'up'):$(b.id)
      next.focus({preventScroll:true})
    }
  })
  $('budget').onchange=e=>{
    const n=Number(e.target.value)
    if(n>=spent(v))budget=n
    render()
  }
  render()
})()
