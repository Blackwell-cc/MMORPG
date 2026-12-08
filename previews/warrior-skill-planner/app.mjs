import {classes,baseClass,skillById,kindNames,phaseNames,areaNames,jobTree} from './catalog.mjs';
import {paintRange,loadRangeArt} from './range.mjs';

const byId=id=>document.getElementById(id);
const counts=job=>job.skills.filter(skill=>skill.kind!=='passive').length;
const text=(id,value)=>{byId(id).textContent=value;};
const glyph={fan:'〰',splash:'✦',close:'◆',line:'➝',ring:'◎',guard:'⬡',ward:'◇',self:'✧'};
const showBase=byId('scopes');
const rangeCanvas=byId('range');
const status=byId('loadout-status');
const pin=byId('pin-skill');
const sets=new Map(classes.map(job=>[job.id,job.loadout.slice(0,2)]));
let current=baseClass;
let scope='own';
let filter='all';
let selected=skillById[current.farm];
let visibleButtons=[];

function node(tag,value,cssClass){
  const result=document.createElement(tag);
  if(value)result.textContent=value;
  if(cssClass)result.className=cssClass;
  return result;
}

function pushButton(label,cssClass,action){
  const button=node('button',label,cssClass);
  button.type='button';
  button.addEventListener('click',action);
  return button;
}

function allSkills(){
  return jobTree(current).flatMap(job=>job.skills);
}

const ownSkills=()=>scope==='own'?current.skills:allSkills();
const available=()=>ownSkills().filter(skill=>filter==='all'||skill.kind===filter);
const set=()=>sets.get(current.id);

const classButtons=new Map();
for(const tier of [1,2,3]){
  const column=node('div',null,'class-stage');
  const stageJobs=classes.filter(job=>job.tier===tier);
  column.append(node('p',tier===3?'ไฮคลาส · Lv. '+stageJobs[0].level:'คลาส '+tier+' · Lv. '+stageJobs[0].level));
  for(const job of stageJobs){
    const button=pushButton(null,'job-button',()=>chooseJob(job));
    const label=node('span');
    label.append(node('b',job.name),node('small',job.english));
    const marker=node('span',job.mark,'job-mark');
    marker.setAttribute('aria-hidden','true');
    const total=node('span',(job.parent?'+':'')+job.skills.length,'job-num');
    total.setAttribute('aria-hidden','true');
    button.style.setProperty('--job-tone',job.color);
    button.setAttribute('aria-label',job.name+' '+job.english+' '+job.skills.length+' สกิลขั้นนี้');
    button.append(marker,label,total);
    column.append(button);
    classButtons.set(job.id,button);
  }
  byId('class-map').append(column);
}

function chooseJob(job){
  current=job;
  selected=skillById[job.farm];
  scope='own';
  filter='all';
  const root=document.documentElement.style;
  root.setProperty('--accent',job.color);
  root.setProperty('--ink',job.ink);
  for(const [id,button] of classButtons)button.setAttribute('aria-pressed',String(id===job.id));
  text('job-stage',(job.tier===3?'ไฮคลาส':'คลาส '+job.tier)+' · เลเวล '+job.level);
  text('job-name',job.name+' · '+job.english);
  text('job-line',job.line);
  text('job-role',job.role+'  /  '+counts(job)+' สกิลกด · '+(job.skills.length-counts(job))+' พาสซีฟ');
  byId('job-count').replaceChildren();
  for(const [count,caption] of [[job.skills.length,job.parent?'สกิลใหม่':'สกิลขั้นนี้'],[allSkills().length,'รวมที่เรียนได้']]){
    const tile=node('div');
    tile.append(node('strong',String(count)),node('span',caption));
    byId('job-count').append(tile);
  }
  showBase.hidden=!job.parent;
  byId('combo-skills').replaceChildren();
  for(const [index,id] of job.combo.entries()){
    if(index>0)byId('combo-skills').append(node('span','›','chain-arrow'));
    const ability=skillById[id];
    byId('combo-skills').append(pushButton(ability.name,'chain-step',()=>showSkill(ability)));
  }
  renderList();
  renderSet();
}

for(const btn of document.querySelectorAll('[data-scope]'))btn.onclick=()=>{scope=btn.dataset.scope;renderList();};
for(const btn of document.querySelectorAll('[data-filter]'))btn.onclick=()=>{filter=btn.dataset.filter;renderList();};

function renderList(){
  const items=available();
  if(!items.includes(selected))selected=items[0];
  for(const button of document.querySelectorAll('[data-filter]'))button.setAttribute('aria-pressed',String(button.dataset.filter===filter));
  for(const button of document.querySelectorAll('[data-scope]'))button.setAttribute('aria-pressed',String(button.dataset.scope===scope));
  text('skill-count',items.length+' สกิล');
  const list=byId('skill-list');
  list.replaceChildren();
  visibleButtons=items.map((skill,index)=>{
    const button=pushButton(null,'skill-row',()=>selectSkill(skill));
    const symbol=node('span',glyph[skill.area],'glyph');
    symbol.setAttribute('aria-hidden','true');
    const label=node('span');
    label.append(node('strong',skill.name),node('small',skill.role));
    button.append(symbol,label,node('span',skill.kind==='active'?'สกิลกด':kindNames[skill.kind],'tag'));
    button.dataset.skill=skill.id;
    button.addEventListener('keydown',event=>{
      const step=event.key==='ArrowDown'?1:event.key==='ArrowUp'?-1:0;
      if(step){
        event.preventDefault();
        visibleButtons[(index+step+items.length)%items.length].focus();
      }
    });
    list.append(button);
    return button;
  });
  selectSkill(selected);
}

function showSkill(skill){
  if(!current.skills.includes(skill))scope='all';
  filter='all';
  selected=skill;
  renderList();
  visibleButtons.find(button=>button.dataset.skill===skill.id)?.scrollIntoView({block:'nearest'});
}

function selectSkill(skill){
  selected=skill;
  for(const button of visibleButtons)button.setAttribute('aria-current',String(button.dataset.skill===skill.id));
  if(!skill){
    text('detail-type','');text('detail-name','ไม่มีสกิลในหมวดนี้');text('detail-stage','');
    text('detail-effect','');text('detail-visual','');text('detail-area','');text('range-kind','');
    rangeCanvas.getContext('2d').clearRect(0,0,rangeCanvas.width,rangeCanvas.height);
    refreshPin();return;
  }
  text('detail-type',kindNames[skill.kind]+' · '+skill.role);
  text('detail-name',skill.name);
  const learnedAt=jobTree(current).find(job=>job.skills.includes(skill));
  text('detail-stage',(learnedAt===current?'':learnedAt.name+' · ')+phaseNames[skill.phase]);
  text('detail-effect',skill.effect);
  text('detail-visual',skill.visual);
  text('detail-area',areaNames[skill.area]);
  text('range-kind',skill.area==='splash'?'วงทึบเป้าหลัก · วงประเฉือนเบา':'ภาพสาธิตพื้นที่');
  rangeCanvas.setAttribute('aria-label',skill.name+' · '+areaNames[skill.area]);
  paintRange(rangeCanvas,skill,current.color);
  refreshPin();
}

function refreshPin(){
  const passive=selected?.kind==='passive';
  pin.disabled=!selected||passive;
  pin.textContent=passive?'พาสซีฟติดตัว':set().includes(selected?.id)?'เอาออกจากชุด':'เลือกลงชุดกด';
}

function renderSet(message=''){
  const slots=byId('loadout-slots');
  slots.replaceChildren();
  set().forEach((id,index)=>{
    const name=skillById[id].name;
    const slot=pushButton(null,'slot',()=>{
      set().splice(index,1);
      renderSet('ถอด '+name+' ออกจากชุดแล้ว');
      pin.focus();
    });
    slot.setAttribute('aria-label','ถอด '+name+' จากชุดปุ่มกด');
    slot.append(node('span',String(index+1)),node('span',name),node('span','×'));
    slots.append(slot);
  });
  for(let i=set().length;i<4;i++){
    const slot=node('div',null,'slot empty');
    slot.append(node('span',String(i+1)),node('span','ว่าง'));
    slots.append(slot);
  }
  text('loadout-count',set().length+' / 4 ช่อง');
  status.textContent=message||'เลือกสกิลกดหรือบัฟเพื่อใส่ชุด · คลิกชื่อในช่องเพื่อถอด';
  refreshPin();
}

pin.onclick=()=>{
  if(!selected||selected.kind==='passive')return;
  const index=set().indexOf(selected.id);
  if(index>=0){set().splice(index,1);renderSet('ถอด '+selected.name+' แล้ว');}
  else if(set().length>=4)status.textContent='ครบ 4 ช่องแล้ว คลิกถอดหนึ่งท่าก่อนเลือกท่าใหม่';
  else {set().push(selected.id);renderSet('เพิ่ม '+selected.name+' แล้ว');}
};

document.documentElement.style.setProperty('--scene','url('+embedded.field+')');
chooseJob(baseClass);
loadRangeArt(embedded,()=>{if(selected)paintRange(rangeCanvas,selected,current.color);});
