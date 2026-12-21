import {test} from "node:test";
import assert from "node:assert/strict";
import {mkdtempSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {Accounts} from "../../src/auth/accounts.ts";
import {CharacterEntry} from "../../src/auth/character-entry.ts";
import {createDurableServices} from "../../src/persistence/index.ts";
import {setNoviceMode} from "../../src/growth/novice-mode.ts";
import {ITEM} from "@upclass/shared/data/items.ts";

test("G1.24 empty roster, three account slots, unique names and immutable appearance across restart",async t=>{
  const dir=mkdtempSync(join(tmpdir(),"g124-"));
  const file=join(dir,"game.sqlite");
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  // (G7.98 + G7.105) Novice clothes are drawn when slots are empty; a new Novice holds the starter sword and shield.
  setNoviceMode(true);t.after(()=>setNoviceMode(false));
  let services=createDurableServices(file,{sqlite:{checkpointWorker:false}});
  let accounts=new Accounts(file);
  try {
    const one=await accounts.register("ownerone","Test1234");
    const two=await accounts.register("ownertwo","Test1234");
    const a=accounts.session(one.token)!.id;
    const b=accounts.session(two.token)!.id;
    let entry=new CharacterEntry(accounts,services.save);
    assert.deepEqual((await entry.roster(a)).map(s=>s.character),[null,null,null]);
    assert.equal(entry.named(accounts.slotKey(a,"main")),undefined);
    const first=await entry.create(a,{slot:"main",name:"Aster",appearance:"F05:9:2"});
    assert.equal(first.ok,true);
    assert.equal((await entry.roster(a))[0]!.character?.appearance,"F05:9:2");
    const duplicate=await entry.create(a,{slot:"extra",name:"Aster",appearance:"M08:1:4"});
    assert.equal(duplicate.ok,false);
    assert.equal((await entry.roster(a))[1]!.character,null);
    assert.equal((await entry.create(a,{slot:"extra",name:"Mira",appearance:"M08:1:4"})).ok,true);
    assert.equal((await entry.create(a,{slot:"third",name:"Rowan",appearance:"F01:0:1"})).ok,true);
    assert.equal((await entry.create(a,{slot:"main",name:"Aster",appearance:"M01:0:0"})).ok,true);
    assert.deepEqual((await entry.roster(b)).map(s=>s.character),[null,null,null]);
    assert.equal((await entry.roster(a))[0]!.character?.appearance,"F05:9:2");
    assert.deepEqual((await entry.roster(a))[0]!.character?.equipment.map(e=>e.itemTypeId).sort(),[ITEM.starterShield,ITEM.starterSword].sort());
    accounts.close();await services.save.close();
    accounts=new Accounts(file);services=createDurableServices(file,{sqlite:{checkpointWorker:false}});
    entry=new CharacterEntry(accounts,services.save);
    const login=await accounts.login("ownerone","Test1234");
    const roster=await entry.roster(accounts.session(login.token)!.id);
    assert.deepEqual(roster.map(s=>s.character?.name),["Aster","Mira","Rowan"]);
    assert.deepEqual(roster.map(s=>s.character?.appearance),["F05:9:2","M08:1:4","F01:0:1"]);
    assert(roster.every(s=>s.character?.job==="novice"&&s.character.level===1));
    assert.equal(accounts.player(accounts.ticket(login.token),"third"),accounts.slotKey(a,"third"));
  } finally {accounts.close();await services.save.close();}
});
