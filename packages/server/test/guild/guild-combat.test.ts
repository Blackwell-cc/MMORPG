import { test } from "node:test";
import assert from "node:assert/strict";
import { C2S } from "@upclass/shared";
import { createServer } from "../../src/app.ts";
import { createDurableServices } from "../../src/persistence/index.ts";
import { bootFreePort } from "../rooms/boot-free-port.ts";
import { join, makeRoom, newRequestId, sendAndWait } from "../rooms/helpers.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { setBoard } from "./kills.ts";

test("G11.7 actual Colyseus monster kills advance the guild hunt once", async () => {
  const services = createDurableServices(":memory:");
  const server = await bootFreePort(createServer(services));
  try {
    const { room } = await makeRoom(server, {
      slimes: [{ x: 1100, y: 800 }],
      spawn: { x: 1000, y: 800 },
    });
    const a = await join(server, room, "guild-hunter", "Hunter");
    const id = room.state.players.get(a.sessionId)!.id;
    const g = services.save.guilds;
    assert.equal(
      g.create(
        id,
        { name: "Hunters", description: "", emblem: "leaf", color: "#23574a" },
        Date.now(),
      ).ok,
      true,
    );
    const guildId = g.membership(id)!.id;
    setBoard(g, guildId, Date.now(), ["hunt"]); // the board is drawn by guild id, which is new every run
    const card = () => g.quests(guildId, Date.now())!.cards.find((c) => c.kind === "hunt")!;
    assert.deepEqual([card().kind, card().state], ["hunt", "offered"]);
    assert.equal(g.takeCard(id, card().id, Date.now()).ok, true);
    for (let i = 0; i < 12 && room.monster("slime-1")!.state.hp > 0; i++) {
      const m = room.monster("slime-1")!.state;
      await sendAndWait(room, a, C2S.attack, {
        requestId: newRequestId(),
        kind: "basic",
        aimX: m.x,
        aimY: m.y,
      });
      room.advance(450);
    }
    assert.equal(room.monster("slime-1")!.state.hp, 0);
    assert.equal(card().count, 1);
    await room.settleSaves();
  } finally {
    resetFieldRoomConfig();
    await server.shutdown();
    await services.save.close();
  }
});
