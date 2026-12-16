// Use the shared layout after G9.23. Apply the preview overlay only on the original village.
import assert from "node:assert/strict";
import { TOWN_01 } from "../../packages/shared/src/data/town-01.ts";
import { withVillageGates, GATE_IDS, NEW_LINKS, EXTRA_PROPS } from "./town-gates.ts";

export const installed = TOWN_01.links.length !== 1;
if (!installed) {
  assert.equal(TOWN_01.props.length,1550);
  assert.equal(TOWN_01.links[0].id,"meadow-gate");
}
export const town = installed ? TOWN_01 : withVillageGates(TOWN_01);
assert.deepEqual(town.links.map(l=>l.id),GATE_IDS,"Incomplete or unexpected village gates");
assert.deepEqual(town.links.slice(1),NEW_LINKS);
assert.equal(town.props.length,1548);
for (const prop of EXTRA_PROPS) {
  assert.deepEqual(town.props.filter(p=>p.id===prop.id && p.x===prop.x && p.y===prop.y),[prop]);
}
