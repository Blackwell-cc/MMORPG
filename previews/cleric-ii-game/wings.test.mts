// Run in a dedicated process so the local-only skill book is built before server import.
import {test,before,after,afterEach} from "node:test";
import assert from "node:assert/strict";
import type {ColyseusTestServer} from "@colyseus/testing";
import type {LightFx} from "@upclass/shared/data/cleric.ts";
Object.assign(process.env,{UPCLASS_PLAYTEST:"1",UPCLASS_CLERIC_II:"dawn",UPCLASS_DAWN_WINGS:"1",UPCLASS_DAWN_FULL:"1"});
const {WINGS}=await import("@upclass/shared/data/cleric-ii.ts");
const {LIGHT_EVENT,SOLAR,VERDICT}=await import("@upclass/shared/data/cleric.ts");
import type {PartyResult,PartyInvitesEvent} from "@upclass/shared";
import type {FieldRoom as LightMeadow} from "../../packages/server/src/rooms/FieldRoom.ts";
const {TOWN_MAP_ID}=await import("@upclass/shared/data/world.ts");
const {C2S,S2C}=await import("@upclass/shared");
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

async function field(wall?: Parameters<typeof setup>[1]) {
  const { room, cleric } = await setup(
    Array.from({length:8},(_,i)=>({x:1130+i*70,y:800})),wall,
  );
  room.rng = () => 0.98;
  for(let i=1;i<=8;i++) {
    const m=room.monster("slime-"+i)!;
    m.state.maxHp=m.state.hp=5000;
    m.stun(room["now"]+60000);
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
  room.monster("slime-1")!.stun(room["now"]+60000);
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

async function bishop() {
  const f=await field(),{room,rt,cleric,attack,fx}=f;
  for(let i=1;i<=8;i++)room.monster("slime-"+i)!.state.x=1120+22*i;
  const ranks=Object.fromEntries(Object.entries({
    lance:5,verdict:5,seal:5,sun:1,stream:5,blessing:5,spring:5,rupture:5,shield:5,
    wings:5,river:5,chime:5,sunrise:3,reflection:3,nectar:3,refuge:3,cathedral:3,
  }).map(([k,v])=>['cleric.'+k,v]));
  const done=new Promise<any>(resolve=>cleric.sdk.onMessage("learnSkillsResult",resolve));
  await sendAndWait(room,cleric,C2S.learnSkills,{requestId:newRequestId(),ranks});
  assert.ok((await done).ok);
  const cast=async(key:string,ms=1400)=>{
    rt.growth.mp=110;
    if(key==="sunrise"||key==="cathedral")await sendAndWait(room,cleric,C2S.attack,{
      kind:"skill",skillId:"cleric."+key,requestId:newRequestId(),aimX:1000,aimY:800,
    });
    else await attack("cleric."+key);
    if(ms)room.advance(ms);
  };
  const events=(key:string,kind:LightFx["kind"])=>fx.filter(e=>e.id==="cleric."+key&&e.kind===kind);
  return {...f,cast,events};
}

test("Dawn blessing completes after windup, chime breaks seven seals with just one reflection",async()=>{
  const {room,rt,cast,events,fx}=await bishop();
  await cast("sunrise",500);
  assert.equal(room["sunrise"](rt),undefined);
  room.advance(1000);
  assert.equal(room["sunrise"](rt)?.attack,8);
  await cast("wings");
  await cast("chime",2500);
  await until(()=>events("chime","aid").length===3);

  assert.equal(events("chime","strike").length,24);
  assert.equal(events("chime","strike").filter(e=>e.kind==="strike"&&e.combo).length,7);
  assert.equal(events("reflection","pulse").length,1);
  assert.deepEqual(fx.flatMap(e=>e.kind==="faith"?[e.value]:[]).slice(0,2),[1,2]);
  room.advance(15000);
  assert.equal(room["sunrise"](rt),undefined);
});
test("Full faith chime adds exactly one beat. Cathedral deals five pulses then a finale and expires",async()=>{
  const {room,rt,cast,events}=await bishop();
  for(let i=0;i<5;i++)room["spark"](rt,"hit");
  await cast("chime",2800);
  await until(()=>events("chime","aid").length===4);
  assert.equal(events("chime","strike").length,32);
  await cast("cathedral",1800);
  assert.equal(room["reduction"](rt),15);
  room.advance(5000);
  await until(()=>events("cathedral","aid").length===6);
  assert.equal(events("cathedral","strike").length,48);
  assert.equal(room["reduction"](rt),15);
  room.advance(700);
  assert.equal(room["reduction"](rt),0);
});
test("River selects five enemies and charged healing clears only one ailment",async()=>{
  const {room,rt,cast,events,fx}=await bishop();
  rt.state.maxHp=1000;rt.state.hp=500;
  room.applyAilment(rt.sessionId,"poison",20000);
  room.applyAilment(rt.sessionId,"burn",20000);
  await cast("river",2400);
  await until(()=>events("river","aid").length===1);
  assert.equal(events("river","strike").length,5);
  const heals=()=>fx.flatMap(e=>e.id==="cleric.river"&&e.kind==="aid"?[e.value]:[]);
  const amount=heals()[0]!;
  assert.ok(amount>0);
  rt.state.hp=500;
  for(let i=0;i<5;i++)room["spark"](rt,"hit");
  await cast("river",2400);
  await until(()=>events("river","aid").length===2);
  assert.ok(Math.abs(heals()[1]!-amount*1.5)<=1);
  assert.deepEqual([...room["ailments"].get(rt)!.keys()],["burn"]);
});
test("Nectar caps at 15%, absorbs real damage, expires. Refuge grants once per 40s",async()=>{
  const {room,rt,cast,events}=await bishop();
  rt.state.maxHp=rt.state.hp=100;
  await cast("river");
  await until(()=>events("nectar","aid").length>0);
  room["restore"](rt,rt,"blessing",500);
  assert.equal(room["defend"](rt,99,100).absorbed,15);
  room["restore"](rt,rt,"blessing",500);
  room.advance(6300);
  assert.equal(room["defend"](rt,99,100).absorbed,0);
  rt.state.hp=29;
  room.advance(100);
  assert.equal(room["defend"](rt,99,29).absorbed,15);
  room.advance(5500);
  assert.equal(room["defend"](rt,99,29).absorbed,0);
  room.advance(34000);
  rt.state.hp=25;
  room.advance(1000);
  assert.equal(room["defend"](rt,99,29).absorbed,15);
});

type Member = Awaited<ReturnType<typeof setup>>["cleric"];
/** Everyone joins the leader's party through the real invitation. */
async function teamUp(room: LightMeadow, leader: Member, members: Member[]) {
  const seat = (p: Member) => room["runtimes"].get(p.sessionId)!;
  const ask = async (p: Member, key: string, params: Record<string, unknown>) => {
    const done = new Promise<PartyResult>((resolve) => p.sdk.onMessage(S2C.partyResult, resolve));
    await sendAndWait(room, p, key, { requestId: newRequestId(), ...params });
    const result = await done;
    assert.ok(result.ok, JSON.stringify(result));
  };
  for (const member of [leader, ...members])
    await services.tutorial.apply(seat(member).playerId, { kind: "confirm", step: "join-guild" }, TOWN_MAP_ID);
  for (const member of members) {
    let invites: PartyInvitesEvent | undefined;
    member.sdk.onMessage(S2C.partyInvites, (m: PartyInvitesEvent) => {
      invites = m;
    });
    await ask(leader, C2S.partyInvite, { targetName: seat(member).state.name });
    await until(() => !!invites?.invites.length);
    const inv = invites!.invites[0]!;
    await ask(member, C2S.partyAnswer, { inviteId: inv.inviteId, accept: true, rulesVersion: inv.rules.version });
  }
}


test("Dawn party buffs exclude strangers, River heals three lowest fractions, refuge cooldowns are independent",async()=>{
  const {room,rt,cleric,cast,events}=await bishop();
  const join=async(job:string)=>{
    const key=newRequestId("ally-member");
    const sdk=await server.sdk.joinById(room.roomId,{playerKey:key,name:job+key.split("-").at(-1),[job+"Trial"]:true});
    const p=watch(sdk);
    await (sdk as any).waitForInitialState();
    p.sdk.onMessage(LIGHT_EVENT,()=>{});
    return p;
  };
  const team=[await join("mage"),await join("archer"),await join("warrior")];
  const stranger=await join("mage");
  const seat=(p:Member)=>room["runtimes"].get(p.sessionId)!;
  await teamUp(room,cleric,team);
  for(const p of [...team,cleric,stranger]){
    seat(p).state.maxHp=1000;
    seat(p).state.hp=p===cleric?980:p===stranger?10:200;
  }
  await cast("sunrise");
  await until(()=>events("sunrise","aid").length===4);
  assert.equal(room["sunrise"](seat(stranger)),undefined);
  for(const p of team){
    assert.equal(room["sunrise"](seat(p))?.attack,8);
    assert.equal(room["defend"](seat(p),500,200).absorbed,150);
  }
  assert.equal(room["defend"](seat(stranger),500,10).absorbed,0);
  await cast("river");
  await until(()=>events("river","aid").length===3);
  assert.deepEqual(events("river","aid").flatMap(e=>e.kind==="aid"?[e.target]:[]).sort(),team.map(p=>p.sessionId).sort());
  assert.equal(room["sunrise"](rt)?.healing,15);
});

test("Interrupting the blessing before the ring closes grants no buff or faith",async()=>{
  const {cast,room,cleric,fx,rt}=await bishop();
  await cast("sunrise",250);
  await sendAndWait(room,cleric,C2S.mageCancel,{});
  room.advance(1400);
  await until(()=>fx.some(e=>e.kind==="cast"));
  assert.equal(room["sunrise"](rt),undefined);
  assert.ok(!fx.some(e=>e.kind==="faith"||e.kind==="aid"));
});

test("Dawn progression checks both first-class alternatives and second-class gates",async()=>{
  const {book,limit}=await import("@upclass/shared/data/cleric-plan.ts");
  const {decideLearn}=await import("@upclass/shared/rules/growth.ts");
  const plan={ "cleric.lance":5,"cleric.wings":3,"cleric.stream":5,"cleric.blessing":5,
    "cleric.river":3,"cleric.chime":5,"cleric.sunrise":3,"cleric.spring":5,"cleric.tide":1,"cleric.cathedral":1 };
  assert.ok(decideLearn(1,{},plan,book,limit).ok);
  for(const [key,rank] of [["chime",4],["river",2],["sunrise",2],["tide",0],["wings",2]] as const){
    assert.equal(decideLearn(1,{},{...plan,["cleric."+key]:rank},book,limit).ok,false,key);
  }
});
