import assert from "node:assert/strict";
import {Client} from "@colyseus/sdk";
const client=new Client("http://127.0.0.1:2821");
await assert.rejects(client.joinOrCreate("town",{playerKey:"g1-no-ticket",name:"QA"}),(e:any)=>e.code===4214);
console.log("PASS room entry requires a valid account ticket");
