import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { DISCORD_PATH, discordInvite } from "@upclass/shared/discord-community.ts";
import { mountBetaHttp } from "../../src/beta/http.ts";

test("G15.84 only official Discord invite URLs are accepted", () => {
  assert.equal(discordInvite("https://discord.com/invite/test-code"), "https://discord.gg/test-code");
  assert.equal(discordInvite("https://discord.gg/test-code/"), "https://discord.gg/test-code");
  for (const unsafe of ["http://discord.gg/test-code", "https://discord.gg.evil.test/abc", "https://discord.gg/abc?next=https://evil.test", "https://discord.com/channels/abc", undefined]) assert.equal(discordInvite(unsafe), undefined);
});

test("G15.84 community endpoint redirects to configured invite, never a query target", async () => {
  const original = process.env.UPCLASS_DISCORD_INVITE;
  const server = createServer();
  mountBetaHttp({ use: handler => server.on("request", (req,res) => handler(req,res,()=>{res.statusCode=404;res.end();})) }, { production: true, version: "test" });
  server.listen(0,"127.0.0.1"); await once(server,"listening");
  const address = server.address(); assert.ok(address && typeof address !== "string");
  const url = `http://127.0.0.1:${address.port}${DISCORD_PATH}?url=https://evil.test`;
  try {
    process.env.UPCLASS_DISCORD_INVITE = "https://discord.gg/test-code";
    const good = await fetch(url,{redirect:"manual"});
    assert.equal(good.status,302); assert.equal(good.headers.get("location"),"https://discord.gg/test-code");
    assert.equal(good.headers.get("cache-control"),"no-store");
    delete process.env.UPCLASS_DISCORD_INVITE;
    const unavailable = await fetch(url,{redirect:"manual"}); assert.equal(unavailable.status,503);
  } finally {
    if (original === undefined) delete process.env.UPCLASS_DISCORD_INVITE; else process.env.UPCLASS_DISCORD_INVITE = original;
    server.close(); await once(server,"close");
  }
});
