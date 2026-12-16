const {names,matrix,links,tracks,example}=gatePlan;
const $=s=>document.querySelector(s);
const fmt=n=>String(n).padStart(2,'0');
const mark=(x,y,cls,label,tone,inside='',id=0)=>{
  const el=document.createElement(id?'button':'div');
  el.className='dot '+cls;
  el.style.cssText='left:'+x/19.2+'%;top:'+y/10.8+'%;--tone:'+tone;
  el.dataset.label=label;
  el.setAttribute('aria-label',label);
  el.innerHTML=inside;
  if(id){el.dataset.track=id;el.onclick=()=>highlight(id)}
  $('#points').append(el);
};
const lock='<img alt="ปิด" src="../../art/final/map-ui-v71/lock.png">';
mark(240,190.5,'','ถ้ำผาหมอก · ปิด','#fff2d3',lock);
mark(1655,140,'','ประตูเมืองเดิม','#fff2d3','01');
mark(960,540,'small','ลานเกิด','#fff2d3');
let focus=0;
function highlight(id){
  focus=focus===id?0:id;
  const trip=focus===-1;
  $('.map').classList.remove('old');
  $('.map').classList.toggle('example',trip);
  $('#example').setAttribute('aria-pressed',String(trip));
  $('#example').textContent=trip?'กลับไปดูลานเกิด':'ดูทาง 01 → 09';
  $('#routeTitle').textContent=trip?'ตัวอย่างจากเมืองไปถ้ำผลึก':'เส้นทางจากลานเกิด';
  $('#steps').hidden=!trip;$('#tracks').hidden=trip;
  $('#heading').textContent=trip?'เมือง → ทุ่งใบอ่อน → ถ้ำผลึก':'ทุ่งใบอ่อน · ทางออกสามด้าน';
  $('#toggle').textContent='ดูเฉพาะจุดเดิม';
  document.querySelectorAll('[data-track]').forEach(el=>{
    const selected=+el.dataset.track===focus;
    if(el.tagName==='BUTTON'){
      el.classList.toggle('selected',selected);
      el.classList.toggle('active',selected);
      el.setAttribute('aria-pressed',String(selected));
    }
    if(el.tagName==='g'){
      el.setAttribute('opacity',trip||+el.dataset.track===-1?(selected?'1':'0'):selected||!focus?'1':'.12');
      if(selected)$('#traces').append(el);
    }
  });
}
const hue=id=>tracks.find(t=>t.id===id)?.color??'#f3d599';
for(const {id,path,color,extendFrom,extendTo,title,caption} of [...tracks,{...example,id:-1}]){
  const ns='http://www.w3.org/2000/svg';
  const g=document.createElementNS(ns,'g');
  g.dataset.track=id;
  const draw=(points,stroke,width,dash='')=>{
    const line=document.createElementNS(ns,'polyline');
    line.setAttribute('points',points.join(' '));
    line.setAttribute('stroke',stroke);
    line.setAttribute('stroke-width',width);
    if(dash)line.setAttribute('stroke-dasharray',dash);
    g.append(line);
  };
  draw(path,'#061c24cc',13);
  if(id===-1){
    draw(path.slice(0,extendFrom+1),hue(1),7,'12 12');
    draw(path.slice(extendFrom,extendTo+1),'#69eed2',6.5);
    draw(path.slice(extendTo),hue(9),7,'12 12');
    $('#traces').append(g);
    continue;
  }
  draw(path.slice(0,extendFrom+1),color,6.5);
  draw(path.slice(extendFrom),color,7,'12 12');
  $('#traces').append(g);
  mark(...path.at(-1),'new '+({1:'before',9:'east',16:'west'})[id],id===1?'ย้ายประตูมาที่นี่':links.find(l=>l[0]===id)[3],color,fmt(id),id);
  const b=document.createElement('button');
  b.dataset.track=id;b.className='track';b.style.setProperty('--tone',color);
  b.innerHTML='<span class="token">'+fmt(id)+'</span><span><strong>'+title+'</strong><span class="desc">'+caption+'</span></span>';
  b.onclick=()=>highlight(id);
  $('#tracks').append(b);
}
$('#example').onclick=()=>highlight(-1);
$('#toggle').onclick=()=>{
  const prior=$('.map').classList.contains('old');
  highlight(0);
  $('.map').classList.toggle('old',!prior);
  $('#toggle').textContent=prior?'ดูเฉพาะจุดเดิม':'ดูทางที่เสนอ';
};

// Each thumbnail samples the existing world illustration. The grid represents local exit directions only.
const art={n:[868,300],ne:[1018,367],e:[1077,462],nw:[610,350],c:[831,458],se:[1006,553],w:[570,442],sw:[650,535],s:[774,575]};
const pos=id=>{const n=matrix.flat().indexOf(id);return [n%3*2+1,Math.floor(n/3)*2+1]};
const direction=(a,b)=>{
  const [x,y]=pos(a),[u,v]=pos(b);
  return u>x?'ขวา':u<x?'ซ้าย':v>y?'ล่าง':'บน';
};
const board=$('#board');
function slot(x,y,cls){
  const b=document.createElement('button');
  b.style.gridArea=y+' / '+x;
  b.className=cls;board.append(b);return b;
}
for(const id of matrix.flat()){
  const open=id==='c'||id==='ne';
  const b=slot(...pos(id),'place'+(open?' open':''));
  b.dataset.place=id;
  const [cx,cy]=art[id];
  const source=id==='n'?'../world-gates-patch1/forest.png':'../../art/final/world-atlas-v1/terrain.png';
  const w=(id==='c'||id==='n'?172:id==='sw'||id==='w'?113:139);
  b.innerHTML='<svg aria-hidden="true" viewBox="'+[cx-w/2,cy-w*.19,w,w*.53].join(' ')+'" preserveAspectRatio="xMidYMid slice"><image href="'+source+'" x="'+(id==='n'?cx-290:0)+'" y="'+(id==='n'?cy-180:0)+'" width="'+(id==='n'?960:1672)+'" height="'+(id==='n'?600:941)+'"/></svg><span>'+(open?'':lock)+names[id]+'</span>';
  b.onclick=()=>network(id);
}
for(const [id,a,b,type] of links){
  const [x,y]=pos(a),[u,v]=pos(b);
  const el=slot((x+u)/2,(y+v)/2,'link '+(u===x?'vertical':'horizontal'));
  el.dataset.pair=id;
  el.style.setProperty('--tone',hue(id));
  el.innerHTML='<span><b>'+fmt(id)+'</b>'+type+'</span>';
  el.setAttribute('aria-label',fmt(id)+' '+names[a]+' ↔ '+names[b]+' '+type);
  el.onclick=()=>network(id);
}
function network(key=null){
  const chosen=typeof key==='number';
  const list=links.filter(([id,a,b])=>!key||key===id||key===a||key===b);
  const relevant=new Set(list.flatMap(l=>l.slice(1,3)));
  for(const b of board.querySelectorAll('button')){
    const p=b.dataset.place;
    b.classList.toggle('faded',p?!relevant.has(p):!list.some(l=>l[0]===+b.dataset.pair));
    b.classList.toggle('selected',p?key===p||chosen&&relevant.has(p):key===+b.dataset.pair);
  }
  const info=$('#info');
  const back=info.contains(document.activeElement);
  const card=(id,top,desc,to)=>'<button class="card" data-next="'+to+'" style="--tone:'+hue(id)+'"><span class="token">'+fmt(id)+'</span><span><strong>'+top+'</strong><span class="detail">'+desc+'</span></span></button>';
  if(!key){
    info.innerHTML='<h2>เมืองกลาง · 4 ประตู</h2><p class="subtitle">หนึ่งด้านต่อหนึ่งปลายทาง</p>'+
    [1,3,5,7].map(id=>{
      const [,a,b,t]=links.find(l=>l[0]===id);
      const other=a==='c'?b:a;
      return card(id,direction('c',other)+' · '+names[other],t+' · ถึงด้าน'+direction(other,'c')+'ของปลายทาง',id);
    }).join('')+'<div class="fixed"><h3>ไปถ้ำผลึกผ่านทุ่งใบอ่อน</h3><p>ออกประตูบน 01 ของเมือง ถึงด้านล่างของทุ่ง แล้วเดินออกทางขวา 09 จึงถึงฝั่งซ้ายของถ้ำผลึก</p></div>';
  }else if(chosen){
    const [id,a,b,t,first,second]=list[0];
    info.innerHTML='<h2>'+fmt(id)+' · '+t+'</h2><p class="subtitle">'+(id===1?'คู่นี้เปิดแล้ว แต่เสนอให้ย้ายฝั่งทุ่ง':'เสนอใหม่ · ยังไม่เปิด')+'</p>'+
      card(id,names[a]+' · '+direction(a,b),first,a)+'<span class="single">'+(direction(a,b)==='ขวา'?'↔':'↕')+' &nbsp; เข้าและออกผ่านจุดคู่กัน</span>'+card(id,names[b]+' · '+direction(b,a),second,b)+
      '<p>ให้ตัวละครยืนพ้นจุดข้าม หลังจากนั้นเดินย้อนกลับผ่านจุดเดิมได้</p>';
  }else{
    info.innerHTML='<h2>'+names[key]+'</h2><p class="subtitle">'+list.length+' ด้านที่เชื่อมในผังนี้</p>'+list.map(([id,a,b,t])=>{
      const other=a===key?b:a;
      return card(id,direction(key,other)+' · '+t,'ถึงด้าน'+direction(other,key)+'ของ'+names[other],id);
    }).join('');
  }
  for(const b of info.querySelectorAll('button'))b.onclick=()=>network(Number(b.dataset.next)||b.dataset.next);
  if(back)info.querySelector('button')?.focus({preventScroll:true});
}
function show(){
  const net=location.hash==='#network';
  $('#field').hidden=net;$('#network').hidden=!net;
  $('#heading').textContent=net?'ประตูสี่ทิศ · 9 เขต 12 คู่':'ทุ่งใบอ่อน · ทางออกสามด้าน';
  $('#fieldTab').classList.toggle('active',!net);
  $('#networkTab').classList.toggle('active',net);
  if(net)network();else highlight(0);
}
$('#fieldTab').onclick=()=>location.hash==='#field'?show():location.hash='field';
$('#networkTab').onclick=()=>location.hash==='#network'?show():location.hash='network';
$('#reset').onclick=()=>network();
window.addEventListener('hashchange',show);
window.addEventListener('keydown',e=>{if(e.key==='Escape')show()});
show();
