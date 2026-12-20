import fs from "node:fs";import path from "node:path";import crypto from "node:crypto";
const source=process.env.UPCLASS_PREVIEW_SOURCE||"D:/upclass-wt/first-quest-1051";
const here=path.dirname(new URL(import.meta.url).pathname.replace(/^\/(.:)/,"$1"));
const entries=[
["game-window.css","packages/client/src/ui/quest-offer.css"],
["assets/village.jpg","coord/first-quest-1051/guild.jpg"],
["assets/hp-s.png","packages/client/public/art/v93-extra/hp-s.png"],
["assets/mp-s.png","packages/client/public/art/v93-extra/mp-s.png"],
["assets/jelly.png","packages/client/public/art/v93/items/ui/jelly-48@2x.png"],
["assets/hud-icons.png","packages/client/public/art/v62/hud/icons.png"],
["assets/monsters.png","packages/client/public/art/youngleaf/concepts.png"],
["assets/ledger.png","packages/client/public/art/v71/quest/ledger.png"],
["assets/close.png","packages/client/public/art/v71/quest/close.png"],
["assets/guild-crest.png","packages/client/public/art/v71/quest/guild-crest.png"],
["assets/Prompt-Medium.ttf","packages/client/public/art/v62/fonts/Prompt-Medium.ttf"],
["assets/Prompt-SemiBold.ttf","packages/client/public/art/v62/fonts/Prompt-SemiBold.ttf"]];
const assets=entries.map(([dest,src])=>{const from=path.join(source,src),to=path.join(here,dest);fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);const bytes=fs.readFileSync(to);return{file:dest,source:src,bytes:bytes.length,sha256:crypto.createHash("sha256").update(bytes).digest("hex")};});
fs.writeFileSync(path.join(here,"assets-manifest.json"),JSON.stringify({sourceCommit:"d39daa93",sourceCheckout:source,assets},null,2)+"\n");console.log("Copied unchanged game assets: "+assets.length);
