async function start(){
  const find=id=>document.getElementById(id);
  const canvas=document.querySelector('canvas');
  const c=canvas.getContext('2d',{alpha:false});
  const img={};
  await Promise.all(Object.entries(urls).map(async ([k,path])=>{
    const item=new Image();item.src=path;await item.decode();img[k]=item;
  }));
  await Promise.all([document.fonts.load('600 30px Prompt'),document.fonts.load('500 20px Prompt')]);
  const state={action:'walk',ms:0,playing:true,bits:15,dir:1,view:'field',overlay:false,detail:false,lift:55,squat:28,turn:0};
  const modes=[...document.querySelectorAll('[data-mode]')],gear=[...document.querySelectorAll('[data-bit]')];
  const controls=['lift','squat','turn'],seek=find('seek'),rate=find('rate');
  const auto=()=>state.action!=='custom';
  const duration=()=>actions[state.action]?.duration??0;
  let previous=performance.now();
  let lastText='';
  function draw(){
    const rig=drawScene(c,img,state);
    if(auto()){
      seek.value=Math.floor(state.ms);
      const ms=state.ms;
      const p=ms/duration()*(state.action==='walk'?5:3)%1;
      const phase=state.action==='walk'?(p<.09?'ลงส้น':p<.24?'รับน้ำหนัก':p<.385?'ผ่านลำตัว':p<.565?'ถีบส่ง':p<.75?'ยกเท้า':'ก้าวหน้า'):
        state.action==='rise'?(ms<645?'ตั้งท่า':ms<935?'เหวี่ยง':ms<980?'สัมผัส':ms<1260?'ตวัดขึ้น':'คืนท่า'):actions[state.action].label;
      const stamp=phase+'  '+(ms/1000).toFixed(2)+' วิ';
      if(stamp!==lastText)find('pose').textContent=lastText=stamp;
    }
    return rig;
  }
  function update(){
    previous=performance.now();
    for(const btn of modes)btn.setAttribute('aria-pressed',btn.dataset.mode===state.action);
    for(const btn of gear){
      const on=!!(state.bits&Number(btn.dataset.bit));
      btn.setAttribute('aria-pressed',on);
      btn.querySelector('b').textContent=on?'✓':'+';
    }
    find('total').textContent=gear.filter(b=>state.bits&Number(b.dataset.bit)).length+' / 4';
    find('timeline').hidden=!auto();find('sliders').hidden=auto();
    for(const k of controls)find(k).value=state[k];
    find('play').textContent=state.playing?'หยุด':'เล่น';
    find('mirror').setAttribute('aria-pressed',state.dir<0);
    find('overlay').setAttribute('aria-pressed',state.overlay);
    find('compare').value=state.view;
    find('note').textContent=state.view==='before'?'เทียบที่จังหวะก้าวเดียวกัน ดูความเร็วจริงที่ “เดินในฉาก”':state.action==='jog'?'วิ่งเบาที่ความเร็วในเกม 220 พิกเซล/วิ':
      state.action==='walk'?'ทดลองเดิน 83 พิกเซล/วิ เลือกวิ่งเบาเพื่อดูความเร็วในเกม':'เปลี่ยนชุดทีละชิ้นได้ทุกจังหวะ';
    find('detail').textContent=state.detail?'เต็มตัว':'ขยายเท้า';
    find('detail').setAttribute('aria-pressed',state.detail);
    seek.max=Math.max(0,Math.floor(duration()));
    return draw();
  }
  function step(sign){
    if(!auto())return;
    const d=duration(),gap=1000/60;
    state.playing=false;state.ms=(state.ms+d+gap*sign)%d;update();
  }
  for(const btn of modes)btn.onclick=()=>{
    state.action=btn.dataset.mode;if(state.view==='field'&&!['walk','jog'].includes(state.action))state.view='solo';state.ms=0;state.playing=auto();update();
  };
  for(const k of controls)find(k).oninput=()=>{state[k]=Number(find(k).value);draw()};
  find('neutral').onclick=()=>{for(const k of controls)state[k]=0;update()};
  for(const btn of gear)btn.onclick=()=>{state.bits^=Number(btn.dataset.bit);update()};
  find('full').onclick=()=>{state.bits=15;update()};
  find('reset').onclick=()=>{state.bits=0;update()};
  find('play').onclick=()=>{if(auto()){state.playing=!state.playing;update()}};
  find('back').onclick=()=>step(-1);
  find('next').onclick=()=>step(1);
  find('compare').onchange=()=>{
    state.view=find('compare').value;
    if(state.view==='field'){
      if(!['walk','jog'].includes(state.action)){state.action='walk';state.ms=0;state.playing=true}
      state.detail=false;
    }
    update();
  };
  find('detail').onclick=()=>{state.detail=!state.detail;update()};
  find('overlay').onclick=()=>{state.overlay=!state.overlay;update()};
  find('mirror').onclick=()=>{state.dir*=-1;update()};
  seek.oninput=()=>{state.ms=Number(seek.value);state.playing=false;update()};
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='SELECT')return;
    if(e.code==='Space'&&auto()){if(!e.repeat)find('play').click()}
    else if(auto()&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))step(e.key==='ArrowLeft'?-1:1);
    else if(/^[1-4]$/.test(e.key)){if(!e.repeat)gear[Number(e.key)-1].click()}
    else return;
    e.preventDefault();
  });
  function tick(t){
    if(auto()&&state.playing&&!document.hidden){
      state.ms=(state.ms+Math.max(0,t-previous)*Number(rate.value))%duration();draw();
    }
    previous=t;requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange',()=>{previous=performance.now()});
  // Match the backing resolution to the actual display when the viewport is small.
  const fit=()=>{
    const width=16*Math.round(Math.min(1600,Math.max(640,canvas.getBoundingClientRect().width*devicePixelRatio))/16);
    if(width!==canvas.width){canvas.width=width;canvas.height=width*9/16;draw()}
  };
  new ResizeObserver(fit).observe(canvas);fit();
  find('load').hidden=true;update();requestAnimationFrame(tick);
  window.review={state,update};
}
start().catch(err=>{document.getElementById('load').textContent='เปิดภาพไม่สำเร็จ  '+err.message;console.error(err)});
