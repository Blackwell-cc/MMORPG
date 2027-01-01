// Each class kit is loaded in an isolated game process, just like its full-game trial.
// Only the synthetic database ever receives the eligibility fixture.
import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync,rmdirSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {DatabaseSync} from "node:sqlite";

const apostate=process.env.CLERIC_TEST_PATH==="apostate";
const path=apostate?"apostate":"dawn-bishop",other=apostate?"dawn-bishop":"apostate";
Object.assign(process.env,{UPCLASS_PLAYTEST:"1",UPCLASS_ENV:"test",UPCLASS_ACCOUNTS:"0",UPCLASS_NOVICE_ENTRY:"0",
  UPCLASS_CLERIC_LIGHT:"1",UPCLASS_CLERIC_FULL:"1",UPCLASS_CLERIC_II:apostate?"apostate":"dawn",
  UPCLASS_DAWN_WINGS:"1",UPCLASS_DAWN_FULL:"1",UPCLASS_APOSTATE_FULL:"1"});
delete process.env.UPCLASS_CLERIC_ADVANCE_TRIAL;
const {createDurableServices}=await import("../../packages/server/src/persistence/index.ts");
const {setPlaytest}=await import("../../packages/server/src/playtest.ts");
const {playtestIdentity}=await import("../../packages/server/src/rooms/mage.ts");
const {bootFreePort}=await import("../../packages/server/test/rooms/boot-free-port.ts");
const {makeRoom,newRequestId,watch,sendAndWait,until}=await import("../../packages/server/test/rooms/helpers.ts");
const {createServer}=await import("../../packages/server/src/app.ts");
const {C2S}=await import("@upclass/shared");
const {CLERIC_ADVANCE_RESULT}=await import("@upclass/shared/data/cleric-advance.ts");

test(path+" / server lock, thresholds, durable choice and combat after restart",async t=>{
  const folder=mkdtempSync(join(tmpdir(),"cleric-advance-"));
  const file=join(folder,"test.sqlite");
  t.after(()=>{
    for(const suffix of ["","-wal","-shm","-journal"])rmSync(file+suffix,{force:true});
    rmdirSync(folder);
  });
  const playerKey=newRequestId("cleric");
  const opts={playerKey,name:"BishopQA",clericTrial:true};
  setPlaytest(true);
  const id=playtestIdentity(playerKey,opts).playerKey;
  const services=createDurableServices(file);
  const {playerId}=await services.save.loadOrCreatePlayer(id,opts.name);
  const db=new DatabaseSync(file);
  const prepare=(job:string,lv:number,jlv:number)=>db.prepare("UPDATE players SET job_id=?,level=?,job_level=? WHERE player_id=?").run(job,lv,jlv,playerId);
  const table=()=>db.prepare("SELECT 1 FROM sqlite_master WHERE name='cleric_advancement'").get();
  const advance=()=>services.growth.advanceCleric!(playerId,path);
  const skill=apostate?"cleric.wail":"cleric.wings";
  const base=apostate?"cleric.rupture":"cleric.lance";
  const options={spawn:{x:1000,y:800},slimes:[{x:1200,y:800}]};
  const server=await bootFreePort(createServer(services));
  try{
    prepare("cleric",50,50);
    assert.deepEqual(await advance(),{ok:false,reason:"locked"});
    assert.equal(table(),undefined);
    process.env.UPCLASS_CLERIC_ADVANCE_TRIAL="1";
    process.env.UPCLASS_ENV="production";
    assert.deepEqual(await advance(),{ok:false,reason:"locked"});
    assert.equal(table(),undefined);
    process.env.UPCLASS_ENV="test";
    for(const [job,lv,jlv] of [["mage",50,50],["cleric",49,50],["cleric",50,49]] as const){
      prepare(job,lv,jlv);
      assert.deepEqual(await advance(),{ok:false,reason:"not-ready"});
    }
    prepare("cleric",50,50);
    assert.equal((await services.growth.advanceCleric!(playerId,"seraph-saint")).ok,false);
    delete process.env.UPCLASS_CLERIC_ADVANCE_TRIAL;
    const {room}=await makeRoom(server,options);
    const client=await server.sdk.joinById(room.roomId,opts);
    const p=watch(client);
    await (client as any).waitForInitialState();
    const results:any[]=[];
    client.onMessage(CLERIC_ADVANCE_RESULT,(r:any)=>results.push(r));
    async function choose(jobId:string){
      const requestId=newRequestId();
      await sendAndWait(room,p,C2S.changeJob,{requestId,jobId,playerId:"untrusted",level:999});
      await until(()=>results.some(x=>x.requestId===requestId));
      return results.at(-1);
    }
    assert.equal((await choose(path)).reason,"locked");
    assert.equal(table(),undefined);
    process.env.UPCLASS_CLERIC_ADVANCE_TRIAL="1";
    assert.equal((await choose(path)).repeated,false);
    assert.equal((await choose(path)).repeated,true);
    assert.equal((await choose(other)).reason,"already-chosen");
    assert.equal((await services.growth.loadGrowth(playerId)).clericPath,path);
    assert.equal(room["runtimes"].get(p.sessionId)?.growth.snapshot(50).clericPath,path);
    const answer=new Promise<any>(resolve=>client.onMessage("learnSkillsResult",resolve));
    await sendAndWait(room,p,C2S.learnSkills,{requestId:newRequestId(),ranks:{[base]:5,[skill]:1}});
    assert.equal((await answer).ok,true);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cleric_advancement").get()?.n,1);
  }finally{
    db.close();
    await server.shutdown();
    await services.save.close();
  }
  const reloaded=createDurableServices(file);
  const replay=await bootFreePort(createServer(reloaded));
  try{
    const state=await reloaded.growth.loadGrowth(playerId);
    assert.equal(state.jobId,"cleric");
    assert.equal(state.clericPath,path);
    assert.equal(state.record.skillsLearned[skill],1);
    const {room}=await makeRoom(replay,options);
    const client=await replay.sdk.joinById(room.roomId,opts);
    const p=watch(client);
    await (client as any).waitForInitialState();
    const seat=room["runtimes"].get(p.sessionId)!.growth;
    assert.equal(seat.clericPath,path);
    const target=room.monster("slime-1")!;
    target.stun(room["now"]+10000);
    const hp=target.state.hp;
    await sendAndWait(room,p,C2S.attack,{requestId:newRequestId(),kind:"skill",skillId:skill,targetId:"slime-1",aimX:1200,aimY:800});
    room.advance(1500);
    assert.ok(target.state.hp<hp);
  }finally{
    await replay.shutdown();
    await reloaded.save.close();
    (await import("../../packages/server/src/party/party-service.ts")).resetPartyService();
    setPlaytest(false);

  }
});
