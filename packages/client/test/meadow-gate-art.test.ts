import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("G9.51 · meadow gates, paths and minimap match all nine approved assets and SHA-256 hashes", () => {
  const source = new URL("../../../art/final/meadow-gates-live/", import.meta.url);
  const art = new URL("../public/art/", import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL("manifest.json", source), "utf8"));
  assert.equal(manifest.status, "approved");
  assert.equal(manifest.map, "meadow-01");
  const gates = ["south", "west", "east", "north", "path-south", "path-west", "path-east", "path-glade"];
  const files = [...gates.map((name) => name + ".webp"), "meadow-01.webp"];
  assert.deepEqual(Object.keys(manifest.files).sort(), files.sort());
  for (const file of files) {
    const path = (file === "meadow-01.webp" ? "v71/map/" : "v64/gates/") + file;
    const bytes = readFileSync(new URL(path, art));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), manifest.files[file], path);
    assert.ok(bytes.equals(readFileSync(new URL(file, source))), path);
  }
});
