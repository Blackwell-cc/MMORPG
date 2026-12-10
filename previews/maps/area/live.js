// Presentation only. Coordinates are percentages of the illustrated region.
const areaMap=(()=>{
 const modal=document.createElement('dialog')
 modal.setAttribute('aria-label','แผนที่พื้นที่')
 document.body.append(modal)
 const host=document.createElement('div');modal.append(host)
 const root=host.attachShadow({mode:'open'}),find=s=>root.querySelector(s)
 const atlas=new Image();atlas.src=mapAtlas
 const item=inventoryArt(atlas)
 const places=[[71,41],[16,41],[49,72],[75,78],[29,13],[82,49],[21,78]]
 const names=[...mobs.map(m=>m[0]),'สะพานตะวันออก','มีนา']
 const areas=['ใกล้สะพานตะวันออก','ชายป่าตะวันตก','ลานใต้ต้นไม้','ทุ่งหญ้าสีทอง','ทางขึ้นถ้ำ','จุดสำรวจ','หมู่บ้านกังหัน']
 const colors={leaf:'#80a242',mushroom:'#be5035',gem:'#9166c5',ring:'#dfae47',cloth:'#cbad88'}
 const loot=k=>'<div class="item">'+item(k,colors[k])+'</div>'
 let target=0,pin=null,route=true,z=1,x=0,y=0,q,goal,player,drag
 root.innerHTML='<style>'+mapStyle+'</style><main><header><button id="world">←　แผนที่โลก</button><h1>ทุ่งใบอ่อน</h1><span class="pill">Lv. 8 – 15</span><div class="grow"></div>CH 1 <button id="close" aria-label="ปิดแผนที่">×</button></header><section><div class="map" tabindex="0" aria-label="ลากเพื่อเลื่อน ใช้บวกและลบเพื่อซูม"><div class="land"></div><div id="marks"></div><div class="north">N<br>▲</div><div class="tools"><button id="minus">−</button><b id="scale"></b><button id="plus">+</button><button id="home">◎ กลับหาตัวละคร</button></div></div><aside><h2>มอนสเตอร์และของดรอป</h2><small>เลือกเพื่อดูเขตที่พบและชื่อไอเทม</small><div id="list"></div><div class="detail"></div></aside></section><footer><span id="note"></span><div class="grow"></div>ลากเพื่อเลื่อน · หมุนล้อเพื่อซูม · Esc กลับ</footer></main>'
 const view=find('.map')
 function fit(){host.style.zoom=Math.min(1,(innerWidth-12)/1604,(innerHeight-12)/960)}
 addEventListener('resize',fit)
 const clamp=(a,l,h)=>Math.max(l,Math.min(h,a))
 function paint(){
  x=clamp(x,100-100*z,0);y=clamp(y,100-100*z,0)
  find('.land').style.transform='translate('+x+'%,'+y+'%) scale('+z+')'
  root.querySelectorAll('[data-xy]').forEach(el=>{
   const [a,b]=el.dataset.xy.split(',').map(Number)
   el.style.left=(x+a*z)+'%';el.style.top=(y+b*z)+'%'
  })
  find('#scale').textContent=Math.round(z*100)+'%'
  find('#minus').disabled=z<=1;find('#plus').disabled=z>=3
 }
 function center([a,b]){x=50-a*z;y=50-b*z;paint()}
 function zoom(d,a=50,b=50){const old=z;z=clamp(Math.round((z+d)*10)/10,1,3);x=a-(a-x)*z/old;y=b-(b-y)*z/old;paint()}
 function draw(){
  const end=places[target],m=mobs[target]
  const line=route?['#44301c','#ffdc66'].map((c,i)=>'<line x1="'+player[0]+'" y1="'+player[1]+'" x2="'+end[0]+'" y2="'+end[1]+'" stroke="'+c+'" stroke-width="'+(i?0.45:0.8)+'" stroke-linecap="round" stroke-dasharray=".1 1.4"/>').join(''):''
  find('.land').innerHTML='<svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">'+places.slice(0,5).map(([a,b],i)=>'<ellipse cx="'+a+'" cy="'+b+'" rx="8" ry="9" fill="'+(i===target?'#ffce4040':'#fff9ca12')+'" stroke="'+(i===target?'#ffdc4d':'#fff5d4')+'" stroke-width=".25" stroke-dasharray="1 .6"/>').join('')+line+'</svg>'
  find('#marks').innerHTML=places.map((pt,i)=>'<button data-xy="'+pt+'" data-mob="'+i+'" aria-label="'+names[i]+'" class="mark '+(i===target?'on':'')+'">'+(i<5?faces[i]:'')+'<span>'+(pin===i?'⚑ ':'')+(i===target||i>=5?names[i]+' ':'')+(i<5?'Lv. '+mobs[i][1]:'')+'</span></button>').join('')+
   '<span class="label" data-xy="40,62">ต้นไม้สองฤดู</span><span class="label" data-xy="10,22">ถ้ำผาหิน</span><div class="mark player" data-xy="'+player+'">➤<br><span>Aster</span></div>'
  find('#list').innerHTML=mobs.map(([n,l,d,t],i)=>'<button class="row '+(i===target?'active':'')+'" aria-pressed="'+(i===target)+'" data-mob="'+i+'">'+faces[i]+'<div class="grow"><b>'+n+'</b><br><small>Lv. '+l+'</small></div><div class="items">'+d.map((k,j)=>'<span title="'+t[j]+'">'+loot(k)+'</span>').join('')+'</div></button>').join('')
  const linked=q&&target===goal
  find('.detail').innerHTML='<h3>'+names[target]+'</h3>'+areas[target]+(linked?' · '+q.n+' / '+q.max:'')+
   (m?'<div class="items">'+m[2].map((k,j)=>'<div>'+loot(k)+m[3][j]+'</div>').join('')+'</div>':'<p>'+ (linked?q.name:'จุดสำคัญในพื้นที่')+'</p>')+
   '<div class="flex"><button id="flag">'+(pin===target?'ถอนหมุด':'ปักหมุด')+'</button><button id="line">'+(route?'ซ่อนแนว':'แสดงแนว')+'</button>'+(linked?'<button class="gold" data-guide="'+q.id+'">ชี้ในสนาม</button>':'')+'</div>'
  find('#note').textContent='วงประแสดงเขตโดยประมาณ · เส้นทองบอกทิศทางเท่านั้น'+(pin===null?'':' · ปักหมุด '+names[pin])
  paint()
 }
 function open(id){
  q=quests().find(v=>v.id===id)
  goal=id==='bridge'?5:id==='medicine'&&(q.ready||q.done||q.offer)?6:0
  target=q?goal:pin??0;route=true;z=q?1.6:1
  // The old field is a separate scene. Project its positions schematically.
  player=[clamp(55+(hero.x-666)*.035,40,78),clamp(52+(hero.y-478)*.025,40,65)]
  fit();modal.showModal();draw();center(places[target]);view.focus()
 }
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.dataset.mob!=null){target=+b.dataset.mob;route=true;draw();center(places[target]);return}
  if(b.dataset.guide){guide=q.id;modal.close();journal.close();syncJournal();say('มองหาป้ายสีทองในสนาม');return}
  switch(b.id){
   case 'close':modal.close();break
   case 'world':find('#note').textContent='แผนที่โลกยังอยู่ระหว่างออกแบบ · เดโมนี้มีเฉพาะทุ่งใบอ่อน';break
   case 'plus':zoom(.2);break
   case 'minus':zoom(-.2);break
   case 'home':center(player);break
   case 'flag':pin=pin===target?null:target;draw();break
   case 'line':route=!route;draw();break
  }
 })
 view.onwheel=e=>{e.preventDefault();const r=view.getBoundingClientRect();zoom(e.deltaY<0?.2:-.2,100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height)}
 view.onpointerdown=e=>{if(e.target.closest('button')||!e.isPrimary)return;view.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,x,y]}
 view.onpointermove=e=>{if(!drag||!view.hasPointerCapture(e.pointerId))return;const r=view.getBoundingClientRect();x=drag[2]+100*(e.clientX-drag[0])/r.width;y=drag[3]+100*(e.clientY-drag[1])/r.height;paint()}
 view.onlostpointercapture=()=>drag=null
 $('#tools').insertAdjacentHTML('afterbegin','<button id="area">แผนที่　M</button>')
 $('#area').onclick=()=>open()
 document.addEventListener('keydown',e=>{
  if(e.repeat||e.target.matches('input,select')||dialog.open)return
  if(e.key.toLowerCase()==='m'){modal.open?modal.close():open();return}
  if(!modal.open)return
  if(['+','='].includes(e.key))zoom(.2)
  if(e.key==='-')zoom(-.2)
  if(e.key.startsWith('Arrow')){e.preventDefault();x+=({ArrowLeft:5,ArrowRight:-5}[e.key]||0);y+=({ArrowUp:5,ArrowDown:-5}[e.key]||0);paint()}
 },true)
 return {open,get visible(){return modal.open},reset(){pin=null;modal.close()}}
})()

