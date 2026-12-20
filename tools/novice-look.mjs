// Bake the picker image from the same joints and clothing used in the live game.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {noviceLayers,noviceHands} from '../packages/client/src/art/world/novice-outfit.mjs';
import {draw} from '../packages/client/src/art/world/codex/mage/mage.mjs';
import {evaluate} from '../packages/client/src/art/world/codex/warrior-v99g/warrior-rig-v99b/motion.mjs';
const require=createRequire(new URL('../previews/npc-motion-v71/package.json',import.meta.url));
const {createCanvas,loadImage,Path2D}=require('@napi-rs/canvas');globalThis.Path2D=Path2D;
const root=fileURLToPath(new URL('../',import.meta.url));
const img=Object.fromEntries(await Promise.all(Object.entries({
 face:'art/final/warrior-v8/idle.png',parts:'art/raw/warrior-v2/rig.png',shield:'art/final/items-v93/png/azure-wolf-shield.png',
}).map(async([k,p])=>[k,await loadImage(root+p)])));
const kit={head:'none',body:'armor',legs:'linen','right-hand':'blade','left-hand':'shield'};
const out=root+'packages/client/public/art/novice-b/';mkdirSync(out,{recursive:true});
const c=createCanvas(388,524),ctx=c.getContext('2d');
draw(ctx,{...img,outfit03:noviceLayers(undefined,0,true)},'warrior',kit,evaluate('idle',0),194,498,1,1);
ctx.save();ctx.translate(194,498);noviceHands(ctx,evaluate('idle',0));ctx.restore();
const png=c.toBuffer('image/png');writeFileSync(out+'portrait.png',png);
writeFileSync(out+'source.json',JSON.stringify({task:'G7.88',approvedConcept:'art/concepts/novice-starter-v1/options.png option B',method:'Native joint-local wardrobe on the approved Warrior V99g rig; same painter as live game',generatedBy:'node tools/novice-look.mjs',size:[388,524],alpha:true,sha256:createHash('sha256').update(png).digest('hex'),statBonuses:'none; underlying starter clothes',face:'art/final/warrior-v8/idle.png'},null,2)+'\n');
console.log(out+'portrait.png');
