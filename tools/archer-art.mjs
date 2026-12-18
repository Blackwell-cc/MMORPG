// Export the approved G5.30 rig without the training UI or the local hunt server.
import {build} from "esbuild";
import {readFile,writeFile} from "node:fs/promises";
import {fileURLToPath} from "node:url";
import {adaptWardrobe} from "../previews/archer-a-rig/wardrobe-bridge.mjs";
const root=fileURLToPath(new URL("../",import.meta.url));
await build({
  absWorkingDir:root, bundle:true, platform:"browser",format:"esm",target:"es2022",
  outfile:"packages/client/src/art/world/codex/archer/archer.mjs",
  banner:{js:"// Generated with node tools/archer-art.mjs from Archer G5.30. Edit the rig source, then rebuild."},
  stdin:{resolveDir:root,contents:`
    export {actor,prepare,defaults} from "./previews/archer-a-rig/rig.mjs";
    export {player,arrow} from "./previews/archer-a-rig/archery.mjs";
    export {release,wake,strike} from "./previews/archer-a-rig/white-arrow.mjs";
    export {skeleton} from "./previews/archer-field/motion.mjs";`},
  plugins:[{name:"archer-art",setup(b){
    b.onLoad({filter:/[\\/]warrior-rig-v99b[\\/]wardrobe\.mjs$/},async({path})=>({
      contents:adaptWardrobe(await readFile(path,"utf8")),loader:"js"
    }));
  }}]
});
// A transparent idle for the picker, naming screen and AUTO.
const {createCanvas,img,requireTools,dir}=await import("../previews/archer-a-rig/io.mjs");
globalThis.document={createElement:()=>createCanvas(4,4)};
const {actor,defaults,prepare}=await import("../packages/client/src/art/world/codex/archer/archer.mjs");
const {loadImage}=requireTools("@napi-rs/canvas");
for(const k of ["hunter","mantles"])img[k]=await loadImage(dir+k+".png");
img.tailor=prepare(img,"forest");
const cv=createCanvas(388,524);
actor(cv.getContext("2d"),img,"archer",defaults.archer,192,498,1,1,false);
await writeFile(root+"packages/client/playtest/archer.png",cv.toBuffer("image/png"));
