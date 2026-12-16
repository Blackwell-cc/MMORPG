// Build a local overlay for review. No writes inside the repo's real packages/.
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {ADDITIONS} from "./town-gates.ts";
const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,"../..");
const output=path.join(here,"handoff");
const read=f=>fs.readFileSync(path.join(root,f),"utf8").replaceAll("\r\n","\n");
if (fs.existsSync(path.join(root,"packages/shared/src/data/town-gates.ts")) || read("packages/shared/src/data/town-01.ts").includes("withVillageGates")) {
  const { installed } = await import("./layout.mjs");
  if (!installed) throw Error("Partial installation. Check G9.23 before continuing.");
  await import("./check.mjs");
  console.log("G9.23 already installed. No files written.");
} else {
  prepare();
}

function prepare() {
const changes=new Map();
function edit(file,...steps){
  let text=read(file);
  for(const [a,b] of steps){
    if(text.split(a).length!==2)throw Error("Expected one matching source block in "+file+" at "+a);
    text=text.replace(a,()=>b);
  }
  changes.set(file,text);
}
const shared="packages/shared/src/data/";
const world="packages/client/src/art/world/";
const art="packages/client/public/art/v69/";
changes.set(shared+"town-gates.ts",read("previews/village-gates-live/town-gates.ts").replace("@upclass/shared/data/maps.ts","./maps.ts"));
changes.set(world+"paint-village.ts",read("previews/village-gates-live/paint-village.ts"));
const townFile=shared+"town-01.ts";
const town=read(townFile);
if(!town.trimEnd().endsWith("};"))throw Error("Recheck town-01.ts");
edit(townFile,["import type { MapLayout, PropDef }", 'import { withVillageGates } from "./town-gates.ts";\nimport type { MapLayout, PropDef }'],
  ["export const TOWN_01_DEFS: Readonly<Record<string, PropDef>> = TOWN_V69_DEFS;", "const BASE_DEFS: Readonly<Record<string, PropDef>> = TOWN_V69_DEFS;"],
  ["export const TOWN_01: MapLayout = {","export const TOWN_01: MapLayout = withVillageGates({"],
  ["defs: TOWN_01_DEFS,","defs: BASE_DEFS,"],
  ["  ],\n};","  ],\n});\n\nexport const TOWN_01_DEFS = TOWN_01.defs!;"]);

// Keep original renderer timing and use its world transform exactly once in each pass.
const floor=`    const village = this.layout?.id === "town-01" ? this.layout : undefined;
    let gatePlayer: {x:number;y:number;level:number} | undefined;
    if (village) {
      for (const p of this.players.values()) {
        if (p.isSelf) { gatePlayer = { x:p.wx, y:p.wy, level:p.level }; break; }
      }
      if (gatePlayer) paintVillage(ctx, "floor", village.links ?? [], view, gatePlayer, zoom, (REDUCED_MOTION?.matches ?? CALM) ? 0 : now, VILLAGE_RANGES);
    }`;
const labels=`    if (village && gatePlayer) {
      ctx.save();
      ctx.scale(1 / UNIT, 1 / UNIT);
      paintVillage(ctx, "sign", village.links ?? [], view, gatePlayer, zoom, 0, VILLAGE_RANGES);
      ctx.restore();
    }`;
const importLine='import { MONSTER_TYPES } from "@upclass/shared/data/slime.ts";';
edit(world+"world.ts",
  [importLine,'import { FIELD_MONSTER_TYPE_IDS, MONSTER_TYPES } from "@upclass/shared/data/slime.ts";\nimport { fieldRange, paintVillage } from "./paint-village.ts";'],
  ["    this.drawWalkMarkers(ctx, view, now);","    this.drawWalkMarkers(ctx, view, now);\n"+floor],
  ["    this.drawTownTags(ctx, view, now);","    this.drawTownTags(ctx, view, now);\n"+labels],
  ["    for (const t of tags) {",'    for (const t of tags) {\n      if (this.layout.id === "town-01" && t.linkId === "meadow-gate") continue;']);
changes.set(world+"world.ts",changes.get(world+"world.ts")+
  '\n// Only confirmed monster data is shown in the game.\nconst VILLAGE_RANGES = { "meadow-gate": fieldRange(FIELD_MONSTER_TYPE_IDS, MONSTER_TYPES) };\n');

const manifest=JSON.parse(read(art+"manifest.json"));
for(const spec of ADDITIONS) {
  if(manifest.sprites[spec.id])throw Error("Already installed: "+spec.id);
  const source=path.join(root,"art/final/village-gates-live",path.basename(spec.file));
  changes.set(art+spec.file,fs.readFileSync(source));
  manifest.sprites[spec.id]={...spec,layout:"row",frames:1,frameMs:[0],faces:"none",keys:{},status:"proposal",source:"UPCLASS Online G9.22"};
}
changes.set(art+"manifest.json",JSON.stringify(manifest,null,2)+"\n");
changes.set("packages/client/public/art/v71/map/town-01.webp",fs.readFileSync(path.join(root,"art/final/village-gates-live/town-01.webp")));
const ids='["meadow-gate", "amber-gate", "camp-gate", "steps-gate"]';
const expected='assert.deepEqual(TOWN_01.links!.map((l) => l.id), '+ids+');';
edit("packages/shared/test/rules/town-01.test.ts",
  ["assert.equal(TOWN_01.props.length, 1550);","assert.equal(TOWN_01.props.length, 1548);"],
  ['assert.equal(TOWN_01.links?.length, 1, "ทางออกใต้ของลาน v68 ถูกยกเลิก");',expected+`
  assert.deepEqual(TOWN_01.links!.map(l=>l.to), ["meadow-01",null,null,null]);
  for (const l of TOWN_01.links!) {
    assert.ok(fromSpawn.near(l.x,l.y,l.radius-R), l.id);
    assert.ok(!isBlocked(TOWN,l.arrive.x,l.arrive.y,R));
    assert.ok(Math.hypot(l.x-l.arrive.x,l.y-l.arrive.y)>l.radius+R);
  }`]);
for(const name of ["cross-room","links"]) {
  const test="packages/server/test/world/"+name+".test.ts";
  const key='assert.deepEqual(TOWN_01.links!.map((l) => l.id), ["meadow-gate"]';
  edit(test,[key,expected+'\n  assert.deepEqual(TOWN_01.links!.filter(l=>l.to!==null).map((l) => l.id), ["meadow-gate"]']);
}

if(fs.existsSync(output))throw Error("handoff already exists. Keep or rename the previous output before rebuilding.");
fs.mkdirSync(output);
for(const [file,data] of changes){
  const dest=path.join(output,file);
  fs.mkdirSync(path.dirname(dest),{recursive:true});
  fs.writeFileSync(dest,data,{flag:"wx"});
}
console.log("Local overlay only:",output,changes.size,"files");
}
