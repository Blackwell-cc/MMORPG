// G7.194 · Approved accessory PNGs from art/final/accessories-v1.
// Vite resolves each literal URL; the measured content is the alpha height / 256.
export const ACCESSORY_ART: Readonly<Record<string, { url: string; content: number }>> = {
  "acc-maple-fang": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-maple-fang.png", import.meta.url).href, content: 224 / 256 },
  "acc-crystal-prism": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-crystal-prism.png", import.meta.url).href, content: 224 / 256 },
  "acc-warden-core": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-warden-core.png", import.meta.url).href, content: 224 / 256 },
  "acc-stairs-tree-ring": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-stairs-tree-ring.png", import.meta.url).href, content: 157 / 256 },
  "acc-tower-wing": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-tower-wing.png", import.meta.url).href, content: 224 / 256 },
  "acc-caravan-wheel": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-caravan-wheel.png", import.meta.url).href, content: 224 / 256 },
  "acc-mill-wheat": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-mill-wheat.png", import.meta.url).href, content: 224 / 256 },
  "acc-amber-root": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-amber-root.png", import.meta.url).href, content: 140 / 256 },
  "acc-pollen-bell": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-pollen-bell.png", import.meta.url).href, content: 224 / 256 },
  "acc-wind-compass": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-wind-compass.png", import.meta.url).href, content: 162 / 256 },
  "acc-pine-bell": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-pine-bell.png", import.meta.url).href, content: 224 / 256 },
  "acc-plum-stone": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-plum-stone.png", import.meta.url).href, content: 224 / 256 },
  "acc-eclipse-moon": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-eclipse-moon.png", import.meta.url).href, content: 224 / 256 },
  "acc-storm-seal": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-storm-seal.png", import.meta.url).href, content: 222 / 256 },
  "acc-sun-stone": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-sun-stone.png", import.meta.url).href, content: 224 / 256 },
  "acc-wildwood-heart": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-wildwood-heart.png", import.meta.url).href, content: 224 / 256 },
  "acc-ember-core": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-ember-core.png", import.meta.url).href, content: 160 / 256 },
  "acc-iron-spiral": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-iron-spiral.png", import.meta.url).href, content: 157 / 256 },
  "acc-spirit-anchor": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-spirit-anchor.png", import.meta.url).href, content: 224 / 256 },
  "acc-frost-salt": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-frost-salt.png", import.meta.url).href, content: 224 / 256 },
  "acc-shadow-veil": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-shadow-veil.png", import.meta.url).href, content: 187 / 256 },
  "acc-winter-vortex": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-winter-vortex.png", import.meta.url).href, content: 224 / 256 },
  "acc-whitecrown": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-whitecrown.png", import.meta.url).href, content: 224 / 256 },
  "acc-jade-sky": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-jade-sky.png", import.meta.url).href, content: 221 / 256 },
  "acc-cloudwing": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-cloudwing.png", import.meta.url).href, content: 224 / 256 },
  "acc-dawnstream": { url: new URL("../../../../../art/final/accessories-v1/icons/acc-dawnstream.png", import.meta.url).href, content: 176 / 256 },
};

export function accessoryArt(itemTypeId: string | undefined): { url: string; content: number } | undefined {
  return itemTypeId && Object.hasOwn(ACCESSORY_ART, itemTypeId) ? ACCESSORY_ART[itemTypeId] : undefined;
}

