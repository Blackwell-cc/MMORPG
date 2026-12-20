import {test} from "node:test";
import assert from "node:assert/strict";
import {createServer} from "node:http";
import {once} from "node:events";
import {Accounts} from "../../src/auth/accounts.ts";
import {accountSetup} from "../../src/auth/setup.ts";
test("HTTP account cookie, origins, ticket, payload limits and logout",async()=>{
 const accounts=new Accounts(":memory:"),origin="https://game.example.test";let middleware:any;
 const options=accountSetup({},accounts,origin,true);
 options.server!.express!({use(fn:any){middleware=fn}} as any);
 const server=createServer((req,res)=>middleware(req,res,()=>{res.statusCode=404;res.end()}));
 server.listen(0,"127.0.0.1");await once(server,"listening");
 const address=server.address() as {port:number},url="http://127.0.0.1:"+address.port+"/account-api/";
 const post=(path:string,body:unknown={},cookie="",site=origin)=>fetch(url+path,{method:"POST",headers:{Origin:site,"Content-Type":"application/json",Cookie:cookie},body:JSON.stringify(body)});
 try{
  let response=await fetch(url+"status");assert.deepEqual(await response.json(),{enabled:true,authenticated:false});
  response=await post("register",{username:"Hunter",password:"A long adventurer passphrase"},"","https://other.test");assert.equal(response.status,403);
  response=await post("ticket");assert.equal(response.status,401);
  response=await post("register",{username:"Hunter",password:"A long adventurer passphrase"});assert.equal(response.status,200);
  const header=response.headers.get("set-cookie")!;assert.match(header,/HttpOnly/);assert.match(header,/SameSite=Lax/);assert.match(header,/Secure/);
  const cookie=header.split(";")[0]!;
  assert.deepEqual(await response.json(),{username:"hunter"});
  response=await fetch(url+"status",{headers:{Cookie:cookie,Origin:origin}});assert.equal(((await response.json()) as {username:string}).username,"hunter");
  response=await post("login",{username:"Hunter",password:"another wrong passphrase"});assert.equal(response.status,401);
  response=await post("ticket",{},cookie);assert.equal(response.status,200);
  const ticket=((await response.json()) as {ticket:string}).ticket;const identity=accounts.player(ticket,"main");assert.match(identity,/^account\./);
  response=await post("register",{username:"x".repeat(5000)});assert.equal(response.status,413);
  response=await post("logout",{},cookie);assert.equal(response.status,200);assert.match(response.headers.get("set-cookie")!,/Max-Age=0/);
  assert.throws(()=>accounts.player(ticket,"main"));
  response=await post("ticket",{},cookie);assert.equal(response.status,401);
 }finally{await new Promise<void>(r=>server.close(()=>r()));accounts.close()}
});
