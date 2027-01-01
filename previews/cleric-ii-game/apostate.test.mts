// Run in a dedicated process so the local-only skill book is built before server import.
import {test,before,after,afterEach} from "node:test";
import assert from "node:assert/strict";
import type {ColyseusTestServer} from "@colyseus/testing";
import type {LightFx} from "@upclass/shared/data/cleric.ts";
Object.assign(process.env,{UPCLASS_PLAYTEST:"1",UPCLASS_CLERIC_II:"apostate",UPCLASS_APOSTATE_FULL:"1"});
const {LIGHT_EVENT}=await import("@upclass/shared/data/cleric.ts");
const {C2S}=await import("@upclass/shared");
const {createServer}=await import("../../packages/server/src/app.ts");
const {setPlaytest}=await import("../../packages/server/src/playtest.ts");
const {resetFieldRoomConfig}=await import("../../packages/server/src/rooms/config.ts");
const {createDurableServices}=await import("../../packages/server/src/persistence/index.ts");
const {bootFreePort}=await import("../../packages/server/test/rooms/boot-free-port.ts");
const {makeRoom,watch,newRequestId,sendAndWait,until}=await import("../../packages/server/test/rooms/helpers.ts");
const services = createDurableServices(":memory:");
let server: ColyseusTestServer;
before(async () => {
  server = await bootFreePort(createServer(services));
});
afterEach(async () => {
  setPlaytest(false);
  delete process.env.UPCLASS_CLERIC_LIGHT;
  delete process.env.UPCLASS_CLERIC_FULL;
  resetFieldRoomConfig();
  await server.cleanup();
});
after(async () => {
  await server.shutdown();
  (await import("../../packages/server/src/party/party-service.ts")).resetPartyService();
  await services.save.close();
});

async function setup(slimes = [{ x: 1360, y: 800 }], wall?: { x0: number; y0: number; x1: number; y1: number }) {
  setPlaytest(true);
  process.env.UPCLASS_CLERIC_FULL="1";
  process.env.UPCLASS_CLERIC_LIGHT = "1";
  const { room } = await makeRoom(server, {
    spawn: { x: 1000, y: 800 },
    slimes,
    monsterBreak: true,
    ...(wall ? { collision: { width: 4000, height: 3000, circles: [], rects: [wall] } } : {}),
  });
  const playerKey = newRequestId("shared");
  const sdk = await server.sdk.joinById(room.roomId, {
    playerKey, name: "cleric" + playerKey.split("-")[1], clericTrial: true,
  });
  const cleric = watch(sdk);
  await (sdk as any).waitForInitialState();
  const attack = () =>
    sendAndWait(room, cleric, C2S.attack, {
      kind: "basic",
      requestId: newRequestId(),
      aimX: 1360,
      aimY: 800,
      targetId: "slime-1",
    });
  return { room, cleric, attack, target: room.monster("slime-1")!.state };
}

async function field(){
  const {room,cleric,attack}=await setup(Array.from({length:12},(_,i)=>({x:1120+18*i,y:800})));
  room.rng=()=>.98;
  const rt=room["runtimes"].get(cleric.sessionId)!;
  const monster=(i=1)=>room.monster("slime-"+i)!;
  for(let i=1;i<=12;i++){
    const m=monster(i);
    m.state.maxHp=m.state.hp=10000;
    m.stun(room["now"]+60000);
  }
  const fx:LightFx[]=[];
  cleric.sdk.onMessage(LIGHT_EVENT,(e:LightFx)=>fx.push(e));
  const ranks=Object.fromEntries(Object.entries({rupture:5,shield:5,heart:5,temple:1,
        wail:5,grave:5,harvest:5,pact:3,guilt:3,devour:3,delirium:3,bloodmoon:3}).map(([k,v])=>["cleric."+k,v]));
  const done=new Promise<any>(resolve=>cleric.sdk.onMessage("learnSkillsResult",resolve));
  await sendAndWait(room,cleric,C2S.learnSkills,{requestId:newRequestId(),ranks});
  assert.ok((await done).ok);
  const cast=async(key:string,ms=1300)=>{
    rt.growth.mp=110;
    await sendAndWait(room,cleric,C2S.attack,{kind:"skill",skillId:"cleric."+key,
      requestId:newRequestId(),aimX:1120,aimY:800,...(key==="pact"?{}:{targetId:"slime-1"})});
    if(ms)room.advance(ms);
  };
  const events=<K extends LightFx["kind"]>(key:string,kind:K)=>
    fx.filter((e):e is Extract<LightFx,{kind:K}>=>"id" in e && e.id==="cleric."+key && e.kind===kind);
  const stacks=()=>room["sin"](rt,monster())?.stacks??0;
  return {room,cleric,attack,rt,monster,cast,events,stacks};
}

test("Wail, chain pull, full curse vulnerability and a single harvest",async()=>{
  const {room,cast,events,monster,stacks}=await field();
  await cast("wail");
  assert.equal(stacks(),1);
  const x=monster(6).state.x;
  await cast("grave");
  assert.ok(monster(6).state.x<x);
  assert.equal(stacks(),2);
  await cast("wail");
  assert.equal(stacks(),3);
  assert.equal(room["guilt"](monster()),7);
  await cast("harvest");
  assert.equal(stacks(),0);
  assert.equal(room["guilt"](monster()),0);
  await until(()=>events("harvest","strike").length===8);
  assert.equal(events("wail","strike").length,12);
  assert.equal(events("grave","strike").length,7);
  assert.equal(events("harvest","strike").filter(e=>e.stacks===3).length,6);
});
test("Six one-second ticks expire without refreshing themselves",async()=>{
  const {cast,events,stacks}=await field();
  await cast("wail",8200);
  assert.equal(stacks(),0);
  await until(()=>events("guilt","strike").length>=36);
  assert.equal(events("guilt","strike").length,36);
});
test("Blood moon pulses four times and detonates at three stacks then locks out recasts",async()=>{
  const {cast,events,stacks,cleric,rt}=await field();
  await cast("bloodmoon",5700);
  assert.equal(stacks(),0);
  await until(()=>events("bloodmoon","strike").length===60);
  assert.deepEqual(events("bloodmoon","pulse").map(e=>e.index),[0,1,2,3,4]);
  assert.equal(events("bloodmoon","strike").filter(e=>e.stacks===3).length,12);
  await cast("bloodmoon",0);
  await until(()=>cleric.rejected.length===1);
  assert.equal(rt.growth.mp,110);
});
test("Pact cannot kill the caster, each pair of basics marks and the emergency shield has a cooldown",async()=>{
  const {room,rt,cast,attack,stacks}=await field();
  rt.state.hp=1;
  await cast("pact",1450);
  assert.ok(rt.state.hp>=1 && room["pact"](rt));
  const guard=room["delirium"].get(rt)!;
  const shield=guard.hp;
  assert.ok(shield>0);
  assert.equal(room["defend"](rt,500,rt.state.hp).absorbed,shield);
  await attack();room.advance(1700);
  assert.equal(stacks(),0);
  await attack();room.advance(1700);
  assert.equal(stacks(),1);
  room.advance(4000);
  assert.equal(room["delirium"].get(rt)?.hp,0);
});
test("Devour grants only one refill when six marked enemies die together",async()=>{
  const {room,rt,cast,events,monster}=await field();
  await cast("wail",900);
  rt.state.hp=Math.ceil(rt.state.maxHp*.5);
  rt.growth.mp=10;
  for(let i=1;i<=6;i++)monster(i).state.hp=1;
  room.advance(1200);
  await until(()=>events("devour","aid").length>0);
  assert.equal(events("devour","aid").length,1);
  assert.ok(rt.growth.mp>10 && rt.state.hp>rt.state.maxHp*.5);
  assert.equal(monster(6).alive,false);
});

test("Interrupting the contract preserves HP and grants no power",async()=>{
  const {cast,room,cleric,rt}=await field();
  const hp=rt.state.hp;
  await cast("pact",250);
  await sendAndWait(room,cleric,C2S.mageCancel,{});
  room.advance(1400);
  assert.equal(rt.state.hp,hp);
  assert.equal(room["pact"](rt),undefined);
});

test("Blood moon requires both branches and an ultimate from Cleric I",async()=>{
  const {book,limit}=await import("@upclass/shared/data/cleric-plan.ts");
  const {decideLearn}=await import("@upclass/shared/rules/growth.ts");
  const plan=Object.fromEntries(Object.entries({rupture:5,shield:5,heart:5,temple:1,
        wail:5,grave:5,harvest:5,pact:3,guilt:3,devour:3,delirium:3,bloodmoon:3}).map(([k,v])=>["cleric."+k,v]));
  assert.ok(decideLearn(1,{},plan,book,limit).ok);
  for(const [key,rank] of [["harvest",4],["pact",2],["temple",0],["wail",2],["grave",2],["shield",4],["rupture",4]] as const){
    assert.equal(decideLearn(1,{},{...plan,["cleric."+key]:rank},book,limit).ok,false,key);
  }
});

test("Only earth skills carry over, including for a save with prior light and water ranks",async()=>{
  const {book,limit,paths,shared,spellId}=await import("@upclass/shared/data/cleric-plan.ts");
  const {decideLearn}=await import("@upclass/shared/rules/growth.ts");
  const {room,rt,cleric,cast,events}=await field();
  for(const key of [...paths[0].ids,...paths[1].ids,...shared]){
    const id=spellId(key);
    assert.equal(book.get(id)?.inGame,false);
    assert.equal(decideLearn(1,{}, {[id]:1},book,limit).ok,false);
    rt.growth.record.skillsLearned[id]=5;
  }
  const hp=room.monster("slime-1")!.state.hp;
  await cast("lance",0);await cast("stream",0);
  await until(()=>cleric.rejected.length===2);
  assert.equal(room.monster("slime-1")!.state.hp,hp);
  assert.equal(rt.growth.mp,110);
  assert.equal(rt.growth.record.skillsLearned["cleric.lance"],5);
  await cast("rupture");
  await until(()=>events("rupture","strike").length>0);
});
test("The selected target is identified on wind-up for wail and harvest",async()=>{
  const {events,cast}=await field();
  for(const k of ["wail","harvest"]){
    await cast(k);
    await until(()=>events(k,"strike").length>0);
    assert.deepEqual(events(k,"cast")[0]?.focus,["slime-1"]);
  }
});
