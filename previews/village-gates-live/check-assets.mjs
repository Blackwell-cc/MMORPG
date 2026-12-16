import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { GATE_NAMES, ADDITIONS } from "./town-gates.ts";

const root=new URL("../../",import.meta.url);
const bytes=(file,base=root)=>readFileSync(new URL(file,base));
const json=file=>JSON.parse(bytes(file));
export function checkAssets(town,installed,directions) {
  const layout=new URL("data/Town/village-gates.json",root);
  const expected=json(layout);
  const art=new URL(expected.art,layout);
  const manifest=json(art);
  assert.equal(new URL(manifest.layout,art).href,layout.href);
  assert.equal(manifest.status,"approved-layout");
  assert.equal(manifest.status,expected.status);
  assert.equal(manifest.selectedOn,expected.selectedOn);
  assert.equal(town.id,expected.mapId);
  for(const k of ["width","height","spawn"]) assert.deepEqual(town[k],expected[k]);
  assert.deepEqual(expected.gates.map(g=>g.direction),directions);
  assert.deepEqual(town.links,expected.gates.map(({name,direction,sprite,...link})=>{
    assert.equal(GATE_NAMES[link.id],name);
    assert(town.props.some(p=>p.id===sprite));
    return {...link,label:"ทางไป"+name};
  }));

  const base="packages/client/public/art/";
  const {sprites}=json(base+"v69/manifest.json");
  assert.deepEqual(manifest.items.map(i=>i.id),["gate",...ADDITIONS.map(s=>s.id)]);
  for (const item of manifest.items) {
    const image=bytes(item.file,art);
    assert.equal(createHash("sha256").update(image).digest("hex"),item.sha256,item.file);
    const spec=ADDITIONS.find(s=>s.id===item.id);
    if (spec) {
      for (const k of ["cell","anchor","worldWidth","colliders"]) {
        assert.deepEqual(item[k],spec[k],item.file+" "+k);
      }
      assert.deepEqual(town.defs[item.id].colliders,spec.colliders);
    }
    if (installed || !spec) {
      const game=sprites[item.id];
      assert(game,item.id);
      if(spec) for(const k in spec) assert.deepEqual(game[k],spec[k],item.id+" "+k);
      assert(image.equals(bytes(base+"v69/"+game.file)),item.file);
    }
  }
  const mini=bytes(manifest.minimap.file,art);
  assert.equal(createHash("sha256").update(mini).digest("hex"),manifest.minimap.sha256);
  if(installed) assert(mini.equals(bytes(base+"v71/map/town-01.webp")),"minimap");
  console.log(installed?"G9.23 installed":"G9.22 preview","· layout, sprites and minimap OK");
}
