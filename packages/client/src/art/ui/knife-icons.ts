import { PAIRS } from "@upclass/shared/data/assassin-pairs.ts";
const designs = {
  young: new URL("./knives/young.svg",import.meta.url).href,
  wasp: new URL("./knives/wasp.svg",import.meta.url).href,
  crystal: new URL("./knives/crystal.svg",import.meta.url).href,
  pollen: new URL("./knives/pollen.svg",import.meta.url).href,
  maple: new URL("./maple-dagger.svg",import.meta.url).href,
  slate: new URL("./knives/slate.svg",import.meta.url).href,
  warden: new URL("./knives/warden.svg",import.meta.url).href,
  oak: new URL("./knives/oak.svg",import.meta.url).href,
  ember: new URL("./knives/ember.svg",import.meta.url).href,
  solar: new URL("./knives/solar.svg",import.meta.url).href,
  tower: new URL("./knives/tower.svg",import.meta.url).href,
  camp: new URL("./knives/camp.svg",import.meta.url).href,
  mill: new URL("./knives/mill.svg",import.meta.url).href,
  amber: new URL("./knives/amber.svg",import.meta.url).href,
} satisfies Record<typeof PAIRS[number]["art"],string>;

export const knifeIcons = Object.fromEntries(PAIRS.flatMap(({id,art})=>[
  [id,designs[art]],[id+"-off",designs[art]]
]));
