// G7.92 · Local only. See coord/hollowwood-class-kit/README.md for the fixture and Vite ports.
const { chromium } = require(process.env.UPCLASS_PLAYWRIGHT||"playwright"),
  fs = require("node:fs");
const dir = process.argv[2];
if (!dir) throw Error("Supply a report directory outside the repository");
fs.mkdirSync(dir, { recursive: true });
async function start(b, job) {
  const p = await b.newPage({ viewport: { width: 1440, height: 840 } });
  await p.addInitScript((job) => {
    if (location.hostname === "127.0.0.1")
      localStorage.setItem(
        "upclass.playerKey" + (job === "warrior" ? "" : "." + job + ".main.default"),
        "fixture-g792-" + job,
      );
  }, job);
  await p.goto("http://127.0.0.1:5199/?port=2792&" + (job === "warrior" ? "play=warrior" : job + "=1"));
  await p.waitForFunction(() => window.__upclass?.view().players.some((a) => a.self && a.appearance), null, {
    timeout: 20000,
  });
  await p.waitForTimeout(750);
  return p;
}
async function equip(p, id) {
  await p.evaluate((id) => {
    const a = __upclass;
    if (!id) a.equip().requestUnequip("head");
    else a.equip().requestEquip(a.view().bag.find((r) => r.itemTypeId === id).stackId);
  }, id);
  await p.waitForFunction(
    (id) => (__upclass.equipped().find((e) => e.slot === "head")?.itemTypeId ?? null) === id,
    id,
    { timeout: 4000 },
  );
  await p.waitForTimeout(450);
}
async function inspect(b){
 const jobs=['warrior','mage','archer'];
 const pages=[];
 for(const job of jobs){
  const p=await start(b,job);
  p.on('pageerror',e=>console.error(e.message));
  pages.push(p);
 }
 const run=fn=>Promise.all(pages.map(fn));
 async function wear(p,k){
  const id=k;
  if(await p.evaluate(id=>__upclass.equipped().some(e=>e.itemTypeId===id),id))return;
  await p.evaluate(id=>{const a=__upclass;const m=a.view().bag.find(x=>x.itemTypeId===id);if(!m)throw Error('missing '+id);a.equip().requestEquip(m.stackId)},id);
  await p.waitForFunction(id=>__upclass.equipped().some(x=>x.itemTypeId===id),id,{timeout:5000});
 }
 async function capture(name){
  await pages[0].waitForTimeout(950);
  const data=await run(p=>p.evaluate(async()=>{
   const w=__upclassGame.scene.scenes.find(x=>x.world?.selfView).world;
   const {lookBits}=await import('/src/logic/warrior-look.ts');
   const gear=Object.fromEntries(__upclass.equipped().map(e=>[e.slot,e.itemTypeId]));
   const actor=w.selfView();
   const v=__upclass.view();
   const all=Array.from(w.players.values(),x=>[x.id,x.rigBits]).sort();
   return {all,bits:actor.rigBits,expected:lookBits(gear),n:v.monsters?.length,zone:v.mapId,portrait:w.outfitPortrait()?.canvas.toDataURL()};
  }));
  console.log(name,data.map(x=>[x.bits,x.expected,x.n,x.zone]));
  for(const [i,d] of data.entries()){
   if(d.portrait)fs.writeFileSync(dir+'/'+name+'-'+jobs[i]+'.png',Buffer.from(d.portrait.split(',')[1],'base64'));
   if(d.n!==32||!d.portrait||d.zone!=="meadow-01")throw Error('population');
   if(d.all.length!==3||d.bits!==d.expected||JSON.stringify(d.all)!==JSON.stringify(data[0].all))throw Error('gear sync '+JSON.stringify(d.all));
  }
 }
 const setLists={
  maple:[['maple-saber','maple-wall','maple-helm'],['maple-staff','maple-book','maple-hat'],['maple-bow','maple-quiver','maple-hood']],
  slate:[['slate-saber','shale-wall','slate-helm'],['slate-staff','slate-book','slate-hat'],['slate-bow','slate-quiver','slate-hood']]
 };
 for(const [set,hands] of Object.entries(setLists)){
  await run(async(p,i)=>{for(const k of [set==='maple'?'scarlet-mantle':'slate-body',set+'-legs',...hands[i]])await wear(p,'hw-'+k)});
  await capture(set);
 }
 await run(p=>p.reload());
 await run(p=>p.waitForFunction(()=>window.__upclass?.view().players.length===3&&__upclass.equipped().length===5,null,{timeout:20000}));
 await pages[0].waitForTimeout(1300);await capture('reload');
 await run(p=>equip(p,null));await capture('bare');
 await pages[2].evaluate(()=>__upclass.equip().requestUnequip('left-hand'));
 await pages[2].waitForFunction(()=>__upclass.equipped().length===3);
 await capture('bow-only');
}
(async()=>{const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});try{await inspect(b)}finally{await b.close()}})();
