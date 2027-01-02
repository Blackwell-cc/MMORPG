// (G7.217) The picture of a Soul Binder piece in every window is its own small file, not a drawing of the 34 MB rig
import { doc } from "./fake-page.ts";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { EQUIPMENT_ITEM_IDS } from "@upclass/shared/data/equipment.ts";

const { itemIcon } = await import("../src/ui/item-icon.ts");

test("G7.217 every Soul Binder piece: its own file under 60 KB at every size the windows use", () => {
  const ids = EQUIPMENT_ITEM_IDS.filter((id) => id.startsWith("sb-gear-"));
  assert.equal(ids.length, 65);
  for (const id of ids) {
    for (const [size, prefer] of [[64, 64], [34, 48], [96, undefined]] as const) {
      const icon = itemIcon(id, doc.createElement("div") as unknown as HTMLElement, size, "", prefer) as HTMLImageElement;
      assert.deepEqual([icon.src, icon.dataset.icon, icon.style.width], [`/art/soul-gear/${id}.png`, "art", `${size}px`], id);
    }
    assert.ok(statSync(new URL(`../public/art/soul-gear/${id}.png`, import.meta.url)).size < 60_000, id);
  }
});

test("G7.217 nothing that item-icon.ts loads reaches the rig", () => {
  const seen = new Set<string>(), todo = [fileURLToPath(new URL("../src/ui/item-icon.ts", import.meta.url))];
  for (let file = todo.pop(); file; file = todo.pop()) {
    if (seen.has(file) || !/\.(ts|mjs)$/.test(file) || !existsSync(file)) continue;
    seen.add(file);
    for (const m of readFileSync(file, "utf8").matchAll(/(?:from\s*|import\s*\(?\s*)["'](\.[^"']+)["']/g)) todo.push(resolve(dirname(file), m[1]!));
  }
  assert.ok(seen.size > 5);
  assert.deepEqual([...seen].filter((f) => /[\\/]art[\\/]soul[\\/](body\.ts|images\.mjs|rig[\\/])/.test(f)), []);
});
