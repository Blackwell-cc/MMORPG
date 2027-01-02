import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const dir=fileURLToPath(new URL('.',import.meta.url)),root=path.resolve(dir,'../../..');
const require=createRequire(import.meta.url);
const {build}=require(process.env.UPCLASS_ESBUILD_MODULE||'esbuild');
const native=path.join(root,'packages/client/src/art/world/cleric-ii/rig.mjs');
const patch=(s,a,b)=>{if(!s.includes(a))throw Error('Missing native rig anchor: '+a.slice(0,75));return s.replace(a,b)};
let s=fs.readFileSync(native,'utf8').replaceAll('\r\n','\n');
s=patch(s,'export function createRig(images){','export function createRig(images,fitted){\n const fit={head:false,body:false,legs:false,main:false,off:false};');
s=patch(s,"const d=typeof key==='number'?layers[i].boots[key]:layers[i][key]",`const slot=typeof key==='number'||key==='pants0'||key==='pants1'?'legs':({head:'head',body:'body',bib:'body',hem:'body',plume:'body',arm:'body',cuff:'body',staff:'main',lamp:'main',book:'off'})[key];
   const replacement=fit[slot]?fitted?.[i]?.[typeof key==='number'?'boot'+key:key]:null;
   if(replacement){place(c,j,()=>{c.scale(sz,sz);c.translate(-origin[0],-origin[1]);c.drawImage(replacement,0,0)});return}
   const d=typeof key==='number'?layers[i].boots[key]:layers[i][key]`);
// Preserve the real grip and all pose/stride calculations. Changes are proposal-only material layers.
s=patch(s,"plume:'body',arm:'body',cuff:'body',staff:'main'","plume:'body',arm:'body',cuff:'body',cape:'body',staff:'main'");
s=patch(s,"const torso=[b.x,b.floor-151/b.s]",`const torso=[b.x,b.floor-151/b.s];
  const sleevePalette=fit.body?(coat?['#271c28','#53303a','#79505a','#4b2d35','#221824']:['#3d5636','#d3b87a','#fff3d7','#f3e9bf','#567337']):silk[coat];
  const trouserPalette=fit.legs?(boots?['#211928','#49313d','#6b4552','#35242f','#251925']:['#14291e','#31523a','#4c7047','#2d4930','#142719']):leather;`);
s=patch(s,"const g=c.createLinearGradient(-136,79,115,102)","const g=c.createLinearGradient(-136,79,115,102)");
s=patch(s,";(coat?['#461020','#a02546','#3d1525','#200f1c','#7d1635','#2e1625']:['#f4bd87','#fff8e1','#cf947a','#fff0cb','#fdf2d6','#9e583b']).forEach",`;(fit.body?(coat?['#321320','#7c2540','#391b30','#21131c','#86324a','#321522']:['#263e24','#4f7941','#304d31','#678b4b','#28452c','#1e2b1d']):(coat?['#461020','#a02546','#3d1525','#200f1c','#7d1635','#2e1625']:['#f4bd87','#fff8e1','#cf947a','#fff0cb','#fdf2d6','#9e583b'])).forEach`);
s=patch(s,"   if(coat){\n    paint(c,'M-12 2Q-34 75",`   if(fit.body){
    if(coat){
     paint(c,'M-12 2Q-34 75 -101 94Q-151 111 -153 153L-126 136L-124 146Q-86 121 -66 117Q-134 157 -133 197L-101 175L-110 205Q-74 174 -44 190L-21 179Q19 216 59 205L68 190 104 205 100 187 126 198Q140 172 126 146L148 162Q152 117 105 83L52 17Z',g);
     paint(c,'M-75 164Q-42 115 -9 71L68 92 110 185 61 170Q31 196 -23 173Z','#321925',1.4);
    }else{
     paint(c,'M-4 2Q-30 65 -88 98Q-142 128 -139 151Q-134 166 -116 174L-103 164Q-50 189 3 181Q50 194 84 174L103 181 128 159Q110 104 81 63L62 6Z',g);
     paint(c,'M-133 157Q-118 139 -82 165Q-18 120 33 133L112 171Q73 200 24 179Q-25 169 -52 182L-104 154 -112 173Z','#29412e',0);
    }
    return;
   }
   if(coat){
    paint(c,'M-12 2Q-34 75`);
// New source cape is separately clipped; the native cape underlay fills only hidden seams.
s=patch(s,"  function leg(key){","  if(fit.body)cut(coat,'cape',capeTop,b.robe);\n  function leg(key){");
s=patch(s,"link(c,hip,knee,47,leather);link(c,knee,ankle,44,leather)","link(c,hip,knee,47,trouserPalette);link(c,knee,ankle,44,trouserPalette)");
s=patch(s,"link(c,rear,crook,40,silk[coat])","link(c,rear,crook,40,sleevePalette)");
s=patch(s,"link(c,crook,left,33,silk[coat])","link(c,crook,left,33,sleevePalette)");
s=patch(s,"}else link(c,rear,left,36,silk[coat])","}else link(c,rear,left,36,sleevePalette)");
s=patch(s,"coat?'#39222c':'#242044'","fit.legs?(boots?'#39232f':'#25442d'):(coat?'#39222c':'#242044')");
s=patch(s,"coat?'#47303a':'#eee0cf'","fit.body?(coat?'#392935':'#e9e1be'):(coat?'#47303a':'#eee0cf')");
s=patch(s,"link(c,r.shoulder,r.elbow,40,silk[coat])","link(c,r.shoulder,r.elbow,40,sleevePalette)");
s=patch(s,"link(c,r.elbow,right,29,leather)","link(c,r.elbow,right,29,fit.body?sleevePalette:leather)");
s=patch(s,"id===coat?(id?'#21151b':'#2a2a56'):'#ab6551'","fit.body?(id?'#38232c':'#25412b'):(id===coat?(id?'#21151b':'#2a2a56'):'#ab6551')");
s=patch(s,"if(id)place(c,anchor,()=>{","if(id)place(c,anchor,()=>{");
s=patch(s,"c.drawImage(images[id],0,0)\n  })\n  cut(coat,'plume'", "c.drawImage(fit.head?fitted[id].head:images[id],0,0)\n  })\n  cut(coat,'plume'");
s=patch(s,"c.clip(path(coat?'M335 241L371 244 403 251 425 249 403 285 376 283 344 268Z':'M337 231L376 240 413 242 411 270 349 271Z'))\n   c.drawImage(images[coat],0,0)","if(!fit.body)c.clip(path(coat?'M335 241L371 244 403 251 425 249 403 285 376 283 344 268Z':'M337 231L376 240 413 242 411 270 349 271Z'));\n   c.drawImage(fit.body?fitted[coat].collar:images[coat],0,0)");
s=patch(s,"   cut(boots,i,toe,k.foot[i],i===1?(boots?.69:.72):k.s)","   if(fit.legs)cut(boots,'pants'+i,toe,k.foot[i],i===1?(boots?.69:.72):k.s);\n   cut(boots,i,toe,k.foot[i],i===1?(boots?.69:.72):k.s)");
// The hand and finger cut paths remain the original asset for the actual class.
s=patch(s,"return {advance,pose,draw,source,outfit,","return {advance,pose,draw,source,outfit,fit,");
const result=await build({entryPoints:[path.join(dir,'preview.mjs')],bundle:true,write:false,format:'esm',platform:'browser',plugins:[{name:'cleric-fit-only',setup(b){b.onLoad({filter:/[\\/]cleric-ii[\\/]rig\.mjs$/},()=>({contents:s,loader:'js',resolveDir:path.dirname(native)}))}}],loader:{'.webp':'dataurl','.png':'dataurl'}});
const template=fs.readFileSync(path.join(dir,'template.html'),'utf8');
fs.writeFileSync(path.join(dir,'review.html'),template.replace('%%SCRIPT%%',result.outputFiles[0].text.replaceAll('</script','<\\/script')));
console.log('Built native Cleric II fitting review, no runtime source modified.');