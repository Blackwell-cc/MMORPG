import { paths, classTwo, support, skills, rankOf, canAdd, canRemove } from './plan.mjs';
import { state, cast, screen } from '../mage-folio/stage.mjs';
import { origin, destination, release, arrive, end } from '../mage-prism/motion.mjs';
import { spell } from './effects.mjs';

const root = document;
const ui = Object.fromEntries([...root.querySelectorAll('[id]')].map(el => [el.id,el]));
const ranks = new Map();
const atlas = ['spell-art.png','upgrade-icons.png','tier-3-icons.png'];
let page = 0;
let selected = paths[0][0];
let time = 0;
let playingSince = null;
let speed = 1;
let effects = true;
let animationFrame = 0;

function node(skill) {
  const button = root.createElement('button');
  button.type = 'button';
  button.className = 'node';
  button.classList.toggle('locked', Boolean(skill.prerequisite && rankOf(ranks,skill.prerequisite[0]) < skill.prerequisite[1]));
  button.setAttribute('aria-pressed',String(skill === selected));
  const icon = root.createElement('span');
  icon.className='icon';
  icon.setAttribute('aria-hidden','true');
  if(skill.icon){
    const [sheet,cell]=skill.icon;
    const rows=sheet===2 ? 2 : 3;
    icon.style.backgroundImage=`url(${globalThis.mageAssets[atlas[sheet]]})`;
    icon.style.backgroundSize=`300% ${rows*100}%`;
    icon.style.backgroundPosition=`${cell%3*50}% ${Math.floor(cell/3)*100/(rows-1)}%`;
  } else icon.textContent=skill.glyph;
  button.append(icon,skill.name,root.createElement('br'),`Lv. ${rankOf(ranks,skill.id)} / ${skill.max}`);
  button.onclick=()=>{
    selected=skill;
    render();
    play();
    ui.paths.querySelector('[aria-pressed="true"]')?.focus();
  };
  return button;
}
function link(label,color){
  const connector=root.createElement('span');
  connector.className='link';
  connector.textContent=label;
  connector.style.setProperty('--element',color);
  return connector;
}
function render(){
  ui.heading.textContent=page ? 'เวทขั้นสูง · คลาส 2' : 'เวทพื้นฐาน · คลาส 1';
  ui.one.setAttribute('aria-pressed',String(page===0));
  ui.two.setAttribute('aria-pressed',String(page===1));
  ui.paths.replaceChildren(...(page ? classTwo : paths).map((entry,index)=>{
    const row=root.createElement('div');
    row.className='row';
    const label=root.createElement('strong');
    const first=paths[index][0];
    label.textContent=first.label;
    label.style.color=first.color;
    row.append(label);
    if(page){
      const source=root.createElement('small');
      source.textContent=`${first.name} · คลาส 1`;
      row.append(source,link('Lv. 5 →',first.color),node(entry));
    }else{
      const [a,b,c]=entry;
      row.append(node(a),link('Lv. 5 →',a.color),node(b),link('Lv. 4 →',a.color),node(c));
    }
    return row;
  }));
  ui.support.replaceChildren(...support[page].map(node));
  ui.points.textContent=`ใช้ ${[...ranks.values()].reduce((sum,n)=>sum+n,0)} แต้ม`;
  ui.name.textContent=selected.name;
  ui.rank.textContent=`Lv. ${rankOf(ranks,selected.id)} / ${selected.max}`;
  ui.facts.textContent=selected.detail;
  const req=selected.prerequisite;
  ui.requirement.textContent=req ? `ต้องมี ${skills.get(req[0]).name} Lv. ${req[1]} · ตอนนี้ Lv. ${rankOf(ranks,req[0])}` : 'เรียนได้ทันที';
  ui.up.disabled=!canAdd(ranks,selected);
  ui.down.disabled=!canRemove(ranks,selected);
}
function setPage(next){
  page=next;
  selected=page ? classTwo[0] : paths[0][0];
  render();
  draw();
}
ui.one.onclick=()=>setPage(0);
ui.two.onclick=()=>setPage(1);
ui.reset.onclick=()=>{ranks.clear();render();draw();};
ui.up.onclick=()=>{if(canAdd(ranks,selected)) ranks.set(selected.id,rankOf(ranks,selected.id)+1);render();draw();};
ui.down.onclick=()=>{if(canRemove(ranks,selected)) ranks.set(selected.id,rankOf(ranks,selected.id)-1);render();draw();};

const canvas=ui.stage;
const c=canvas.getContext('2d');
const actorState=state();
const x=155,y=178,scale=screen;
const point=({x:dx,y:dy})=>[x+dx*scale,y+dy*scale];
let images;
const sources={
  field:'art/proposals/mage-prism/field.webp',
  leaf:'art/proposals/mage-prism/leaf.png',
  face:'art/final/warrior-v8/idle.png',
  parts:'art/raw/warrior-v2/rig.png',
  shield:'art/final/items-v93/png/azure-wolf-shield.png',
  shadow:'art/final/warrior-v8/shadow.png',
};
async function loadImages(){
  return Object.fromEntries(await Promise.all(Object.entries(sources).map(async ([key,path])=>{
    const img=new Image();
    img.src=globalThis.mageAssets[path];
    await img.decode();
    return [key,img];
  })));
}
function draw(){
  ui.phase.textContent=`${(time/1000).toFixed(2)} s · ${time===0?'เตรียมร่าย':time<release?'ร่ายเวท':time<arrive?'ปล่อยเวท':time<end?'กระทบเป้า':'จบการร่าย'}`;
  ui.time.value=String(time);
  if(!images) return;
  c.clearRect(0,0,canvas.width,canvas.height);
  c.drawImage(images.field,250,0,640,250,0,0,640,250);
  actorState.mode='cast';
  actorState.ms=time;
  actorState.fx=false;
  cast(c,images,actorState,x,y,scale);
  if(effects) spell(c,selected,time,rankOf(ranks,selected.id),point(origin),point(destination));
}
function tick(now){
  if(playingSince===null) return;
  time=Math.min(end,(now-playingSince)*speed);
  draw();
  if(time<end) animationFrame=requestAnimationFrame(tick);
  else playingSince=null;
}
function play(){
  cancelAnimationFrame(animationFrame);
  playingSince=performance.now();
  animationFrame=requestAnimationFrame(tick);
}
ui.play.onclick=play;
ui.slow.onclick=()=>{
  speed=speed===1 ? .25 : 1;
  if(playingSince!==null) playingSince=performance.now()-time/speed;
  ui.slow.setAttribute('aria-pressed',String(speed===.25));
};
ui.fx.onclick=()=>{effects=!effects;ui.fx.setAttribute('aria-pressed',String(effects));draw();};
ui.time.oninput=()=>{playingSince=null;cancelAnimationFrame(animationFrame);time=Number(ui.time.value);draw();};
render();
try{
  images=await loadImages();
  draw();
}catch(error){
  console.error(error);
  ui.phase.textContent='เปิดภาพตัวอย่างไม่ได้';
}
