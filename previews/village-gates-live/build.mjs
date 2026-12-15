import {readFileSync,writeFileSync} from "node:fs";
import {stripTypeScriptTypes} from "node:module";
import {TOWN_01} from "../../packages/shared/src/data/town-01.ts";
import {PLAYER} from "../../packages/shared/src/data/player.ts";
import {FIELD_MONSTER_TYPE_IDS,MONSTER_TYPES} from "../../packages/shared/src/data/slime.ts";
import {ADDITIONS,withVillageGates} from "./town-gates.ts";
import {fieldRange} from "./paint-village.ts";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const m=JSON.parse(read("../../packages/client/public/art/v69/manifest.json"));
const town=withVillageGates(TOWN_01);
const sprites={...m.sprites,...Object.fromEntries(ADDITIONS.map(s=>[s.id,s]))};
const data={town, sprites, tiles:m.tiles, actors:m.actors, cast:m.cast, player:PLAYER,
  field:fieldRange(FIELD_MONSTER_TYPE_IDS,MONSTER_TYPES)};
function localTS(file){
  return stripTypeScriptTypes(read(file)).replace(/^import .*$/gm,"").replace(/^export /gm,"");
}
const source="// Local preview snapshot. Rebuild with node previews/village-gates-live/build.mjs\n"+
  "const sceneData="+JSON.stringify(data)+";\n"+
  localTS("../../packages/shared/src/rules/collision.ts")+"\n"+localTS("paint-village.ts");
const out=source.replace(/[ \t]+$/gm,"").trimEnd()+"\n";
if(process.argv.includes("--check")){
  if(read("snapshot.js").replaceAll("\r\n","\n").trimEnd()!==out.replaceAll("\r\n","\n").trimEnd())throw Error("Refresh snapshot.js");
}else writeFileSync(new URL("snapshot.js",import.meta.url),out);
console.log("Snapshot",town.props.length,"props,",data.tiles.length,"tiles, field",data.field);
