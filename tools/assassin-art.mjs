import {build} from "esbuild";
import {readFile,writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {adaptWardrobe} from "../previews/archer-a-rig/wardrobe-bridge.mjs";
const root=fileURLToPath(new URL("../",import.meta.url));
await build({
  absWorkingDir:root, bundle:true, platform:"browser",format:"esm",target:"es2022",
  outfile:"packages/client/src/art/world/codex/assassin/assassin.mjs",
  banner:{js:"// Generated with node tools/assassin-art.mjs from G5.107. Edit the rig source, then rebuild."},
  stdin:{resolveDir:root,contents:`
    export {draw,load,pose,screen,stride,sets} from "./previews/assassin-rig/rig.mjs";
    export {strike,whirl,shadowStrike,doubleTurn,levelCut,focus,throwPose} from "./previews/assassin-rig/attack.mjs";
    export {trails,drawSlashes} from "./previews/assassin-rig/slash.mjs";`},
  plugins:[{name:"assassin-art",setup(b){
    b.onLoad({filter:/[\\/]warrior-rig-v99b[\\/]wardrobe\.mjs$/},async({path})=>({
      contents:adaptWardrobe(await readFile(path,"utf8")),loader:"js"
    }));
  }}]
});
