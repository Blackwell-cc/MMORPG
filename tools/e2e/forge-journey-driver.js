// Real-clock browser driver. Uses existing navigation/AUTO/UI; no kills, drops, materials or forge credits injected.
(() => {
 const u=globalThis.__upclass, previous=globalThis.__forgeQA, q=globalThis.__forgeQA=previous??{startedAt:Date.now(),phase:'accept',trace:[],samples:[],results:[],lastKey:'',lastNav:0};
 const note=(type,data={})=>q.trace.push({t:Date.now()-q.startedAt,type,...data});
 if(previous)clearInterval(q.timer);
 if(!previous)q.start={growth:u.scene.lastGrowth,bag:u.town.bagStacks(),equipped:u.equipped()};
 if(!previous)u.link.on('mainQuestResult',r=>q.results.push({t:Date.now()-q.startedAt,...r}));
 const c=u.scene.auto.config;
 localStorage.setItem('upclass.auto.v2.',JSON.stringify({...c,basic:true,skills:['warrior.thrust','warrior.skill1','warrior.bash'],radius:5,roam:false,back:false,loot:true,gear:true,hp:55,mp:30,targets:{'crystal-cavern-01':['hollow.cave-moss-scarab.10'],'hollowwood-01':['hollow.thorn-chestnut.10']}}));
 if(!previous){const accept=document.querySelector('.qo-accept');if(!accept)throw Error('Open the real quest offer first');accept.click();note('accept-click');}else note('driver-resumed-clock-preserved');
 q.timer=setInterval(()=>{try{
  const s=u.scene,m=u.mainQuest(),v=m.view,p=m.point,me=u.predicted(),hero=u.view().players.find(x=>x.self);if(!v||!me)return;if(v.status==='complete'||v.completedQuestIds?.includes('smith-first-forge')){q.finishedAt=q.startedAt+(q.results.find(r=>r.ok&&!r.repeated&&r.completedDialogue)?.t??Date.now()-q.startedAt);q.phase='complete';q.finalBag=u.town.bagStacks();q.finalGrowth=s.lastGrowth;note('complete');clearInterval(q.timer);return;}if(!p)return;
  const map=s.mapId,prep=v.forgePreparation,key=[v.status,p.mapId,prep?.ore,prep?.common].join(':');
  if(key!==q.lastKey){note('state',{status:v.status,map,target:p,prep});q.lastKey=key;}
  if(Date.now()-(q.lastSample??0)>5000){q.lastSample=Date.now();q.samples.push({t:Date.now()-q.startedAt,map,x:me.x,y:me.y,hp:hero?.hp,auto:s.auto.active,prep,picked:s.pickupLog.filter(x=>x.ok).length});}
  if(Date.now()-q.startedAt>900000||hero?.hp===0){q.phase=hero?.hp===0?'failed-death':'failed-timeout';q.finishedAt=Date.now();note(q.phase);s.auto.stop('จบรอบทดสอบ');clearInterval(q.timer);return;}
  if(v.status==='complete'){
   q.finishedAt=q.startedAt+(q.results.find(r=>r.ok&&!r.repeated&&r.completedDialogue)?.t??Date.now()-q.startedAt);q.phase='complete';q.finalBag=u.town.bagStacks();q.finalGrowth=s.lastGrowth;note('complete');clearInterval(q.timer);return;
  }
  if(v.status==='available')return;
  if(v.status==='ready'){
   if(q.phase!=='submit'){q.phase='submit';note('ready');q.beforeReward=u.town.bagStacks();q.beforeRewardGrowth=s.lastGrowth;q.beforeRewardHero=hero;s.closeShop();s.talk?.close();m.press();}
   else {const b=document.querySelector('.tdlg-act');if(b&&b.offsetWidth){b.click();note('submit-click');}else document.querySelector('.tdlg-next')?.click();}return;
  }
  if(p.mapId==='town-01'){
   if(q.phase!=='return'){q.phase='return';note('return');s.auto.stop('กลับไปตีบวก');s.talk?.close();m.press();q.lastNav=Date.now();}
   if(m.near){if(s.shop?.npcId!=='smith')m.press();const tab=document.querySelector('[data-tab="upgrade"]');if(tab?.getAttribute('aria-pressed')!=='true')tab?.click();const go=document.querySelector('.bf-go');if(go&&!go.disabled&&go.offsetWidth&&!q.forgeSent){q.beforeForge=u.town.bagStacks();q.forgeSent=true;note('forge-click');go.click();}}return;
  }
  if(q.target!==p.mapId){q.target=p.mapId;q.phase='navigate';note('navigate',{target:p.mapId});s.auto.stop('ไปหาวัตถุดิบ');s.talk?.close();m.press();q.lastNav=Date.now();}
  if(map===p.mapId&&Math.hypot(me.x-p.x,me.y-p.y)<140){if(!s.auto.active&&q.phase!=='hunt'){s.talk?.close();s.auto.press();q.phase='hunt';note('auto-start',{map});}}
  else if(!u.autoWalk.autoWalking&&!s.mainWalkActive&&!s.auto.active&&Date.now()-q.lastNav>8000){s.talk?.close();m.press();q.lastNav=Date.now();note('navigation-retry',{map});}
 }catch(e){note('error',{message:String(e)});clearInterval(q.timer);q.phase='error';}},500);
})();
