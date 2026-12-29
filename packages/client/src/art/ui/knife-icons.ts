import { PAIRS } from "@upclass/shared/data/assassin-pairs.ts";
const designs = {
  young: new URL("./knives/young.png",import.meta.url).href,
  wasp: new URL("./knives/wasp.png",import.meta.url).href,
  crystal: new URL("./knives/crystal.png",import.meta.url).href,
  pollen: new URL("./knives/pollen.png",import.meta.url).href,
  maple: new URL("./knives/maple.png",import.meta.url).href,
  slate: new URL("./knives/slate.png",import.meta.url).href,
  warden: new URL("./knives/warden.png",import.meta.url).href,
  oak: new URL("./knives/oak.png",import.meta.url).href,
  ember: new URL("./knives/ember.png",import.meta.url).href,
  solar: new URL("./knives/solar.png",import.meta.url).href,
  tower: new URL("./knives/tower.png",import.meta.url).href,
  camp: new URL("./knives/camp.png",import.meta.url).href,
  mill: new URL("./knives/mill.png",import.meta.url).href,
  amber: new URL("./knives/amber.png",import.meta.url).href,
  ring: new URL("./knives/ring.png",import.meta.url).href,
  wind: new URL("./knives/wind.png",import.meta.url).href,
  traveler: new URL("./knives/traveler.png",import.meta.url).href,
  tracker: new URL("./knives/tracker.png",import.meta.url).href,
  training: new URL("./knives/training.png",import.meta.url).href,
  wolf: new URL("./knives/wolf.png",import.meta.url).href,
  moon: new URL("./knives/moon.png",import.meta.url).href,
} satisfies Record<typeof PAIRS[number]["art"],string>;

export const knifeIcons = Object.fromEntries(PAIRS.flatMap(({id,art})=>[
  [id,designs[art]],[id+"-off",designs[art]]
]));
