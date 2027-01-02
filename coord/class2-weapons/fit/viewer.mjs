
import {createGale} from '../../../packages/client/src/art/world/codex/assassin-ii/gale.mjs';
import {createRig,scale} from 'mage-ii-rig';
import {makeLayers,iconImages} from './layers.mjs';
import plan from '../drops/plan.json';
import {RING_GEAR} from '../../../packages/shared/src/data/moon-storm-gear.ts';
import {ACCESSORIES} from '../../../packages/shared/src/data/accessories.ts';
import {noviceCombat,novicePlanCost,novicePointsEarned} from '../../../packages/shared/src/rules/novice.ts';
import {ASSASSIN_LINE} from '../../../packages/shared/src/data/assassin-line.ts';
const $=id=>document.getElementById(id);
const classes=['Berserker','Lion Knight','Frostfire Mage','Thunderstone Mage','Drake Ranger','Nightstalker','Gale Dancer','Shadow Fang','Dawn Bishop','Apostate'];
const slots=['head','body','legs','right-hand','left-hand','accessory-1','accessory-2'];
const slotKey={'head':'head','body':'body','legs':'legs','right-hand':'main','left-hand':'off','accessory-1':'ear1','accessory-2':'ear2'};
const roleDefs=[
 {id:'gale',role:'Gale Dancer',level:60,job:'assassin',profile:ASSASSIN_LINE['gale-dancer'],added:{agi:45,vit:22,dex:18,luk:15}},
 {id:'thunder',role:'Thunderstone Mage',level:60,job:'mage',added:{int:45,dex:30,vit:20,luk:5}}
];
const items=[...plan.gear,plan.earring],empty=()=>Object.fromEntries(slots.map(s=>[s,'starter']));
function compatible(item,role,level,tier,slot){
 const matchSlot=item===plan.earring?slot.startsWith('accessory-'):item.slot===slot;
 return matchSlot&&level>=item.level&&(!item.requiredClassTier||tier>=item.requiredClassTier)&&(!item.allowedClasses||item.allowedClasses.includes(role));
}
function equip(state,id,slot,role,level,tier=2){
 if(!slots.includes(slot))return false;
 if(id==='starter'||id==='none'){state[slot]=id;return true;}
 const item=items.find(v=>v.itemTypeId===id);
 if(!item||!compatible(item,role,level,tier,slot))return false;
 state[slot]=id;return true;
}
function full(def){
 const state=empty();
 for(const item of plan.gear.filter(g=>g.allowedClasses.includes(def.role)))equip(state,item.itemTypeId,item.slot,def.role,def.level);
 equip(state,plan.earring.itemTypeId,'accessory-1',def.role,def.level);
 return state;
}
function power(def,state){
 const gear={stats:{},bonus:{crit:0}};
 for(const id of Object.values(state)){
  const item=items.find(g=>g.itemTypeId===id);if(!item)continue;
  for(const [k,v] of Object.entries(item.stats))gear.stats[k]=(gear.stats[k]??0)+v;
  for(const [k,v] of Object.entries(item.bonus))gear[k]=(gear[k]??0)+v;
  // Base accessory, no orange option applies to this preview.
 }
 return noviceCombat(def.level,def.job,def.added,gear,def.profile);
}
function active(state){
 return Object.fromEntries(slots.map(s=>[slotKey[s],state[s]!=='starter'&&state[s]!=='none']));
}
async function init(){
 const images=Object.fromEntries(await Promise.all(Object.entries(window.ASSETS).map(async ([k,src])=>{
  const img=new Image();img.src=src;await img.decode();return [k,img];
 })));
 const fit=makeLayers(images),gale=createGale(images);
 const mage=createRig([images.fire,images.stone],{grip:images.mageGrip,face:images.mageFace,parts:images.mageParts});
 const worn=roleDefs.map(full);
 let mode='idle',side=1,paused=false,manualTime=0,last=0,clock=0;
 const iconFiles=iconImages(images.icons,images.fist);
 const thumbs=Object.fromEntries(items.map(item=>[item.itemTypeId,item===plan.earring?window.ASSETS.earring:iconFiles[item.art.label-1]]));
 const cards=roleDefs.map((def,i)=>{
  const card=document.createElement('section');card.className='card';
  card.innerHTML='<h2>'+def.role+' <span>Lv.'+def.level+'</span></h2><canvas class="portrait" width="500" height="510"></canvas><div class="stats"></div><div class="slots"></div><button class="all">สวมครบชุด</button> <button class="base">ชุดเดิม</button>';
  $('cards').append(card);
  const slotBox=card.querySelector('.slots');
  const selections={},icons={};
  for(const slot of slots){
   const l=document.createElement('label'),select=document.createElement('select'),icon=document.createElement('img');icon.alt='';icon.className='icon';icons[slot]=icon;
   l.textContent=({'head':'ศีรษะ','body':'ลำตัว','legs':'ขา','right-hand':'มือหลัก','left-hand':'มือรอง','accessory-1':'ประดับ 1','accessory-2':'ประดับ 2'})[slot];
   select.append(new Option(slot.startsWith('accessory-')?'ว่าง':'ชุดเดิม','starter'));
   if(slot.includes('hand'))select.append(new Option('ถอด','none'));
   for(const item of items.filter(g=>compatible(g,def.role,def.level,2,slot)))select.append(new Option(item.name,item.itemTypeId));
   select.value=worn[i][slot];
   select.onchange=()=>{equip(worn[i],select.value,slot,def.role,def.level);update(i);};
   l.append(icon,select);slotBox.append(l);selections[slot]=select;
  }
  card.querySelector('.all').onclick=()=>{worn[i]=full(def);update(i);};
  card.querySelector('.base').onclick=()=>{worn[i]=empty();update(i);};
  return {can:card.querySelector('canvas'),stats:card.querySelector('.stats'),selections,icons};
 });
 function update(i){
  const card=cards[i],state=worn[i],stats=power(roleDefs[i],state);
  Object.entries(card.selections).forEach(([slot,select])=>{select.value=state[slot];const img=card.icons[slot];const src=thumbs[state[slot]];if(src)img.src=src;else img.removeAttribute('src');});
  card.stats.textContent='HP '+stats.maxHp+'   MP '+stats.maxMp+'   ATK '+stats.atk+'   MATK '+stats.matk+'   DEF '+stats.def+'   CRIT '+stats.critPct+'%';
 }
 function actor(c,i,state,x,y,z,t,facing,action){
  const a=active(state);
  if(i===0){
   const dress=fit.gale(a);
   gale.draw(c,{...images,...dress},{right:state['right-hand']==='none'?'none':'starter',left:state['left-hand']==='none'?'none':'starter'},{
    x,y,size:z,side:facing,mode:action,cycles:t*.0019,ms:action==='attack'?t%1500:t,calm:true,swap:false
   });
  }else{
   globalThis.cwMageFit=fit.thunder(a);
   mage.hands.main=state['right-hand']!=='none';mage.hands.off=state['left-hand']!=='none';
   const r=mage.poseFor(2,action==='attack'?t%1150:null,false);
   c.save();c.translate(x,y);c.scale(z*facing,z);mage.paint(c,2,r);c.restore();
  }
 }
 function draw(t,step=0){
  mage.advance(step,mode==='walk'?side:0,mode==='walk'?step*220:0);
  cards.forEach(({can},i)=>{
   const c=can.getContext('2d');c.clearRect(0,0,can.width,can.height);
   const g=c.createRadialGradient(250,220,10,250,205,330);g.addColorStop(0,'#485b6c');g.addColorStop(1,'#152432');c.fillStyle=g;c.fillRect(0,0,500,510);
   c.fillStyle='#c8d6df25';c.beginPath();c.ellipse(250,464,100,15,0,0,2*Math.PI);c.fill();
   actor(c,i,worn[i],250-(i===1?15*side:0),464,.86,t,side,mode);
  });
  const map=$('field'),ctx=map.getContext('2d');
  ctx.clearRect(0,0,map.width,map.height);ctx.drawImage(images.field,0,0,map.width,map.height);
  actor(ctx,0,worn[0],237,259,.228*1.23,t,side,mode);
  actor(ctx,1,worn[1],365,259,scale,t,side,mode);
  ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillStyle='white';ctx.strokeStyle='#121822';ctx.lineWidth=3;
  for(const [i,x] of [237,365].entries()){ctx.strokeText(roleDefs[i].role,x,276);ctx.fillText(roleDefs[i].role,x,276);}
 }
 cards.forEach((_,i)=>update(i));
 $('mode').onchange=e=>{mode=e.target.value;clock=0;};
 $('side').onchange=e=>side=Number(e.target.value);
 $('pause').onclick=()=>{paused=!paused;$('pause').textContent=paused?'เล่น':'หยุด';};
 const frame=now=>{
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!paused){clock+=dt*1000;draw(clock,dt);}requestAnimationFrame(frame);
 };
 requestAnimationFrame(frame);
 window.review={
  exportIcons:()=>iconFiles,
  handAudit(){
   const oldState=full(roleDefs[1]),newState=full(roleDefs[1]);oldState['right-hand']='starter';
   const canvas=document.createElement('canvas');canvas.width=600;canvas.height=540;
   const ctx=canvas.getContext('2d');
   function sample(state,face,mode,ms){
    ctx.clearRect(0,0,600,540);
    actor(ctx,1,state,300,470,1,ms,face,mode);
    return ctx.getImageData(0,0,600,540).data;
   }
   const results=[];
   for(const face of [1,-1])for(const [mode,ms] of [['idle',0],['walk',300],['attack',350],['attack',470],['attack',838]]){
    mage.advance(.18,mode==='walk'?face:0,mode==='walk'?40:0);
    const before=sample(oldState,face,mode,ms),after=sample(newState,face,mode,ms);
    let x0=600,y0=540,x1=0,y1=0,pixels=0;
    for(let y=0;y<540;y++)for(let x=0;x<600;x++){
     const i=(y*600+x)*4;
     const difference=Math.max(Math.abs(before[i]-after[i]),Math.abs(before[i+1]-after[i+1]),Math.abs(before[i+2]-after[i+2]),Math.abs(before[i+3]-after[i+3]));
     if(difference<16)continue;
     x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);pixels++;
    }
    const width=x1-x0+1,height=y1-y0+1;
    if(!pixels||width>130||height>130)throw Error('Hand-only comparison changed outside the glove: '+mode+' '+face+' '+width+'x'+height);
    results.push({face,mode,ms,pixels,width,height,bounds:[x0,y0,x1,y1]});
   }
   return results;
  },
  // Compare the approved original posture with old and redesigned gloves on the new outfit.
  referencePose(action='idle',time=0){
   const canvas=document.createElement('canvas');canvas.width=1620;canvas.height=580;
   const c=canvas.getContext('2d');
   const original=empty(),oldGlove=full(roleDefs[1]),newGlove=full(roleDefs[1]);
   oldGlove['right-hand']='starter';
   const labels=['Thunderstone Mage ต้นแบบ','ชุด Lv.60 + หมัดต้นแบบ','ชุด Lv.60 + หมัดใหม่ V3'];
   for(const [i,state] of [original,oldGlove,newGlove].entries()){
    const x=i*540;
    c.fillStyle=i===1?'#293c4b':'#192a36';c.fillRect(x,0,540,580);
    c.save();c.beginPath();c.rect(x,0,540,580);c.clip();
    actor(c,1,state,x+270,495,.86,time,1,action);
    c.restore();
    c.fillStyle='#eef2f5';c.font='bold 19px Tahoma';c.textAlign='center';c.fillText(labels[i],x+270,45);
   }
   return canvas.toDataURL('image/png');
  },
  // Fixed-camera views for inspecting edges over dark and light backgrounds.
  proof(){
   const canvas=document.createElement('canvas');canvas.width=1680;canvas.height=570;
   const c=canvas.getContext('2d');
   for(let i=0;i<4;i++){
    const x=420*i;
    c.fillStyle=i%2?'#edf0ee':'#172833';c.fillRect(x,0,420,570);
    c.save();c.beginPath();c.rect(x,0,420,570);c.clip();
    actor(c,i<2?0:1,full(roleDefs[i<2?0:1]),x+210,500,.78,0,i%2?-1:1,'idle');
    c.restore();
    c.fillStyle=i%2?'#21313e':'#ecf4f8';c.font='bold 16px Tahoma';c.textAlign='center';
    c.fillText(i<2?'Gale Dancer':'Thunderstone Mage',x+210,42);
    c.font='13px Tahoma';c.fillText(i%2?'หันซ้าย · พื้นสว่าง':'หันขวา · พื้นเข้ม',x+210,65);
   }
   return canvas.toDataURL('image/png');
  },
  set(i,slot,id){const ok=equip(worn[i],id,slot,roleDefs[i].role,roleDefs[i].level);update(i);return ok;},
  frame(action,dir,time){paused=true;mode=action;side=dir;draw(time,action==='walk'?.08:0);},
  reset(i){worn[i]=full(roleDefs[i]);update(i);},
  state:()=>structuredClone(worn),
  audit(){
   let checks=0;
   for(const item of items)for(const role of classes)for(const slot of slots){
    const expected=item===plan.earring?slot.startsWith('accessory-'):item.allowedClasses.includes(role)&&slot===item.slot;
    if(compatible(item,role,75,2,slot)!==expected)throw Error('class/slot mismatch '+item.itemTypeId);
    if(compatible(item,role,item.level-1,2,slot))throw Error('underlevel allowed');
    checks+=2;
    if(item!==plan.earring){if(compatible(item,role,75,1,slot))throw Error('tier allowed');checks++;}
   }
   const balance=roleDefs.map(def=>{
    const base=full(def);base['accessory-1']='starter';const one=full(def),two=full(def);equip(two,plan.earring.itemTypeId,'accessory-2',def.role,def.level);
    return {role:def.role,level:def.level,allocated:novicePlanCost(def.added),available:novicePointsEarned(def.level),base:power(def,base),one:power(def,one),two:power(def,two)};
   });
   const total=(stats)=>Object.values(stats).reduce((a,b)=>a+b,0);
   const comparisons=plan.gear.map(item=>{
    const old=RING_GEAR.find(g=>g.id===item.reference);
    if(!old)throw Error('Missing reference '+item.reference);
    return {item:item.itemTypeId,level:item.level,ref:old.id,refLevel:old.level,statPoints:total(item.stats),refStatPoints:total(old.stats),bonus:item.bonus,refBonus:old.bonus};
   });
   const accessories=ACCESSORIES.filter(a=>['acc-ember-core','acc-shadow-veil','acc-winter-vortex','acc-whitecrown','acc-cloudwing'].includes(a.id)).map(a=>({id:a.id,level:a.level,statPoints:total(a.stats),bonus:a.bonus}));
   accessories.push({id:plan.earring.itemTypeId+' proposed',level:plan.earring.level,statPoints:total(plan.earring.stats),bonus:plan.earring.bonus});
   return {checks,balance,comparisons,accessories,scale};
  }
 };
 document.body.dataset.ready='true';
}
init().catch(e=>{document.body.dataset.error=e.stack;console.error(e);});
