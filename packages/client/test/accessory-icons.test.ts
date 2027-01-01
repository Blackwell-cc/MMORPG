import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACCESSORY_ART, accessoryArt } from "../src/art/ui/accessory-icons.ts";
import { EXTRA_ITEM_ICONS, itemWorldArt, pickItemIcon, wornIconUrls } from "../src/art/ui/item-art.ts";

const catalogue = JSON.parse(readFileSync(new URL("../../../data/Item/accessories-v1/catalog.json", import.meta.url), "utf8")) as {
  items: { id: string; icon: string; stage: string }[];
};
const checked = JSON.parse(readFileSync(new URL("../../../art/final/accessories-v1/asset-check.json", import.meta.url), "utf8")) as {
  id: string; size: [number, number]; alphaBounds: [number, number, number, number]; bytes: number;
}[];

test("G7.194: all 26 new accessory IDs resolve the approved transparent icon on the ground and in every item slot", () => {
  const newItems = catalogue.items.filter(item => item.stage !== "existing");
  assert.equal(newItems.length, 26);
  assert.deepEqual(Object.keys(ACCESSORY_ART).sort(), newItems.map(item => item.id).sort());
  for (const item of newItems) {
    const expected = checked.find(row => row.id === item.id)!;
    const art = accessoryArt(item.id)!;
    assert.ok(art, item.id);
    const png = readFileSync(new URL(art.url));
    const source = readFileSync(new URL(`../../../art/final/accessories-v1/icons/${item.icon}`, import.meta.url));
    assert.deepEqual(png, source, item.id);
    assert.equal(png.toString("ascii", 1, 4), "PNG");
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [256, 256]);
    assert.equal(png[25], 6, `${item.id} must be RGBA`);
    assert.equal(png.length, expected.bytes);
    assert.equal(art.content, (expected.alphaBounds[3] - expected.alphaBounds[1]) / 256);
    for (const size of [32, 40, 48, 64]) {
      assert.deepEqual(pickItemIcon(item.id, size, 48), { kind: "art", url: art.url });
      assert.deepEqual(pickItemIcon(item.id, size, 64), { kind: "art", url: art.url });
    }
    assert.deepEqual(itemWorldArt(item.id), art);
    assert.ok(!Object.hasOwn(EXTRA_ITEM_ICONS, item.id), `${item.id} must not fall back to a nonexistent V93 asset`);
  }
  const ids = newItems.map(item => item.id);
  assert.equal(wornIconUrls([...ids, ...ids]).length, ids.length);
});

test("G7.194: original amber and four boss accessory URLs are preserved and unregistered IDs do not match", () => {
  const existingArt = {
    "ring.amber": /youngleaf\/icons\/amber\.png$/,
    "oakheart-sovereign-ring": /oakheart\/oakheart-sovereign-ring\.png$/,
    "guardian-pendant": /guardian\/guardian-pendant\.png$/,
    "fsq-ring": /queen-loot\/fsq-ring\.png$/,
    "wtfb-ring": /watchtower-loot\/icons\/ring\.png$/,
  };
  for (const [id, expected] of Object.entries(existingArt)) {
    assert.equal(accessoryArt(id), undefined);
    const original = pickItemIcon(id, 48);
    assert.equal(original.kind, "art", id);
    if (original.kind === "art") {
      assert.match(original.url, expected, id);
      assert.equal(itemWorldArt(id)?.url, original.url);
    }
  }
  assert.equal(accessoryArt(undefined), undefined);
  assert.equal(accessoryArt("toString"), undefined);
  assert.deepEqual(pickItemIcon("acc-unregistered", 48, undefined, () => false), { kind: "fallback" });
  assert.equal(itemWorldArt("acc-unregistered"), undefined);
});
