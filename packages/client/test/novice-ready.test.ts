import assert from "node:assert/strict";
import { test } from "node:test";
import { noviceReady, NOVICE_PARTS } from "../src/art/world/novice-outfit.mjs";

test("a returning Novice with both clothes removed still waits for raster hands before caching its portrait", async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "Image");
  const requested: string[] = [];
  class FakeImage {
    onload?: () => void;
    set src(url: string) {
      requested.push(url);
      queueMicrotask(() => this.onload?.());
    }
  }
  Object.defineProperty(globalThis, "Image", { value: FakeImage, configurable: true });
  try {
    assert.equal(noviceReady(0), false);
    assert.ok(requested.some(url=>url.endsWith('/handRelaxLeft.png')));
    assert.equal(noviceReady(0, true), false);
    await new Promise<void>((resolve) => setImmediate(resolve));
    assert.equal(noviceReady(0, true), true);
    assert.equal(requested.length, NOVICE_PARTS.filter(k=>!k.startsWith('starter')).length);
    assert.ok(requested.some((url) => url.endsWith("/handGrip.png")));
    assert.ok(!requested.some((url) => /starter(Sword|Shield)\.png$/.test(url)));
  } finally {
    if (original) Object.defineProperty(globalThis, "Image", original);
    else Reflect.deleteProperty(globalThis, "Image");
  }
});
