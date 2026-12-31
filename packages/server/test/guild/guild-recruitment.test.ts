import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { DEFAULT_GUILD_DIRECTORY, GUILD_DIRECTORY_PAGE_SIZE } from "@upclass/shared/guild-recruitment.ts";
import { GUILD_COLORS, GUILD_EMBLEMS } from "@upclass/shared/guild.ts";
import { GuildRecruitment, ensureGuildRecruitmentSchema } from "../../src/guild/guild-recruitment.ts";
import { tempSaves } from "../persistence/temp-save.ts";

function ledger(db: DatabaseSync): GuildRecruitment {
  ensureGuildRecruitmentSchema(db);
  return new GuildRecruitment(db, function<T>(fn:()=>T):T {
    db.exec("BEGIN IMMEDIATE");
    try { const result = fn(); db.exec("COMMIT"); return result; }
    catch (error) { db.exec("ROLLBACK"); throw error; }
  });
}

test("guild discovery, application, permission, rejection and approval are persisted and private",async t=>{
  const fixture=tempSaves(t),services=fixture.open({sqlite:{checkpointWorker:false}}), now=Date.now();
  const player=async(name:string)=>(await services.save.loadOrCreatePlayer(name,name)).playerId;
  const leader=await player("Leader"),applicant=await player("Applicant"), stranger=await player("Stranger"),other=await player("Other");
  const create=(id:string,name:string)=>services.guilds!.create(id,{name,description:`Welcome to ${name}`,emblem:GUILD_EMBLEMS[0],color:GUILD_COLORS[0]},now);
  assert.equal(create(leader,"Leafbound").ok,true);
  assert.equal(create(other,"Starwatch").ok,true);
  const guild=services.guilds!.membership(leader)!.id;
  const otherGuild=services.guilds!.membership(other)!.id;
  await services.save.close();
  let db=new DatabaseSync(fixture.file,{enableForeignKeyConstraints:true});
  let recruitment=ledger(db);
  try {
    assert.equal(recruitment.directory(DEFAULT_GUILD_DIRECTORY).total,2);
    assert.equal(recruitment.directory({query:"leaf",page:1}).guilds[0]!.id,guild);
    assert.deepEqual(recruitment.directory({query:"unknown",page:1}).guilds,[]);
    assert.equal(recruitment.apply(applicant,guild,"I like helping teammates",now).ok,true);
    assert.equal(recruitment.apply(applicant,guild,"second",now).reason,"already-applied");
    assert.equal(recruitment.apply(leader,guild,"",now).reason,"already-member");
    assert.equal(recruitment.apply(applicant,otherGuild,"a".repeat(161),now).reason,"text-too-long");
    const view=(id:string)=>recruitment.view(id,true,()=>recruitment.directory(DEFAULT_GUILD_DIRECTORY));
    assert.equal(view(leader).pendingCount,1);
    assert.equal(view(leader).incoming![0]!.message,"I like helping teammates");
    assert.equal(view(stranger).incoming,undefined);
    assert.equal(view(other).incoming!.length,0);
    assert.equal(recruitment.review(stranger,applicant,true,now).reason,"no-permission");
    assert.equal(recruitment.review(other,applicant,true,now).reason,"application-missing");
    assert.equal(recruitment.review(leader,applicant,false,now).ok,true);
    assert.equal(view(applicant).outgoing![0]!.status,"declined");
    assert.equal(recruitment.setOpen(leader,false).ok,true);
    assert.equal(recruitment.directory(DEFAULT_GUILD_DIRECTORY).total,1);
    assert.equal(recruitment.apply(applicant,guild,"",now).reason,"recruitment-closed");
    assert.equal(recruitment.setOpen(stranger,true).reason,"no-permission");
    assert.equal(recruitment.setOpen(leader,true).ok,true);
    assert.equal(recruitment.apply(applicant,guild,"ready to join",now).ok,true);
    assert.equal(recruitment.apply(applicant,otherGuild,"second choice",now).ok,true);
    assert.equal(recruitment.withdraw(applicant,otherGuild).ok,true);
    assert.equal(recruitment.apply(applicant,otherGuild,"second choice",now).ok,true);
    db.close();db=new DatabaseSync(fixture.file,{enableForeignKeyConstraints:true});recruitment=ledger(db);
    assert.equal(view(leader).incoming![0]!.message,"ready to join");
    assert.equal(recruitment.review(leader,applicant,true,now).ok,true);
    assert.equal(recruitment.review(leader,applicant,true,now).reason,"application-missing");
    assert.equal(db.prepare("SELECT guild_id FROM guild_members WHERE player_id=?").get(applicant)?.guild_id,guild);
    assert.equal(recruitment.outgoing(applicant).length,0);
    assert.equal(recruitment.directory({query:"leaf",page:1}).guilds[0]!.members,2);
  } finally {db.close();}
});

test("directory pages are stable and guild full checks use the real member count",async t=>{
  const fixture=tempSaves(t),services=fixture.open({sqlite:{checkpointWorker:false}}),now=Date.now();
  const players:string[]=[];
  for(let i=0;i<GUILD_DIRECTORY_PAGE_SIZE+2;i++) {
    const id=(await services.save.loadOrCreatePlayer(`leader-${i}`,`Leader${i}`)).playerId;
    assert.equal(services.guilds!.create(id,{name:`Guild${String(i).padStart(2,"0")}`,description:"",emblem:GUILD_EMBLEMS[0],color:GUILD_COLORS[0]},now).ok,true);
    players.push(id);
  }
  const guild=services.guilds!.membership(players[0]!)!.id;
  const applicants:string[]=[];
  for(let i=0;i<10;i++) applicants.push((await services.save.loadOrCreatePlayer(`applicant-${i}`,`Applicant${i}`)).playerId);
  await services.save.close();
  const db=new DatabaseSync(fixture.file,{enableForeignKeyConstraints:true});
  try {
    const recruitment=ledger(db);
    const first=recruitment.directory(DEFAULT_GUILD_DIRECTORY),second=recruitment.directory({query:"",page:2});
    assert.equal(first.total,22);assert.equal(first.guilds.length,20);assert.equal(second.guilds.length,2);
    assert.equal(new Set([...first.guilds,...second.guilds].map(g=>g.id)).size,22);
    for(const id of applicants) assert.equal(recruitment.apply(id,guild,"",now).ok,true);
    for(const id of applicants.slice(0,9)) assert.equal(recruitment.review(players[0]!,id,true,now).ok,true);
    assert.equal(recruitment.review(players[0]!,applicants[9]!,true,now).reason,"full");
    assert.equal(recruitment.directory({query:"Guild00",page:1}).guilds[0]!.members,10);
  } finally {db.close();}
});
