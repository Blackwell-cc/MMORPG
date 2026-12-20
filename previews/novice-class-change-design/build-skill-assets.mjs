import {createRequire} from 'node:module';
import {copyFileSync,readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const source=process.argv[2]||'D:/upclass-wt/novice-starter-outfit';
const out=fileURLToPath(new URL('./assets/',import.meta.url));
const require=createRequire(source+'/previews/npc-motion-v71/package.json');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const files=[];
function record(file,from,note){files.push({file,source:from,note,sha256:createHash('sha256').update(readFileSync(out+file)).digest('hex')})}
for(const id of ['sweep','bash','guard']){const path='packages/client/public/art/v109/skill-'+id+'.png',file='skill-'+id+'.png';copyFileSync(source+'/'+path,out+file);record(file,path,'Existing Warrior game icon, unchanged')}
const path='packages/client/public/art/archer-skills/board.png',atlas=await loadImage(source+'/'+path);
for(const [id,rect] of Object.entries({volley:[152,376,109,84],pierce:[418,344,88,69],brand:[152,552,109,100]})){
 const file='skill-'+id+'.png',c=createCanvas(96,96),ctx=c.getContext('2d');ctx.drawImage(atlas,...rect,0,0,96,96);writeFileSync(out+file,c.toBuffer('image/png'));record(file,path,'Crop using existing Archer board ART coordinates; no redraw')
}
// Mage icons are provisional UI symbols: final skill artwork belongs to G5.23 / Bas.
const symbols={fire:['#943723','#ffcb6e','M32 8C36 22 48 26 47 39C46 53 17 57 16 40C15 30 23 27 24 20C30 29 34 30 32 8ZM32 35C23 44 28 52 35 48C41 45 37 40 32 35Z'],ice:['#235f83','#b9efff','M32 7V57M10 19L54 45M10 45L54 19M25 12L32 18L39 12M25 52L32 46L39 52M12 27L19 27L19 19M45 45L45 37L53 37M12 37L19 37L19 45M45 19L45 27L53 27'],lightning:['#51418b','#e8d6ff','M37 7L17 35H30L25 57L49 27H35Z']};
for(const [id,[bg,fg,d]] of Object.entries(symbols)){
 const file='skill-mage-'+id+'.svg';writeFileSync(out+file,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="g"><stop stop-color="${fg}" stop-opacity=".35"/><stop offset="1" stop-color="${bg}"/></radialGradient></defs><rect x="1" y="1" width="62" height="62" rx="9" fill="url(#g)" stroke="#c8a261" stroke-width="2"/><circle cx="32" cy="32" r="23" fill="none" stroke="${fg}" opacity=".2"/><path d="${d}" fill="${id==='ice'?'none':fg}" fill-rule="evenodd" stroke="${fg}" stroke-width="${id==='ice'?2.5:1}" stroke-linejoin="round"/></svg>`);record(file,'Original SVG in build-skill-assets.mjs','Provisional Mage pictogram, not approved G5.23 skill art')
}
writeFileSync(out+'SKILLS.json',JSON.stringify({task:'G5.73',files},null,2)+'\n');
