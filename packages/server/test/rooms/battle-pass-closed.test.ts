// (G15.85) Without a start date the Battle Pass stays out of sight: no state on joining, no answer to its messages.
// The reward table is still a draft, so a release must not show it before the owner picks the rewards and the date.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../../src/app.ts";
import { speciesOf } from "../../src/guild/guild-offers.ts";
import { resetFieldRoomConfig } from "../../src/rooms/config.ts";
import { tempSaves } from "../persistence/temp-save.ts";
import { bootFreePort } from "./boot-free-port.ts";
import { join, makeRoom, sendAndWait, sleep, until } from "./helpers.ts";

const DAY = 86_400_000, THAI = 7 * 3_600_000;
const thisMonday = () => {
  const day = Math.floor((Date.now() + THAI) / DAY);
  return new Date((day - ((day + 3) % 7)) * DAY - THAI).toISOString();
};

for (const open of [false, true]) {
  test(open ? "with a start date the room shows the pass" : "without a start date nobody is told about the pass", async (t) => {
    const previous = process.env.UPCLASS_BATTLE_PASS_START;
    if (open) process.env.UPCLASS_BATTLE_PASS_START = thisMonday();
    else delete process.env.UPCLASS_BATTLE_PASS_START;
    t.after(() => {
      if (previous === undefined) delete process.env.UPCLASS_BATTLE_PASS_START;
      else process.env.UPCLASS_BATTLE_PASS_START = previous;
    });
    const server = await bootFreePort(createServer(tempSaves(t).open({ sqlite: { checkpointWorker: false } })));
    try {
      const { room } = await makeRoom(server, { slimes: [], spawn: { x: 1000, y: 800 } });
      const player = await join(server, room, `battle-pass-${open}`, "PassLooker");
      const seen: { availability: string }[] = [];
      player.sdk.onMessage("battlePassState", (e: { availability: string }) => seen.push(e));
      for (const action of ["status", "claim-all", "premium"]) await sendAndWait(room, player, "battlePassAction", { action });
      if (open) {
        await until(() => seen.length >= 3, "answers");
        assert.ok(seen.every((e) => e.availability === "active"));
      } else {
        await sleep(150);
        assert.deepEqual(seen, []);
      }
    } finally {
      resetFieldRoomConfig();
      await server.cleanup();
      await server.shutdown();
    }
  });
}

test("one kind of monster counts once for the species missions, whatever its level", () => {
  assert.equal(speciesOf("hollow.wc-crown.72"), speciesOf("hollow.wc-crown.75"));
  assert.notEqual(speciesOf("hollow.wc-crown.72"), speciesOf("hollow.wc-shard.60"));
});
