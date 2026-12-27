import assert from "node:assert/strict";
import { test } from "node:test";
import { playerAt, type ContextPlayer } from "../src/logic/player-context.ts";

const friend: ContextPlayer = { playerId: "friend-id", name: "Mira", level: 10, x: 200, y: 300, self: false };

test("G11.42 picks a player by body or feet and ignores unrelated ground", () => {
  assert.equal(playerAt({ x: 200, y: 172 }, [friend]), friend);
  assert.equal(playerAt({ x: 215, y: 288 }, [friend]), friend);
  assert.equal(playerAt({ x: 245, y: 288 }, [friend]), undefined);
  assert.equal(playerAt({ x: 200, y: 320 }, [friend]), undefined);
});

test("G11.42 uses frontmost rendered player, never the local player", () => {
  const front = { ...friend, playerId: "front-id", y: 310 };
  assert.equal(playerAt({ x: 200, y: 270 }, [front, friend])?.playerId, "front-id");
  assert.equal(playerAt({ x: 200, y: 270 }, [friend, { ...front, self: true }]), undefined);
  assert.equal(playerAt({ x: 200, y: 270 }, [{ ...friend, self: true }]), undefined);
});
