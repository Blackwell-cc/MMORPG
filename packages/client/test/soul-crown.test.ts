import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync } from "node:fs";
import { DEFAULT_FASHION, NEW_YEAR_ANTLERS, SOUL_CROWN, fashionGear, fashionItem, fashionToggle } from "@upclass/shared/fashion.ts";
import { ITEM, isCharacterBound } from "@upclass/shared/data/items.ts";
import { FOREST_GEAR, antlersOn, fieldCodes, lookBits, meadowHatOn, soulCrownOn } from "../src/logic/warrior-look.ts";
import { pickItemIcon } from "../src/art/ui/item-art.ts";

test("Soul Crown is visual-only and uses its own icon and head digit",()=>{
  assert.equal(fashionItem(SOUL_CROWN)?.stats,undefined);
  assert.equal(isCharacterBound(SOUL_CROWN),true);
  assert.equal(pickItemIcon(SOUL_CROWN,48).kind,"art");
  assert.ok(existsSync(new URL("../public/art/fashion/soul-crown-icon.webp",import.meta.url)));
  assert.ok(existsSync(new URL("../public/art/fashion/soul-crown.webp",import.meta.url)));
  const gear={head:ITEM.leatherCap,"fashion-head":SOUL_CROWN};
  for(const role of ["novice","warrior","mage","archer","assassin","cleric"] as const){
    const shown=lookBits(fashionGear(gear,DEFAULT_FASHION,role));
    assert.ok(soulCrownOn(shown));
    assert.equal(antlersOn(shown),false);
    assert.equal(meadowHatOn(shown),undefined);
    assert.equal(soulCrownOn(lookBits(fashionGear(gear,fashionToggle(DEFAULT_FASHION,"fashion-head"),role))),false);
  }
  const antlers=lookBits({head:NEW_YEAR_ANTLERS});
  assert.ok(antlersOn(antlers));
  assert.equal(soulCrownOn(antlers),false);
  for(const id of [ITEM.oakGuard,ITEM.sporeSage,ITEM.rangerLeaf]) assert.equal(meadowHatOn(lookBits({head:id})),id);
  for(const [index,item] of FOREST_GEAR.entries()){
    if(item.slot==="head")continue;
    const bits=lookBits({head:SOUL_CROWN,[item.slot]:item.id});
    assert.ok(soulCrownOn(bits),item.id);
    assert.ok(fieldCodes[index]!.matches(bits),item.id);
  }
});
