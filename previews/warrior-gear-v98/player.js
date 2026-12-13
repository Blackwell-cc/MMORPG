async function start(){
  const find=id=>document.getElementById(id);
  const make=(width,height)=>Object.assign(document.createElement('canvas'),{width,height});
  const c=document.querySelector('canvas').getContext('2d',{alpha:false});
  const images={};
  await Promise.all(Object.entries(urls).map(async ([key,path])=>{
    const img=new Image();img.src=path;await img.decode();images[key]=img;
  }));
  await Promise.all([document.fonts.load('600 27px Prompt'),document.fonts.load('500 19px Prompt')]);
  const look=createLook(make,images,data),stage=createStage(data,images,look);
  const state={mode:'all',ms:0,bits:15,dir:1,compare:true,playing:true};
  const modes=[...document.querySelectorAll('[data-mode]')],gear=[...document.querySelectorAll('[data-bit]')];
  const seek=find('seek'),rate=find('rate');
  const duration=()=>stage.durations[state.mode];
  for(let i=0;i<24;i++){
    for(const bits of [0,15])look.drawFrame(i,bits);
    if(i%6===5){
      find('load').textContent='กำลังเตรียมท่า　'+(i+1)+' / 24';
      await new Promise(resolve=>requestAnimationFrame(resolve));
    }
  }
  function draw(){
    const p=stage.draw(c,state);
    const label=p.move>=0?data.actions[p.move].name:stage.labels[p.mode];
    const suffix=p.mode==='walk'?'  '+p.i+' / 8':p.hit>=0&&p.hit<95?'  ·  โดน':'';
    if(find('pose').textContent!==label+suffix)find('pose').textContent=label+suffix;
    seek.value=Math.floor(state.ms);
    return p;
  }
  let previous=performance.now();
  function update(){
    previous=performance.now();
    for(const button of modes)button.setAttribute('aria-pressed',button.dataset.mode===state.mode);
    for(const button of gear){
      const on=!!(state.bits&Number(button.dataset.bit));
      button.setAttribute('aria-pressed',on);
      button.querySelector('b').textContent=on?'✓':'+';
    }
    find('total').textContent=gear.slice(0,4).filter(b=>state.bits&Number(b.dataset.bit)).length+' / 4';
    find('play').textContent=state.playing?'หยุด':'เล่น';
    find('mirror').setAttribute('aria-pressed',state.dir<0);
    find('compare').textContent=state.compare?'ดูตัวเดียว':'เทียบชุดเดิม';
    seek.max=Math.ceil(duration())-1;
    return draw();
  }
  function step(sign){
    state.playing=false;
    const p=stage.sample(state.mode,state.ms);
    if(state.mode==='idle')state.ms=(state.ms+duration()+sign*100)%duration();
    else {
      const end=Math.ceil(duration()),from=Math.floor(state.ms);
      for(let n=1;n<=end;n++){
        const t=(from+sign*n+end)%end,q=stage.sample(state.mode,t);
        if(p.i!==q.i||p.mode!==q.mode){state.ms=t;break}
      }
    }
    update();
  }
  for(const btn of modes)btn.onclick=()=>{
    state.mode=btn.dataset.mode;state.ms=0;state.playing=true;update();
  };
  for(const btn of gear)btn.onclick=()=>{state.bits^=Number(btn.dataset.bit);update()};
  find('full').onclick=()=>{state.bits|=15;update()};
  find('reset').onclick=()=>{state.bits=0;update()};
  find('play').onclick=()=>{state.playing=!state.playing;update()};
  find('back').onclick=()=>step(-1);
  find('next').onclick=()=>step(1);
  find('compare').onclick=()=>{state.compare=!state.compare;update()};
  find('mirror').onclick=()=>{state.dir*=-1;update()};
  seek.oninput=()=>{state.ms=Number(seek.value);state.playing=false;update()};
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='SELECT')return;
    if(e.code==='Space'){if(!e.repeat)find('play').click()}
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')step(e.key==='ArrowLeft'?-1:1);
    else if(/^[1-5]$/.test(e.key)){if(!e.repeat)gear[Number(e.key)-1].click()}
    else return;
    e.preventDefault();
  });
  function tick(t){
    if(state.playing&&!document.hidden){
      state.ms=(state.ms+Math.max(0,t-previous)*Number(rate.value))%duration();draw();
    }
    previous=t;
    requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',()=>{previous=performance.now()});
  find('load').hidden=true;
  update();requestAnimationFrame(tick);
  // For reproducible comparison stills in the offline review only.
  window.review={state,stage,update};
}
start().catch(err=>{document.getElementById('load').textContent='เปิดภาพไม่สำเร็จ  '+err.message;console.error(err)});
