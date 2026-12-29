import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { BOOST_KINDS, boostId } from "@upclass/shared/boosts.ts";
import { pickItemIcon } from "../src/art/ui/item-art.ts";

test("G7.137 both bound and tradeable boost items use the approved special-frame scrolls", () => {
  const read = (relative: string) => readFileSync(new URL(relative, import.meta.url));
  const manifest = JSON.parse(read("../../../previews/buff-scrolls/manifest.json").toString()) as {
    status: string; icons: { kind: string; file: string; sha256: string }[];
  };
  assert.equal(manifest.status, "owner-approved");
  for (const kind of BOOST_KINDS) {
    const file = `${kind}.png`;
    const expected = { kind: "art", url: `/art/boosts/${file}?v=137` };
    for (const bound of [true, false]) {
      assert.deepEqual(pickItemIcon(boostId(kind, bound), 48), expected);
      assert.deepEqual(pickItemIcon(boostId(kind, bound), 64), expected);
    }
    const icon = read("../public/art/boosts/" + file);
    assert.equal(icon.readUInt32BE(16), 128);
    assert.equal(icon.readUInt32BE(20), 128);
    assert.equal(createHash("sha256").update(icon).digest("hex"), manifest.icons.find(entry => entry.kind === kind)?.sha256);
    assert.deepEqual(icon, read("../../../previews/daily-login-reward/demo-assets/" + file));
  }
});
