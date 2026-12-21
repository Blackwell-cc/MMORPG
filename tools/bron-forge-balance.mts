// G8.10 · node --import tsx tools/bron-forge-balance.mts
// Expected solo sales in meadow-01. Rates are scenarios including travel and sales, not telemetry.
import { FORGE_MAX, forgeStep } from "../packages/shared/src/data/forge.ts";
import { ITEM } from "../packages/shared/src/data/items.ts";
import { sellPriceAt } from "../packages/shared/src/data/shop.ts";
import { MONSTER_TYPES, SLIME_LEAF, FIELD_SLIME_COUNT } from "../packages/shared/src/data/slime.ts";
import { YOUNGLEAF_SITES } from "../packages/shared/src/data/youngleaf.ts";

const sites = [...Array<string>(FIELD_SLIME_COUNT).fill(SLIME_LEAF.typeId), ...YOUNGLEAF_SITES.map((s) => s.typeId)];
const rock = ITEM.shellShard,
  dust = ITEM.spores;
let gross = 0,
  retained = 0,
  rocks = 0,
  spores = 0;
for (const type of sites) {
  // rollDrops picks one unit of the rarest hit. Stable order breaks ties.
  let remaining = 1;
  for (const row of [...MONSTER_TYPES[type]!.drops].sort((a, b) => a.chance - b.chance)) {
    const p = (remaining * row.chance) / sites.length;
    remaining *= 1 - row.chance;
    const value = p * (sellPriceAt("town-buyer", row.itemTypeId) ?? 0);
    gross += value;
    if (row.itemTypeId === rock) rocks += p;
    else if (row.itemTypeId === dust) spores += p;
    else retained += value;
  }
}

const round = (v: number) => Math.round(v * 100) / 100;
const base = 480;
console.table(
  [300, base, 720].map((kills) => ({
    kills,
    sellAll: round(gross * kills),
    keepMaterials: round(retained * kills),
    shells: round(rocks * kills),
    spores: round(spores * kills),
  })),
);

// On failure, pay again and recover any lost levels. cost[i] is the expected
// cost to go from +i to +(i+1), including all recoveries en route.
const steps = Array.from({ length: FORGE_MAX }, (_, i) => forgeStep(i)!);
function cumulative(price: (step: (typeof steps)[number]) => number) {
  const cost: number[] = [];
  let total = 0;
  return steps.map((step, i) => {
    const p = step.chance / 100;
    if (p <= 0 || p > 1 || step.failure < 0 || step.failure > i) throw Error("invalid forge step");
    const recovery = cost.slice(step.failure).reduce((sum, x) => sum + x, 0);
    const expected = (price(step) + (1 - p) * recovery) / p;
    cost.push(expected);
    total += expected;
    return round(total);
  });
}
const tries = cumulative(() => 1);
const fees = cumulative((s) => s.coins);
const material = (id: string) => cumulative((s) => s.materials.find((m) => m.id === id)?.qty ?? 0);
const shells = material(rock),
  dusts = material(dust);
console.table(
  steps.map((s, i) => ({
    target: s.target,
    chance: s.chance,
    fee: s.coins,
    attempts: tries[i],
    coins: fees[i],
    shells: shells[i],
    spores: dusts[i],
    feeHours: round(fees[i]! / (base * retained)),
  })),
);
