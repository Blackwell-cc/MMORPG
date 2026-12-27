import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("G9.51 · meadow gates and paths match the eight approved assets and SHA-256 hashes; the minimap is the G9.109 one", () => {
  const source = new URL("../../../art/final/meadow-gates-live/", import.meta.url);
  const art = new URL("../public/art/", import.meta.url);
  const manifest = JSON.parse(readFileSync(new URL("manifest.json", source), "utf8"));
  assert.equal(manifest.status, "approved");
  assert.equal(manifest.map, "meadow-01");
  const gates = ["south", "west", "east", "north", "path-south", "path-west", "path-east", "path-glade"];
  const files = [...gates.map((name) => name + ".webp"), "meadow-01.webp"];
  assert.deepEqual(Object.keys(manifest.files).sort(), files.sort());
  for (const file of files) {
    if (file === "meadow-01.webp") continue; // (G9.109) ภาพแผนที่ชุดนี้ถูกแทนด้วยภาพพื้นละเอียด ผังและประตูเดิม
    const path = "v64/gates/" + file;
    const bytes = readFileSync(new URL(path, art));
    assert.equal(createHash("sha256").update(bytes).digest("hex"), manifest.files[file], path);
    assert.ok(bytes.equals(readFileSync(new URL(file, source))), path);
  }
  const map = JSON.parse(readFileSync(new URL("v71/map/manifest.json", art), "utf8"));
  const entry = map.maps["meadow-01"];
  assert.match(entry.source, /^G9\.109 /);
  assert.equal(readFileSync(new URL("v71/map/" + entry.file, art)).length, entry.bytes, "minimap bytes match the game manifest");
});
