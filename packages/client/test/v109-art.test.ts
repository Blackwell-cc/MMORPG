import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { SKILL_BY_ID } from "@upclass/shared/data/growth.ts";
import { skillArt, skillChrome, statChrome, v109Art } from "../src/art/ui/v109-art.ts";
import { SKILL_NODES } from "../src/logic/skill-tree.ts";

const dir = new URL("../public/art/v109/", import.meta.url);
const manifest = new URL("../../../art/proposals/growth-v109/manifest.json", import.meta.url);
type Asset = { file: string; status: string; sha256: string; codexId?: string; gameId?: string };
const assets: Record<string, Asset> = JSON.parse(readFileSync(manifest, "utf8")).assets;

test("V109 uses exactly the approved gameId images on the Warrior board", () => {
  const mapped = Object.values(assets).filter(a => a.gameId);
  assert.deepEqual(mapped.map(a => a.gameId).sort(), Object.keys(SKILL_NODES).sort());
  assert.equal(mapped.length, 11);
  for (const a of mapped) {
    assert.equal(SKILL_BY_ID.get(a.gameId!)?.codexId, a.codexId);
    assert.equal(skillArt(a.gameId!), "/art/v109/" + a.file);
  }
  assert.equal(skillArt("warrior.unknown"), undefined);
});

test("V109 client PNGs are byte-identical to approved art and exclude spare illustrations", () => {
  const shipped = Object.values(assets).filter(a => !a.codexId || a.gameId);
  const files = readdirSync(dir).filter(f => f.endsWith(".png"));
  assert.deepEqual(files.sort(), shipped.map(a => a.file).sort());
  for (const key of [...skillChrome, ...statChrome]) assert.equal(v109Art(key), "/art/v109/" + assets[key]!.file);
  assert.equal(files.length, 30);
  for (const a of shipped) {
    assert.equal(a.status, "approved");
    const hash = createHash("sha256").update(readFileSync(new URL(a.file, dir))).digest("hex");
    assert.equal(hash, a.sha256, a.file);
  }
});
