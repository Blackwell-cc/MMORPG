import { test, before, after, afterEach } from "node:test";
import assert from "node:assert/strict";
import type { ColyseusTestServer } from "@colyseus/testing";
import { C2S, S2C, type MageBoltEvent } from "@upclass/shared";
import { createServer } from "../../src/app.ts";
import { setPlaytest } from "../../src/playtest.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { playtestIdentity } from "../../src/rooms/mage.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { makeRoom, watch, newRequestId, sendAndWait, until } from "./helpers.ts";

let server: ColyseusTestServer;
before(async () => { server = await bootFreePort(createServer()); });
afterEach(async () => {
  setPlaytest(false);
  resetFieldRoomConfig();
  await server.cleanup();
});
after(async () => { await server.shutdown(); });

async function setup(slimes = [{ x: 1360, y: 800 }], wall?:{x0:number;y0:number;x1:number;y1:number}) {
  setPlaytest(true);
  const { room } = await makeRoom(server, {
    spawn: { x: 1000, y: 800 }, slimes, monsterBreak: true,
    ...(wall?{collision:{width:4000,height:3000,circles:[],rects:[wall]}}:{}),
  });
  const playerKey = newRequestId("shared");
  async function join(job: string) {
    const sdk = await server.sdk.joinById(room.roomId, { playerKey, name: job, [job+"Trial"]: true });
    const player = watch(sdk);
    await (sdk as any).waitForInitialState();
    return player;
  }
  const cleric = await join("cleric");
  const attack = () => sendAndWait(room, cleric, C2S.attack, {
    kind: "basic", requestId: newRequestId(), aimX: 1360, aimY: 800, targetId: "slime-1",
  });
  return { room, cleric, join, attack, target: room.monster("slime-1")!.state };
}

test("Cleric only joins a local playtest and never aliases another save",()=>{
  setPlaytest(false);
  const key=newRequestId();
  assert.deepEqual(playtestIdentity(key,{clericTrial:true}),playtestIdentity(key,{}));
  setPlaytest(true);
  const classes=["warrior","mage","archer","assassin","cleric"];
  assert.equal(new Set(classes.map(job=>playtestIdentity(key,{[job+"Trial"]:true}).playerKey)).size,5);
});

test("Cleric casts white light in the shared meadow with all four other classes",async()=>{
  const {room,cleric,join,attack,target}=await setup();
  const others=[];
  for(const job of ["mage","warrior","archer","assassin"])others.push(await join(job));
  assert.equal(room.state.players.size,5);
  const players=[cleric,...others];
  const bolts:MageBoltEvent[]=[];
  for(const p of players)p.sdk.onMessage(S2C.mageBolt,(e:MageBoltEvent)=>bolts.push(e));
  const actor=room.state.players.get(cleric.sessionId)!;
  // (G1.40) the class has its own flag; appearance only ever holds the chosen face
  assert.equal(actor.clericTrial,true);
  assert.equal(actor.appearance,"");
  for(const other of others)assert.equal(room.state.players.get(other.sessionId)!.clericTrial,false);
  await attack();
  room.advance(330);
  assert.equal(bolts.length,0);
  room.advance(440);
  await until(()=>players.every(p=>p.hits.some(h=>h.targetId===target.id)));
  assert.equal(bolts.length,5);
  assert.equal(cleric.growths.at(-1)?.jobId,"cleric");
  assert.deepEqual(cleric.growths.at(-1)?.skillRanks,{});
  for(const p of players){
    const a=p.actions.find(a=>a.actorId===cleric.sessionId)!;
    assert.equal(a.resolvesAt-a.startedAt,360);
    assert.equal(p.hits.filter(h=>h.actionId===a.actionId).length,1);
  }
});
test("Cleric cannot cast unapproved Mage spells or fire at distant monsters",async()=>{
  const {room,cleric,attack}=await setup([{x:1710,y:800}]);
  await attack();
  await until(()=>cleric.rejected.length===1);
  await sendAndWait(room,cleric,C2S.attack,{kind:"skill",skillId:"mage541.fire.1",requestId:newRequestId(),targetId:"slime-1",aimX:1710,aimY:800});
  await until(()=>cleric.rejected.length===2);
  room.advance(1000);
  assert.equal(cleric.hits.length,0);
});
