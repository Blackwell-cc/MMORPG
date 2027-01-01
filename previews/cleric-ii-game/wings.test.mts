// Run in a dedicated process so the local-only skill book is built before server import.
import {test,before,after,afterEach} from "node:test";
import assert from "node:assert/strict";
import type {ColyseusTestServer} from "@colyseus/testing";
import type {LightFx} from "@upclass/shared/data/cleric.ts";
Object.assign(process.env,{UPCLASS_PLAYTEST:"1",UPCLASS_CLERIC_II:"dawn",UPCLASS_DAWN_WINGS:"1"});
const {WINGS}=await import("@upclass/shared/data/cleric-ii.ts");
const {LIGHT_EVENT,SOLAR,VERDICT}=await import("@upclass/shared/data/cleric.ts");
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

async function field(wall?: Parameters<typeof setup>[1]) {
  const { room, cleric } = await setup(
    Array.from({length:8},(_,i)=>({x:1130+i*70,y:800})),wall,
  );
  room.rng = () => 0.98;
  for(let i=1;i<=8;i++) {
    const m=room.monster("slime-"+i)!;
    m.state.maxHp=m.state.hp=5000;
    m.stun(60000);
  }
  const rt=room["runtimes"].get(cleric.sessionId)!;

  const fx: LightFx[] = [];
  cleric.sdk.onMessage(LIGHT_EVENT, (e: LightFx) => fx.push(e));
  const attack = (id: string) =>
    sendAndWait(room, cleric, C2S.attack, {
      kind: "skill",
      skillId: id,
      requestId: newRequestId(),
      aimX: 1320,
      aimY: 800,
      targetId: "slime-2",
    });
  const learn = async () => {
    await sendAndWait(room, cleric, C2S.learnSkills, {
      requestId: newRequestId(),
      ranks: { [SOLAR.id]: 5, [VERDICT.id]: 1,[WINGS.id]:5 },
    });
    await until(() => cleric.growths.at(-1)?.skillRanks[VERDICT.id] === 1);
  };
  return { room, cleric, fx, attack, learn,rt };
}

test("Wings require Solar 5, pierce at most seven and set up Verdict",async()=>{
  const {room,cleric,attack,learn,fx,rt}=await field();
  const rejected=new Promise<any>(resolve=>cleric.sdk.onMessage("learnSkillsResult",resolve));
  await sendAndWait(room,cleric,C2S.learnSkills,{requestId:newRequestId(),ranks:{[SOLAR.id]:4,[WINGS.id]:1}});
  assert.equal((await rejected).reason,"needs-prerequisite");
  await learn();
  const mp=rt.growth.mp;
  await attack(WINGS.id);
  assert.equal(rt.growth.mp,mp-18);
  await attack(WINGS.id);
  await until(()=>cleric.rejected.length===1);
  assert.equal(rt.growth.mp,mp-18);
  room.advance(1020);
  await until(()=>fx.some(e=>e.kind==="end"));
  assert.equal(fx.filter(e=>e.kind==="strike"&&e.mark).length,7);
  assert.equal(new Set(cleric.hits.map(e=>e.targetId)).size,7);
  assert.equal(room.monster("slime-8")!.state.hp,5000);
  await attack(VERDICT.id);
  room.advance(850);
  await until(()=>fx.some(e=>e.kind==="strike"&&e.combo));
});
test("One spark per cast, fifth charge triggers a single delayed echo on the next release",async()=>{
  const {room,attack,learn,fx,rt}=await field();
  await learn();
  for(let i=0;i<6;i++){
    rt.growth.mp=100;
    await attack(WINGS.id);
    room.advance(1510);
  }
  await until(()=>fx.filter(e=>e.kind==="end").length===7);
  assert.deepEqual(fx.flatMap(e=>e.kind==="faith"?[e.value]:[]),[1,2,3,4,5,0,1]);
  assert.equal(fx.filter(e=>e.kind==="ray"&&e.echo).length,1);
  assert.equal(fx.filter(e=>e.kind==="strike"&&e.action.endsWith(":echo")).length,7);
});

test("Three successful normal attacks earn one spark",async()=>{
  const {room,cleric,attack,target}=await setup();
  const points:number[]=[];
  cleric.sdk.onMessage(LIGHT_EVENT,(e:LightFx)=>{if(e.kind==="faith")points.push(e.value)});
  target.maxHp=target.hp=5000;
  room.monster("slime-1")!.stun(60000);
  room.rng=()=>0.98;
  for(let i=0;i<3;i++){
    await attack();
    room.advance(1700);
    await until(()=>cleric.hits.length>=i+1);
  }
  await until(()=>points.length===1);
  assert.deepEqual(points,[1]);
});

test("The wave stops at walls and cannot cast without MP", async () => {
  const {room,cleric,attack,learn,rt,fx}=await field({x0:1300,x1:1330,y0:650,y1:930});
  await learn();
  rt.growth.mp=0;
  await attack(WINGS.id);
  await until(()=>cleric.rejected.length===1);
  assert.equal(fx.length,0);
  rt.growth.mp=100;
  await attack(WINGS.id);
  room.advance(1100);
  await until(()=>fx.some(e=>e.kind==="end"));
  assert.deepEqual(fx.flatMap(e=>e.kind==="strike"?[e.target]:[]),["slime-1","slime-2","slime-3"]);
});
